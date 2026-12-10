import type { ComponentProps, DataModelBindingKeys } from "../../../types.ts";
// Dependencies
import { hasValue } from "@arkitektum/altinn-studio-custom-components-utils";

// Classes
import CustomComponent from "../CustomComponent.ts";
import Dispensasjon from "../../layout-classes/Dispensasjon.ts";

// Global functions
import { getComponentResourceValue } from "../../../functions/helpers.ts";
import { hasValidationMessages } from "../../../functions/validations.ts";

/**
 * CustomDispensasjon is a custom component class for handling "dispensasjon" (exemption) data and logic.
 * It extends the CustomComponent class and provides methods for:
 *   - Extracting and validating data from form input
 *   - Checking if the data is empty or matches specific types
 *   - Retrieving and mapping resource bindings for localization
 *   - Collecting validation messages based on missing text resources
 *
 * @class
 * @extends CustomComponent
 *
 * @param {Object} props - The properties object containing form data and configuration.
 * @param {*} props.formData - The form data to be validated and used for instantiation.
 *
 * @property {boolean} isEmpty - Indicates if the data is empty.
 * @property {boolean} isPlanBestemmelseType - Indicates if the data matches a plan bestemmelse type.
 * @property {boolean} isAndrePlanbestemmelser - Indicates if the data corresponds to "Andre Planbestemmelser" type.
 * @property {boolean} isAnnetLovForskrift - Indicates if the data corresponds to "Annet Lov Forskrift" type.
 * @property {Array|string|boolean} validationMessages - Validation messages for missing text resources.
 * @property {boolean} hasValidationMessages - Indicates if there are validation messages.
 * @property {Object} resourceBindings - Mapped resource binding keys for localization.
 * @property {Object} resourceValues - Values for resource bindings, including fallback for empty data.
 */
export default class CustomDispensasjon extends CustomComponent {
    static dataModelBindingKeys: DataModelBindingKeys = {
        expected: [
            "begrunnelse",
            "beregningsregelGradAvUtnytting",
            "bestemmelsesoverskrift",
            "bestemmelsestekst",
            "bestemmelsestype",
            "dispensasjonsbeskrivelse",
            "dispensasjonsreferanse",
            "dispensasjonstema",
            "eiendomByggested",
            "generelleVilkaar",
            "gradAvUtnytting",
            "kommunensSaksnummer",
            "metadata",
            "nasjonalArealplanId",
            "paragrafnummer",
            "plannavn",
            "stedfesting",
            "tiltakshaver",
            "tiltakstyper",
            "varighet"
        ],
        optional: ["annetTema", "ansvarligSoeker"],
        deprecated: {}
    };

    declare isAndrePlanbestemmelser: boolean;
    declare isAnnetLovForskrift: boolean;

    declare resourceValues: { data?: Dispensasjon | string };

    constructor(props: ComponentProps) {
        super(props);
        const data = this.getValueFromFormData(props);
        const resourceBindings = this.getResourceBindings(props);

        const isEmpty = !this.hasContent(data);
        const isAndrePlanbestemmelser = this.dataIsAndrePlanbestemmelser(data);
        const isAnnetLovForskrift = this.dataIsAnnetLovForskrift(data);
        const validationMessages = this.getValidationMessages(resourceBindings);

        this.isEmpty = isEmpty;
        this.isAndrePlanbestemmelser = isAndrePlanbestemmelser;
        this.isAnnetLovForskrift = isAnnetLovForskrift;
        this.validationMessages = validationMessages;
        this.hasValidationMessages = hasValidationMessages(validationMessages);
        this.resourceBindings = resourceBindings;
        this.resourceValues = {
            data: isEmpty ? getComponentResourceValue(props, "emptyFieldText") : data
        };
    }

    /**
     * Retrieves a value from the provided form data and returns a new Dispensasjon instance if the data is valid.
     *
     * @param {Object} props - The properties object containing form data.
     * @param {*} props.formData - The form data to be validated and used for instantiation.
     * @returns {Dispensasjon|undefined} A new Dispensasjon instance if form data is present, otherwise undefined.
     */
    getValueFromFormData(props: ComponentProps): Dispensasjon | undefined {
        return hasValue(props?.formData) ? new Dispensasjon(props.formData) : undefined;
    }

    /**
     * Checks if the given dispensasjon object has a dispensasjonstema code value
     * that matches "andrePlanbestemmelser".
     *
     * @param {Object} data - The dispensasjon object to check.
     * @param {Object} [data.dispensasjonstema] - The object containing the title of the dispensasjon.
     * @param {string} [data.dispensasjonstema.kodeverdi] - The code value of the dispensasjon title.
     * @returns {boolean} - Returns true if the code value matches "andrePlanbestemmelser", otherwise false.
     */
    dataIsAndrePlanbestemmelser(data: unknown): boolean {
        return (data as Dispensasjon)?.dispensasjonstema?.kodeverdi?.toUpperCase() === "ANDREPLANBESTEMMELSER";
    }

    /**
     * Checks if the given dispensasjon object has a dispensasjonstema code value
     * that matches "annetLovForskrift".
     *
     * @param {Object} data - The dispensasjon object to check.
     * @param {Object} [data.dispensasjonstema] - The object containing the title of the dispensasjon.
     * @param {string} [data.dispensasjonstema.kodeverdi] - The code value of the dispensasjon title.
     * @returns {boolean} - Returns true if the code value matches "annetLovForskrift", otherwise false.
     */
    dataIsAnnetLovForskrift(data: unknown): boolean {
        return (data as Dispensasjon)?.dispensasjonstema?.kodeverdi?.toUpperCase() === "ANNETLOVFORSKRIFT";
    }

    /**
     * Retrieves and maps resource binding keys for localization based on provided properties.
     *
     * @param {Object} props - The properties object containing resource binding information.
     * @returns {Object} An object containing mapped resource binding keys for localization.
     */
    getResourceBindings(props?: ComponentProps) {
        return {
            dispensasjonssoeknadHeader: {
                title: props?.resourceBindings?.dispensasjonssoeknadHeader?.title || "resource.dispensasjonssoeknad.title",
                annetTema: props?.resourceBindings?.dispensasjonssoeknadHeader?.annetTema || "resource.annet.title"
            },
            dispensasjonsreferanse: {
                title: props?.resourceBindings?.dispensasjonsreferanse?.title || "resource.dispensasjonsreferanse.title"
            },
            metadataFtbId: {
                title: props?.resourceBindings?.metadataFtbId?.title || "resource.ftId.title"
            },
            kommunensSaksnummer: {
                title: props?.resourceBindings?.kommunensSaksnummer?.title || "resource.kommunensSaksnummer.title"
            },
            soeknadGjelderHeader: {
                title: props?.resourceBindings?.soeknadGjelderHeader?.title || "resource.soeknadGjelder.title"
            },
            eiendomByggested: {
                title: props?.resourceBindings?.eiendomByggested?.title || "resource.eiendomByggested.title"
            },
            adresse: {
                title: props?.resourceBindings?.adresse?.title || "resource.adresse.title",
                emptyFieldText: props?.resourceBindings?.adresse?.emptyFieldText || "resource.emptyFieldText.address"
            },
            eiendomsidentifikasjonGaardsnummer: {
                title: props?.resourceBindings?.eiendomsidentifikasjonGaardsnummer?.title || "resource.eiendom.gaardsnummer.title",
                emptyFieldText: props?.resourceBindings?.eiendomsidentifikasjonGaardsnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            eiendomsidentifikasjonBruksnummer: {
                title: props?.resourceBindings?.eiendomsidentifikasjonBruksnummer?.title || "resource.eiendom.bruksnummer.title",
                emptyFieldText: props?.resourceBindings?.eiendomsidentifikasjonBruksnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            eiendomsidentifikasjonSeksjonsnummer: {
                title: props?.resourceBindings?.eiendomsidentifikasjonSeksjonsnummer?.title || "resource.eiendom.seksjonsnummer.title",
                emptyFieldText: props?.resourceBindings?.eiendomsidentifikasjonSeksjonsnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            eiendomsidentifikasjonFestenummer: {
                title: props?.resourceBindings?.eiendomsidentifikasjonFestenummer?.title || "resource.eiendom.festenummer.title",
                emptyFieldText: props?.resourceBindings?.eiendomsidentifikasjonFestenummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            bolignummer: {
                title: props?.resourceBindings?.bolignummer?.title || "resource.eiendom.bolignummer.title",
                emptyFieldText: props?.resourceBindings?.bolignummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            bygningsnummer: {
                title: props?.resourceBindings?.bygningsnummer?.title || "resource.eiendom.bygningsnummer.title",
                emptyFieldText: props?.resourceBindings?.bygningsnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            tiltakstyperHeader: {
                title: props?.resourceBindings?.tiltakstyperHeader?.title || "resource.tiltakByggeplaner.title"
            },
            tiltakstyperKode: {
                title: props?.resourceBindings?.tiltakstyperKode?.title || "resource.tiltakstyper.type.kode.title"
            },
            ansvarligSoeker: {
                title: props?.resourceBindings?.ansvarligSoeker?.title || "resource.ansvarligSoeker.title"
            },
            ansvarligSoekerNavn: {
                title: props?.resourceBindings?.ansvarligSoekerNavn?.title || "resource.navn.title",
                emptyFieldText: props?.resourceBindings?.ansvarligSoekerNavn?.emptyFieldText || "resource.emptyFieldText.default"
            },
            ansvarligSoekerTelefonnummer: {
                title: props?.resourceBindings?.ansvarligSoekerTelefonnummer?.title || "resource.telefonnummer.title",
                emptyFieldText: props?.resourceBindings?.ansvarligSoekerTelefonnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            ansvarligSoekerEpost: {
                title: props?.resourceBindings?.ansvarligSoekerEpost?.title || "resource.epostadresse.title",
                emptyFieldText: props?.resourceBindings?.ansvarligSoekerEpost?.emptyFieldText || "resource.emptyFieldText.default"
            },
            ansvarligSoekerAdresse: {
                title: props?.resourceBindings?.ansvarligSoekerAdresse?.title || "resource.adresse.title"
            },
            ansvarligSoekerKontaktperson: {
                title: props?.resourceBindings?.ansvarligSoekerKontaktperson?.title || "resource.kontaktpersonForAnsvarligSoeker.title"
            },
            ansvarligSoekerKontaktpersonNavn: {
                title: props?.resourceBindings?.ansvarligSoekerKontaktpersonNavn?.title || "resource.navn.title",
                emptyFieldText: props?.resourceBindings?.ansvarligSoekerKontaktpersonNavn?.emptyFieldText || "resource.emptyFieldText.default"
            },
            ansvarligSoekerKontaktpersonTelefonnummer: {
                title: props?.resourceBindings?.ansvarligSoekerKontaktpersonTelefonnummer?.title || "resource.telefonnummer.title",
                emptyFieldText:
                    props?.resourceBindings?.ansvarligSoekerKontaktpersonTelefonnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            ansvarligSoekerKontaktpersonEpost: {
                title: props?.resourceBindings?.ansvarligSoekerKontaktpersonEpost?.title || "resource.epostadresse.title",
                emptyFieldText: props?.resourceBindings?.ansvarligSoekerKontaktpersonEpost?.emptyFieldText || "resource.emptyFieldText.default"
            },
            ansvarligSoekerKontaktpersonAdresse: {
                title: props?.resourceBindings?.ansvarligSoekerKontaktpersonAdresse?.title || "resource.adresse.title"
            },
            tiltakshaver: {
                title: props?.resourceBindings?.tiltakshaver?.title || "resource.tiltakshaver.title"
            },
            tiltakshaverNavn: {
                title: props?.resourceBindings?.tiltakshaverNavn?.title || "resource.navn.title",
                emptyFieldText: props?.resourceBindings?.tiltakshaverNavn?.emptyFieldText || "resource.emptyFieldText.default"
            },
            tiltakshaverTelefonnummer: {
                title: props?.resourceBindings?.tiltakshaverTelefonnummer?.title || "resource.telefonnummer.title",
                emptyFieldText: props?.resourceBindings?.tiltakshaverTelefonnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            tiltakshaverEpost: {
                title: props?.resourceBindings?.tiltakshaverEpost?.title || "resource.epostadresse.title",
                emptyFieldText: props?.resourceBindings?.tiltakshaverEpost?.emptyFieldText || "resource.emptyFieldText.default"
            },
            tiltakshaverAdresse: {
                title: props?.resourceBindings?.tiltakshaverAdresse?.title || "resource.adresse.title"
            },
            tiltakshaverKontaktperson: {
                title: props?.resourceBindings?.tiltakshaverKontaktperson?.title || "resource.kontaktpersonForTiltakshaver.title"
            },
            tiltakshaverKontaktpersonNavn: {
                title: props?.resourceBindings?.tiltakshaverKontaktpersonNavn?.title || "resource.navn.title",
                emptyFieldText: props?.resourceBindings?.tiltakshaverKontaktpersonNavn?.emptyFieldText || "resource.emptyFieldText.default"
            },
            tiltakshaverKontaktpersonTelefonnummer: {
                title: props?.resourceBindings?.tiltakshaverKontaktpersonTelefonnummer?.title || "resource.telefonnummer.title",
                emptyFieldText: props?.resourceBindings?.tiltakshaverKontaktpersonTelefonnummer?.emptyFieldText || "resource.emptyFieldText.default"
            },
            tiltakshaverKontaktpersonEpost: {
                title: props?.resourceBindings?.tiltakshaverKontaktpersonEpost?.title || "resource.epostadresse.title",
                emptyFieldText: props?.resourceBindings?.tiltakshaverKontaktpersonEpost?.emptyFieldText || "resource.emptyFieldText.default"
            },
            tiltakshaverKontaktpersonAdresse: {
                title: props?.resourceBindings?.tiltakshaverKontaktpersonAdresse?.title || "resource.adresse.title"
            },
            dispensasjonsbeskrivelse: {
                title: props?.resourceBindings?.dispensasjonsbeskrivelse?.title || "resource.dispensasjonsbeskrivelse.title"
            },
            beregningsregelGradAvUtnytting: {
                title: props?.resourceBindings?.beregningsregelGradAvUtnytting?.title || "resource.beregningsregelGradAvUtnytting.title"
            },
            gradAvUtnytting: {
                title: props?.resourceBindings?.gradAvUtnytting?.title || "resource.gradAvUtnytting.title"
            },
            dispensasjonFraHeader: {
                title: props?.resourceBindings?.dispensasjonFraHeader?.title || "resource.bestemmelse.title"
            },
            plannavn: {
                title: props?.resourceBindings?.plannavn?.title || "resource.navn.title"
            },
            nasjonalArealplanIdPlanIdentifikasjon: {
                title:
                    props?.resourceBindings?.nasjonalArealplanIdPlanIdentifikasjon?.title ||
                    "resource.dispensasjonFra.nasjonalArealplanId.planidentifikasjon.title"
            },
            bestemmelsestype: {
                title: props?.resourceBindings?.bestemmelsestype?.title || "resource.bestemmelsestype.title"
            },
            paragrafnummer: {
                title: props?.resourceBindings?.paragrafnummer?.title || "resource.planbestemmelse.title"
            },
            bestemmelsesoverskrift: {
                title: props?.resourceBindings?.bestemmelsesoverskrift?.title || "resource.overskrift.title"
            },
            bestemmelsestekst: {
                title: props?.resourceBindings?.bestemmelsestekst?.title || "resource.bestemmelsestekst.title"
            },
            stedfesting: {
                title: props?.resourceBindings?.stedfesting?.title || "resource.stedfesting.title"
            },
            stedfestingPosisjonKoordinatsystem: {
                title: props?.resourceBindings?.stedfestingPosisjonKoordinatsystem?.title || "resource.koordinatsystem.title"
            },
            stedfestingPosisjonKoordinater: {
                title: props?.resourceBindings?.stedfestingPosisjonKoordinater?.title || "resource.koordinater.title"
            },
            stedfestingVertikalnivaa: {
                title: props?.resourceBindings?.stedfestingVertikalnivaa?.title || "resource.vertikalnivaa.title"
            },
            varighet: {
                title: props?.resourceBindings?.varighet?.title || "resource.varighet.title"
            },
            varighetOenskesVarigDispensasjon: {
                trueText: props?.resourceBindings?.varighetOenskesVarigDispensasjon?.trueText || "resource.varighet.oenskesVarigDispensasjon.trueText"
            },
            varighetOensketVarighetTil: {
                title: props?.resourceBindings?.varighetOensketVarighetTil?.title || "resource.varighet.oensketVarighetTil.title"
            },
            begrunnelse: {
                title: props?.resourceBindings?.begrunnelse?.title || "resource.begrunnelse.title"
            },
            begrunnelseHensynBakBestemmelsen: {
                title: props?.resourceBindings?.begrunnelseHensynBakBestemmelsen?.title || "resource.begrunnelse.hensynBakBestemmelsen.title"
            },
            begrunnelseVurderingHensynBakBestemmelsen: {
                title:
                    props?.resourceBindings?.begrunnelseVurderingHensynBakBestemmelsen?.title ||
                    "resource.begrunnelse.vurderingHensynBakBestemmelsen.title"
            },
            begrunnelseVurderingHensynOverordnet: {
                title: props?.resourceBindings?.begrunnelseVurderingHensynOverordnet?.title || "resource.begrunnelse.vurderingHensynOverordnet.title"
            },
            begrunnelseFordeler: {
                title: props?.resourceBindings?.begrunnelseFordeler?.title || "resource.begrunnelse.fordeler.title"
            },
            begrunnelseUlemper: {
                title: props?.resourceBindings?.begrunnelseUlemper?.title || "resource.begrunnelse.ulemper.title"
            },
            begrunnelseSamletBegrunnelse: {
                title: props?.resourceBindings?.begrunnelseSamletBegrunnelse?.title || "resource.begrunnelse.samletBegrunnelse.title"
            },
            generelleVilkaarNorskSvenskDansk: {
                title: props?.resourceBindings?.generelleVilkaarNorskSvenskDansk?.title || "resource.erklaering.title",
                trueText:
                    props?.resourceBindings?.generelleVilkaarNorskSvenskDansk?.trueText || "resource.generelleVilkaar.norskSvenskDansk.true.title"
            }
        };
    }

    /**
     * Retrieves the component usage, which is an array of custom component names that this class utilizes.
     *
     * @returns {Array<string>} An array of custom component names used by this class.
     */
    getComponentUsage(): string[] {
        return [
            "custom-feedbacklist-validation-messages",
            "custom-field-adresse",
            "custom-field-boolean-text",
            "custom-field-data",
            "custom-field-kommunens-saksnummer",
            "custom-header-text",
            "custom-list-data",
            "custom-paragraph-text",
            "custom-table-eiendom",
            "custom-table-part"
        ];
    }
}
