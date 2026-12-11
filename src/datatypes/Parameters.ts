//parameter data class with collapse depth, refresh rate, manual update, dynamic collapse depth diff and font size
export class ParametersData {
    collapseDepth: number;
    refreshRate: number;
    manualUpdate: boolean;
    dynamicCollapseDepthDiff: number;
    /** Outline text size in pixels; 0 keeps the theme's own size. */
    fontSize: number;

    constructor(collapseDepth: number, refreshRate: number, manualUpdate: boolean, dynamicCollapseDepthDiff: number, fontSize: number) {
        this.collapseDepth = collapseDepth;
        this.refreshRate = refreshRate;
        this.manualUpdate = manualUpdate;
        this.dynamicCollapseDepthDiff = dynamicCollapseDepthDiff;
        this.fontSize = fontSize;
    }
}

