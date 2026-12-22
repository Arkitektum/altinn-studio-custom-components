import type { ComponentProps } from "../../../types.ts";
// Dependencies
import { getValueFromDataKey, hasValue } from "@arkitektum/altinn-studio-custom-components-utils";

// Classes
import CustomComponent from "../CustomComponent.ts";

// Global functions
import { getComponentDataValue, getComponentResourceValue } from "../../../functions/helpers.ts";

// Constants
import { SIMPLE_BINDING_OR_DATA } from "../../../constants/dataModelBindingKeys.ts";

/**
 * CustomListData is a custom component class that handles list data extraction and resource value management.
 * It extends the CustomComponent class and provides utility methods for working with form data and list items.
 *
 * @class
 * @extends CustomComponent
 *
 * @param {Object} props - The properties used to initialize the component.
 * @param {*} [props.itemKey] - Optional key to retrieve specific list items from the data.
 *
 * @property {boolean} isEmpty - Indicates whether the data is empty.
 * @property {Object} resourceValues - Contains resource values for the component, such as title and data/empty text.
 *
 * @method hasContent Checks if the provided data has a value.
 * @method getListItemsFromKey Extracts values from a list of objects based on a specified key.
 * @method getValueFromFormData Retrieves a value from the form data based on the provided props.
 */
export default class CustomListData extends CustomComponent {
    static dataModelBindingKeys = SIMPLE_BINDING_OR_DATA;

    declare resourceValues: { title?: unknown; data?: unknown };

    constructor(props: ComponentProps) {
        super(props);
        const data = this.getValueFromFormData(props);
        const isEmpty = !this.hasContent(data);

        this.isEmpty = isEmpty;
        this.resourceValues = {
            title: !props?.hideTitle && getComponentResourceValue(props, "title"),
            data: isEmpty ? getComponentResourceValue(props, "emptyFieldText") : data
        };
    }

    /**
     * Extracts values from a list of objects based on a specified key.
     *
     * @param {Array<Object>} items - The list of objects to extract values from.
     * @param {string} itemKey - The key whose values need to be extracted, as a dot-separated path (e.g. "type.kodebeskrivelse").
     * @returns {Array<*>} An array of values corresponding to the specified key from each object in the list.
     */
    getListItemsFromKey(items: unknown, itemKey: string): unknown[] {
        return Array.isArray(items) && items.length ? items.map((item) => getValueFromDataKey(item, itemKey)) : [];
    }

    /**
     * Retrieves a value from the form data based on the provided props.
     * If an item key is present in props, it returns the list items corresponding to that key.
     * Otherwise, it returns the entire component data value. Items without a value are left out of a list, since each
     * would be drawn as an empty bullet.
     *
     * @param {Object} props - The properties containing form data and optional item key.
     * @param {string} [props.itemKey] - Optional key to retrieve specific list items.
     * @returns {*} The value from the form data, with the items' values when there is an item key.
     */
    getValueFromFormData(props: ComponentProps): unknown {
        const data = getComponentDataValue(props);
        const items = props?.itemKey ? this.getListItemsFromKey(data, props.itemKey) : data;
        return Array.isArray(items) ? items.filter((item) => hasValue(item)) : items;
    }

    /**
     * Retrieves the component usage, which is an array of custom component names that this class utilizes.
     *
     * @returns {Array<string>} An array of custom component names used by this class.
     */
    getComponentUsage(): string[] {
        return ["custom-field", "custom-list"];
    }
}
