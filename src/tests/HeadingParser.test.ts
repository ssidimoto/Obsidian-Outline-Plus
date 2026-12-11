import { describe, expect, test } from "@jest/globals";
import { parseHeadings } from "../parsing/HeadingParser";

/** Level, text and line of each heading, which is what most cases care about. */
const outline = (doc: string) => parseHeadings(doc).map((h) => [h.level, h.text, h.lineNbr]);

describe("parseHeadings", () => {
	test("reads ATX headings with their level, text, line and span", () => {
		const doc = ["# Title", "intro", "## Part", "", "### Detail", "end"].join("\n");

		expect(parseHeadings(doc)).toEqual([
			{ level: 1, text: "Title", lineNbr: 0, width: 2 },
			{ level: 2, text: "Part", lineNbr: 2, width: 2 },
			{ level: 3, text: "Detail", lineNbr: 4, width: 2 },
		]);
	});

	test("ignores a comment inside a bash code block (issue #4)", () => {
		const doc = [
			"# Real",
			"```bash",
			"ls",
			"# this shows all files and directories in the current directory",
			"```",
			"## After",
		].join("\n");

		expect(outline(doc)).toEqual([
			[1, "Real", 0],
			[2, "After", 5],
		]);
	});

	test("ignores headings inside a tilde fence", () => {
		const doc = ["~~~python", "# comment", "~~~", "# Real"].join("\n");

		expect(outline(doc)).toEqual([[1, "Real", 3]]);
	});

	test("only closes a fence with the same character and at least the same length", () => {
		const doc = [
			"````markdown",
			"```",
			"# still code",
			"```",
			"~~~~",
			"# still code",
			"````",
			"# Real",
		].join("\n");

		expect(outline(doc)).toEqual([[1, "Real", 7]]);
	});

	test("does not close a fence with a line that carries an info string", () => {
		const doc = ["```", "```js", "# still code", "```", "# Real"].join("\n");

		expect(outline(doc)).toEqual([[1, "Real", 4]]);
	});

	test("treats an unclosed fence as running to the end of the note", () => {
		const doc = ["# Before", "```", "# code"].join("\n");

		expect(outline(doc)).toEqual([[1, "Before", 0]]);
	});

	test("does not open a fence on inline code that starts a line", () => {
		const doc = ["```inline `code` here", "# Real"].join("\n");

		expect(outline(doc)).toEqual([[1, "Real", 1]]);
	});

	test("accepts fences indented by up to three spaces", () => {
		const doc = ["   ```", "# code", "   ```", "# Real"].join("\n");

		expect(outline(doc)).toEqual([[1, "Real", 3]]);
	});

	test("skips YAML comments in the properties block", () => {
		const doc = ["---", "# yaml comment", "tags: [a]", "---", "# Real"].join("\n");

		expect(outline(doc)).toEqual([[1, "Real", 4]]);
	});

	test("only treats --- as properties on the first line", () => {
		const doc = ["# Top", "---", "# Kept", "---"].join("\n");

		expect(outline(doc)).toEqual([
			[1, "Top", 0],
			[1, "Kept", 2],
		]);
	});

	test("requires whitespace after the hashes and at most six of them", () => {
		const doc = ["#tag", "####### seven", "#\tTabbed", "###### Six"].join("\n");

		expect(outline(doc)).toEqual([
			[1, "Tabbed", 2],
			[6, "Six", 3],
		]);
	});

	test("never joins an empty heading with the following line", () => {
		const doc = ["# ", "text"].join("\n");

		expect(outline(doc)).toEqual([[1, "", 0]]);
	});

	test("handles Windows line endings", () => {
		const doc = ["---", "a: 1", "---", "```", "# code", "```", "# Real"].join("\r\n");

		expect(outline(doc)).toEqual([[1, "Real", 6]]);
	});
});
