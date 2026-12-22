import type { ComponentProps } from "../../../types.ts";
import type { PartProps } from "../../data-classes/Part.ts";
// Dependencies
import { getTextResourceFromResourceBinding } from "@arkitektum/altinn-studio-custom-components-utils";

// Classes
import CustomComponent from "../CustomComponent.ts";
import Part from "../../data-classes/Part.ts";

// Global functions
import { getComponentDataValue } from "../../../functions/helpers.ts";

// Constants
import { SIMPLE_BINDING_OR_DATA } from "../../../constants/dataModelBindingKeys.ts";

/**
 * CustomFieldPartNavn is a custom component class for handling and formatting part names,
 * optionally including organization numbers, and managing resource values for display.
 *
 * @extends CustomComponent
 *
 * @param {Object} props - The properties for the component, including resource bindings and form data.
 * @property {boolean} isEmpty - Indicates if the component's data is empty.
 * @property {Object} resourceValues - Contains localized resource values for title and data.
 * @property {string} resourceValues.title - The localized title for the component.
 * @property {string} resourceValues.data - The formatted name or empty field text.
 */
export default class CustomFieldPartNavn extends CustomComponent {
    static dataModelBindingKeys = SIMPLE_BINDING_OR_DATA;

    declare resourceValues: { title?: unknown; data?: string };

    constructor(props: ComponentProps) {
        super(props);
        const data = this.getValueFromFormData(props);

        const isEmpty = !this.hasContent(data);

        this.isEmpty = isEmpty;
        this.resourceValues = {
            title: !props?.hideTitle && getTextResourceFromResourceBinding(props?.resourceBindings?.title),
            data: isEmpty ? getTextResourceFromResourceBinding(props?.resourceBindings?.emptyFieldText) : data
        };
    }

    /**
     * Formats the name of a part and optionally includes the organization number, on a line of its own after its label.
     *
     * @param {Object} part - The part object containing the name and organization number.
     * @param {string} part.navn - The name of the part.
     * @param {string} [part.organisasjonsnummer] - The organization number of the part.
     * @param {boolean} hideOrgNr - Flag to determine whether to hide the organization number.
     * @returns {string} The formatted name, optionally including the organization number.
     */
    formatName(part?: { navn?: string | null; organisasjonsnummer?: string | null }, hideOrgNr?: boolean): string {
        if (!part?.navn) {
            return "";
        }

        let result = part.navn;

        if (!hideOrgNr && part.organisasjonsnummer) {
            result += `\n${getTextResourceFromResourceBinding("resource.organisasjonsnummer.title")}: ${part.organisasjonsnummer}`;
        }

        return result;
    }

    /**
     * Retrieves and formats the name value from the form data.
     *
     * @param {Object} props - The properties containing form data and component context.
     * @returns {string} The formatted name value based on the form data and configuration.
     */
    getValueFromFormData(props: ComponentProps): string {
        const data = getComponentDataValue(props);
        const part = new Part(data as PartProps | undefined);
        const name = this.formatName(part, this.hideOrgNr);
        return name;
    }

    /**
     * Retrieves the component usage, which is an array of custom component names that this class utilizes.
     *
     * @returns {Array<string>} An array of custom component names used by this class.
     */
    getComponentUsage(): string[] {
        return ["custom-field"];
    }
}
