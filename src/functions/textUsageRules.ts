import { getFormDataResourceIdPatternsByTagName } from "./componentHelpers.ts";

/**
 * Which text ids are read without a layout naming them, so an app's own text for one is in use. The statistics page
 * reads these here, and `yarn build` publishes them as dist/textUsageRules.json for the editor extensions, so both
 * judge an app's texts by the same rules, at the package version the app has installed.
 *
 * The app-frontend keys are handed in rather than imported, since the JSON they are read from is imported differently
 * by webpack and by Node, which runs the build's generator directly.
 */

// The ids Altinn reads itself: the signing step's summary title, the PDF's preview notice, and the app's owner and name.
export const ALTINN_RESOURCE_BINDINGS = ["signing.summary.title.override", "signing.summary.title", "pdfPreviewText", "appOwner", "appName"];

// The ids Altinn reads in every app without a layout naming them: the PDF's preview notice and the app's owner and name.
export const READ_BY_EVERY_APP = new Set(["pdfPreviewText", "appOwner", "appName"]);

// The ids Altinn reads only in an app that has them, so an app without them is not missing anything: the logo's address
// and its alternative text, read when applicationmetadata.json takes the logo from the text resources.
export const READ_WHEN_PRESENT = new Set(["appLogo.url", "appLogo.altText"]);

/**
 * Every id Altinn has a text of its own for or reads without a component binding it: the ids above and app-frontend's
 * own text keys. Sorted, each once.
 *
 * @param {Iterable<string>} appFrontendTextKeys - The keys app-frontend has texts for, from src/data/altinn/app-frontend-text-keys.json.
 * @returns {string[]}
 */
export function getAltinnAnsweredTextIds(appFrontendTextKeys: Iterable<string>): string[] {
    return [...new Set([...ALTINN_RESOURCE_BINDINGS, ...READ_WHEN_PRESENT, ...appFrontendTextKeys])].sort();
}

/** The rules as dist/textUsageRules.json holds them. */
export interface TextUsageRules {
    /** Ids an app's text is in use for without any layout naming them. */
    answeredByAltinn: string[];
    /** For each component that builds text ids from its form data, the pattern of those ids, as a regular expression's source. */
    formDataResourceIdPatterns: Record<string, string>;
}

/**
 * The rules for dist/textUsageRules.json. An app's page names count as well, since Altinn shows the text whose id is a
 * page's name as that page's title, but they differ per app, so a reader finds them in the app's own layouts.
 *
 * @param {Iterable<string>} appFrontendTextKeys - The keys app-frontend has texts for.
 * @returns {TextUsageRules}
 */
export function getTextUsageRules(appFrontendTextKeys: Iterable<string>): TextUsageRules {
    const patterns = getFormDataResourceIdPatternsByTagName();
    return {
        answeredByAltinn: getAltinnAnsweredTextIds(appFrontendTextKeys),
        formDataResourceIdPatterns: Object.fromEntries(Object.entries(patterns).map(([tagName, pattern]) => [tagName, pattern.source]))
    };
}
