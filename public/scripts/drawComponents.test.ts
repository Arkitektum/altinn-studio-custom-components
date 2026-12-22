import type { LayoutComponent } from "./types.ts";

import { drawLayoutComponents } from "./drawComponents.ts";

const field = { id: "field1", tagName: "custom-field-data", dataModelBindings: { simpleBinding: "eiendom.adresse" } } as unknown as LayoutComponent;
const header = { id: "header1", tagName: "custom-header-text" } as unknown as LayoutComponent;
const dataModels = [
    { dataType: "Other", data: { "1_eksempel.xml": { eiendom: { adresse: "Feil modell" } } } },
    {
        dataType: "Skjema",
        data: { "1_eksempel.xml": { eiendom: { adresse: "Storgata 1" } }, "2_eksempel.xml": { eiendom: { adresse: "Lillegata 2" } } }
    }
];

describe("drawLayoutComponents", () => {
    it("draws each component with a tag name, in order, and skips the rest", () => {
        const drawn = drawLayoutComponents([undefined, { id: "group" } as unknown as LayoutComponent, field, header], dataModels, "Skjema", {
            Skjema: "1_eksempel.xml"
        });
        expect(drawn.map((entry) => entry.component)).toEqual([field, header]);
        expect(drawn.map((entry) => entry.element.querySelector("[tagname]")?.tagName.toLowerCase())).toEqual([
            "custom-field-data",
            "custom-header-text"
        ]);
    });

    it("wraps each element in a summary container for its component", () => {
        const [entry] = drawLayoutComponents([field], dataModels, "Skjema", { Skjema: "1_eksempel.xml" });
        expect(entry!.element.getAttribute("data-summary-target")).toBe("field1");
        expect(entry!.element.querySelector("custom-field-data")).not.toBeNull();
    });

    it("gives each component its value from the chosen example file of the data type", () => {
        const formData = (fileName: string) =>
            drawLayoutComponents([field], dataModels, "Skjema", { Skjema: fileName })[0]!
                .element.querySelector("custom-field-data")!
                .getAttribute("formdata");
        expect(formData("1_eksempel.xml")).toContain("Storgata 1");
        expect(formData("2_eksempel.xml")).toContain("Lillegata 2");
    });

    it("pulls a header out to the edges, and leaves other components as they are", () => {
        const [fieldEntry, headerEntry] = drawLayoutComponents([field, header], dataModels, "Skjema", undefined);
        expect(headerEntry!.element.style.margin).not.toBe("");
        expect(fieldEntry!.element.style.margin).toBe("");
    });

    it("reads from the main data model when no data type or file is chosen, as in the Developer tools", () => {
        const [entry] = drawLayoutComponents([field], [{ dataType: "Skjema", data: { eiendom: { adresse: "Storgata 1" } } }]);
        expect(entry!.element.querySelector("custom-field-data")!.getAttribute("formdata")).toContain("Storgata 1");
    });
});
