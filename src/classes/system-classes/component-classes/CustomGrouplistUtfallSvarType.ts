import type { ComponentProps, ResourceBindingGroup } from "../../../types.ts";
import type { UtfallSvarProps } from "../../data-classes/UtfallSvar.ts";
// Dependencies
import { hasValue } from "@arkitektum/altinn-studio-custom-components-utils";

// Classes
import CustomComponent from "../CustomComponent.ts";
import UtfallSvar from "../../data-classes/UtfallSvar.ts";

// Global functions
import { getComponentDataValue, getComponentResourceValue } from "../../../functions/helpers.ts";

// Constants
import { SIMPLE_BINDING_OR_DATA } from "../../../constants/dataModelBindingKeys.ts";

/**
 * CustomGrouplistUtfallSvarType is a custom component class that extends CustomComponent.
 * It processes form data, groups array items by their "UtfallType", and manages resource values for display.
 *
 * @class
 * @extends CustomComponent
 *
 * @param {Object} props - The properties passed to the component.
 * @property {boolean} isEmpty - Indicates if the component data is empty.
 * @property {Object} resourceValues - Contains resource values for title and data display.
 *
 */
export default class CustomGrouplistUtfallSvarType extends CustomComponent {
    static dataModelBindingKeys = SIMPLE_BINDING_OR_DATA;

    /**
     * The ids this component builds from the form data, which no layout names: the default title of each utfall type's
     * group, `resource.utfallBesvarelse.utfallSvar.<type>.header`, with the type's code in lower case.
     */
    static formDataResourceIdPattern = /^resource\.utfallBesvarelse\.utfallSvar\.[^.]+\.header$/;

    declare resourceValues: { data?: unknown };
    declare resourceBindings: Record<string, ResourceBindingGroup | undefined>;

    constructor(props: ComponentProps) {
        super(props);
        const data = this.getValueFromFormData(props);
        const resourceBindings = this.getResourceBindings(props);

        const isEmpty = !this.hasContent(data);

        this.isEmpty = isEmpty;
        this.resourceBindings = resourceBindings;
        this.resourceValues = {
            data: isEmpty ? getComponentResourceValue(props, "emptyFieldText") : data
        };
    }

    /**
     * Retrieves the component data value from the provided props and groups array items by their "UtfallType".
     *
     * @param {Object} props - The properties containing form data for the component.
     * @returns {Object} The grouped array items, organized by "UtfallType".
     */
    getValueFromFormData(props: ComponentProps): unknown {
        const data = getComponentDataValue(props);
        return this.groupArrayItemsByUtfallType(data);
    }

    /**
     * Groups an array of items by the `utfallType.kodeverdi` property
     * and sorts items inside each group by utfall status.
     *
     * Order:
     * 1. besvares nå
     * 2. besvares senere
     * 3. besvart tidligere
     */
    groupArrayItemsByUtfallType(array: unknown): Record<string, UtfallSvar[]> {
        if (!hasValue(array)) return {};

        const grouped = (array as UtfallSvarProps[]).reduce((acc: Record<string, UtfallSvar[]>, obj) => {
            const key = obj?.utfallType?.kodeverdi;
            if (!key?.length) return acc;

            if (!acc[key]) {
                acc[key] = [];
            }

            acc[key]!.push(new UtfallSvar(obj));

            return acc;
            // No prototype, so a code value that names one of Object's own properties ("constructor", "__proto__") is
            // just another group, rather than an existing non-array that push throws on.
        }, Object.create(null));

        const getSortPriority = (item: UtfallSvar) => {
            if (item.erUtfallBesvart) return 2; // besvart tidligere
            if (item.erUtfallBesvaresSenere) return 1; // besvares senere
            return 0; // besvares nå
        };

        Object.values(grouped).forEach((group) => {
            group.sort((a, b) => getSortPriority(a) - getSortPriority(b));
        });

        return grouped;
    }

    /**
     * Generates an object containing resource bindings for various fields based on the provided props.
     * Default resource keys are used if specific bindings are not provided in props.
     * Dynamically adds resource bindings for each key found in form data.
     * Optionally includes empty field text based on props configuration.
     *
     * @param {Object} props - The properties object containing resourceBindings and configuration flags.
     * @param {Object} [props.resourceBindings] - Custom resource bindings for fields.
     * @param {boolean|string} [props.hideIfEmpty] - If true, omits the emptyFieldText binding.
     * @returns {Object} An object mapping field names to their resource bindings.
     */
    getResourceBindings(props: ComponentProps) {
        const resourceBindings: Record<string, ResourceBindingGroup> = {
            utfallSvarStatus: {
                title: props?.resourceBindings?.utfallSvarStatus?.title || "resource.status.title",
                status: props?.resourceBindings?.utfallSvarStatus?.status || "resource.utfallBesvarelse.utfallSvar.status",
                erUtfallBesvaresSenere:
                    props?.resourceBindings?.utfallSvarStatus?.erUtfallBesvaresSenere ||
                    "resource.utfallBesvarelse.utfallSvar.erUtfallBesvaresSenere",
                erUtfallBesvart: props?.resourceBindings?.utfallSvarStatus?.erUtfallBesvart || "resource.utfallBesvarelse.utfallSvar.erUtfallBesvart"
            },
            tema: {
                title: props?.resourceBindings?.tema?.title || "resource.tema.title"
            },
            kommentar: {
                title: props?.resourceBindings?.kommentar?.title || "resource.kommentar.title"
            },
            vedleggsliste: {
                title: props?.resourceBindings?.vedleggsliste?.title || "resource.vedlegg.title"
            },
            utfallSvarType: {}
        };
        const data = this.getValueFromFormData(props);
        if (typeof data === "object" && hasValue(data)) {
            for (const utfallType of Object.keys(data as object)) {
                if (utfallType?.toLocaleLowerCase().length) {
                    resourceBindings[utfallType?.toLocaleLowerCase()] = {
                        title:
                            props?.resourceBindings?.[utfallType?.toLocaleLowerCase()]?.title ||
                            `resource.utfallBesvarelse.utfallSvar.${utfallType?.toLowerCase()}.header`
                    };
                }
            }
        }
        if (props?.hideIfEmpty !== true && props?.hideIfEmpty !== "true") {
            resourceBindings.utfallSvarType = {
                ...resourceBindings.utfallSvarType,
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
        return ["custom-group-utfall-svar-type"];
    }
}
