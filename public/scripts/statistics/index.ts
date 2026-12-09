import type { ApiData, ApiValue, DisplayLayoutEntry } from "../types.ts";
import type { AppTextEntry } from "./appTextHelpers.ts";
// Local functions
import { fetchDefaultTextResources, getUpdatedApiData } from "./apiHelpers.ts";
import { flattenAppLayouts, flattenFormLayouts, flattenTextSources } from "./displayLayoutHelpers.ts";
import { getAppResourceValuesForLanguage, getResourcesForLanguage } from "../textResourceGetters.ts";
import { getAppTextCopyKey, getAppTextUsage, getLocalOnlyTextResourceUsage } from "./appTextHelpers.ts";
import {
    getMissingAltinnResourceBindings,
    getMissingResourceBindings,
    getResourceBindingsWithUsageFromApplications,
    getUsageForMissingResources,
    getUsageForResources
} from "../validators.ts";
import { loadApiData, removeLegacyLocalStorage, saveApiData } from "./apiDataStore.ts";
import { openPageFromLocation, redrawOpenPage, renderAdminSidebar, renderNoDataMessage, renderSynchronizeButton } from "./renderers.ts";
import { addDataToGlobalThis } from "../localStorage.ts";
import { getComponentUsageTreeForAllLayouts } from "./componentUsageHelpers.ts";
import { getDataModelBindingDriftForAllLayouts } from "./dataModelBindingHelpers.ts";
import { getSubformDataModelDrift } from "./subformDataModelHelpers.ts";

/** What a synchronization fetches, by the name it is stored and put on globalThis under. */
const API_DATA_KEYS = [
    "displayLayouts",
    "packageVersions",
    "latestPackageVersions",
    "multilingualAppResourceValues",
    "exampleData",
    "applicationMetadata",
    "subformDataModels"
];

/**
 * Reads what the last synchronization stored, and when it ran.
 *
 * When the store cannot be read at all, that counts as nothing stored, so the tools synchronize instead.
 *
 * @returns {Promise<Object>} The stored data and `lastUpdated`, each undefined when nothing is stored.
 */
async function getStoredApiData(): Promise<Record<string, ApiValue>> {
    try {
        return await loadApiData([...API_DATA_KEYS, "lastUpdated"]);
    } catch (error) {
        console.error("Could not read the stored data, synchronizing instead:", error);
        return {};
    }
}

/**
 * Stores what a synchronization fetched and when, so the next page load can use it without synchronizing.
 *
 * A failure to store does not stop the tools: the data is still shown, and the next page load synchronizes again.
 *
 * @param {ApiData} apiData - The fetched data.
 * @param {string} lastUpdated - When it was fetched.
 * @returns {Promise<void>}
 */
export async function storeApiData(apiData: ApiData, lastUpdated: string) {
    try {
        await saveApiData({ ...apiData, lastUpdated });
    } catch (error) {
        console.error("Could not store the synchronized data, the next page load synchronizes again:", error);
    }
}

/**
 * The text resources the layouts bind that the package does not have, with where each is used.
 *
 * An id a custom component binds belongs in the package, so an app's own text for it is reported as "missing with
 * local value". An id only Altinn's own components bind is often the app's own text, so it is reported only where the
 * app does not have it either.
 *
 * @param {Array<Object>} displayLayouts - The layouts to read, one entry per layout.
 * @param {Array<Object>} appResourceValues - Each app's own text resources.
 * @param {Array<Object>} defaultTextResources - The package's text resources.
 * @returns {Object} The missing ids, their usage, and the usage of those an app has its own text for.
 */
export function getMissingResourceBindingsWithUsage(
    displayLayouts: DisplayLayoutEntry[] | undefined,
    appResourceValues: ApiValue,
    defaultTextResources: ApiValue
) {
    const resourceBindingsInApplications = getResourceBindingsWithUsageFromApplications(displayLayouts, "custom");
    const { missingResourceBindings: missingCustomResourceBindings } = getMissingResourceBindings(
        resourceBindingsInApplications,
        null,
        defaultTextResources
    );
    const { missingResourcesUsage: missingCustomResourcesUsage, missingResourcesWithLocalValueUsage } = getUsageForMissingResources(
        displayLayouts,
        missingCustomResourceBindings,
        appResourceValues
    );
    const missingAltinnResourceBindings = getMissingAltinnResourceBindings(displayLayouts, defaultTextResources, resourceBindingsInApplications);
    const { missingResourcesUsage: missingAltinnResourcesUsage } = getUsageForMissingResources(
        displayLayouts,
        missingAltinnResourceBindings,
        appResourceValues
    );
    return {
        missingResourceBindings: [...missingCustomResourceBindings, ...missingAltinnResourceBindings],
        missingResourcesUsage: [...missingCustomResourcesUsage, ...missingAltinnResourcesUsage],
        missingResourcesWithLocalValueUsage
    };
}

/**
 * Every entry of the resource usage list: the package's text resources, the ones the layouts name that the package
 * does not have, and the apps' own copies of texts the package does not have that no other entry lists.
 *
 * @param {Array<Object>} displayLayouts - The layouts to read, one entry per layout.
 * @param {Array<Object>} appResourceValues - Each app's own text resources.
 * @param {Array<Object>} defaultTextResources - The package's text resources.
 * @param {AppTextEntry[]} [appTextUsage] - The app texts, from getAppTextUsage.
 * @returns {Array<Object>} The entries.
 */
export function getAllTextResourceUsage(
    displayLayouts: DisplayLayoutEntry[] | undefined,
    appResourceValues: ApiValue,
    defaultTextResources: ApiValue,
    appTextUsage: AppTextEntry[] = []
) {
    const textResourceUsage = getUsageForResources(displayLayouts, defaultTextResources, appResourceValues);
    const { missingResourcesUsage, missingResourcesWithLocalValueUsage } = getMissingResourceBindingsWithUsage(
        displayLayouts,
        appResourceValues,
        defaultTextResources
    );
    // An app's copy listed as a missing id's local value is not listed again, but another app's copy of that id is.
    const listedCopies: Set<string> = new Set(
        missingResourcesWithLocalValueUsage.flatMap((entry: ApiValue) =>
            (entry?.usage ?? []).map((usage: ApiValue) => getAppTextCopyKey(entry?.resource?.id, usage))
        )
    );
    return [
        ...textResourceUsage,
        ...missingResourcesUsage,
        ...missingResourcesWithLocalValueUsage,
        ...getLocalOnlyTextResourceUsage(appTextUsage, listedCopies)
    ];
}

/**
 * Works out everything the pages read from what a synchronization fetched, and puts both on globalThis. Storing the
 * data for the next page load is storeApiData's job.
 *
 * The usage pages read the text resource and component usage worked out here rather than the raw layouts, so this
 * has to run after every synchronization and not only on page load, or the usage pages would go on counting the old
 * layouts until the page was reloaded.
 *
 * @param {ApiData} apiData - The fetched data.
 * @param {string|number|undefined} lastUpdated - When it was fetched.
 */
export function applyApiData(apiData: ApiData, lastUpdated: string | number | undefined) {
    const {
        displayLayouts,
        packageVersions,
        latestPackageVersions,
        multilingualAppResourceValues,
        exampleData,
        applicationMetadata,
        subformDataModels
    } = apiData;
    const multilingualDefaultTextResources = fetchDefaultTextResources();
    const defaultTextResources = getResourcesForLanguage(multilingualDefaultTextResources, "nb");
    const appResourceValues = getAppResourceValuesForLanguage(multilingualAppResourceValues, "nb");
    const flattenedLayouts = flattenAppLayouts(displayLayouts);
    // The form pages, the footer, the option lists and the process only matter to the text resources: the other pages count custom
    // components, which they do not hold.
    const textResourceLayouts = [...flattenedLayouts, ...flattenFormLayouts(displayLayouts), ...flattenTextSources(displayLayouts)];
    const appTextUsage = getAppTextUsage(textResourceLayouts, multilingualAppResourceValues, multilingualDefaultTextResources);
    const allTextResourceUsage = getAllTextResourceUsage(
        textResourceLayouts,
        multilingualAppResourceValues,
        multilingualDefaultTextResources,
        appTextUsage
    );
    const componentUsage = getComponentUsageTreeForAllLayouts(flattenedLayouts);
    const dataModelBindingDrift = getDataModelBindingDriftForAllLayouts(flattenedLayouts);
    const subformDataModelDrift = getSubformDataModelDrift(subformDataModels);
    addDataToGlobalThis({
        defaultTextResources,
        multilingualDefaultTextResources,
        displayLayouts,
        packageVersions,
        latestPackageVersions,
        appResourceValues,
        multilingualAppResourceValues,
        exampleData,
        applicationMetadata,
        allTextResourceUsage,
        componentUsage,
        dataModelBindingDrift,
        subformDataModels,
        subformDataModelDrift,
        lastUpdated
    });
}

/**
 * Whether Back and Forward are followed already, since loadDevTools runs again when the first synchronization fails and is retried.
 */
let followsAddress = false;

/**
 * Loads the dev tools: the stored data, or a fresh synchronization when nothing is stored, then the sidebar, then the page the address names, if any.
 *
 * When that first synchronization fails there is nothing to show, so it says so, offers to try again, and renders no
 * sidebar until there is data for its pages to read.
 *
 * @async
 * @returns {Promise<void>}
 */
export async function loadDevTools() {
    removeLegacyLocalStorage();
    let {
        displayLayouts,
        packageVersions,
        latestPackageVersions,
        multilingualAppResourceValues,
        exampleData,
        lastUpdated,
        applicationMetadata,
        subformDataModels
    } = await getStoredApiData();
    if (
        !displayLayouts ||
        !packageVersions ||
        !latestPackageVersions ||
        !multilingualAppResourceValues ||
        !exampleData ||
        !applicationMetadata ||
        !subformDataModels
    ) {
        try {
            [
                displayLayouts,
                packageVersions,
                latestPackageVersions,
                multilingualAppResourceValues,
                exampleData,
                applicationMetadata,
                subformDataModels
            ] = await getUpdatedApiData();
        } catch {
            // The progress panel says which request failed and why.
            renderNoDataMessage(loadDevTools);
            return;
        }
        lastUpdated = new Date().toISOString();
        await storeApiData(
            {
                displayLayouts,
                packageVersions,
                latestPackageVersions,
                multilingualAppResourceValues,
                exampleData,
                applicationMetadata,
                subformDataModels
            },
            lastUpdated
        );
    }
    applyApiData(
        {
            displayLayouts,
            packageVersions,
            latestPackageVersions,
            multilingualAppResourceValues,
            exampleData,
            applicationMetadata,
            subformDataModels
        },
        lastUpdated
    );

    renderAdminSidebar();
    // After a synchronization the open page is drawn again from the new data, keeping what was chosen on it.
    renderSynchronizeButton(async (apiData: ApiData, synchronizedAt: string) => {
        await storeApiData(apiData, synchronizedAt);
        applyApiData(apiData, synchronizedAt);
        await redrawOpenPage();
    });
    // Back, Forward and an address typed in open the page the address names.
    if (!followsAddress) {
        globalThis.addEventListener("popstate", openPageFromLocation);
        followsAddress = true;
    }
    await openPageFromLocation();
}

globalThis.onload = loadDevTools;
