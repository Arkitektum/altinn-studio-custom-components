import CustomParagraphText from "./CustomParagraphText.ts";
import { getComponentResourceValue } from "../../../functions/helpers.ts";

// Mock dependencies
jest.mock("../../../functions/helpers.ts", () => ({
    getComponentResourceValue: jest.fn()
}));

describe("CustomParagraphText", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("should set resourceValues.title to the component's title", () => {
        (getComponentResourceValue as unknown as jest.Mock).mockReturnValue("Localized Title");

        const props = { resourceBindings: { title: "paragraph.title" } };
        const instance = new CustomParagraphText(props);

        expect(getComponentResourceValue).toHaveBeenCalledWith(props, "title");
        expect(instance.resourceValues.title).toBe("Localized Title");
    });

    it("should set resourceValues.title to undefined if there is no title", () => {
        (getComponentResourceValue as unknown as jest.Mock).mockReturnValue(undefined);

        const instance = new CustomParagraphText({});

        expect(instance.resourceValues.title).toBeUndefined();
    });
});
