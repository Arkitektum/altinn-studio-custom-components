import { applyApiData } from "./index.ts";

import type { ApiValue } from "../types.ts";

/**
 * applyApiData runs against the real helpers here. index.test.ts mocks the validators for its whole file, which would hide exactly what this function is for: working the usage out again from the data it is given.
 */
function apiDataWithComponent(appName: string, tagName: string) {
    return {
        displayLayouts: [
            {
                appOwner: "dibk",
                appName,
                dataType: "DT",
                displayLayouts: [{ name: "DisplayLayout", path: "p", layout: { data: { layout: [{ id: "c1", tagName, type: "Custom" }] } } }]
            }
        ],
        packageVersions: [],
        latestPackageVersions: {},
        multilingualAppResourceValues: [{ appOwner: "dibk", appName, resourceValues: [{ id: "appName", values: { nb: "Appen" } }] }],
        exampleData: [],
        applicationMetadata: [],
        subformDataModels: [
            {
                dataType: "SubformDataV1",
                copies: [{ appOwner: "dibk", appName, error: null, rootElement: "Subform", fields: [] }]
            }
        ]
    };
}

function appsUsing(tagName: string) {
    const entry = globalThis.componentUsage.find((component: ApiValue) => component.tagName === tagName);
    return entry.usages.map((usage: ApiValue) => usage.appName);
}

describe("applyApiData", () => {
    it("works the component usage out from the data it is given, every time it is called", () => {
        applyApiData(apiDataWithComponent("first-v1", "custom-field-data"), "2026-10-09T10:00:00.000Z");
        expect(appsUsing("custom-field-data")).toEqual(["first-v1"]);

        // A second call is what a synchronization makes. The usage has to follow the new layouts.
        applyApiData(apiDataWithComponent("second-v1", "custom-field-data"), "2026-10-09T11:00:00.000Z");
        expect(appsUsing("custom-field-data")).toEqual(["second-v1"]);
    });

    it("works the data model binding drift out from the data it is given, every time it is called", () => {
        const driftedApps = () =>
            globalThis.dataModelBindingDrift
                .find((component: ApiValue) => component.tagName === "custom-gjennomfoeringsplan")
                .usages.map((usage: ApiValue) => usage.appName);
        applyApiData(apiDataWithComponent("first-v1", "custom-gjennomfoeringsplan"), "2026-10-09T10:00:00.000Z");
        expect(driftedApps()).toEqual(["first-v1"]);

        applyApiData(apiDataWithComponent("second-v1", "custom-gjennomfoeringsplan"), "2026-10-09T11:00:00.000Z");
        expect(driftedApps()).toEqual(["second-v1"]);
    });

    it("works the subform data model variants out from the data it is given, every time it is called", () => {
        const variantApps = () =>
            globalThis.subformDataModelDrift!.map((entry) => entry.variants.map((variant) => variant.apps.map((app) => app.appName)));
        applyApiData(apiDataWithComponent("first-v1", "custom-field-data"), "2026-10-09T10:00:00.000Z");
        expect(variantApps()).toEqual([[["first-v1"]]]);

        applyApiData(apiDataWithComponent("second-v1", "custom-field-data"), "2026-10-09T11:00:00.000Z");
        expect(variantApps()).toEqual([[["second-v1"]]]);
    });

    it("works out the text resource usage and the app text resources in the default language", () => {
        applyApiData(apiDataWithComponent("first-v1", "custom-field-data"), "2026-10-09T10:00:00.000Z");

        expect(Array.isArray(globalThis.allTextResourceUsage)).toBe(true);
        expect(globalThis.allTextResourceUsage.length > 0).toBe(true);
        expect(globalThis.appResourceValues).toEqual([
            { appOwner: "dibk", appName: "first-v1", resources: { language: "nb", resources: [{ id: "appName", value: "Appen" }] } }
        ]);
    });

    it("reads the form pages for the text resources", () => {
        const apiData = apiDataWithComponent("first-v1", "custom-field-data");
        const formLayouts = [
            {
                name: "oversendelsesbrev",
                path: "App/ui/form/layouts/oversendelsesbrev.json",
                layoutSet: "form",
                layout: {
                    data: {
                        layout: [
                            { id: "g1", type: "Group", textResourceBindings: { title: "resource.fakturamottaker.title" } },
                            { id: "g2", type: "Group", textResourceBindings: { title: "resource.not.in.the.package" } }
                        ]
                    }
                }
            }
        ];
        applyApiData({ ...apiData, displayLayouts: apiData.displayLayouts.map((entry) => ({ ...entry, formLayouts })) }, "2026-10-09T10:00:00.000Z");

        const entryFor = (id: string) => globalThis.allTextResourceUsage.find((entry: ApiValue) => entry.resource.id === id);
        expect(entryFor("resource.fakturamottaker.title").usage[0].layouts[0].layoutName).toBe("form/oversendelsesbrev");
        expect(entryFor("resource.not.in.the.package").presence).toBe("missing");
    });

    it("reads the option lists and the footer for the text resources", () => {
        const apiData = apiDataWithComponent("first-v1", "custom-field-data");
        const optionLists = [{ id: "roller", path: "App/options/roller.json", options: [{ value: "1", label: "resource.fakturamottaker.title" }] }];
        const footer = [{ type: "Text", title: "footer.not.in.the.package" }];
        applyApiData(
            { ...apiData, displayLayouts: apiData.displayLayouts.map((entry) => ({ ...entry, optionLists, footer })) },
            "2026-10-09T10:00:00.000Z"
        );

        const entryFor = (id: string) => globalThis.allTextResourceUsage.find((entry: ApiValue) => entry.resource.id === id);
        expect(entryFor("resource.fakturamottaker.title").usage[0].layouts[0].layoutName).toBe("options/roller");
        expect(entryFor("footer.not.in.the.package").usage[0].layouts[0].layoutName).toBe("footer");
        expect(entryFor("footer.not.in.the.package").presence).toBe("missing");
    });

    it("puts the fetched data and when it was fetched on globalThis", () => {
        const apiData = apiDataWithComponent("first-v1", "custom-field-data");
        applyApiData(apiData, "2026-10-09T10:00:00.000Z");

        expect(globalThis.displayLayouts).toBe(apiData.displayLayouts);
        expect(globalThis.exampleData).toBe(apiData.exampleData);
        expect(globalThis.lastUpdated).toBe("2026-10-09T10:00:00.000Z");
    });

    it("leaves localStorage alone, since the data is stored in IndexedDB now", () => {
        localStorage.clear();
        applyApiData(apiDataWithComponent("first-v1", "custom-field-data"), "2026-10-09T10:00:00.000Z");

        expect(localStorage.length).toBe(0);
    });

    it("lists the texts an app has on its own in the resource usage list", () => {
        const apiData = apiDataWithComponent("first-v1", "custom-field-data");
        apiData.multilingualAppResourceValues[0]!.resourceValues.push({ id: "planforslag.egen.tekst", values: { nb: "Egen" } });
        applyApiData(apiData, "2026-12-04T10:00:00.000Z");
        const local = globalThis.allTextResourceUsage.filter((entry: ApiValue) => entry.presence === "local");
        expect(local.map((entry: ApiValue) => entry.resource.id)).toEqual(["appName", "planforslag.egen.tekst"]);
    });

    it("lists another app's copy of an id one app's copy is listed with as a missing id's local value", () => {
        const binding = { id: "c1", type: "Custom", tagName: "custom-field-data", resourceBindings: { title: "resource.custom.missing" } };
        const apiData = apiDataWithComponent("first-v1", "custom-field-data");
        apiData.displayLayouts[0]!.displayLayouts[0]!.layout.data.layout = [binding];
        apiData.displayLayouts.push({ ...apiData.displayLayouts[0]!, appName: "second-v1", displayLayouts: [] });
        const copy = { id: "resource.custom.missing", values: { nb: "Egen" } };
        apiData.multilingualAppResourceValues = [
            { appOwner: "dibk", appName: "first-v1", resourceValues: [copy] },
            { appOwner: "dibk", appName: "second-v1", resourceValues: [copy] }
        ];
        applyApiData(apiData, "2026-12-09T10:00:00.000Z");
        const rows = globalThis.allTextResourceUsage
            .filter((entry: ApiValue) => entry.resource.id === "resource.custom.missing")
            .map((entry: ApiValue) => [entry.presence, entry.usage.map((usage: ApiValue) => `${usage.appName}${usage.unused ? " unused" : ""}`)]);
        expect(rows).toEqual([
            ["localValue", ["first-v1"]],
            ["local", ["second-v1 unused"]]
        ]);
    });
});
