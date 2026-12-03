import type { ComponentProps, ResourceBindingGroup } from "../../../types.ts";
// Dependencies
import { getTextResourceFromResourceBinding, hasValue } from "@arkitektum/altinn-studio-custom-components-utils";

// Classes
import CustomComponent from "../CustomComponent.ts";
import SamsvarAnsvarsomraade from "../../data-classes/SamsvarAnsvarsomraade.ts";

// Global functions
import { getComponentDataValue } from "../../../functions/helpers.ts";
import { hasValidationMessages } from "../../../functions/validations.ts";

// Constants
import { SIMPLE_BINDING_OR_DATA } from "../../../constants/dataModelBindingKeys.ts";

/**
 * The declarations of conformity (samsvarserklæringer) in a form, read as one SamsvarAnsvarsomraade per area of
 * responsibility in the bound list. The component shows the general declaration text, and the text for prosjektering (PRO) or
 * utførelse (UTF) when an area has that function.
 *
 * @param {Object} props - The properties passed to the component.
 * @param {Object} props.resourceValues - Resource values for the component, including title.
 *
 * @property {boolean} isEmpty - Indicates if the data is empty.
 * @property {Array} validationMessages - Validation messages for the component.
 * @property {boolean} hasValidationMessages - Indicates if there are any validation messages.
 * @property {Object} resourceBindings - Resource bindings used in the component.
 * @property {Object} resourceValues - Contains title and data for the component.
 */
export default class CustomGroupSamsvarErklaeringer extends CustomComponent {
    static dataModelBindingKeys = SIMPLE_BINDING_OR_DATA;

    declare resourceBindings: Record<string, ResourceBindingGroup | undefined>;
    declare resourceValues: { title?: unknown; data?: SamsvarAnsvarsomraade[] | string };

    constructor(props: ComponentProps) {
        super(props);
        const resourceBindings = this.getResourceBindings(props);
        const data = this.getValueFromFormData(props, resourceBindings);

        const isEmpty = !this.hasContent(data);
        const validationMessages = this.getValidationMessages(resourceBindings);

        this.isEmpty = isEmpty;
        this.validationMessages = validationMessages;
        this.hasValidationMessages = hasValidationMessages(validationMessages);
        this.resourceBindings = resourceBindings;
        this.resourceValues = {
            title: props?.resourceValues?.title,
            data: isEmpty ? getTextResourceFromResourceBinding(resourceBindings?.erklaeringer?.emptyFieldText) : data
        };
    }

    /**
     * Reads the bound list of areas of responsibility from the form data, as SamsvarAnsvarsomraade instances.
     *
     * @param {Object} props - The properties object containing form data and component information.
     * @param {Object} resourceBindings - The resource bindings used to extract specific data.
     * @returns {SamsvarAnsvarsomraade[]|undefined} The areas of responsibility, or undefined when nothing is bound.
     */
    getValueFromFormData(
        props: ComponentProps,
        resourceBindings?: Record<string, ResourceBindingGroup | undefined>
    ): SamsvarAnsvarsomraade[] | undefined {
        const data = getComponentDataValue(props);
        const ansvarsomraadeList = this.getAnsvarsomraadeListFromData(data, resourceBindings);
        return ansvarsomraadeList;
    }

    /**
     * Converts input data into a list of SamsvarAnsvarsomraade instances.
     *
     * @param {*} data - The input data, expected to be an array of ansvarsomraade objects.
     * @param {*} resourceBindings - Resource bindings to be passed to each SamsvarAnsvarsomraade instance.
     * @returns {SamsvarAnsvarsomraade[]|undefined} An array of SamsvarAnsvarsomraade instances if data is valid, otherwise undefined.
     */
    getAnsvarsomraadeListFromData(data: unknown, resourceBindings?: Record<string, ResourceBindingGroup | undefined>) {
        if (!hasValue(data)) {
            return undefined;
        }
        return Array.isArray(data) ? data.map((ansvarsomraade) => new SamsvarAnsvarsomraade(ansvarsomraade, resourceBindings)) : [];
    }

    /**
     * Generates an object containing resource bindings for various text fields,
     * providing default values if not specified in the props.
     *
     * @param {Object} props - The properties object.
     * @param {Object} [props.resourceBindings] - Resource binding overrides for text fields.
     * @param {Object} [props.resourceBindings.samsvarErklaeringTekst] - Overrides for 'samsvarErklaeringTekst'.
     * @param {Object} [props.resourceBindings.samsvarPROTekst] - Overrides for 'samsvarPROTekst'.
     * @param {Object} [props.resourceBindings.samsvarUTFTekst] - Overrides for 'samsvarUTFTekst'.
     * @param {string} [props.resourceBindings.title] - Title override for 'erklaeringer'.
     * @param {string} [props.resourceBindings.emptyFieldText] - Empty field text override for 'erklaeringer'.
     * @param {Object} [props.resourceValues] - Resource values, used to check for title presence.
     * @param {boolean|string} [props.hideTitle] - If true, hides the title for 'erklaeringer'.
     * @param {boolean|string} [props.hideIfEmpty] - If true, hides the empty field text for 'erklaeringer'.
     * @returns {Object} Resource bindings object with localized text and titles for each field.
     */
    getResourceBindings(props?: ComponentProps) {
        const resourceBindings: Record<string, ResourceBindingGroup> = {
            samsvarErklaeringTekst: {
                title: props?.resourceBindings?.samsvarErklaeringTekst?.title || "resource.samsvarErklaeringTekst.title",
                emptyFieldText: props?.resourceBindings?.samsvarErklaeringTekst?.emptyFieldText || "resource.emptyFieldText.default"
            },
            samsvarPROTekst: {
                title: props?.resourceBindings?.samsvarPROTekst?.title || "resource.samsvarPROTekst.title",
                emptyFieldText: props?.resourceBindings?.samsvarPROTekst?.emptyFieldText || "resource.emptyFieldText.default"
            },
            samsvarUTFTekst: {
                title: props?.resourceBindings?.samsvarUTFTekst?.title || "resource.samsvarUTFTekst.title",
                emptyFieldText: props?.resourceBindings?.samsvarUTFTekst?.emptyFieldText || "resource.emptyFieldText.default"
            }
        };
        if (props?.hideTitle !== true && props?.hideTitle !== "true" && !hasValue(props?.resourceValues?.title)) {
            resourceBindings.erklaeringer = {
                title: props?.resourceBindings?.title || "resource.erklaering.title"
            };
        }
        if (props?.hideIfEmpty !== true && props?.hideIfEmpty !== "true") {
            resourceBindings.erklaeringer = {
                ...resourceBindings.erklaeringer,
                emptyFieldText: props?.resourceBindings?.emptyFieldText || "resource.emptyFieldText.default"
            };
        }
        return resourceBindings;
    }

    /**
     * Retrieves the component usage, which is an array of custom component names that this class utilizes.
     *
     * @returns {Array<string>} An array of custom component names used by this class.
     */
    getComponentUsage(): string[] {
        return ["custom-feedbacklist-validation-messages", "custom-header-text", "custom-paragraph", "custom-paragraph-text"];
    }
}
