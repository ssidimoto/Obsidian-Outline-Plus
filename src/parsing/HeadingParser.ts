/** A Markdown heading as found in the raw text of a note. */
export interface ParsedHeading {
  text: string;
  level: number;
  /** Zero-based line of the heading. */
  lineNbr: number;
  /** Number of lines from this heading up to the next one (or the end of the note). */
  width: number;
}

/**
 * YAML properties block. Obsidian only recognises it on the very first line, and a YAML
 * comment (`# …`) inside it would otherwise read as a heading.
 */
const FRONTMATTER_REGEX = /^---[ \t]*\r?\n(?:[^\n]*\n)*?---[ \t]*\r?(?:\n|$)/;

/**
 * Either a code fence line (up to three spaces, then three or more backticks or tildes) or
 * an ATX heading line. Both alternatives are anchored at a line start, so one sweep of the
 * document visits every line that matters and nothing else.
 */
const LINE_REGEX = /^(?: {0,3}(`{3,}|~{3,})(.*)|(#{1,6})[ \t]+(.*))$/gm;

/**
 * Extracts the headings of a note in a single pass, ignoring anything inside fenced code
 * blocks and the properties block, where a leading `#` is a comment and not a heading.
 *
 * Runs on every keystroke, so it never splits the document into lines: line numbers are
 * counted incrementally between matches.
 */
export function parseHeadings(doc: string): ParsedHeading[] {
  const headings: ParsedHeading[] = [];
  const lineRegex = new RegExp(LINE_REGEX.source, LINE_REGEX.flags);

  const frontmatter = FRONTMATTER_REGEX.exec(doc);
  lineRegex.lastIndex = frontmatter ? frontmatter[0].length : 0;

  /** The run of backticks or tildes that opened the fence we are in, if any. */
  let openFence: string | null = null;
  let currentLine = 0;
  let countedUpTo = 0;
  let match: RegExpExecArray | null;

  while ((match = lineRegex.exec(doc)) !== null) {
    const fenceRun = match[1];
    const fenceRest = match[2] ?? "";

    if (fenceRun !== undefined) {
      if (openFence === null) {
        // A backtick in a backtick fence's info string makes the line inline code instead.
        if (fenceRun[0] === "`" && fenceRest.includes("`")) continue;
        openFence = fenceRun;
      } else if (
        fenceRun[0] === openFence[0] &&
        fenceRun.length >= openFence.length &&
        fenceRest.trim() === ""
      ) {
        openFence = null;
      }
      continue;
    }

    // An unclosed fence runs to the end of the note, as Obsidian renders it.
    if (openFence !== null) continue;

    for (let i = countedUpTo; i < match.index; i++) {
      if (doc.charCodeAt(i) === 10) currentLine++; // '\n'
    }
    countedUpTo = match.index;

    headings.push({
      level: match[3]!.length,
      text: (match[4] ?? "").trim(),
      lineNbr: currentLine,
      width: 0,
    });
  }

  if (headings.length === 0) return headings;

  for (let i = countedUpTo; i < doc.length; i++) {
    if (doc.charCodeAt(i) === 10) currentLine++;
  }
  const totalLines = currentLine + 1;

  for (let i = 0; i < headings.length; i++) {
    const current = headings[i]!;
    const next = headings[i + 1];
    current.width = next ? next.lineNbr - current.lineNbr : totalLines - current.lineNbr;
  }

  return headings;
}
