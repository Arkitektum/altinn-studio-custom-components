import type { ComponentProps } from "../../../types.ts";

import { getTextResourceFromResourceBinding, getTextResources, hasValue } from "@arkitektum/altinn-studio-custom-components-utils";
import CustomComponent from "../CustomComponent.ts";
import CustomGroupRammebetingelserTilknytninger from "./CustomGroupRammebetingelserTilknytninger.ts";

// Mock helpers and validations
jest.mock("../../../functions/helpers.ts", () => ({
    getComponentDataValue: jest.fn()
}));
jest.mock("@arkitektum/altinn-studio-custom-components-utils", () => ({
    hasValue: jest.fn(),
    getTextResourceFromResourceBinding: jest.fn(),
    getTextResources: jest.fn()
}));
jest.mock("../../../functions/validations.ts", () => ({
    hasMissingTextResources: jest.fn(),
    hasValidationMessages: jest.fn()
}));

const { getComponentDataValue } = require("../../../functions/helpers.ts");
const { hasMissingTextResources, hasValidationMessages } = require("../../../functions/validations.ts");

describe("CustomGroupRammebetingelserTilknytninger", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (getTextResources as unknown as jest.Mock).mockReturnValue(["res1", "res2"]);
        hasValidationMessages.mockReturnValue(false);
        (getTextResourceFromResourceBinding as unknown as jest.Mock).mockImplementation((key) => `text:${key}`);
        (hasValue as unknown as jest.Mock).mockImplementation((val) => val !== undefined && val !== null && val !== "" && val !== false);
        getComponentDataValue.mockReturnValue({ foo: "bar" });
    });

    it("should call super and initialize properties correctly with non-empty data", () => {
        const props = { resourceBindings: {}, resourceValues: {} };
        getComponentDataValue.mockReturnValue({ foo: "bar" });
        (hasValue as unknown as jest.Mock).mockReturnValue(true);

        const instance = new CustomGroupRammebetingelserTilknytninger(props);

        expect(instance instanceof CustomComponent).toBe(true);
        expect(instance.isEmpty).toBe(false);
        expect(instance.validationMessages).toBeUndefined();
        expect(!!instance.hasValidationMessages).toBe(false);
        expect(instance.resourceBindings).toBeDefined();
        expect(instance.resourceValues.data).toEqual(
            expect.objectContaining({ adkomst: undefined, avloep: undefined, overvann: undefined, vannforsyning: undefined })
        );
    });

    it("should set isEmpty true and use emptyFieldText when data is empty", () => {
        getComponentDataValue.mockReturnValue(undefined);
        (hasValue as unknown as jest.Mock).mockReturnValue(false);
        (getTextResourceFromResourceBinding as unknown as jest.Mock).mockImplementation((key) => `empty:${key}`);

        const instance = new CustomGroupRammebetingelserTilknytninger({});
        expect(instance.isEmpty).toBe(true);
        expect(instance.resourceValues.data).toBe("empty:resource.emptyFieldText.default");
    });

    it("should set resourceValues.title from props.resourceValues.title if provided", () => {
        const props = { resourceBindings: {}, resourceValues: { title: "Custom Title" } };
        getComponentDataValue.mockReturnValue({ foo: "bar" });
        (hasValue as unknown as jest.Mock).mockImplementation((val) => val !== undefined && val !== null && val !== "" && val !== false);

        const instance = new CustomGroupRammebetingelserTilknytninger(props);

        expect(instance.resourceValues.title).toBe("Custom Title");
    });

    it("should set resourceValues.title from resource binding if props.resourceValues.title is not provided", () => {
        const props = { resourceBindings: { title: "custom.title" }, resourceValues: {} };
        getComponentDataValue.mockReturnValue({ foo: "bar" });
        (hasValue as unknown as jest.Mock).mockImplementation((val) => val !== undefined && val !== null && val !== "" && val !== false);

        const instance = new CustomGroupRammebetingelserTilknytninger(props);

        expect(instance.resourceValues.title).toBe("text:custom.title");
    });

    it("should set resourceValues.data to emptyFieldText if data is empty", () => {
        getComponentDataValue.mockReturnValue(undefined);
        (hasValue as unknown as jest.Mock).mockReturnValue(false);
        (getTextResourceFromResourceBinding as unknown as jest.Mock).mockImplementation((key) => `empty:${key}`);

        const instance = new CustomGroupRammebetingelserTilknytninger({});
        expect(instance.resourceValues.data).toBe("empty:resource.emptyFieldText.default");
    });

    it("should set resourceValues.data to data if not empty", () => {
        getComponentDataValue.mockReturnValue({ foo: "bar" });
        (hasValue as unknown as jest.Mock).mockReturnValue(true);

        const instance = new CustomGroupRammebetingelserTilknytninger({});
        expect(instance.resourceValues.data).toEqual(
            expect.objectContaining({ adkomst: undefined, avloep: undefined, overvann: undefined, vannforsyning: undefined })
        );
    });

    it("should set hasValidationMessages to true if hasValidationMessages returns true", () => {
        hasValidationMessages.mockReturnValue(true);
        hasMissingTextResources.mockReturnValue(["missing"]);
        const instance = new CustomGroupRammebetingelserTilknytninger({});
        expect(instance.hasValidationMessages).toBe(true);
    });

    it("should set hasValidationMessages to false if hasValidationMessages returns false", () => {
        hasValidationMessages.mockReturnValue(false);
        hasMissingTextResources.mockReturnValue([]);
        const instance = new CustomGroupRammebetingelserTilknytninger({});
        expect(instance.hasValidationMessages).toBe(false);
    });

    it("should set validationMessages to result of getValidationMessages", () => {
        hasMissingTextResources.mockReturnValue(["missing"]);
        const instance = new CustomGroupRammebetingelserTilknytninger({});
        expect(instance.validationMessages).toEqual(["missing"]);
    });

    it("should set resourceBindings to result of getResourceBindings", () => {
        const instance = new CustomGroupRammebetingelserTilknytninger({});
        expect(instance.resourceBindings).toBeDefined();
        expect(instance.resourceBindings.rammebetingelserTilknytninger).toBeDefined();
    });

    it("reads each override under the flat name it builds, such as adkomstErNyEllerEndretAdkomst", () => {
        const groups = Object.entries(new CustomGroupRammebetingelserTilknytninger({}).resourceBindings).filter(
            ([name]) => name !== "rammebetingelserTilknytninger"
        );
        const overrides = Object.fromEntries(
            groups.map(([name, group]) => [name, Object.fromEntries(Object.keys(group || {}).map((key) => [key, `custom.${name}.${key}`]))])
        );

        const instance = new CustomGroupRammebetingelserTilknytninger({ resourceBindings: overrides });

        expect(groups.map(([name]) => name)).toContain("adkomstErNyEllerEndretAdkomst");
        for (const [name] of groups) {
            expect(instance.resourceBindings[name]).toEqual(overrides[name]);
        }
    });

    it("ignores the nested shape, such as adkomst.erNyEllerEndretAdkomst", () => {
        const instance = new CustomGroupRammebetingelserTilknytninger({
            resourceBindings: { adkomst: { erNyEllerEndretAdkomst: { title: "custom.nested.title" } } }
        });

        expect(instance.resourceBindings.adkomstErNyEllerEndretAdkomst?.title).toBe("resource.rammebetingelser.adkomst.erNyEllerEndretAdkomst.title");
    });

    it("should handle undefined props gracefully", () => {
        getComponentDataValue.mockReturnValue(undefined);
        (hasValue as unknown as jest.Mock).mockReturnValue(false);
        (getTextResourceFromResourceBinding as unknown as jest.Mock).mockImplementation((key) => `empty:${key}`);

        // Constructed with nothing on purpose: everything it would read from the props is mocked here.
        const instance = new CustomGroupRammebetingelserTilknytninger(undefined as unknown as ComponentProps);
        expect(instance.isEmpty).toBe(true);
        expect(instance.resourceValues.data).toBe("empty:resource.emptyFieldText.default");
    });
});
