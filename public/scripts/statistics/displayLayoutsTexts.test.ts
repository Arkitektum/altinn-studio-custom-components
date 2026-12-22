import "../../../src/components/index.ts";
import { openPageFromLocation, redrawOpenPage, renderAdminSidebar } from "./renderers.ts";
import type { RenderTarget } from "./renderHealth.ts";
import { runRenderHealthCheck } from "./renderHealth.ts";
import { runUpgradeScan } from "./upgradeScan.ts";

// Unmocked on purpose: the texts are read off what the real components draw.
describe("the texts a form is drawn with on the display layouts page", () => {
    const originalWarn = console.warn;
    const components = [{ id: "c", type: "Custom", tagName: "custom-header-text", resourceBindings: { title: "app.heading" } }];
    const app = (appName: string) => ({
        appOwner: "dibk",
        appName,
        displayLayouts: [{ name: "DisplayLayout", layout: { data: { layout: components } } }]
    });
    const texts = (appName: string) => ({
        appOwner: "dibk",
        appName,
        resourceValues: [{ id: "app.heading", values: { nb: `${appName} bokmål`, nn: `${appName} nynorsk` } }]
    });
    const target = (appName: string): RenderTarget => ({
        appOwner: "dibk",
        appName,
        formName: "DisplayLayout",
        formType: "layout:DisplayLayout",
        components: components as unknown as RenderTarget["components"],
        dataModels: [],
        dataType: "Byggesoknad",
        fileNames: {},
        fileName: "a.xml"
    });

    const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
    const shownText = () => document.querySelector("#admin-main > .page custom-header-text")!.textContent!.trim();
    const choose = async (selector: string, value: string) => {
        const select = document.querySelector(selector) as HTMLSelectElement;
        select.value = value;
        select.dispatchEvent(new Event("change"));
        await settle();
    };
    const open = async (address: string) => {
        history.replaceState(null, "", `/statistics/display-layouts${address}`);
        await openPageFromLocation();
        await settle();
    };

    beforeEach(() => {
        console.warn = () => {};
        document.body.innerHTML = '<div id="sidebar"></div><main id="admin-main"></main>';
        Object.assign(globalThis, {
            displayLayouts: [app("a-v1"), app("b-v1")],
            exampleData: [],
            applicationMetadata: [],
            altinnStudioForms: [],
            multilingualDefaultTextResources: [],
            multilingualAppResourceValues: [texts("a-v1"), texts("b-v1")],
            appResourceValues: [],
            packageVersions: []
        });
        renderAdminSidebar();
    });
    afterEach(() => {
        console.warn = originalWarn;
        history.replaceState(null, "", "/statistics");
    });

    it("are the chosen app's, in the chosen language, as either changes", async () => {
        await open("?owner=dibk&app=a-v1");
        expect(shownText()).toBe("a-v1 bokmål");
        await choose("#select-language-for-resources", "nn");
        expect(shownText()).toBe("a-v1 nynorsk");
        await choose("#select-display-layout-application", "dibk/b-v1");
        expect(shownText()).toBe("b-v1 nynorsk");
        expect((globalThis.fallbackTextResources as { resources: { value: string }[] }).resources[0]!.value).toBe("b-v1 bokmål");
        await redrawOpenPage();
        expect(shownText()).toBe("b-v1 nynorsk");
    });

    it("are in nb when the page is opened from the sidebar after a form was drawn in another language", async () => {
        await open("?owner=dibk&app=a-v1&lang=nn");
        (
            Array.from(document.querySelectorAll("#sidebar button")).find((button) => button.textContent === "Display layouts") as HTMLButtonElement
        ).click();
        await settle();
        await choose("#select-display-layout-application", "dibk/a-v1");
        expect((document.querySelector("#select-language-for-resources") as HTMLSelectElement).value).toBe("nb");
        expect(shownText()).toBe("a-v1 bokmål");
    });

    it("are the chosen app's after a check has drawn another app, and the forms were fetched first", async () => {
        await open("?owner=dibk&app=a-v1&lang=nn");
        const originalFetch = globalThis.fetch;
        Object.assign(globalThis, { altinnStudioForms: undefined });
        globalThis.fetch = (async () => {
            await runRenderHealthCheck([target("b-v1")]);
            return { ok: true, json: async () => [] };
        }) as unknown as typeof fetch;
        await choose("#select-language-for-resources", "nn");
        globalThis.fetch = originalFetch;
        expect(shownText()).toBe("a-v1 nynorsk");
    });

    it("do not replace those of a check that is running", async () => {
        const seen: unknown[] = [];
        await runUpgradeScan(
            [target("a-v1"), target("a-v1")],
            [{ appOwner: "dibk", appName: "a-v1", packageVersions: { altinnStudioCustomComponents: "17.2.0" } }],
            async () => {
                seen.push((globalThis.textResources as { resources: { value: string }[] }).resources[0]!.value);
                await open("?owner=dibk&app=b-v1&lang=nn");
                return [];
            }
        );
        expect(seen).toEqual(["a-v1 bokmål", "a-v1 bokmål"]);
        expect(shownText()).toBe("b-v1 nynorsk");
    });
});
