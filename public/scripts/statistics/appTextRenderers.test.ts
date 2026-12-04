import type { AppTextEntry } from "./appTextHelpers.ts";

import { renderAppTextFilters, renderAppTextList, renderAppTextListItem } from "./appTextRenderers.ts";

const input = { id: "i1", type: "Input" };

const shared: AppTextEntry = {
    id: "felles.tekst",
    apps: [
        {
            appOwner: "dibk",
            appName: "a-v1",
            status: "used",
            values: { nb: "Felles" },
            variant: 0,
            layouts: [{ layoutName: "skjema", componentsUsingResource: [input, input] }]
        },
        { appOwner: "dibk", appName: "b-v1", status: "unused", values: { nb: "Felles" }, variant: 0, layouts: [] },
        { appOwner: "dibk", appName: "c-v1", status: "altinn", values: { nb: "Annen" }, variant: 1, layouts: [] },
        { appOwner: "dibk", appName: "d-v1", status: "missing", layouts: [{ layoutName: "skjema", componentsUsingResource: [input] }] }
    ],
    variants: [
        { values: { nb: "Felles" }, apps: ["dibk/a-v1", "dibk/b-v1"], packageIds: [] },
        { values: { nb: "Annen" }, apps: ["dibk/c-v1"], packageIds: ["resource.pakke.annen"] }
    ]
};

const single: AppTextEntry = {
    id: "egen.tekst",
    apps: [{ appOwner: "dibk", appName: "a-v1", status: "used", values: { nb: "Egen", nn: "Eiga" }, variant: 0, layouts: [] }],
    variants: [{ values: { nb: "Egen", nn: "Eiga" }, apps: ["dibk/a-v1"], packageIds: [] }]
};

function texts(element: ParentNode, selector: string) {
    return Array.from(element.querySelectorAll(selector)).map((node) => node.textContent);
}

function resetFilters() {
    globalThis.appTextsStatusFilter = "";
    globalThis.appTextsSelectedApp = "";
    globalThis.appTextsValueFilter = "";
    globalThis.appTextsTextFilter = "";
}

describe("renderAppTextListItem", () => {
    it("shows the id, what is worth a look, the value most apps give, and the counts", () => {
        const item = renderAppTextListItem(shared);
        const summary = item.querySelector("summary")!;
        expect(summary.querySelector(".resource-id")!.firstChild!.textContent).toBe("felles.tekst");
        expect(texts(summary, ".resource-id .indicator")).toEqual(["Same value in 2 apps", "2 values", "In the package", "Missing in 1"]);
        expect(texts(summary, ":scope > .resource-id-and-value > .resource-values-list dd")).toEqual(["Felles"]);
        expect(texts(summary, ".usage-container > span")).toEqual(["Apps: 4", "Components: 3", "Unused: 1"]);
    });

    it("lists every value under its letter, with the apps giving it and the package ids with the same text", () => {
        const item = renderAppTextListItem(shared);
        const variants = item.querySelector(".usage-details dl.app-text-variants")!;
        expect(texts(variants, ":scope > dt")).toEqual(["A", "B"]);
        expect(texts(variants, ".app-text-variant-apps")).toEqual(["In dibk/a-v1, dibk/b-v1", "In dibk/c-v1"]);
        expect(texts(variants, ".app-text-package-ids")).toEqual(["The package has this text as resource.pakke.annen"]);
    });

    it("marks each app with its status and its value, and lists where it names the id", () => {
        const item = renderAppTextListItem(shared);
        const apps = Array.from(item.querySelectorAll(".app-usage-details-list > details.app-text-app"));
        expect(apps.map((app) => texts(app, ":scope > summary .indicator"))).toEqual([
            ["Value A"],
            ["Unused", "Value A"],
            ["Answered by Altinn", "Value B"],
            ["Missing"]
        ]);
        expect(apps.map((app) => app.querySelector(".app-usage-summary-count")!.textContent)).toEqual([
            "Components: 2",
            "Components: 0",
            "Components: 0",
            "Components: 1"
        ]);
        expect(texts(apps[0]!, ".layout-usage-summary-title")).toEqual(["skjema"]);
    });

    it("leaves out the markers and the value list for an id one app gives, with no package text like it", () => {
        const item = renderAppTextListItem(single);
        expect(texts(item, "summary .resource-id .indicator")).toEqual([]);
        expect(item.querySelector("dl.app-text-variants")).toBeNull();
        expect(texts(item, ".app-text-app .indicator")).toEqual([]);
        expect(texts(item, "summary .resource-values-list dt")).toEqual(["nb", "nn"]);
        expect(item.querySelector(".usage-container .duplicate-usage")!.classList.contains("usage-zero")).toBe(true);
    });

    it("lists the value when the package has the same text, though one app gives it", () => {
        const item = renderAppTextListItem({ ...single, variants: [{ ...single.variants[0]!, packageIds: ["resource.pakke.egen"] }] });
        expect(texts(item, ".app-text-package-ids")).toEqual(["The package has this text as resource.pakke.egen"]);
    });

    it("shows a value as text, never as markup", () => {
        const item = renderAppTextListItem({ ...single, variants: [{ values: { nb: "<b>fet</b>" }, apps: ["dibk/a-v1"], packageIds: [] }] });
        expect(item.querySelector("summary .resource-values-list b")).toBeNull();
        expect(texts(item, "summary .resource-values-list dd")).toEqual(["<b>fet</b>"]);
    });
});

describe("renderAppTextList", () => {
    it("says how many of all the ids match, then lists them", () => {
        const list = renderAppTextList([single], 2);
        expect(list.id).toBe("app-text-list");
        expect(list.querySelector(".list-summary")!.textContent).toBe("1 of 2 text ids match the chosen filters.");
        expect(list.querySelectorAll(".app-text-list-item")).toHaveLength(1);
    });
});

describe("renderAppTextFilters", () => {
    beforeEach(resetFilters);

    function renderPage(entries: AppTextEntry[]) {
        const page = document.createElement("main");
        page.append(...renderAppTextFilters(page, entries));
        page.appendChild(renderAppTextList(entries, entries.length));
        return page;
    }

    function listedIds(page: HTMLElement) {
        return Array.from(page.querySelectorAll("#app-text-list .resource-id")).map((node) => node.firstChild!.textContent);
    }

    function choose(page: HTMLElement, selector: string, value: string) {
        const select = page.querySelector(selector) as HTMLSelectElement;
        select.value = value;
        select.dispatchEvent(new Event("change"));
    }

    it("offers each status, each app once in order, and the value choices", () => {
        const page = renderPage([{ ...single, apps: [{ ...single.apps[0]!, appName: "z-v1" }] }, shared]);
        expect(texts(page, "#app-text-status-filter-select option")).toEqual(["All", "Used", "Unused", "Answered by Altinn", "Missing"]);
        expect(texts(page, "#app-text-application-filter-select option")).toEqual([
            "All applications",
            "dibk/a-v1",
            "dibk/b-v1",
            "dibk/c-v1",
            "dibk/d-v1",
            "dibk/z-v1"
        ]);
        expect(texts(page, "#app-text-value-filter-select option")).toEqual([
            "Any value",
            "Same value in several apps",
            "Values differ between apps",
            "Same text in the package"
        ]);
    });

    it("draws the list again on every choice, keeping the choice on globalThis", () => {
        const page = renderPage([shared, single]);
        choose(page, "#app-text-status-filter-select", "missing");
        expect(globalThis.appTextsStatusFilter).toBe("missing");
        expect(listedIds(page)).toEqual(["felles.tekst"]);

        choose(page, "#app-text-status-filter-select", "");
        choose(page, "#app-text-application-filter-select", "dibk/a-v1");
        expect(globalThis.appTextsSelectedApp).toBe("dibk/a-v1");
        expect(listedIds(page)).toEqual(["felles.tekst", "egen.tekst"]);

        choose(page, "#app-text-value-filter-select", "shared");
        expect(globalThis.appTextsValueFilter).toBe("shared");
        expect(listedIds(page)).toEqual(["felles.tekst"]);

        choose(page, "#app-text-value-filter-select", "");
        const textInput = page.querySelector("#app-text-text-filter-input") as HTMLInputElement;
        textInput.value = "eiga";
        textInput.dispatchEvent(new Event("input"));
        expect(globalThis.appTextsTextFilter).toBe("eiga");
        expect(listedIds(page)).toEqual(["egen.tekst"]);
        expect(page.querySelectorAll("#app-text-list")).toHaveLength(1);
    });

    it("starts on the stored choices, and falls back to the default for an app no longer offered", () => {
        globalThis.appTextsStatusFilter = "unused";
        globalThis.appTextsSelectedApp = "dibk/gone-v1";
        globalThis.appTextsTextFilter = "felles";
        const page = renderPage([shared, single]);
        expect((page.querySelector("#app-text-status-filter-select") as HTMLSelectElement).value).toBe("unused");
        expect((page.querySelector("#app-text-application-filter-select") as HTMLSelectElement).value).toBe("");
        expect(globalThis.appTextsSelectedApp).toBe("");
        expect((page.querySelector("#app-text-text-filter-input") as HTMLInputElement).value).toBe("felles");
    });
});
