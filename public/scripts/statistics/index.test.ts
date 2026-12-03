import type { DisplayLayoutEntry } from "../types.ts";

import { getAllTextResourceUsage, getMissingResourceBindingsWithUsage } from "./index.ts";
import { getUsageForResources } from "../validators.ts";

jest.mock("../validators.ts", () => ({
    getMissingAltinnResourceBindings: jest.fn(() => ["bar"]),
    getResourceBindingsWithUsageFromApplications: jest.fn(() => new Set(["foo"])),
    getMissingResourceBindings: jest.fn(() => ({ missingResourceBindings: ["foo"] })),
    getUsageForMissingResources: jest.fn(() => ({ missingResourcesUsage: [1], missingResourcesWithLocalValueUsage: [2] })),
    getUsageForResources: jest.fn(() => [10])
}));

describe("getMissingResourceBindingsWithUsage", () => {
    it("returns missingResourceBindings and usages, with only the custom ids' local values", () => {
        const displayLayouts = [{ id: 1 }];
        const appResourceValues = [{ id: 2 }];
        const defaultTextResources = [{ id: 3 }];
        const result = getMissingResourceBindingsWithUsage(displayLayouts, appResourceValues, defaultTextResources);
        expect(result.missingResourceBindings).toEqual(["foo", "bar"]);
        expect(result.missingResourcesUsage).toEqual([1, 1]);
        expect(result.missingResourcesWithLocalValueUsage).toEqual([2]);
    });
});

describe("getAllTextResourceUsage", () => {
    it("returns combined usage", () => {
        const displayLayouts = [1];
        const appResourceValues = [2];
        const defaultTextResources = [3];
        const result = getAllTextResourceUsage(displayLayouts as unknown as DisplayLayoutEntry[], appResourceValues, defaultTextResources);
        // The missing usage comes once for the custom ids and once for the ids only Altinn's own components bind.
        expect(result).toEqual([10, 1, 1, 2]);
        expect(getUsageForResources).toHaveBeenCalledWith(displayLayouts, defaultTextResources, appResourceValues);
    });
});
