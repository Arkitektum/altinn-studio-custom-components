import { applyLanguage } from "./language.ts";
import { renderSidebar } from "./renderers.ts";

// Unmocked on purpose: the counts are read from what the sidebar, the editors and the dialog really store.
describe("the text resource counts in the devTools sidebar", () => {
    const { confirm } = globalThis;
    /** The counts as shown: errors, warnings and notes. */
    const counts = () => [...document.querySelectorAll("#text-resource-status-indicators span")].map((span) => Number(span.textContent));
    const click = (selector: string) => (document.querySelector(selector) as HTMLButtonElement).click();
    const storeTexts = (resources: { id: string; value: string }[]) =>
        localStorage.setItem("textResources", JSON.stringify({ language: "nb", resources }));
    const edit = (value: unknown) => {
        const input = document.getElementById("code-input") as HTMLTextAreaElement;
        input.value = JSON.stringify(value);
        input.onchange!(new Event("change"));
    };
    const draw = () => {
        applyLanguage("nb");
        renderSidebar();
    };

    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem("code", "[]");
        localStorage.setItem("dataModels", JSON.stringify([{ dataType: "A", data: {} }]));
        storeTexts([{ id: "app.unused", value: "Ubrukt" }]);
        document.body.innerHTML = `<aside id="sidebar"></aside><section id="data-input"></section><div id="code-results"></div>
            <dialog id="validation-dialog"><button class="close-dialog-button"></button><section class="dialog-content"></section></dialog>`;
        const dialog = document.getElementById("validation-dialog") as HTMLDialogElement;
        dialog.showModal = () => {};
        dialog.close = () => {};
        globalThis.confirm = () => true;
    });
    afterEach(() => {
        globalThis.confirm = confirm;
        delete (globalThis as { textResources?: unknown }).textResources;
        delete (globalThis as { defaultTextResources?: unknown }).defaultTextResources;
        delete (globalThis as { selectedLanguage?: unknown }).selectedLanguage;
    });

    it("stay when a data model is added, renamed or removed", () => {
        draw();
        expect(counts()).toEqual([0, 1, 0]);
        click("#add-data-model-button");
        expect(counts()).toEqual([0, 1, 0]);
        const typeInput = document.getElementById("data-model-type-input-0") as HTMLInputElement;
        typeInput.value = "B";
        typeInput.onchange!(new Event("change"));
        expect(counts()).toEqual([0, 1, 0]);
        click("#data-model-list-item-1 .remove-button");
        expect(counts()).toEqual([0, 1, 0]);
    });

    it("follow the layout code and the text resources as they are edited", () => {
        draw();
        click("#layout-code .buttons-container > button");
        edit([{ id: "a", type: "Custom", tagName: "custom-header-text", resourceBindings: { title: "app.missing" } }]);
        expect(counts()).toEqual([1, 1, 0]);
        click("#text-resources-code .buttons-container > button");
        edit({ language: "nb", resources: [{ id: "app.missing", value: "" }] });
        expect(counts()).toEqual([0, 0, 1]);
    });

    it("count everything again when unused texts are removed, also those that were empty or duplicated", () => {
        storeTexts([
            { id: "app.unused", value: "" },
            { id: "app.unused", value: "" }
        ]);
        draw();
        expect(counts()[0]).toBeGreaterThan(0);
        expect(counts()[2]).toBeGreaterThan(0);
        click(".validate-text-resources-button");
        click(".remove-unused-resources-button");
        expect(counts()).toEqual([0, 0, 0]);
        expect((globalThis.textResources as { resources: unknown[] }).resources).toEqual([]);
    });

    it("count everything again when duplicates are removed", () => {
        storeTexts([
            { id: "app.unused", value: "Ubrukt" },
            { id: "app.unused", value: "" }
        ]);
        draw();
        expect(counts()).toEqual([1, 2, 1]);
        click(".validate-text-resources-button");
        click(".remove-duplicate-resources-button");
        expect(counts()).toEqual([0, 1, 0]);
    });

    it("stay at zero when Order by ID is used with no texts stored", () => {
        localStorage.removeItem("textResources");
        draw();
        click(".validate-text-resources-button");
        click(".order-resources-alphabetically-button");
        expect(JSON.parse(localStorage.getItem("textResources")!)).toEqual({ resources: [] });
        expect(document.getElementById("text-resources-code")!.classList.contains("active")).toBe(true);
        expect(counts()).toEqual([0, 0, 0]);
    });

    it("are drawn after Order by ID also when a text has no id yet, which is put first", () => {
        localStorage.setItem(
            "textResources",
            JSON.stringify({ resources: [{ id: "b", value: "B" }, { value: "Uten id" }, { id: "a", value: "A" }] })
        );
        draw();
        click(".validate-text-resources-button");
        click(".order-resources-alphabetically-button");
        const values = JSON.parse(localStorage.getItem("textResources")!).resources.map(({ value }: { value: string }) => value);
        expect(values).toEqual(["Uten id", "A", "B"]);
    });

    it("leave out texts without an id, and Remove duplicates keeps them", () => {
        localStorage.setItem(
            "textResources",
            JSON.stringify({ resources: [{ value: "En" }, { value: "" }, { id: "app.unused", value: "A" }, { id: "app.unused", value: "B" }] })
        );
        draw();
        expect(counts()).toEqual([1, 2, 0]);
        click(".validate-text-resources-button");
        click(".remove-duplicate-resources-button");
        const values = JSON.parse(localStorage.getItem("textResources")!).resources.map(({ value }: { value: string }) => value);
        expect(values).toEqual(["En", "", "A"]);
        expect(counts()).toEqual([0, 1, 0]);
    });
});
