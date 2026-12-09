import "../../base-components/custom-paragraph/index.ts";
import "./index.ts";

describe("custom-paragraph-text", () => {
    afterEach(() => {
        document.body.replaceChildren();
    });

    it("shows the text app-frontend evaluates for its textResourceBindings, which arrives after it is connected", async () => {
        const element = document.createElement("custom-paragraph-text");
        element.setAttribute("tagName", "custom-paragraph-text");
        document.body.appendChild(element);

        // app-frontend sets the texts as a property once the element is in the document.
        Object.assign(element, { texts: { title: "Fristen er 1. mars 2027." } });
        await Promise.resolve();

        expect(element.querySelector("custom-paragraph")?.textContent).toBe("Fristen er 1. mars 2027.");
    });
});
