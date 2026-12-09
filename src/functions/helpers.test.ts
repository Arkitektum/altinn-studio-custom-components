import {
    addContainerElement,
    addStyle,
    calculateFlexWidth,
    createCustomElement,
    getTextResourceFromResourceBinding,
    getTextResources,
    getTextResourcesFromResourceBindings
} from "@arkitektum/altinn-studio-custom-components-utils";
import {
    generateUniqueId,
    getComponentBooleanDataValues,
    getComponentBooleanTextValues,
    getComponentContainerElement,
    getComponentDataTitle,
    getComponentDataValue,
    getComponentResourceValue,
    getEmptyFieldText,
    getRowNumberTitle,
    isNumberLargerThanZero,
    renderLayoutContainerElement,
    validateFormData,
    validateTexts
} from "./helpers.ts";

describe("isNumberLargerThanZero", () => {
    it("returns true for numbers > 0", () => {
        expect(isNumberLargerThanZero(1)).toBe(true);
        expect(isNumberLargerThanZero("2")).toBe(true);
    });
    it("returns false for numbers <= 0, NaN, non-numeric", () => {
        expect(isNumberLargerThanZero(0)).toBe(false);
        expect(isNumberLargerThanZero(-1)).toBe(false);
        expect(isNumberLargerThanZero("abc")).toBe(false);
        expect(isNumberLargerThanZero(NaN)).toBe(false);
    });
});

describe("addStyle", () => {
    it("applies styles to element", () => {
        const el = document.createElement("div");
        addStyle(el, { color: "red", backgroundColor: "blue" });
        expect(el.style.color).toBe("red");
        expect(el.style.backgroundColor).toBe("blue");
    });
});

describe("getEmptyFieldText", () => {
    it("returns emptyFieldText from resourceValues", () => {
        expect(getEmptyFieldText({ resourceValues: { emptyFieldText: "Empty!" } })).toBe("Empty!");
    });
    it("returns empty string if not present", () => {
        expect(getEmptyFieldText({})).toBe("");
    });
    it("returns the data when it is a string, which is where an empty component keeps its empty-field text", () => {
        expect(getEmptyFieldText({ resourceValues: { data: "Ikke oppgitt" } })).toBe("Ikke oppgitt");
    });
    it("does not take data that is not a string for the text", () => {
        expect(getEmptyFieldText({ resourceValues: { data: { tableHeaders: [], tableRows: [] } } })).toBe("");
    });
    it("prefers emptyFieldText over the data", () => {
        expect(getEmptyFieldText({ resourceValues: { emptyFieldText: "Empty!", data: "Ikke oppgitt" } })).toBe("Empty!");
    });
});

describe("getRowNumberTitle", () => {
    beforeEach(() => {
        globalThis.window = Object.create(window);
        window.textResources = { resources: [{ id: "rowTitle", value: "Row #" }] };
    });
    it("returns text resource if found", () => {
        expect(getRowNumberTitle({ resourceBindings: { rowNumberTitle: "rowTitle" } })).toBe("Row #");
    });
});

describe("generateUniqueId", () => {
    it("generates a unique id with no prefix", () => {
        const id1 = generateUniqueId();
        const id2 = generateUniqueId();
        expect(typeof id1).toBe("string");
        expect(typeof id2).toBe("string");
        expect(id1).not.toBe(id2);
        expect(id1.length).toBeGreaterThan(0);
    });

    it("generates a unique id with a prefix", () => {
        const prefix = "test-";
        const id = generateUniqueId(prefix);
        expect(id.startsWith(prefix)).toBe(true);
        expect(id.length).toBeGreaterThan(prefix.length);
    });

    it("ids generated in quick succession are different", () => {
        const ids = Array.from({ length: 5 }, () => generateUniqueId());
        const uniqueIds = new Set(ids);
        expect(uniqueIds.size).toBe(ids.length);
    });
});

describe("createCustomElement", () => {
    it("creates element with valid tag and attributes", () => {
        const el = createCustomElement("custom-field-data", { foo: "bar" });
        expect(el.tagName.toLowerCase()).toBe("custom-field-data");
        expect(el.getAttribute("foo")).toBe("bar");
        expect(el.getAttribute("tagName")).toBe("custom-field-data");
    });
    it("throws error for invalid tag", () => {
        expect(() => createCustomElement("invalid-tag", {})).toThrow(/Invalid tag name/);
    });
});

describe("calculateFlexWidth", () => {
    it("returns 100 if grid is undefined", () => {
        expect(calculateFlexWidth()).toBe(100);
    });
    it("calculates minimum flex width", () => {
        expect(calculateFlexWidth({ xs: 6 })).toBe(50);
        expect(calculateFlexWidth({ xs: 6, sm: 12 })).toBe(50);
        expect(calculateFlexWidth({ xs: 12, sm: 6 })).toBe(50);
        expect(calculateFlexWidth({ xs: 12, sm: 12, md: 6 })).toBe(50);
    });
});

describe("addContainerElement", () => {
    it("wraps component and applies styles", () => {
        const comp = document.createElement("span");
        const grid = { xs: 6 };
        const container = addContainerElement(comp, grid);
        expect(container.tagName).toBe("DIV");
        expect(container.style.flexBasis).toBe("50%");
        expect(container.style.maxWidth).toBe("50%");
        expect(container.style.padding).toBe("0.75rem 0px");
        expect(container.firstChild!.firstChild).toBe(comp);
    });
    it("creates container with 100% styles if flex is false", () => {
        const child = document.createElement("span");
        const container = addContainerElement(child, false as unknown as null);
        expect(container.style.maxWidth).toBe("100%");
        expect(container.style.flexBasis).toBe("100%");
    });
});

describe("renderLayoutContainerElement", () => {
    it("creates flex container", () => {
        const el = renderLayoutContainerElement();
        expect(el.style.display).toBe("flex");
        expect(el.style.flexFlow).toBe("wrap");
        expect(el.style.justifyContent).toBe("start");
        expect(el.style.alignItems).toBe("flex-start");
    });
});

describe("getTextResources", () => {
    it("returns window.textResources if exists", () => {
        window.textResources = [1, 2, 3];
        expect(getTextResources()).toEqual([1, 2, 3]);
    });
    it("returns [] if not exists", () => {
        delete window.textResources;
        expect(getTextResources()).toEqual([]);
    });
});

describe("validateTexts", () => {
    let warnSpy: ReturnType<typeof jest.spyOn>;

    beforeEach(() => {
        warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    });
    afterEach(() => {
        warnSpy.mockRestore();
    });
    it("warns if text missing and fallback exists", () => {
        validateTexts({ a: null }, { a: "fallback" }, ["a"], "Comp");
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Using fallback text: "fallback"'));
    });
    it("warns if text missing and no fallback", () => {
        validateTexts({ a: null }, {}, ["a"], "Comp");
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("Missing textResourceBindings.a"));
    });
    it("does not warn if text exists", () => {
        validateTexts({ a: "ok" }, {}, ["a"], "Comp");
        expect(console.warn).not.toHaveBeenCalled();
    });
});

describe("validateFormData", () => {
    let warnSpy: ReturnType<typeof jest.spyOn>;

    beforeEach(() => {
        warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    });
    afterEach(() => {
        warnSpy.mockRestore();
    });
    it("warns if data missing", () => {
        validateFormData({ a: null }, ["a"], "Comp");
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("Missing dataModelBindings.a"));
    });
    it("does not warn if data exists", () => {
        validateFormData({ a: 1 }, ["a"], "Comp");
        expect(console.warn).not.toHaveBeenCalled();
    });
});

describe("getComponentContainerElement", () => {
    it("returns component if isChildComponent is true", () => {
        const el = document.createElement("div");
        el.setAttribute("isChildComponent", "true");
        expect(getComponentContainerElement(el)).toBe(el);
    });
    it("returns container element if not child and container exists", () => {
        const el = document.createElement("div");
        el.id = "my-comp";
        const container = document.createElement("div");
        container.setAttribute("data-summary-target", "my-comp");
        container.appendChild(el);
        document.body.appendChild(container);
        expect(getComponentContainerElement(el)).toBe(container);
        document.body.removeChild(container);
    });
    it("returns null if no container element", () => {
        const el = document.createElement("div");
        expect(getComponentContainerElement(el)).toBeNull();
    });
    it("finds the container for an id containing quotes without throwing", () => {
        const el = document.createElement("div");
        el.id = 'my"comp';
        const container = document.createElement("div");
        container.setAttribute("data-summary-target", 'my"comp');
        container.appendChild(el);
        document.body.appendChild(container);
        expect(() => getComponentContainerElement(el)).not.toThrow();
        expect(getComponentContainerElement(el)).toBe(container);
        document.body.removeChild(container);
    });
    it("finds the container for an id containing a backslash", () => {
        const el = document.createElement("div");
        el.id = "my\\comp";
        const container = document.createElement("div");
        container.setAttribute("data-summary-target", "my\\comp");
        container.appendChild(el);
        document.body.appendChild(container);
        expect(getComponentContainerElement(el)).toBe(container);
        document.body.removeChild(container);
    });
    it("returns the nearest matching ancestor, not an outer one", () => {
        const outer = document.createElement("div");
        outer.setAttribute("data-summary-target", "my-comp");
        const inner = document.createElement("div");
        inner.setAttribute("data-summary-target", "my-comp");
        const el = document.createElement("div");
        el.id = "my-comp";
        inner.appendChild(el);
        outer.appendChild(inner);
        document.body.appendChild(outer);
        expect(getComponentContainerElement(el)).toBe(inner);
        document.body.removeChild(outer);
    });
    it("finds its own wrapper for a component without an id", () => {
        // addContainerElement's shape: container -> content -> component, with the container targeting the
        // component's (empty) id.
        const container = document.createElement("div");
        container.setAttribute("data-summary-target", "");
        const content = document.createElement("div");
        const el = document.createElement("div");
        content.appendChild(el);
        container.appendChild(content);
        document.body.appendChild(container);
        expect(getComponentContainerElement(el)).toBe(container);
        document.body.removeChild(container);
    });
    it("does not match another id-less component's container", () => {
        // Every id-less component's container targets "", so walking ancestors for "" could match a container that
        // belongs to a different component, which the caller would then hide or remove wholesale.
        const otherContainer = document.createElement("div");
        otherContainer.setAttribute("data-summary-target", "");
        const otherContent = document.createElement("div");
        const unrelatedMarkup = document.createElement("div");
        const el = document.createElement("div");
        unrelatedMarkup.appendChild(el);
        otherContent.appendChild(unrelatedMarkup);
        otherContainer.appendChild(otherContent);
        document.body.appendChild(otherContainer);
        expect(getComponentContainerElement(el)).toBeNull();
        document.body.removeChild(otherContainer);
    });
    it("does not match a container targeting a different id", () => {
        const el = document.createElement("div");
        el.id = "my-comp";
        const container = document.createElement("div");
        container.setAttribute("data-summary-target", "other-comp");
        container.appendChild(el);
        document.body.appendChild(container);
        expect(getComponentContainerElement(el)).toBeNull();
        document.body.removeChild(container);
    });
    it("still pairs an id-less component with its empty-target container", () => {
        const el = document.createElement("div");
        const container = document.createElement("div");
        container.setAttribute("data-summary-target", "");
        container.appendChild(el);
        document.body.appendChild(container);
        expect(getComponentContainerElement(el)).toBe(container);
        document.body.removeChild(container);
    });
    it("returns the component itself when it carries the matching target", () => {
        const el = document.createElement("div");
        el.id = "my-comp";
        el.setAttribute("data-summary-target", "my-comp");
        document.body.appendChild(el);
        expect(getComponentContainerElement(el)).toBe(el);
        document.body.removeChild(el);
    });
});

describe("getTextResourceFromResourceBinding", () => {
    beforeEach(() => {
        window.textResources = { resources: [{ id: "foo", value: "bar" }] };
    });
    it("returns value if found", () => {
        expect(getTextResourceFromResourceBinding("foo")).toBe("bar");
    });
    it("returns resourceBinding if not found", () => {
        expect(getTextResourceFromResourceBinding("notfound")).toBe("notfound");
    });
});

describe("getTextResourcesFromResourceBindings", () => {
    beforeEach(() => {
        window.textResources = {
            resources: [
                { id: "foo", value: "bar" },
                { id: "baz", value: "qux" }
            ]
        };
    });
    it("returns mapped resources", () => {
        expect(getTextResourcesFromResourceBindings({ a: "foo", b: "baz", c: "none" })).toEqual({
            a: "bar",
            b: "qux",
            c: "none"
        });
    });
});

describe("getComponentDataValue", () => {
    it("returns resourceValues.data if isChildComponent", () => {
        expect(getComponentDataValue({ isChildComponent: true, resourceValues: { data: 123 } })).toBe(123);
    });
    it("returns formData.simpleBinding if present", () => {
        expect(getComponentDataValue({ isChildComponent: false, formData: { simpleBinding: "abc", data: "def" } })).toBe("abc");
    });
    it("returns formData.data if simpleBinding not present", () => {
        expect(getComponentDataValue({ isChildComponent: false, formData: { data: "def" } })).toBe("def");
    });
    it("returns numeric 0 from simpleBinding instead of falling through to data", () => {
        expect(getComponentDataValue({ isChildComponent: false, formData: { simpleBinding: 0, data: "def" } })).toBe(0);
    });
    it("returns an empty-string simpleBinding instead of falling through to data", () => {
        expect(getComponentDataValue({ isChildComponent: false, formData: { simpleBinding: "", data: "def" } })).toBe("");
    });
    it("returns a boolean false simpleBinding", () => {
        expect(getComponentDataValue({ isChildComponent: false, formData: { simpleBinding: false, data: "def" } })).toBe(false);
    });
});

describe("getComponentDataTitle", () => {
    it("returns resourceValues.dataTitle if isChildComponent is true", () => {
        const comp = { isChildComponent: true, resourceValues: { dataTitle: "Child Title" } };
        expect(getComponentDataTitle(comp)).toBe("Child Title");
    });

    it("returns formData.dataTitle if isChildComponent is false and dataTitle exists", () => {
        const comp = { isChildComponent: false, formData: { dataTitle: "Form Title" } };
        expect(getComponentDataTitle(comp)).toBe("Form Title");
    });

    it("returns undefined if isChildComponent is false and dataTitle is not present", () => {
        const comp = { isChildComponent: false, formData: {} };
        expect(getComponentDataTitle(comp)).toBeUndefined();
    });

    it("returns undefined if isChildComponent is false and formData is missing", () => {
        const comp = { isChildComponent: false };
        expect(getComponentDataTitle(comp)).toBeUndefined();
    });

    it("returns undefined if isChildComponent is true and resourceValues.dataTitle is missing", () => {
        const comp = { isChildComponent: true, resourceValues: {} };
        expect(getComponentDataTitle(comp)).toBeUndefined();
    });
});

describe("getComponentBooleanDataValues", () => {
    it("returns resourceValues for child", () => {
        const comp = { isChildComponent: true, resourceValues: { trueData: 1, falseData: 2, defaultData: 3 } };
        expect(getComponentBooleanDataValues(comp)).toEqual({ trueData: 1, falseData: 2, defaultData: 3 });
    });
    it("returns formData for non-child", () => {
        const comp = { isChildComponent: false, formData: { trueData: 4, falseData: 5, defaultData: 6 } };
        expect(getComponentBooleanDataValues(comp)).toEqual({ trueData: 4, falseData: 5, defaultData: 6 });
    });
});

describe("getComponentBooleanTextValues", () => {
    beforeEach(() => {
        window.textResources = {
            resources: [
                { id: "trueText", value: "Yes" },
                { id: "falseText", value: "No" },
                { id: "defaultText", value: "Maybe" }
            ]
        };
    });
    it("prefers resourceValues over resourceBindings", () => {
        const comp = {
            resourceValues: { trueText: "Y", falseText: "N", defaultText: "M" },
            resourceBindings: { trueText: "trueText", falseText: "falseText", defaultText: "defaultText" }
        };
        expect(getComponentBooleanTextValues(comp)).toEqual({ trueText: "Y", falseText: "N", defaultText: "M" });
    });

    it("returns text from resourceBindings if resourceValues are missing", () => {
        const comp = {
            resourceValues: {},
            resourceBindings: { trueText: "trueText", falseText: "falseText", defaultText: "defaultText" }
        };
        expect(getComponentBooleanTextValues(comp, comp.resourceBindings)).toEqual({
            trueText: "Yes",
            falseText: "No",
            defaultText: "Maybe"
        });
    });

    it("returns undefined if neither resourceValues nor resourceBindings provide text", () => {
        const comp = {
            resourceValues: {},
            resourceBindings: { trueText: "missingTrue", falseText: "missingFalse", defaultText: "missingDefault" }
        };
        expect(getComponentBooleanTextValues(comp, comp.resourceBindings)).toEqual({
            trueText: "missingTrue",
            falseText: "missingFalse",
            defaultText: "missingDefault"
        });
    });

    it("handles missing resourceBindings argument gracefully", () => {
        const comp = { resourceValues: {} };
        expect(getComponentBooleanTextValues(comp)).toEqual({
            trueText: undefined,
            falseText: undefined,
            defaultText: undefined
        });
    });
});

describe("getComponentResourceValue", () => {
    beforeEach(() => {
        window.textResources = { resources: [{ id: "foo", value: "bar" }] };
    });
    it("returns resourceValues if hasValue", () => {
        const comp = { resourceValues: { foo: "baz" }, resourceBindings: { foo: "foo" } };
        expect(getComponentResourceValue(comp, "foo")).toBe("baz");
    });
    it("returns resourceBinding if no resourceValues", () => {
        const comp = { resourceValues: {}, resourceBindings: { foo: "foo" } };
        expect(getComponentResourceValue(comp, "foo")).toBe("bar");
    });
    it("returns the text app-frontend hands the component when there is no resource binding for the key", () => {
        const comp = { resourceBindings: { other: "foo" }, texts: { foo: "Evaluert tekst" } };
        expect(getComponentResourceValue(comp, "foo")).toBe("Evaluert tekst");
    });
    it("prefers the resource binding to the text app-frontend hands the component", () => {
        const comp = { resourceBindings: { foo: "foo" }, texts: { foo: "Evaluert tekst" } };
        expect(getComponentResourceValue(comp, "foo")).toBe("bar");
    });
    it("prefers resourceValues to the text app-frontend hands the component", () => {
        const comp = { resourceValues: { foo: "baz" }, texts: { foo: "Evaluert tekst" } };
        expect(getComponentResourceValue(comp, "foo")).toBe("baz");
    });
    it("ignores an empty or non-text value in texts", () => {
        expect(getComponentResourceValue({ texts: { foo: "" } }, "foo")).toBeUndefined();
        expect(getComponentResourceValue({ texts: { foo: { nb: "x" } } }, "foo")).toBeUndefined();
        expect(getComponentResourceValue({ texts: false }, "foo")).toBeUndefined();
    });
});
