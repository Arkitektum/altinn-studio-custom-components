import type { ComponentProps } from "../../../types.ts";
// Classes
import CustomComponent from "../CustomComponent.ts";

// Global functions
import { getComponentResourceValue } from "../../../functions/helpers.ts";

// Constants
import { NO_DATA_MODEL_BINDINGS } from "../../../constants/dataModelBindingKeys.ts";

/**
 * CustomParagraphText is a custom component class that handles paragraph text with localization support.
 * It extends the CustomComponent base class and manages resource values for the component's title.
 *
 * @class
 * @extends CustomComponent
 *
 * @param {Object} props - The properties object for the component.
 *
 * @property {Object} resourceValues - Contains the component's title.
 */
export default class CustomParagraphText extends CustomComponent {
    static dataModelBindingKeys = NO_DATA_MODEL_BINDINGS;

    declare resourceValues: { title?: unknown };

    constructor(props: ComponentProps) {
        super(props);
        this.resourceValues = {
            title: getComponentResourceValue(props, "title")
        };
    }

    /**
     * Retrieves the component usage, which is an array of custom component names that this class utilizes.
     *
     * @returns {Array<string>} An array of custom component names used by this class.
     */
    getComponentUsage(): string[] {
        return ["custom-paragraph"];
    }
}
