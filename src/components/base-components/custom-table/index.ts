// Global functions
import { renderCustomComponent } from "../../../functions/componentRenderHelpers.ts";

// Local functions
import { renderTableElement } from "./renderers.ts";

// Stylesheet
import "./styles.css";

export default customElements.define(
    "custom-table",
    class extends HTMLElement {
        connectedCallback() {
            renderCustomComponent(this, {
                type: "base",
                render: (host, component) => {
                    const tableElement = renderTableElement(component);
                    host.innerHTML = "";
                    host.appendChild(tableElement);
                }
            });
        }
    }
);
