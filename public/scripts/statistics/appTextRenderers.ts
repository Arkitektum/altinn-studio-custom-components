import type { AppTextApp, AppTextEntry, AppTextStatus } from "./appTextHelpers.ts";
import { appTextAppKey, filterAppTextsBySelectedFilters, hasPackageTextWithSameValue, isSharedAppText } from "./appTextHelpers.ts";
import { createLabelledSelect, createSummary, createTextElement } from "./dataModelBindingRenderers.ts";
import { renderLayoutUsageDetailsListItem } from "../textResourceUsageRenderers.ts";
import { renderUsageCount } from "../usageCounts.ts";
import { selectStoredOption } from "./displayLayoutHelpers.ts";
import { variantLabel } from "./subformDataModelRenderers.ts";

/** What each status is called on the page, and the indicator class it is marked with. Used is the normal case, so it has no marker. */
const STATUS_LABELS: Record<AppTextStatus, { label: string; title: string; className: string | null }> = {
    used: { label: "Used", title: "", className: null },
    unused: {
        label: "Unused",
        title: "The app has this text, but no layout, footer, option list or process.bpmn names it",
        className: "indicator-unused"
    },
    altinn: {
        label: "Answered by Altinn",
        title: "No layout names this id, but Altinn reads it or has a text of its own for it, which the app's text replaces",
        className: "indicator-used-by-package"
    },
    missing: {
        label: "Missing",
        title: "The app names this id, but neither the app nor the package has a text for it",
        className: "indicator-missing"
    }
};

function createIndicator(label: string, className: string, title = "") {
    const indicatorElement = createTextElement("span", label, "indicator");
    indicatorElement.classList.add(className);
    if (title) indicatorElement.title = title;
    return indicatorElement;
}

/** The number of components that name the id in an app, over all its layouts. */
function componentCount(app: AppTextApp): number {
    return app.layouts.reduce((total, layout) => total + layout.componentsUsingResource.length, 0);
}

/**
 * Lists a value as each language and its text.
 *
 * @param {Object} values - The values by language.
 * @returns {HTMLDListElement}
 */
function renderValues(values: Record<string, unknown>): HTMLDListElement {
    const listElement = document.createElement("dl");
    listElement.classList.add("resource-values-list");
    for (const [language, value] of Object.entries(values)) {
        listElement.append(createTextElement("dt", language, "resource-value-language"), createTextElement("dd", String(value), "resource-value"));
    }
    return listElement;
}

/**
 * Lists the values the apps give the id, under the letter the app rows use, with the apps that give each and the
 * package texts that have the same value.
 *
 * @param {AppTextEntry} entry
 * @returns {HTMLDListElement}
 */
function renderVariantList(entry: AppTextEntry): HTMLDListElement {
    const listElement = document.createElement("dl");
    listElement.classList.add("app-text-variants");
    entry.variants.forEach((variant, index) => {
        const descriptionElement = document.createElement("dd");
        descriptionElement.appendChild(renderValues(variant.values));
        descriptionElement.appendChild(createTextElement("p", `In ${variant.apps.join(", ")}`, "app-text-variant-apps"));
        if (variant.packageIds.length) {
            descriptionElement.appendChild(
                createTextElement("p", `The package has this text as ${variant.packageIds.join(", ")}`, "app-text-package-ids")
            );
        }
        listElement.append(createTextElement("dt", variantLabel(index)), descriptionElement);
    });
    return listElement;
}

/**
 * Renders one app's side of an id: its status, which value it gives, and the layouts and components that name it.
 *
 * @param {AppTextApp} app
 * @param {boolean} showVariant - Whether the apps give the id more than one value, so which one is worth saying.
 * @returns {HTMLDetailsElement}
 */
function renderAppListItem(app: AppTextApp, showVariant: boolean): HTMLDetailsElement {
    const listItemElement = document.createElement("details");
    listItemElement.classList.add("app-text-app");
    const titleElement = createTextElement("span", appTextAppKey(app), "app-usage-summary-title");
    const status = STATUS_LABELS[app.status];
    if (status.className) titleElement.appendChild(createIndicator(status.label, status.className, status.title));
    if (showVariant && app.variant !== undefined)
        titleElement.appendChild(createIndicator(`Value ${variantLabel(app.variant)}`, "indicator-variant"));
    const countElement = createTextElement("span", `Components: ${componentCount(app)}`, "app-usage-summary-count");
    listItemElement.appendChild(createSummary(titleElement, [countElement]));

    const layoutListElement = document.createElement("div");
    layoutListElement.classList.add("layout-usage-details-list");
    app.layouts.forEach((layout) => layoutListElement.appendChild(renderLayoutUsageDetailsListItem(layout)));
    listItemElement.appendChild(layoutListElement);
    return listItemElement;
}

/**
 * Renders one id: its value in most apps, markers for what is worth a look, and, opened, every value and every app.
 *
 * @param {AppTextEntry} entry
 * @returns {HTMLDetailsElement} The list item.
 */
export function renderAppTextListItem(entry: AppTextEntry): HTMLDetailsElement {
    const listItemElement = document.createElement("details");
    listItemElement.classList.add("default-text-resource-list-item", "app-text-list-item");

    const idElement = createTextElement("div", entry.id, "resource-id");
    if (isSharedAppText(entry)) {
        const mostApps = entry.variants[0]?.apps.length ?? 0;
        idElement.appendChild(
            createIndicator(
                `Same value in ${mostApps} apps`,
                "indicator-same-value",
                "Several apps give this id the same text, which makes it a candidate for the package"
            )
        );
    }
    if (entry.variants.length > 1) {
        idElement.appendChild(createIndicator(`${entry.variants.length} values`, "indicator-unused", "The apps give this id different texts"));
    }
    if (hasPackageTextWithSameValue(entry)) {
        idElement.appendChild(createIndicator("In the package", "indicator-same-value", "The package has the same text under another id"));
    }
    const missingCount = entry.apps.filter((app) => app.status === "missing").length;
    if (missingCount) {
        idElement.appendChild(createIndicator(`Missing in ${missingCount}`, "indicator-missing", STATUS_LABELS.missing.title));
    }
    const titleContainerElement = document.createElement("div");
    titleContainerElement.classList.add("resource-id-and-value");
    titleContainerElement.appendChild(idElement);
    if (entry.variants[0]) titleContainerElement.appendChild(renderValues(entry.variants[0].values));

    const countsElement = document.createElement("div");
    countsElement.classList.add("usage-container");
    countsElement.append(
        renderUsageCount("Apps", entry.apps.length, "app-usage"),
        renderUsageCount(
            "Components",
            entry.apps.reduce((total, app) => total + componentCount(app), 0),
            "component-usage"
        ),
        renderUsageCount("Unused", entry.apps.filter((app) => app.status === "unused").length, "duplicate-usage", { attentionWhenNotZero: true })
    );
    listItemElement.appendChild(createSummary(titleContainerElement, [countsElement]));

    const detailsElement = document.createElement("div");
    detailsElement.classList.add("usage-details");
    if (entry.variants.length > 1 || entry.variants[0]?.packageIds.length) detailsElement.appendChild(renderVariantList(entry));
    const appListElement = document.createElement("div");
    appListElement.classList.add("app-usage-details-list");
    entry.apps.forEach((app) => appListElement.appendChild(renderAppListItem(app, entry.variants.length > 1)));
    detailsElement.appendChild(appListElement);
    listItemElement.appendChild(detailsElement);
    return listItemElement;
}

/**
 * Renders the ids that pass the filters, under a line saying how many of all the ids that is.
 *
 * @param {AppTextEntry[]} entries - The entries that passed the filters.
 * @param {number} total - The number of entries before filtering.
 * @returns {HTMLDivElement} The list.
 */
export function renderAppTextList(entries: AppTextEntry[], total: number): HTMLDivElement {
    const listElement = document.createElement("div");
    listElement.id = "app-text-list";
    listElement.classList.add("paper");
    listElement.appendChild(createTextElement("p", `${entries.length} of ${total} text ids match the chosen filters.`, "list-summary"));
    entries.forEach((entry) => listElement.appendChild(renderAppTextListItem(entry)));
    return listElement;
}

/**
 * Draws the list again, filtered by the choices now stored on globalThis.
 *
 * @param {HTMLElement} containerElement - The page, holding the list.
 * @param {AppTextEntry[]} entries - Every entry.
 */
function handleFilterChange(containerElement: HTMLElement, entries: AppTextEntry[] | undefined) {
    containerElement.querySelector("#app-text-list")?.remove();
    containerElement.appendChild(renderAppTextList(filterAppTextsBySelectedFilters(entries), entries?.length ?? 0));
}

/**
 * Renders the filters for the page: status, application, value and text. Each starts on the choice stored on globalThis when it is still offered.
 *
 * @param {HTMLElement} containerElement - The page, whose list is drawn again on every change.
 * @param {AppTextEntry[]} entries - Every entry.
 * @returns {Array<HTMLElement>} The filter elements, in the order they are shown.
 */
export function renderAppTextFilters(containerElement: HTMLElement, entries: AppTextEntry[] | undefined): HTMLElement[] {
    const status = createLabelledSelect("Status", "app-text-status-filter-select", [
        { value: "", text: "All" },
        ...(Object.keys(STATUS_LABELS) as AppTextStatus[]).map((value) => ({ value, text: STATUS_LABELS[value].label }))
    ]);
    globalThis.appTextsStatusFilter = selectStoredOption(status.selectElement, globalThis.appTextsStatusFilter, "");

    const appKeys = [...new Set((entries ?? []).flatMap((entry) => entry.apps.map(appTextAppKey)))].sort((a, b) => a.localeCompare(b));
    const application = createLabelledSelect("Application", "app-text-application-filter-select", [
        { value: "", text: "All applications" },
        ...appKeys.map((key) => ({ value: key, text: key }))
    ]);
    globalThis.appTextsSelectedApp = selectStoredOption(application.selectElement, globalThis.appTextsSelectedApp, "");

    const value = createLabelledSelect("Value", "app-text-value-filter-select", [
        { value: "", text: "Any value" },
        { value: "shared", text: "Same value in several apps" },
        { value: "differs", text: "Values differ between apps" },
        { value: "package", text: "Same text in the package" }
    ]);
    globalThis.appTextsValueFilter = selectStoredOption(value.selectElement, globalThis.appTextsValueFilter, "");

    const textContainer = document.createElement("div");
    textContainer.classList.add("filter-container");
    const textLabel = createTextElement("label", "Text") as HTMLLabelElement;
    textLabel.htmlFor = "app-text-text-filter-input";
    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.id = "app-text-text-filter-input";
    textInput.placeholder = "Enter text to filter ids and values";
    textInput.value = globalThis.appTextsTextFilter || "";
    textContainer.append(textLabel, textInput);

    status.selectElement.onchange = () => {
        globalThis.appTextsStatusFilter = status.selectElement.value;
        handleFilterChange(containerElement, entries);
    };
    application.selectElement.onchange = () => {
        globalThis.appTextsSelectedApp = application.selectElement.value;
        handleFilterChange(containerElement, entries);
    };
    value.selectElement.onchange = () => {
        globalThis.appTextsValueFilter = value.selectElement.value;
        handleFilterChange(containerElement, entries);
    };
    textInput.oninput = () => {
        globalThis.appTextsTextFilter = textInput.value;
        handleFilterChange(containerElement, entries);
    };
    return [status.containerElement, application.containerElement, value.containerElement, textContainer];
}
