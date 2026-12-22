import "./index.ts";

jest.mock("./renderers.ts", () => ({
    renderResults: jest.fn(),
    renderSidebar: jest.fn()
}));
jest.mock("./language.ts", () => ({
    applyLanguage: jest.fn()
}));
jest.mock("../localStorage.ts", () => ({
    getSelectedLanguage: jest.fn(() => "nn")
}));

describe("globalThis.onload", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("should apply the chosen language and call renderers", () => {
        globalThis.onload!.call(globalThis as unknown as Window, new Event("load"));
        const { applyLanguage } = require("./language.ts");
        const { renderSidebar, renderResults } = require("./renderers.ts");
        expect(applyLanguage).toHaveBeenCalledWith("nn");
        expect(renderSidebar).toHaveBeenCalled();
        expect(renderResults).toHaveBeenCalled();
    });
});
