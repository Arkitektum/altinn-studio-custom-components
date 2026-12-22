import { applyLanguage } from "./language.ts";
import { renderSidebar } from "./renderers.ts";

// Unmocked on purpose: the open editor writes to the stored data models by index, through the real sidebar and localStorage.
describe("the data model editor in devTools", () => {
    const { confirm } = globalThis;
    const storedModels = () =>
        JSON.parse(localStorage.getItem("dataModels")!).map(({ dataType, data }: { dataType: string; data: unknown }) => ({ dataType, data }));
    const activeItemIds = () => [...document.querySelectorAll("#sidebar li.active")].map((item) => item.id);
    const openModel = (index: number) =>
        (document.querySelector(`#data-model-list-item-${index} .buttons-container > button`) as HTMLButtonElement).click();
    const removeModel = (index: number) => (document.querySelector(`#data-model-list-item-${index} .remove-button`) as HTMLButtonElement).click();
    const addModel = () => document.getElementById("add-data-model-button")!.click();
    const changeType = (index: number, dataType: string) => {
        const input = document.getElementById(`data-model-type-input-${index}`) as HTMLInputElement;
        input.value = dataType;
        input.onchange!(new Event("change"));
    };
    const edit = (value: unknown) => {
        const input = document.getElementById("code-input") as HTMLTextAreaElement;
        input.value = JSON.stringify(value);
        input.onchange!(new Event("change"));
    };

    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem("code", "[]");
        localStorage.setItem(
            "dataModels",
            JSON.stringify([
                { dataType: "A", data: { a: 1 } },
                { dataType: "B", data: { b: 1 } }
            ])
        );
        document.body.innerHTML = `<aside id="sidebar"></aside><section id="data-input"></section><div id="code-results"></div>`;
        applyLanguage("nb");
        renderSidebar();
        globalThis.confirm = () => true;
    });
    afterEach(() => {
        globalThis.confirm = confirm;
        delete (globalThis as { textResources?: unknown }).textResources;
        delete (globalThis as { defaultTextResources?: unknown }).defaultTextResources;
        delete (globalThis as { selectedLanguage?: unknown }).selectedLanguage;
    });

    it("keeps the open model marked, and saves to it, after a model is added or a type is changed", () => {
        openModel(1);
        addModel();
        expect(activeItemIds()).toEqual(["data-model-list-item-1"]);
        changeType(0, "A2");
        expect(activeItemIds()).toEqual(["data-model-list-item-1"]);
        edit({ b: 2 });
        expect(storedModels()).toEqual([
            { dataType: "A2", data: { a: 1 } },
            { dataType: "B", data: { b: 2 } },
            { dataType: "", data: "" }
        ]);
    });

    it("goes to the layout code when a model is removed while one is open, also after another was added", () => {
        openModel(1);
        addModel();
        removeModel(0);
        expect(activeItemIds()).toEqual(["layout-code"]);
        expect(document.getElementById("code-input")!.dataset.editor).toBe("layout");
        edit([]);
        expect(storedModels()).toEqual([
            { dataType: "B", data: { b: 1 } },
            { dataType: "", data: "" }
        ]);
    });

    it("marks nothing when no editor is open", () => {
        openModel(1);
        document.getElementById("data-input")!.innerHTML = "";
        renderSidebar();
        expect(activeItemIds()).toEqual([]);
    });
});
