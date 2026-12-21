// Global functions
import { renderCustomComponent } from "../../../functions/componentRenderHelpers.ts";

// Local functions
import { renderPartTable } from "./renderers.ts";

// Stylesheet
import "./styles.css";

export default customElements.define(
    "custom-table-part-gjennomfoeringsplan",
    class extends HTMLElement {
        connectedCallback() {
            renderCustomComponent(this, {
                type: "data",
                hideWhenEmptyByDefault: true,
                withFeedback: true,
                render: (host, component) => {
                    const partTable = renderPartTable(component);
                    host.appendChild(partTable);
                }
            });
        }
    }
);
