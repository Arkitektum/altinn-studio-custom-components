// Local functions
import { renderResults, renderSidebar } from "./renderers.ts";
import { applyLanguage } from "./language.ts";
import { getSelectedLanguage } from "../localStorage.ts";
import { setUpPreviewFit } from "./previewFit.ts";
import { setUpSplitter } from "./splitter.ts";

/**
 * Initializes the application when the global context loads.
 * - Puts the text resources for the chosen language on globalThis: the app's own, stored in localStorage, and the package's, from `src/data/resources.json`.
 * - Renders the sidebar and results.
 * - Puts the divider between the editor and the preview, and keeps the preview's page fitted to its width.
 */
globalThis.onload = function () {
    applyLanguage(getSelectedLanguage());
    renderSidebar();
    renderResults();
    setUpSplitter();
    setUpPreviewFit();
};
