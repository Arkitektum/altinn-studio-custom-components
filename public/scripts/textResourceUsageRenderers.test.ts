import {
    filterTextResourcesBySelectedFilters,
    renderDefaultTextResourceListItem,
    renderDefaultTextResourcesList,
    renderSelectApplicationFilterForTextResourcesList,
    renderSelectFormFilterForTextResourcesList,
    renderTextInputFilterForTextResourcesList,
    renderUsageFilterForTextResourcesList
} from "./textResourceUsageRenderers.ts";

import type { ApiValue } from "./types.ts";

/** Opens a row the way the browser does, which tells it so with a toggle event. */
function openRow(row: HTMLDetailsElement) {
    row.open = true;
    row.dispatchEvent(new Event("toggle"));
}

/** Renders a text resource's row and opens it, so what it holds is there to read. */
function renderOpenRow(textResource: ApiValue, allTextResources: ApiValue) {
    const row = renderDefaultTextResourceListItem(textResource, allTextResources);
    openRow(row);
    return row;
}

describe("renderDefaultTextResourceListItem", () => {
    it("renders a resource with usage and values", () => {
        const textResource = {
            usage: [
                {
                    appOwner: "owner",
                    appName: "app",
                    layouts: [
                        {
                            layoutName: "DisplayLayout",
                            componentsUsingResource: [
                                { id: "comp1", tagName: "Input" },
                                { id: "comp2", tagName: "Label" }
                            ]
                        }
                    ]
                }
            ],
            resource: {
                id: "greeting",
                values: { nb: "Hei", en: "Hello" }
            },
            presence: ""
        };
        const allTextResources = [textResource];
        const el = renderOpenRow(textResource, allTextResources);
        expect(el).toBeInstanceOf(HTMLElement);
        expect(el.querySelector(".resource-id")!.textContent!).toContain("greeting");
        expect(el.querySelector(".resource-values-list")).not.toBeNull();
        expect(el.querySelector(".app-usage")!.textContent!).toContain("Apps: 1");
        expect(el.querySelector(".component-usage")!.textContent!).toContain("Components: 2");
    });

    it("names Altinn's own components by their type, and shows layout names and component JSON as text", () => {
        const textResource = {
            usage: [
                {
                    appOwner: "owner",
                    appName: "app",
                    layouts: [
                        {
                            layoutName: "form/<b>skjema</b>",
                            componentsUsingResource: [{ id: "g1", type: "Group", textResourceBindings: { title: "<img src=x>" } }]
                        }
                    ]
                }
            ],
            resource: { id: "greeting", values: { nb: "Hei" } },
            presence: ""
        };
        const el = renderOpenRow(textResource, [textResource]);
        expect(el.querySelector(".component-summary-title")!.textContent).toBe("g1 (Group)");
        expect(el.querySelector(".layout-usage-summary-title")!.textContent).toBe("form/<b>skjema</b>");
        expect(el.querySelector("b")).toBeNull();
        expect(el.querySelector("img")).toBeNull();
    });

    it("renders unused indicator if no usage", () => {
        const textResource = {
            usage: [],
            resource: { id: "unused", values: { nb: "Ubrukt" } },
            presence: ""
        };
        const allTextResources = [textResource];
        const el = renderOpenRow(textResource, allTextResources);
        expect(el.querySelector(".indicator-unused")).not.toBeNull();
        expect(el.textContent).toContain("Unused");
        expect(el.querySelector(".indicator-used-by-package")).toBeNull();
    });

    it("marks a resource the package shows itself as used by the package rather than unused", () => {
        const textResource = {
            usage: [],
            resource: { id: "resource.componentRenderError", values: { nb: "Feil" }, usedByPackage: true },
            presence: ""
        };
        const el = renderOpenRow(textResource, [textResource]);
        expect(el.querySelector(".resource-id .indicator-used-by-package")!.textContent).toBe("Used by the package");
        expect(el.querySelector(".indicator-used-by-package")!.getAttribute("title")).toContain("not through a component");
        expect(el.querySelector(".indicator-unused")).toBeNull();

        // An app layout naming it as well makes it plain used, with no badge.
        const alsoInLayout = { ...textResource, usage: [{ appOwner: "owner", appName: "app1", layouts: [] }] };
        const layoutEl = renderOpenRow(alsoInLayout, [alsoInLayout]);
        expect(layoutEl.querySelector(".indicator-used-by-package")).toBeNull();
        expect(layoutEl.querySelector(".indicator-unused")).toBeNull();
    });

    it("marks a resource every app overrides, and each app that overrides it", () => {
        const appUsage = (appName: string, overridden?: boolean) => ({
            appOwner: "owner",
            appName,
            ...(overridden ? { overridden } : {}),
            layouts: [{ layoutName: "DisplayLayout", componentsUsingResource: [{ id: "comp1", tagName: "custom-field" }] }]
        });
        const overridden = {
            usage: [appUsage("app1", true), appUsage("app2", true)],
            resource: { id: "overridden", values: { nb: "Overstyrt" } },
            overriddenEverywhere: true
        };
        const el = renderOpenRow(overridden, [overridden]);
        expect(el.querySelector(".resource-id .indicator-overridden")!.textContent).toBe("Overridden");
        expect(el.querySelectorAll(".app-usage-summary-title .indicator-overridden")).toHaveLength(2);

        const partly = { ...overridden, usage: [appUsage("app1", true), appUsage("app2")], overriddenEverywhere: false };
        const partlyEl = renderOpenRow(partly, [partly]);
        expect(partlyEl.querySelector(".resource-id .indicator-overridden")).toBeNull();
        expect(partlyEl.querySelectorAll(".app-usage-summary-title .indicator-overridden")).toHaveLength(1);
    });

    it("marks a resource an app has a copy of with the same value, and each such app", () => {
        const appUsage = (appName: string, sameValue?: boolean) => ({
            appOwner: "owner",
            appName,
            overridden: true,
            ...(sameValue ? { sameValue } : {}),
            layouts: [{ layoutName: "DisplayLayout", componentsUsingResource: [{ id: "comp1", tagName: "custom-field" }] }]
        });
        const repeated = {
            usage: [appUsage("app1", true), appUsage("app2")],
            resource: { id: "repeated", values: { nb: "Gjentatt" } },
            overriddenWithSameValue: true
        };
        const el = renderOpenRow(repeated, [repeated]);
        expect(el.querySelector(".resource-id .indicator-same-value")!.textContent).toBe("Same value");
        expect(el.querySelectorAll(".app-usage-summary-title .indicator-same-value")).toHaveLength(1);

        const own = { ...repeated, usage: [appUsage("app1"), appUsage("app2")], overriddenWithSameValue: false };
        const ownEl = renderOpenRow(own, [own]);
        expect(ownEl.querySelector(".indicator-same-value")).toBeNull();
    });

    it("renders presence indicator if present", () => {
        const textResource = {
            usage: [],
            resource: { id: "missing", values: { nb: "Mangler" } },
            presence: "missing"
        };
        const allTextResources = [textResource];
        const el = renderOpenRow(textResource, allTextResources);
        expect(el.querySelector(".indicator-missing")).not.toBeNull();
        expect(el.textContent).toContain("Missing");
    });
});

describe("what a text resource's row holds", () => {
    const textResource = {
        usage: [{ appOwner: "o", appName: "a", layouts: [{ layoutName: "p", componentsUsingResource: [{ id: "c", tagName: "custom-field" }] }] }],
        resource: { id: "greeting", values: { nb: "Hei" } }
    };

    it("is added when the row is opened, and not before", () => {
        const row = renderDefaultTextResourceListItem(textResource, [textResource]);
        expect(row.children).toHaveLength(1);
        expect(row.querySelector(".component-usage")!.textContent).toContain("Components: 1");
        openRow(row);
        expect(row.querySelector(".usage-details .app-usage-summary-title")!.textContent).toBe("o/a");
    });

    it("is added only once, however often the row is opened and closed", () => {
        const row = renderDefaultTextResourceListItem(textResource, [textResource]);
        row.dispatchEvent(new Event("toggle"));
        expect(row.querySelector(".usage-details")).toBeNull();
        openRow(row);
        const details = row.querySelector(".usage-details");
        row.open = false;
        row.dispatchEvent(new Event("toggle"));
        openRow(row);
        expect([...row.querySelectorAll(".usage-details")]).toEqual([details]);
    });
});

describe("renderDefaultTextResourcesList", () => {
    it("renders a list of resources", () => {
        const resources = [
            {
                usage: [],
                resource: { id: "id1", values: { nb: "Hei" } },
                presence: ""
            },
            {
                usage: [],
                resource: { id: "id2", values: { nb: "Ha det" } },
                presence: ""
            }
        ];
        const el = renderDefaultTextResourcesList(resources, resources);
        expect(el).toBeInstanceOf(HTMLElement);
        expect(el.querySelectorAll(".default-text-resource-list-item").length).toBe(2);
    });

    it("makes a duplicate count above zero stand out, and steps back the zeros", () => {
        const resources = [
            { usage: [], resource: { id: "id1", values: { nb: "Hei" } }, presence: "" },
            { usage: [], resource: { id: "id2", values: { nb: "Hei" } }, presence: "" },
            { usage: [], resource: { id: "id3", values: { nb: "Takk" } }, presence: "" }
        ];
        const el = renderDefaultTextResourcesList(resources, resources);
        const duplicateCounts = Array.from(el.querySelectorAll(".duplicate-usage"));
        expect(duplicateCounts.map((count) => count.textContent)).toEqual(["Duplicates: 1", "Duplicates: 1", "Duplicates: 0"]);
        expect(duplicateCounts.map((count) => count.classList.contains("usage-attention"))).toEqual([true, true, false]);
        expect(duplicateCounts.map((count) => count.classList.contains("usage-zero"))).toEqual([false, false, true]);
        expect(el.querySelector(".app-usage")!.classList.contains("usage-attention")).toBe(false);
    });

    it("says how many of all the text resources passed the filters, above the list", () => {
        const resources = [
            { usage: [], resource: { id: "id1", values: { nb: "Hei" } }, presence: "" },
            { usage: [], resource: { id: "id2", values: { nb: "Ha det" } }, presence: "" },
            { usage: [], resource: { id: "id3", values: { nb: "Takk" } }, presence: "" }
        ];
        const el = renderDefaultTextResourcesList(resources.slice(0, 1), resources);
        expect(el.firstElementChild!.classList.contains("list-summary")).toBe(true);
        expect(el.firstElementChild!.textContent).toBe("1 of 3 text resources match the chosen filters.");
    });
});

describe("renderUsageFilterForTextResourcesList", () => {
    it("renders a filter form", () => {
        const el = renderUsageFilterForTextResourcesList(document.createElement("div"), []);
        expect(el).toBeInstanceOf(HTMLElement);
        expect(el.querySelector("select")).not.toBeNull();
        expect(el.querySelector('option[value="all"]')).not.toBeNull();
    });

    it("offers the resources every app overrides, and lists only those when chosen", () => {
        globalThis.selectedFilter = "all";
        const textResources = [
            {
                resource: { id: "overridden", values: { nb: "Overstyrt" } },
                usage: [{ appOwner: "o", appName: "a", overridden: true }],
                overriddenEverywhere: true
            },
            { resource: { id: "shown", values: { nb: "Vist" } }, usage: [{ appOwner: "o", appName: "a" }], overriddenEverywhere: false }
        ];
        const container = document.createElement("div");
        const select = renderUsageFilterForTextResourcesList(container, textResources).querySelector("select")!;
        expect(select.querySelector('option[value="overridden"]')!.textContent).toBe("Overridden everywhere");

        select.value = "overridden";
        select.dispatchEvent(new Event("change"));
        const ids = Array.from(container.querySelectorAll("#default-text-resources-list .resource-id")).map((el) => el.firstChild!.textContent);
        expect(ids).toEqual(["overridden"]);
    });

    it("offers the resources an app overrides with the same value, and lists only those when chosen", () => {
        globalThis.selectedFilter = "all";
        const textResources = [
            {
                resource: { id: "repeated", values: { nb: "Gjentatt" } },
                usage: [{ appOwner: "o", appName: "a", sameValue: true }],
                overriddenWithSameValue: true
            },
            { resource: { id: "own", values: { nb: "Egen" } }, usage: [{ appOwner: "o", appName: "a" }], overriddenWithSameValue: false }
        ];
        const container = document.createElement("div");
        const select = renderUsageFilterForTextResourcesList(container, textResources).querySelector("select")!;
        expect(select.querySelector('option[value="overridden-with-same-value"]')!.textContent).toBe("Overridden with same value");

        select.value = "overridden-with-same-value";
        select.dispatchEvent(new Event("change"));
        const ids = Array.from(container.querySelectorAll("#default-text-resources-list .resource-id")).map((el) => el.firstChild!.textContent);
        expect(ids).toEqual(["repeated"]);
    });
});

describe("renderSelectApplicationFilterForTextResourcesList", () => {
    it("renders application select", () => {
        const applications = [
            { appOwner: "owner1", appName: "app1" },
            { appOwner: "owner2", appName: "app2" }
        ];
        const el = renderSelectApplicationFilterForTextResourcesList(document.createElement("div"), [], applications);
        expect(el).toBeInstanceOf(HTMLElement);
        expect(el.querySelector("select")).not.toBeNull();
        expect(el.querySelectorAll("option").length).toBe(3); // includes default
    });
});

describe("renderSelectFormFilterForTextResourcesList", () => {
    const applications = [
        { appOwner: "o", appName: "a", subForms: [{ appName: "sub-v1" }, { appName: "other-v1" }] },
        { appOwner: "o", appName: "b", subForms: [{ appName: "sub-v1" }] },
        { appOwner: "o", appName: "c" }
    ];
    const usage = (appName: string, subformAppName?: string) => ({
        appOwner: "o",
        appName,
        layouts: [{ layoutName: subformAppName || "DisplayLayout", ...(subformAppName ? { subformAppName } : {}), componentsUsingResource: [] }]
    });
    const textResources = [
        { resource: { id: "main-a" }, usage: [usage("a")] },
        { resource: { id: "sub-a" }, usage: [usage("a", "sub-v1")] },
        { resource: { id: "sub-b" }, usage: [usage("b", "sub-v1")] }
    ];

    function renderFilters() {
        globalThis.textFilter = "";
        globalThis.matchBy = "id";
        globalThis.selectedFilter = "default";
        globalThis.selectedAppOwner = "";
        globalThis.selectedAppName = "";
        globalThis.selectedForm = "";
        const container = document.createElement("div");
        const applicationFilter = renderSelectApplicationFilterForTextResourcesList(container, textResources, applications);
        const formFilter = renderSelectFormFilterForTextResourcesList(container, textResources, applications);
        container.appendChild(applicationFilter);
        container.appendChild(formFilter);
        return { container, applicationSelect: applicationFilter.querySelector("select")!, formSelect: formFilter.querySelector("select")! };
    }

    function choose(select: HTMLSelectElement, value: string) {
        select.value = value;
        select.dispatchEvent(new Event("change"));
    }

    function renderedIds(container: HTMLElement) {
        return Array.from(container.querySelectorAll("#default-text-resources-list .resource-id")).map((node) => node.textContent);
    }

    it("filters to the resources used in the main form", () => {
        const { container, formSelect } = renderFilters();
        expect(Array.from(formSelect.options).map((option) => option.value)).toEqual(["", ":main", "other-v1", "sub-v1"]);
        choose(formSelect, ":main");
        expect(renderedIds(container)).toEqual(["main-a"]);
    });

    it("narrows the forms on offer to the selected app's, and filters on both", () => {
        const { container, applicationSelect, formSelect } = renderFilters();
        choose(formSelect, "sub-v1");
        expect(renderedIds(container)).toEqual(["sub-a", "sub-b"]);
        choose(applicationSelect, "o/b");
        expect(Array.from(formSelect.options).map((option) => option.value)).toEqual(["", ":main", "sub-v1"]);
        expect(renderedIds(container)).toEqual(["sub-b"]);
        expect(container.querySelector("#default-text-resources-list .list-summary")!.textContent).toBe(
            "1 of 3 text resources match the chosen filters."
        );
    });

    it("falls back to every form when the selected app does not carry the chosen subform", () => {
        const { applicationSelect, formSelect } = renderFilters();
        choose(formSelect, "other-v1");
        choose(applicationSelect, "o/b");
        expect(formSelect.value).toBe("");
        expect(globalThis.selectedForm).toBe("");
    });
});

describe("renderTextInputFilterForTextResourcesList", () => {
    it("renders text input and select", () => {
        const el = renderTextInputFilterForTextResourcesList(document.createElement("div"), []);
        expect(el).toBeInstanceOf(HTMLElement);
        expect(el.querySelector('input[type="text"]')).not.toBeNull();
        expect(el.querySelector("select")).not.toBeNull();
    });
});

describe("starting from the filter choices made before", () => {
    const applications = [
        { appOwner: "o", appName: "a", subForms: [{ appName: "sub-v1" }] },
        { appOwner: "o", appName: "b" }
    ];
    const usage = (appName: string, subformAppName?: string) => ({
        appOwner: "o",
        appName,
        layouts: [{ layoutName: subformAppName || "DisplayLayout", ...(subformAppName ? { subformAppName } : {}), componentsUsingResource: [] }]
    });
    const textResources = [
        { resource: { id: "greeting.main", values: { nb: "Hei" } }, usage: [usage("a")] },
        { resource: { id: "greeting.sub", values: { nb: "Hallo" } }, usage: [usage("a", "sub-v1")] },
        { resource: { id: "other.b", values: { nb: "Annet" } }, usage: [usage("b")] },
        { resource: { id: "unused.one", values: { nb: "Ubrukt" } }, usage: [] }
    ];

    function store(choices: Record<string, string>) {
        Object.assign(
            globalThis,
            { textFilter: "", matchBy: "id", selectedFilter: "all", selectedAppOwner: "", selectedAppName: "", selectedForm: "" },
            choices
        );
    }

    it("starts every control on the stored choice", () => {
        store({
            selectedFilter: "unused",
            selectedAppOwner: "o",
            selectedAppName: "a",
            selectedForm: "sub-v1",
            textFilter: "greet",
            matchBy: "value"
        });
        const container = document.createElement("div");

        const usageSelect = renderUsageFilterForTextResourcesList(container, textResources).querySelector("select")!;
        const appSelect = renderSelectApplicationFilterForTextResourcesList(container, textResources, applications).querySelector("select")!;
        const formSelect = renderSelectFormFilterForTextResourcesList(container, textResources, applications).querySelector("select")!;
        const textControls = renderTextInputFilterForTextResourcesList(container, textResources);

        expect(usageSelect.value).toBe("unused");
        expect(appSelect.value).toBe("o/a");
        expect(formSelect.value).toBe("sub-v1");
        expect(textControls.querySelector("input")!.value).toBe("greet");
        expect(textControls.querySelector("select")!.value).toBe("value");
    });

    it("falls back, and stores the fallback, when an app or form chosen before is no longer offered", () => {
        store({ selectedAppOwner: "o", selectedAppName: "gone", selectedForm: "sub-v1" });
        const container = document.createElement("div");

        const appSelect = renderSelectApplicationFilterForTextResourcesList(container, textResources, applications).querySelector("select")!;
        expect(appSelect.value).toBe("");
        expect(globalThis.selectedAppName).toBe("");

        store({ selectedAppOwner: "o", selectedAppName: "b", selectedForm: "sub-v1" });
        const formSelect = renderSelectFormFilterForTextResourcesList(container, textResources, applications).querySelector("select")!;
        expect(formSelect.value).toBe("");
        expect(globalThis.selectedForm).toBe("");
    });

    it("finds a resource's duplicates in the whole list when a text filter hides them", () => {
        const twins = [
            { resource: { id: "resource.a", values: { nb: "Felles" } }, usage: [] },
            { resource: { id: "resource.b", values: { nb: "Felles" } }, usage: [] }
        ];
        store({ selectedFilter: "with-duplicates", textFilter: "resource.a", matchBy: "id" });
        expect(filterTextResourcesBySelectedFilters(twins).map((entry: ApiValue) => entry.resource.id)).toEqual(["resource.a"]);
    });

    it("reads only the chosen app's own copy for the overridden filters", () => {
        // Every app using it overrides it, but only a-v1's copy repeats the package's text.
        const both = {
            resource: { id: "resource.both", values: { nb: "Felles" } },
            usage: [
                { appOwner: "o", appName: "a", layouts: [], overridden: true, sameValue: true },
                { appOwner: "o", appName: "b", layouts: [], overridden: true }
            ],
            overriddenEverywhere: true,
            overriddenWithSameValue: true
        };
        // Only b-v1 overrides it, so it is not overridden everywhere.
        const onlyB = {
            resource: { id: "resource.only.b", values: { nb: "Annen" } },
            usage: [
                { appOwner: "o", appName: "a", layouts: [] },
                { appOwner: "o", appName: "b", layouts: [], overridden: true }
            ],
            overriddenEverywhere: false,
            overriddenWithSameValue: false
        };
        const ids = () => filterTextResourcesBySelectedFilters([both, onlyB]).map((entry: ApiValue) => entry.resource.id);
        store({ selectedFilter: "overridden-with-same-value", selectedAppOwner: "o", selectedAppName: "b" });
        expect(ids()).toEqual([]);
        store({ selectedFilter: "overridden-with-same-value", selectedAppOwner: "o", selectedAppName: "a" });
        expect(ids()).toEqual(["resource.both"]);
        store({ selectedFilter: "overridden", selectedAppOwner: "o", selectedAppName: "b" });
        expect(ids()).toEqual(["resource.both", "resource.only.b"]);
        store({ selectedFilter: "overridden", selectedAppOwner: "o", selectedAppName: "a" });
        expect(ids()).toEqual(["resource.both"]);
        store({ selectedFilter: "overridden" });
        expect(ids()).toEqual(["resource.both"]);
    });

    it("filters by every stored choice", () => {
        store({ selectedAppOwner: "o", selectedAppName: "a", selectedForm: "sub-v1" });
        expect(filterTextResourcesBySelectedFilters(textResources).map((entry: ApiValue) => entry.resource.id)).toEqual(["greeting.sub"]);

        store({ textFilter: "Hei", matchBy: "value" });
        expect(filterTextResourcesBySelectedFilters(textResources).map((entry: ApiValue) => entry.resource.id)).toEqual(["greeting.main"]);

        store({ selectedFilter: "unused" });
        expect(filterTextResourcesBySelectedFilters(textResources).map((entry: ApiValue) => entry.resource.id)).toEqual(["unused.one"]);
    });
});

describe("a text an app has on its own", () => {
    const shared = { resource: { id: "resource.pakke.saksaar", values: { nb: "Saksår" } }, usage: [] };
    const local = {
        resource: { id: "planforslag.saksaar", values: { nb: "Saksår" } },
        usage: [
            { appOwner: "dibk", appName: "a-v1", layouts: [{ layoutName: "skjema", componentsUsingResource: [{ id: "i1", type: "Input" }] }] },
            { appOwner: "dibk", appName: "b-v1", layouts: [], unused: true },
            { appOwner: "dibk", appName: "c-v1", layouts: [], answeredByAltinn: true }
        ],
        presence: "local"
    };

    it("is marked local only, with the shared resources it could be replaced with", () => {
        const el = renderOpenRow(local, [shared, local]);
        expect(el.querySelector(".resource-id .indicator-local")!.textContent).toBe("Local only");
        expect(el.querySelector(".duplicate-usage .usage-count")!.textContent).toBe("1");
        expect(el.querySelector(".duplicate-resources-container h4")!.textContent).toBe("Shared resources with the same value");
        expect(Array.from(el.querySelectorAll(".duplicate-resource-item")).map((item) => item.textContent)).toEqual(["resource.pakke.saksaar"]);
    });

    it("marks each app that does not name the id", () => {
        const el = renderOpenRow(local, [local]);
        const markers = Array.from(el.querySelectorAll(".app-usage-details-list > details")).map((app) =>
            Array.from(app.querySelectorAll(":scope > summary .indicator")).map((indicator) => indicator.textContent)
        );
        expect(markers).toEqual([[], ["Unused"], ["Answered by Altinn"]]);
    });

    it("tells on its row how many of the apps leave their copy unused", () => {
        const rowMarker = (entry: ApiValue) => renderOpenRow(entry, [entry]).querySelector(".resource-id .indicator-unused")?.textContent;
        expect(rowMarker(local)).toBe("Unused in 1 of 3 apps");
        expect(rowMarker({ ...local, usage: [local.usage[1]] })).toBe("Unused");
        expect(rowMarker({ ...local, usage: [local.usage[0], local.usage[2]] })).toBeUndefined();
    });

    it("is unused for the chosen app only when that app's own copy is", () => {
        const store = (choices: Record<string, string>) => Object.assign(globalThis, { textFilter: "", matchBy: "id", selectedForm: "", ...choices });
        const ids = () => filterTextResourcesBySelectedFilters([local]).map((entry: ApiValue) => entry.resource.id);
        store({ selectedFilter: "unused", selectedAppOwner: "dibk", selectedAppName: "b-v1" });
        expect(ids()).toEqual(["planforslag.saksaar"]);
        store({ selectedFilter: "unused", selectedAppOwner: "dibk", selectedAppName: "a-v1" });
        expect(ids()).toEqual([]);
        store({ selectedFilter: "unused", selectedAppOwner: "dibk", selectedAppName: "c-v1" });
        expect(ids()).toEqual([]);
        store({ selectedFilter: "local", selectedAppOwner: "dibk", selectedAppName: "a-v1" });
        expect(ids()).toEqual(["planforslag.saksaar"]);
        store({ selectedFilter: "", selectedAppOwner: "", selectedAppName: "" });
    });

    it("shows an id, a value, an app name and a duplicate's id as text, never as markup", () => {
        const el = renderOpenRow(
            {
                resource: { id: "<i>id</i>", values: { nb: "<b>fet</b>" } },
                usage: [{ appOwner: "<u>o</u>", appName: "a", layouts: [] }],
                presence: "local"
            },
            [{ resource: { id: "<s>pakke</s>", values: { nb: "<b>fet</b>" } }, usage: [] }]
        );
        expect(el.querySelector("i, b, u, s")).toBeNull();
        expect(el.querySelector(".duplicate-resource-item")!.firstChild!.textContent).toBe("<s>pakke</s>");
        expect(el.querySelector(".resource-value")!.textContent).toBe("<b>fet</b>");
    });

    it("lists only the package's resources as resources with the same value, with no marker", () => {
        const missingWithLocalValue = { resource: { id: "custom.saksaar", values: { nb: "Saksår" } }, usage: [], presence: "localValue" };
        const otherMissing = { resource: { id: "custom.aar", values: { nb: "Saksår" } }, usage: [], presence: "localValue" };
        const el = renderOpenRow(missingWithLocalValue, [shared, missingWithLocalValue, otherMissing, local]);
        const items = Array.from(el.querySelectorAll(".duplicate-resource-item"));
        expect(items.map((item) => item.textContent)).toEqual(["resource.pakke.saksaar"]);
        expect(el.querySelector(".duplicate-resource-item .indicator")).toBeNull();
        expect(el.querySelector(".duplicate-usage .usage-count")!.textContent).toBe("1");
    });

    it("keeps the package's duplicates title for a package resource", () => {
        const twin = { resource: { id: "resource.pakke.aar", values: { nb: "Saksår" } }, usage: [] };
        const el = renderOpenRow(shared, [shared, twin, local]);
        expect(el.querySelector(".duplicate-resources-container h4")!.textContent).toBe("Resources with same value");
    });

    it("can be listed with the usage filter", () => {
        const container = document.createElement("div");
        const filter = renderUsageFilterForTextResourcesList(container, [shared, local]);
        const select = filter.querySelector("select") as HTMLSelectElement;
        select.value = "local-with-shared-duplicate";
        select.dispatchEvent(new Event("change"));
        expect(
            Array.from(container.querySelectorAll("#default-text-resources-list .resource-id")).map((node) => node.firstChild!.textContent)
        ).toEqual(["planforslag.saksaar"]);
        globalThis.selectedFilter = "all";
    });
});
