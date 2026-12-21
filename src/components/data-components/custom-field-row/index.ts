// Global functions
import { renderCustomComponent } from "../../../functions/componentRenderHelpers.ts";

// Local functions
import { renderFieldRowElement } from "./renderers.ts";

// Stylesheet
import "./styles.css";

export default customElements.define(
    "custom-field-row",
    class extends HTMLElement {
        connectedCallback() {
            renderCustomComponent(this, {
                type: "data",
                render: (host, component) => host.appendChild(renderFieldRowElement(component))
            });
        }
    }
);
