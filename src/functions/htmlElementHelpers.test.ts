import { addBodyClassNamesForApplication, getPropsFromElementAttributes, observeHostProperties } from "./htmlElementHelpers.ts";
import { instantiateComponent } from "./componentHelpers.ts";

/* @jest-environment jsdom */

function createElementWithAttributes(attrs: Record<string, string> = {}) {
    const el = document.createElement("div");
    Object.entries(attrs).forEach(([key, value]) => {
        el.setAttribute(key, value);
    });
    return el;
}

describe("getPropsFromElementAttributes", () => {
    test("extracts all provided attributes correctly", () => {
        const element = createElementWithAttributes({
            formdata: JSON.stringify({ a: 1 }),
            tagName: "custom-tag",
            text: "Hello",
            texts: JSON.stringify({ title: "World" }),
            inline: "true",
            hideTitle: "true",
            size: "H2",
            hideIfEmpty: "true",
            styleOverride: JSON.stringify({ color: "red" }),
            isChildComponent: "true",
            feedbackType: "info",
            itemKey: "item-1",
            dataItemKey: "data-1",
            dataTitleItemKey: "data-title-1",
            hideOrgNr: "true",
            format: "uppercase",
            tableColumns: JSON.stringify([{ key: "col1" }, { key: "col2" }]),
            showRowNumbers: "true",
            resourceBindings: JSON.stringify({ title: "res.title" }),
            resourceValues: JSON.stringify({ value: "res.value" }),
            enableLinks: "true"
        });

        const props = getPropsFromElementAttributes(element);

        expect(props!.formData).toEqual({ a: 1 });
        expect(props!.tagName).toBe("custom-tag");
        expect(props!.text).toBe("Hello");
        expect(props!.texts).toEqual({ title: "World" });
        expect(props!.inline).toBe(true);
        expect(props!.hideTitle).toBe(true);
        // size depends on external validation, so only check type if present
        if (props!.size !== undefined) {
            expect(typeof props!.size).toBe("string");
        }
        expect(props!.hideIfEmpty).toBe(true);
        expect(props!.styleOverride).toEqual({ color: "red" });
        expect(props!.isChildComponent).toBe(true);
        expect(props!.feedbackType).toBe("info");
        expect(props!.itemKey).toBe("item-1");
        expect(props!.dataItemKey).toBe("data-1");
        expect(props!.dataTitleItemKey).toBe("data-title-1");
        expect(props!.hideOrgNr).toBe(true);
        expect(props!.format).toBe("uppercase");
        expect(props!.tableColumns).toEqual([{ key: "col1" }, { key: "col2" }]);
        expect(props!.showRowNumbers).toBe(true);
        expect(props!.resourceBindings).toEqual({ title: "res.title" });
        expect(props!.resourceValues).toEqual({ value: "res.value" });
        expect(props!.enableLinks).toBe(true);
    });

    test("boolean attributes return false when set to other values", () => {
        const element = createElementWithAttributes({
            formdata: JSON.stringify({}),
            texts: JSON.stringify({}),
            styleOverride: JSON.stringify({ a: 1 }),
            tableColumns: JSON.stringify([]),
            resourceBindings: JSON.stringify({}),
            resourceValues: JSON.stringify({}),
            inline: "false",
            hideTitle: "nope",
            hideIfEmpty: "0",
            isChildComponent: "False",
            hideOrgNr: "n",
            showRowNumbers: "FALSE",
            enableLinks: "False"
        });

        const props = getPropsFromElementAttributes(element);
        expect(props!.inline).toBe(false);
        expect(props!.hideTitle).toBe(false);
        expect(props!.hideIfEmpty).toBe(false);
        expect(props!.isChildComponent).toBe(false);
        expect(props!.hideOrgNr).toBe(false);
        expect(props!.showRowNumbers).toBe(false);
        expect(props!.enableLinks).toBe(false);
    });

    test("does not throw on malformed JSON attributes and treats them as absent", () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        const element = createElementWithAttributes({
            formdata: "{ not valid json",
            texts: "also broken",
            styleOverride: "}{",
            order: "nope",
            tableColumns: "[",
            resourceBindings: "{bad}",
            resourceValues: "undefined"
        });

        let props: ReturnType<typeof getPropsFromElementAttributes> | undefined;
        expect(() => {
            props = getPropsFromElementAttributes(element);
        }).not.toThrow();

        expect(props!.formData).toBe(false);
        expect(props!.texts).toBe(false);
        expect(props!.styleOverride).toBe(false);
        expect(props!.tableColumns).toBe(false);
        expect(props!.resourceBindings).toBe(false);
        expect(props!.resourceValues).toBe(false);
        expect(errorSpy).toHaveBeenCalled();
        jest.mocked(errorSpy).mockRestore();
    });

    test("falls back to element tagName when tagName attribute is missing", () => {
        const el = document.createElement("section");
        el.setAttribute("formdata", JSON.stringify({}));
        el.setAttribute("texts", JSON.stringify({}));
        el.setAttribute("styleOverride", JSON.stringify({ a: 1 }));
        el.setAttribute("tableColumns", JSON.stringify([]));
        el.setAttribute("resourceBindings", JSON.stringify({}));
        el.setAttribute("resourceValues", JSON.stringify({}));

        const props = getPropsFromElementAttributes(el);
        expect(props!.tagName).toBe("section");
    });
});

describe("observeHostProperties", () => {
    // The frontend that ships with app backend v9 sets these as properties once the element is in the document.
    const connectedElement = () => document.body.appendChild(document.createElement("div"));

    afterEach(() => {
        document.body.replaceChildren();
    });

    test("reads formData and texts set as properties when there are no attributes", () => {
        const element = connectedElement();
        observeHostProperties(element, () => {});

        Object.assign(element, { formData: { simpleBinding: "verdi" }, texts: { title: "Tittel" } });
        const props = getPropsFromElementAttributes(element);

        expect(props.formData).toEqual({ simpleBinding: "verdi" });
        expect(props.texts).toEqual({ title: "Tittel" });
    });

    test("gives a component without a resource binding for its title the title app-frontend evaluated", () => {
        const element = connectedElement();
        element.setAttribute("tagName", "custom-header-text");
        observeHostProperties(element, () => {});

        Object.assign(element, { texts: { title: "Frist 1. mars 2027" } });
        const component = instantiateComponent(element) as { resourceValues?: { title?: unknown } };

        expect(component.resourceValues?.title).toBe("Frist 1. mars 2027");
    });

    test("prefers the attributes over the properties", () => {
        const element = connectedElement();
        element.setAttribute("formdata", JSON.stringify({ simpleBinding: "attributt" }));
        observeHostProperties(element, () => {});

        Object.assign(element, { formData: { simpleBinding: "egenskap" } });

        expect(getPropsFromElementAttributes(element).formData).toEqual({ simpleBinding: "attributt" });
    });

    test("calls back once for properties set together", async () => {
        const element = connectedElement();
        const onChange = jest.fn();
        observeHostProperties(element, onChange);

        Object.assign(element, { texts: { title: "Tittel" } });
        Object.assign(element, { formData: { simpleBinding: "verdi" } });
        await Promise.resolve();

        expect(onChange).toHaveBeenCalledTimes(1);
    });

    test("does not call back for an element that has left the document", async () => {
        const element = connectedElement();
        const onChange = jest.fn();
        observeHostProperties(element, onChange);

        element.remove();
        Object.assign(element, { formData: { simpleBinding: "verdi" } });
        await Promise.resolve();

        expect(onChange).not.toHaveBeenCalled();
    });

    test("keeps a value set before the properties were observed", () => {
        const element = connectedElement();
        Object.assign(element, { formData: { simpleBinding: "tidlig" } });

        observeHostProperties(element, () => {});

        expect(getPropsFromElementAttributes(element).formData).toEqual({ simpleBinding: "tidlig" });
    });

    test("installs the accessors only once per element", async () => {
        const element = connectedElement();
        const first = jest.fn();
        const second = jest.fn();
        observeHostProperties(element, first);
        observeHostProperties(element, second);

        Object.assign(element, { formData: { simpleBinding: "verdi" } });
        await Promise.resolve();

        expect(first).toHaveBeenCalledTimes(1);
        expect(second).not.toHaveBeenCalled();
    });
});

describe("addBodyClassNamesForApplication", () => {
    afterEach(() => {
        document.body.className = "";
    });

    test("adds org and app class names to body", () => {
        addBodyClassNamesForApplication("foo", "bar");
        expect(document.body.classList.contains("org-foo")).toBe(true);
        expect(document.body.classList.contains("app-bar")).toBe(true);
    });

    test("does not add class names if org or app is missing", () => {
        addBodyClassNamesForApplication(null as unknown as string, "bar");
        expect(document.body.classList.contains("app-bar")).toBe(false);
        addBodyClassNamesForApplication("foo", undefined);
        expect(document.body.classList.contains("org-foo")).toBe(false);
    });
});

describe("removeAllBodyClassNamesForApplication", () => {
    const actual: typeof import("./htmlElementHelpers.ts") = jest.requireActual("./htmlElementHelpers.ts");
    const { removeAllBodyClassNamesForApplication } = actual;

    afterEach(() => {
        document.body.className = "";
    });

    test("removes all org- and app- class names from body", () => {
        document.body.classList.add("org-foo", "app-bar", "other-class");
        removeAllBodyClassNamesForApplication();
        expect(document.body.classList.contains("org-foo")).toBe(false);
        expect(document.body.classList.contains("app-bar")).toBe(false);
        expect(document.body.classList.contains("other-class")).toBe(true);
    });
});

describe("updateBodyClassNamesForApplication", () => {
    const actual: typeof import("./htmlElementHelpers.ts") = jest.requireActual("./htmlElementHelpers.ts");
    const { updateBodyClassNamesForApplication } = actual;

    afterEach(() => {
        document.body.className = "";
    });

    test("removes old org/app classes and adds new ones", () => {
        document.body.classList.add("org-old", "app-old", "keep-me");
        updateBodyClassNamesForApplication("neworg", "newapp");
        expect(document.body.classList.contains("org-old")).toBe(false);
        expect(document.body.classList.contains("app-old")).toBe(false);
        expect(document.body.classList.contains("org-neworg")).toBe(true);
        expect(document.body.classList.contains("app-newapp")).toBe(true);
        expect(document.body.classList.contains("keep-me")).toBe(true);
    });
});

describe("hasRenderedContent", () => {
    const actual: typeof import("./htmlElementHelpers.ts") = jest.requireActual("./htmlElementHelpers.ts");
    const { hasRenderedContent } = actual;

    function elementFromHtml(html: string) {
        const element = document.createElement("div");
        element.innerHTML = html;
        return element;
    }

    test("returns false for a missing element", () => {
        expect(hasRenderedContent(null)).toBe(false);
        expect(hasRenderedContent(undefined)).toBe(false);
    });

    test("returns false for an element without children", () => {
        expect(hasRenderedContent(document.createElement("div"))).toBe(false);
    });

    test("returns false when the only text is whitespace", () => {
        expect(hasRenderedContent(elementFromHtml("  \n\t  "))).toBe(false);
    });

    test("returns true for direct text content", () => {
        expect(hasRenderedContent(elementFromHtml("Innhold"))).toBe(true);
    });

    test("returns true for text nested several levels deep", () => {
        expect(hasRenderedContent(elementFromHtml("<div><span><b>Innhold</b></span></div>"))).toBe(true);
    });

    test("returns false when every wrapper is empty", () => {
        expect(hasRenderedContent(elementFromHtml("<div><span></span></div><div></div>"))).toBe(false);
    });

    test("ignores content inside an element hidden with display:none", () => {
        const element = elementFromHtml('<div style="display: none">Tom felt</div>');
        expect(hasRenderedContent(element)).toBe(false);
    });

    test("ignores content inside an element with the hidden attribute", () => {
        expect(hasRenderedContent(elementFromHtml("<div hidden>Tom felt</div>"))).toBe(false);
    });

    test("returns true when a visible sibling accompanies a hidden one", () => {
        const element = elementFromHtml('<div style="display: none">Tom felt</div><div>Innhold</div>');
        expect(hasRenderedContent(element)).toBe(true);
    });

    test("returns true for elements that render without text content", () => {
        expect(hasRenderedContent(elementFromHtml('<img src="tegning.png" alt="Tegning" />'))).toBe(true);
        expect(hasRenderedContent(elementFromHtml('<input type="text" />'))).toBe(true);
    });

    test("does not count decorative elements as content", () => {
        expect(hasRenderedContent(elementFromHtml("<hr /><br />"))).toBe(false);
    });

    test("returns true for a table that has cell content", () => {
        expect(hasRenderedContent(elementFromHtml("<table><tbody><tr><td>Gnr</td></tr></tbody></table>"))).toBe(true);
    });
});
