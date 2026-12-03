import { flattenTextSources } from "./displayLayoutHelpers.ts";
import { getMissingResourceBindingsWithUsage } from "./index.ts";

import type { ApiValue, DisplayLayoutEntry } from "../types.ts";

/** One layout of one app holding the given components, as flattenAppLayouts and flattenFormLayouts answer it. */
const layout = (appName: string, ...components: ApiValue[]) => ({
    appOwner: "o",
    appName,
    layoutName: "form/skjema",
    layout: { data: { layout: components } }
});
const group = (title: string) => ({ id: `group-${title}`, type: "Group", textResourceBindings: { title } });
const custom = (title: string) => ({ id: `custom-${title}`, type: "Custom", tagName: "custom-header-text", resourceBindings: { title } });
const appTexts = (appName: string, ...ids: string[]) => ({
    appOwner: "o",
    appName,
    resourceValues: ids.map((id) => ({ id, values: { nb: "Lokal" } }))
});
const reported = (entries: ApiValue[]) => entries.map((entry) => `${entry.resource.id} in ${entry.usage[0].appName}`);

describe("getMissingResourceBindingsWithUsage with Altinn's own components", () => {
    const layouts = [
        layout("a", group("resource.altinn.local"), group("resource.altinn.nowhere"), group("resource.in.package"), group("Signer")),
        layout("b", custom("resource.custom.local"), custom("resource.custom.nowhere"))
    ] as unknown as DisplayLayoutEntry[];
    const appResourceValues = [appTexts("a", "resource.altinn.local"), appTexts("b", "resource.custom.local")];
    const defaultTextResources = [{ id: "resource.in.package", values: { nb: "Pakke" } }];

    it("reports an id only Altinn's own components bind as missing only where the app has no text for it either", () => {
        const result = getMissingResourceBindingsWithUsage(layouts, appResourceValues, defaultTextResources);
        expect(reported(result.missingResourcesUsage)).toEqual(["resource.custom.nowhere in b", "resource.altinn.nowhere in a"]);
    });

    it("reports an app's own text as missing with local value only for an id a custom component binds", () => {
        const result = getMissingResourceBindingsWithUsage(layouts, appResourceValues, defaultTextResources);
        expect(reported(result.missingResourcesWithLocalValueUsage)).toEqual(["resource.custom.local in b"]);
    });

    it("lists the missing ids of both kinds, and neither literal text nor the package's ids", () => {
        const result = getMissingResourceBindingsWithUsage(layouts, appResourceValues, defaultTextResources);
        expect(result.missingResourceBindings).toEqual([
            "resource.custom.local",
            "resource.custom.nowhere",
            "resource.altinn.local",
            "resource.altinn.nowhere"
        ]);
    });

    it("reports a custom id under Altinn's own components as well, with the app's own text as a local value", () => {
        const sharedLayouts = [layout("a", custom("resource.shared")), layout("c", group("resource.shared"))] as unknown as DisplayLayoutEntry[];
        const result = getMissingResourceBindingsWithUsage(sharedLayouts, [appTexts("c", "resource.shared")], defaultTextResources);
        expect(reported(result.missingResourcesUsage)).toEqual(["resource.shared in a"]);
        expect(reported(result.missingResourcesWithLocalValueUsage)).toEqual(["resource.shared in c"]);
    });
});

describe("getMissingResourceBindingsWithUsage with a footer", () => {
    it("reports a footer id no text has, and neither app-frontend's own keys nor URLs", () => {
        const entries = [
            {
                appOwner: "o",
                appName: "a",
                footer: [
                    { type: "Link", title: "general.accessibility", target: "https://www.altinn.no/om-altinn/tilgjengelighet/" },
                    { type: "Text", title: "Footer.title" }
                ]
            },
            { appOwner: "o", appName: "b", footer: [{ type: "Text", title: "Footer.title" }] }
        ];
        const layouts = flattenTextSources(entries as unknown as DisplayLayoutEntry[]) as unknown as DisplayLayoutEntry[];
        const result = getMissingResourceBindingsWithUsage(layouts, [appTexts("b", "Footer.title")], []);
        expect(reported(result.missingResourcesUsage)).toEqual(["Footer.title in a"]);
        expect(result.missingResourcesWithLocalValueUsage).toEqual([]);
    });
});
