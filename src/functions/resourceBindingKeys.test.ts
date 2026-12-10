import {
    getResourceBindingDefaults,
    getResourceBindingDefaultsByTagName,
    getResourceBindingKeys,
    getResourceBindingKeysByTagName,
    resourceBindingGroupsFromData
} from "./resourceBindingKeys.ts";
import CustomFieldAdresse from "../classes/system-classes/component-classes/CustomFieldAdresse.ts";
import CustomFieldData from "../classes/system-classes/component-classes/CustomFieldData.ts";
import CustomFieldListData from "../classes/system-classes/component-classes/CustomFieldListData.ts";
import CustomGroupSamsvarAnsvarsomraade from "../classes/system-classes/component-classes/CustomGroupSamsvarAnsvarsomraade.ts";
import CustomTablePart from "../classes/system-classes/component-classes/CustomTablePart.ts";
import { componentMap } from "./componentHelpers.ts";

// This repository's TypeScript has no Node types, so the Node module is required and given the shape used here.
declare const __dirname: string;
interface NodeFs {
    readdirSync(path: string): string[];
    readFileSync(path: string, encoding: "utf8"): string;
}
const { readdirSync, readFileSync }: NodeFs = require("node:fs");

describe("getResourceBindingKeys", () => {
    it("finds a component's text keys and its groups with their keys, as a layout writes them", () => {
        // The component's own title is read as resourceBindings.title, not as the part group its getResourceBindings returns.
        expect(getResourceBindingKeys(CustomTablePart, "custom-table-part")).toEqual({
            emptyFieldText: null,
            epost: ["emptyFieldText", "title"],
            navn: ["emptyFieldText", "title"],
            telefonnummer: ["emptyFieldText", "title"],
            title: null
        });
    });

    it("finds nothing for a component that reads no resourceBindings", () => {
        expect(getResourceBindingKeys(CustomFieldListData, "custom-field-list-data")).toEqual({});
    });

    it("leaves the console as it found it", () => {
        const { warn, error } = console;
        getResourceBindingKeys(CustomTablePart, "custom-table-part");
        expect(console.warn).toBe(warn);
        expect(console.error).toBe(error);
    });

    it("finds keys for every component but the fallback", () => {
        const keysByTagName = getResourceBindingKeysByTagName();
        expect(Object.keys(keysByTagName)).toEqual(Object.keys(componentMap).filter((tagName) => tagName !== "custom-component"));
        expect(Object.values(keysByTagName).filter((keys) => Object.keys(keys).length).length > 60).toBe(true);
    });
});

describe("resourceBindingGroupsFromData", () => {
    const componentClassesFolder = `${__dirname}/../classes/system-classes/component-classes`;
    // Reading a resourceBindings key by computed name is fine when the names come from a fixed list in the code, since constructing the component reads them all. It needs declaring when they come from the data.
    const COMPUTED_FROM_A_FIXED_LIST = ["CustomTableArbeidsplasser.ts"];
    const COMPUTED_FROM_THE_DATA = ["CustomGrouplistUtfallSvarType.ts"];

    it("lists every component class that reads resourceBindings keys by computed name", () => {
        const readingByComputedName = readdirSync(componentClassesFolder)
            .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
            .filter((file) => /resourceBindings\?\.\[/.test(readFileSync(`${componentClassesFolder}/${file}`, "utf8")))
            .sort();
        // A new one reads keys a constructed component may not show. Add it to one of the lists above, and to resourceBindingGroupsFromData when the names come from the data.
        expect(readingByComputedName).toEqual([...COMPUTED_FROM_A_FIXED_LIST, ...COMPUTED_FROM_THE_DATA].sort());
    });

    it("declares the groups of every component whose keys come from the data, and of no other", () => {
        expect(Object.keys(resourceBindingGroupsFromData)).toEqual(["custom-grouplist-utfall-svar-type"]);
        expect(Object.keys(resourceBindingGroupsFromData).every((tagName) => tagName in componentMap)).toBe(true);
    });
});

describe("getResourceBindingDefaults", () => {
    it("gives the default for each key, keyed as a layout writes it, even where the component files it under another name", () => {
        // The title is read as resourceBindings.title but kept in the part group, so its default has to be found where it lands.
        expect(getResourceBindingDefaults(CustomTablePart, "custom-table-part")).toEqual({
            emptyFieldText: "resource.emptyFieldText.default",
            "epost.emptyFieldText": "resource.emptyFieldText.default",
            "epost.title": "resource.epostadresse.title",
            "navn.emptyFieldText": "resource.emptyFieldText.default",
            "navn.title": "resource.navn.title",
            "telefonnummer.emptyFieldText": "resource.emptyFieldText.default",
            "telefonnummer.title": "resource.telefonnummer.title",
            title: "resource.tiltakshaver.title"
        });
    });

    it("finds defaults that only getResourceBindings gives, not the constructed component", () => {
        expect(getResourceBindingDefaults(CustomFieldAdresse, "custom-field-adresse")).toEqual({
            emptyFieldText: "resource.emptyFieldText.address",
            title: "resource.adresse.title"
        });
    });

    it("gives null for a key the component reads but adds only when it is set", () => {
        const defaults = getResourceBindingDefaults(CustomGroupSamsvarAnsvarsomraade, "custom-group-samsvar-ansvarsomraade");
        expect(defaults["erAnsvarsomraadetAvsluttet.defaultText"]).toBeNull();
        expect(defaults["erAnsvarsomraadetAvsluttet.trueText"]).toBe("resource.trueText.default");
    });

    it("gives null for each key of a component that has no defaults", () => {
        expect(getResourceBindingDefaults(CustomFieldData, "custom-field-data")).toEqual({ emptyFieldText: null, title: null });
    });

    it("leaves the console as it found it", () => {
        const { warn, error } = console;
        getResourceBindingDefaults(CustomTablePart, "custom-table-part");
        expect(console.warn).toBe(warn);
        expect(console.error).toBe(error);
    });

    it("covers every key getResourceBindingKeys finds, for every component but the fallback", () => {
        const defaultsByTagName = getResourceBindingDefaultsByTagName();
        const keysByTagName = getResourceBindingKeysByTagName();
        expect(Object.keys(defaultsByTagName)).toEqual(Object.keys(keysByTagName));
        for (const [tagName, keys] of Object.entries(keysByTagName)) {
            const paths = Object.entries(keys).flatMap(([key, keysInGroup]) =>
                keysInGroup ? keysInGroup.map((keyInGroup) => `${key}.${keyInGroup}`) : [key]
            );
            expect(Object.keys(defaultsByTagName[tagName] ?? {})).toEqual(paths);
        }
    });
});
