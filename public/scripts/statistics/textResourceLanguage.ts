import type { ApiValue } from "../types.ts";
// Local functions
import { getAppResourceValuesForLanguage, getResourcesForLanguage } from "../textResourceGetters.ts";
import { addDataToGlobalThis } from "../localStorage.ts";

/**
 * Retrieves the local text resources for a specific application based on its name and owner.
 *
 * @param {string} appName - The name of the application.
 * @param {string} appOwner - The owner of the application.
 * @param {Array<{ appName: string, appOwner: string, resources: Array }>} appResourceValues -
 *   An array of objects containing application names, owners, and their associated resource values.
 * @returns {Array} The resource values for the specified application, or an empty array if not found.
 */
export function getLocalTextResourcesForApp(appName: string | undefined, appOwner: string | undefined, appResourceValues: ApiValue) {
    return appResourceValues.find((app: ApiValue) => app.appName === appName && app.appOwner === appOwner)?.resources || [];
}

/** The language the package's texts and an app's own texts fall back to, as in the app. */
const TEXT_FALLBACK_LANGUAGE = "nb";

/**
 * Puts the text resources for one language on globalThis, which is where the components read them: the default
 * ones, every app's, and the selected app's own. Where the package or an app has no texts in the language, its nb texts are used, as in the app,
 * and for any other language than nb, the nb texts are also put where the components look for a single text missing from those.
 *
 * @param {Array} multilingualDefaultTextResources - The default text resources in every language.
 * @param {Array} multilingualAppResourceValues - Every app's text resources in every language.
 * @param {string} language - The language code, e.g. "nb".
 * @param {string} [appOwner] - The owner of the selected app.
 * @param {string} [appName] - The name of the selected app.
 */
export function applyTextResourcesForLanguage(
    multilingualDefaultTextResources: ApiValue,
    multilingualAppResourceValues: ApiValue,
    language: string,
    appOwner: string | undefined,
    appName: string | undefined
) {
    // The package's texts fall back to nb for a language it has none in, as an app does when the package ships no resource file for its language.
    const textsInLanguage = getResourcesForLanguage(multilingualDefaultTextResources, language);
    const defaultTextResources = textsInLanguage?.resources?.length
        ? textsInLanguage
        : getResourcesForLanguage(multilingualDefaultTextResources, TEXT_FALLBACK_LANGUAGE);
    // An app's own texts fall back to its nb texts when it has none in the language, as the app does when it has no resource file for it.
    const appTextsInLanguage = getAppResourceValuesForLanguage(multilingualAppResourceValues, language);
    const appTextsInFallback = getAppResourceValuesForLanguage(multilingualAppResourceValues, TEXT_FALLBACK_LANGUAGE);
    const appResourceValues = appTextsInLanguage.map((app: ApiValue, index: number) =>
        app?.resources?.resources?.length ? app : (appTextsInFallback[index] ?? app)
    );
    const textResources = getLocalTextResourcesForApp(appName, appOwner, appResourceValues);
    // For any other language than nb, the app's and the package's nb texts are where a text missing from those above is looked up, as in the app.
    const readsFallbackLanguage = language === TEXT_FALLBACK_LANGUAGE;
    const fallbackTextResources = readsFallbackLanguage ? null : getLocalTextResourcesForApp(appName, appOwner, appTextsInFallback);
    const fallbackDefaultTextResources = readsFallbackLanguage
        ? null
        : getResourcesForLanguage(multilingualDefaultTextResources, TEXT_FALLBACK_LANGUAGE);
    const texts = { defaultTextResources, appResourceValues, textResources, fallbackTextResources, fallbackDefaultTextResources };
    addDataToGlobalThis(texts);
    lastApplied = { choice: [multilingualDefaultTextResources, multilingualAppResourceValues, language, appOwner, appName], texts };
}

/** What applyTextResourcesForLanguage was last called with, and what it put on globalThis. */
let lastApplied: { choice: unknown[]; texts: Record<string, unknown> } | null = null;

/**
 * Puts an app's nb texts on globalThis, unless they are there already. A check that draws every app calls it before each drawing: the check gives the page a turn between drawings, and a form opened then puts its own texts there.
 *
 * @param {string} appOwner - The owner of the app.
 * @param {string} appName - The name of the app.
 */
export function ensureNbTextResourcesForApp(appOwner: string, appName: string) {
    const globals = globalThis as unknown as Record<string, unknown>;
    const choice = [globalThis.multilingualDefaultTextResources, globalThis.multilingualAppResourceValues, TEXT_FALLBACK_LANGUAGE, appOwner, appName];
    const areThere =
        lastApplied !== null &&
        choice.every((value, index) => value === lastApplied!.choice[index]) &&
        Object.entries(lastApplied.texts).every(([name, value]) => globals[name] === value);
    if (!areThere) {
        applyTextResourcesForLanguage(
            globalThis.multilingualDefaultTextResources,
            globalThis.multilingualAppResourceValues,
            TEXT_FALLBACK_LANGUAGE,
            appOwner,
            appName
        );
    }
}
