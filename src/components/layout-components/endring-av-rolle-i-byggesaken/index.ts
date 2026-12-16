// Dependencies
import { appendChildren } from "@arkitektum/altinn-studio-custom-components-utils";

// Global functions
import { renderCustomComponent } from "../../../functions/componentRenderHelpers.ts";
import { renderFeedbackListElement } from "../../../functions/feedbackHelpers.ts";
import { renderLayoutContainerElement } from "../../../functions/helpers.ts";

// Local functions
import {
    renderEndringAvRolleIByggesakenHeader,
    renderEndringAvRolleIByggesakenSubheader,
    renderEndringMeldtAv,
    renderEndringMeldtAvAdresse,
    renderEndringMeldtAvKontaktperson,
    renderErklaeringHeader,
    renderErklaeringHeaderDescription,
    renderGjelderFraDato,
    renderKommunensSaksnummer,
    renderRolleendringerElement,
    renderSoeknadGjelderBrukTiltaksformaalElement,
    renderSoeknadGjelderTypeElement
} from "./renderers.ts";

export default customElements.define(
    "custom-endring-av-rolle-i-byggesaken",
    class extends HTMLElement {
        connectedCallback() {
            renderCustomComponent(this, {
                type: "layout",
                render: (host, component) => {
                    const layoutContainerElement = renderLayoutContainerElement();

                    const headerElement = renderEndringAvRolleIByggesakenHeader(component, "h1");
                    const subheaderElement = renderEndringAvRolleIByggesakenSubheader(component);

                    const kommunensSaksnummerElement = renderKommunensSaksnummer(component);
                    const gjelderFraDatoElement = renderGjelderFraDato(component);

                    const soeknadGjelderTypeElement = renderSoeknadGjelderTypeElement(component);
                    const soeknadGjelderBrukTiltaksformaalElement = renderSoeknadGjelderBrukTiltaksformaalElement(component);

                    const rolleendringerElement = renderRolleendringerElement(component);

                    const endringMeldtAvElement = renderEndringMeldtAv(component);
                    const endringMeldtAvAdresseElement = renderEndringMeldtAvAdresse(component);
                    const endringMeldtAvKontaktpersonElement = renderEndringMeldtAvKontaktperson(component);

                    const erklaeringHeaderElement = renderErklaeringHeader(component);
                    const erklaeringHeaderDescriptionElement = renderErklaeringHeaderDescription(component);

                    const validationFeedbackListElement = renderFeedbackListElement(component?.validationMessages);

                    // Header
                    appendChildren(layoutContainerElement, [headerElement, subheaderElement]);

                    // Kommunens saksnummer and the date the change applies from
                    appendChildren(layoutContainerElement, [kommunensSaksnummerElement, gjelderFraDatoElement]);

                    // Søknaden gjelder
                    appendChildren(layoutContainerElement, [soeknadGjelderTypeElement, soeknadGjelderBrukTiltaksformaalElement]);

                    // Rolleendringer
                    appendChildren(layoutContainerElement, [rolleendringerElement]);

                    // Endring meldt av
                    appendChildren(layoutContainerElement, [endringMeldtAvElement, endringMeldtAvAdresseElement, endringMeldtAvKontaktpersonElement]);

                    // Erklæring
                    appendChildren(layoutContainerElement, [erklaeringHeaderElement, erklaeringHeaderDescriptionElement]);

                    // Append the validation feedback list element if there are validation messages
                    appendChildren(layoutContainerElement, [validationFeedbackListElement]);

                    host.appendChild(layoutContainerElement);
                }
            });
        }
    }
);
