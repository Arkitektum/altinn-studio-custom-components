import type { AppFormChoices, StoredChoice } from "./filterControls.ts";

import {
    renderApplicationFilter,
    renderFormFilter,
    renderLabelledSelectFilter,
    renderListSummary,
    renderTextFilter,
    storedChoice
} from "./filterControls.ts";
import { MAIN_FORM_FILTER_VALUE } from "./filters.ts";

/** A choice kept in a plain variable, so a test can see what was written without going through globalThis. */
function memoryChoice(initial?: string): StoredChoice & { value: string | undefined } {
    const choice = {
        value: initial,
        get: () => choice.value,
        set: (value: string) => {
            choice.value = value;
        }
    };
    return choice;
}

function choices(appOwner?: string, appName?: string, form?: string): AppFormChoices & Record<keyof AppFormChoices, { value: string | undefined }> {
    return { appOwner: memoryChoice(appOwner), appName: memoryChoice(appName), form: memoryChoice(form) };
}

const applications = [
    { appOwner: "dibk", appName: "a-v1", subForms: [{ appName: "a-sub" }] },
    { appOwner: "dibk", appName: "b-v1", subForms: [{ appName: "b-sub" }] }
];

function optionValues(select: HTMLSelectElement | null): string[] {
    return Array.from(select?.options ?? []).map((option) => option.value);
}

function change(element: HTMLSelectElement | HTMLInputElement, value: string, type: "change" | "input" = "change") {
    element.value = value;
    element.dispatchEvent(new Event(type));
}

describe("storedChoice", () => {
    afterEach(() => {
        delete (globalThis as Record<string, unknown>).selectedAppName;
    });

    it("reads and writes its name on globalThis", () => {
        const choice = storedChoice("selectedAppName" as keyof typeof globalThis);
        expect(choice.get()).toBeUndefined();
        choice.set("a-v1");
        expect((globalThis as Record<string, unknown>).selectedAppName).toBe("a-v1");
        expect(choice.get()).toBe("a-v1");
    });
});

describe("renderLabelledSelectFilter", () => {
    const options = [
        { value: "", text: "All" },
        { value: "x", text: "X" }
    ];

    it("labels the select and starts on the first option", () => {
        const filter = renderLabelledSelectFilter("Things", "things", options, () => {});
        expect(filter.classList.contains("filter-container")).toBe(true);
        expect(filter.querySelector("label")!.htmlFor).toBe("things");
        expect(filter.querySelector("label")!.textContent).toBe("Things");
        expect(optionValues(filter.querySelector("select"))).toEqual(["", "x"]);
        expect(filter.querySelector("select")!.value).toBe("");
    });

    it("starts on a stored value that is offered, and on the first option when it is not", () => {
        expect(renderLabelledSelectFilter("Things", "things", options, () => {}, "x").querySelector("select")!.value).toBe("x");
        expect(renderLabelledSelectFilter("Things", "things", options, () => {}, "gone").querySelector("select")!.value).toBe("");
    });

    it("hands each new choice to onChange", () => {
        const chosen: string[] = [];
        const filter = renderLabelledSelectFilter("Things", "things", options, (value) => chosen.push(value));
        change(filter.querySelector("select")!, "x");
        expect(chosen).toEqual(["x"]);
    });
});

describe("renderApplicationFilter and renderFormFilter", () => {
    function renderBoth(stored: AppFormChoices, onChange = () => {}) {
        const page = document.createElement("div");
        page.appendChild(renderApplicationFilter(page, { selectId: "app", formSelectId: "form", applications, choices: stored, onChange }));
        page.appendChild(renderFormFilter({ selectId: "form", applications, choices: stored, onChange }));
        return { page, app: page.querySelector("#app") as HTMLSelectElement, form: page.querySelector("#form") as HTMLSelectElement };
    }

    it("offers every app, and every subform while no app is chosen", () => {
        const { app, form } = renderBoth(choices());
        expect(optionValues(app)).toEqual(["", "dibk/a-v1", "dibk/b-v1"]);
        expect(optionValues(form)).toEqual(["", MAIN_FORM_FILTER_VALUE, "a-sub", "b-sub"]);
    });

    it("starts on the app and form chosen before when they are still offered", () => {
        const { app, form } = renderBoth(choices("dibk", "b-v1", "b-sub"));
        expect(app.value).toBe("dibk/b-v1");
        expect(optionValues(form)).toEqual(["", MAIN_FORM_FILTER_VALUE, "b-sub"]);
        expect(form.value).toBe("b-sub");
    });

    it("forgets an app that is no longer offered", () => {
        const stored = choices("dibk", "gone-v1");
        const { app } = renderBoth(stored);
        expect(app.value).toBe("");
        expect(stored.appOwner.value).toBe("");
        expect(stored.appName.value).toBe("");
    });

    it("rebuilds the form options when the app changes, keeping a form still offered and dropping one that is not", () => {
        let changes = 0;
        const stored = choices(undefined, undefined, "a-sub");
        const { app, form } = renderBoth(stored, () => changes++);

        change(app, "dibk/a-v1");
        expect(stored.appOwner.value).toBe("dibk");
        expect(stored.appName.value).toBe("a-v1");
        expect(optionValues(form)).toEqual(["", MAIN_FORM_FILTER_VALUE, "a-sub"]);
        expect(stored.form.value).toBe("a-sub");

        change(app, "dibk/b-v1");
        expect(optionValues(form)).toEqual(["", MAIN_FORM_FILTER_VALUE, "b-sub"]);
        expect(stored.form.value).toBe("");
        expect(form.value).toBe("");

        change(app, "");
        expect(stored.appOwner.value).toBe("");
        expect(stored.appName.value).toBe("");
        expect(changes).toBe(3);
    });

    it("keeps the chosen form and reports it", () => {
        let changes = 0;
        const stored = choices();
        const { form } = renderBoth(stored, () => changes++);
        change(form, MAIN_FORM_FILTER_VALUE);
        expect(stored.form.value).toBe(MAIN_FORM_FILTER_VALUE);
        expect(changes).toBe(1);
    });

    it("drops a stored form that the chosen app does not have", () => {
        const stored = choices("dibk", "a-v1", "b-sub");
        const { form } = renderBoth(stored);
        expect(form.value).toBe("");
        expect(stored.form.value).toBe("");
    });
});

describe("renderTextFilter", () => {
    const matchOptions = [
        { value: "id", text: "Id" },
        { value: "value", text: "Value" }
    ];

    function renderFilter(text: StoredChoice, matchBy: StoredChoice, onChange = () => {}) {
        return renderTextFilter({ inputId: "text", matchById: "match", placeholder: "Search", matchOptions, text, matchBy, onChange });
    }

    it("starts on the stored text and match choice, falling back to the first match option", () => {
        const filter = renderFilter(memoryChoice("hei"), memoryChoice("value"));
        expect(filter.querySelector("label")!.htmlFor).toBe("text");
        expect((filter.querySelector("#text") as HTMLInputElement).value).toBe("hei");
        expect((filter.querySelector("#text") as HTMLInputElement).placeholder).toBe("Search");
        expect((filter.querySelector("#match") as HTMLSelectElement).value).toBe("value");

        const matchBy = memoryChoice("gone");
        const fresh = renderFilter(memoryChoice(), matchBy);
        expect((fresh.querySelector("#text") as HTMLInputElement).value).toBe("");
        expect((fresh.querySelector("#match") as HTMLSelectElement).value).toBe("id");
        expect(matchBy.value).toBe("id");
    });

    it("stores both on typing and on a new match choice, and reports each", () => {
        let changes = 0;
        const text = memoryChoice();
        const matchBy = memoryChoice();
        const filter = renderFilter(text, matchBy, () => changes++);

        change(filter.querySelector("#text") as HTMLInputElement, "fakt", "input");
        expect(text.value).toBe("fakt");
        change(filter.querySelector("#match") as HTMLSelectElement, "value");
        expect(matchBy.value).toBe("value");
        expect(text.value).toBe("fakt");
        expect(changes).toBe(2);
    });
});

describe("renderListSummary", () => {
    it("is a list-summary line with the text", () => {
        const summary = renderListSummary("3 of 10");
        expect(summary.tagName).toBe("P");
        expect(summary.classList.contains("list-summary")).toBe(true);
        expect(summary.textContent).toBe("3 of 10");
    });
});
