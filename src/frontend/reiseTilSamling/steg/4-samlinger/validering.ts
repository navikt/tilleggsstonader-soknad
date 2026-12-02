import { AdresseFeilIder, validerAdresse } from '../../../components/AdresseVelger/validering';
import {
    errorKeyBeskrivelseAvNødvendigUtstyr,
    maksLengdeUtstyrsbeskrivelse,
    nullstilteReisemåteFeil,
    validerReisemåte,
} from '../../../components/Reisemåte/validering';
import { Samling } from '../../../typer/søknad';
import { Locale } from '../../../typer/tekst';
import { Valideringsfeil } from '../../../typer/validering';
import { erDatoEtterEllerLik } from '../../../utils/datoUtils';
import { harVerdi } from '../../../utils/typeUtils';
import { reisemåteTekster } from '../../tekster/reisemåte';
import { samlingerTekster } from '../../tekster/samlinger';

export const errorKeyFom = (samlingId: number) => `samling_${samlingId}_fom`;
export const errorKeyTom = (samlingId: number) => `samling_${samlingId}_tom`;
export const errorKeyErObligatorisk = (samlingId: number) => `samling_${samlingId}_erObligatorisk`;
export const errorKeyBrukSammeAdresse = (samlingId: number) =>
    `samling_${samlingId}_brukSammeAdresseSomForrige`;
export const errorKeyLand = (samlingId: number) => `samling_${samlingId}_land`;
export const errorKeyGateadresse = (samlingId: number) => `samling_${samlingId}_gateadresse`;
export const errorKeyPostnummer = (samlingId: number) => `samling_${samlingId}_postnummer`;
export const errorKeyPoststed = (samlingId: number) => `samling_${samlingId}_poststed`;
export const errorKeyAntallKm = (samlingId: number) => `samling_${samlingId}_antallKm`;

export const adresseFeilIderForSamling = (samlingId: number): AdresseFeilIder => ({
    land: errorKeyLand(samlingId),
    gateadresse: errorKeyGateadresse(samlingId),
    postnummer: errorKeyPostnummer(samlingId),
    poststed: errorKeyPoststed(samlingId),
});

export const nullstillteSamlingsfeil = (samlinger: Samling[]): Valideringsfeil =>
    samlinger.reduce(
        (acc, samling) => ({
            ...acc,
            [errorKeyFom(samling._id)]: undefined,
            [errorKeyTom(samling._id)]: undefined,
            [errorKeyErObligatorisk(samling._id)]: undefined,
            [errorKeyBrukSammeAdresse(samling._id)]: undefined,
            [errorKeyLand(samling._id)]: undefined,
            [errorKeyGateadresse(samling._id)]: undefined,
            [errorKeyPostnummer(samling._id)]: undefined,
            [errorKeyPoststed(samling._id)]: undefined,
            [errorKeyAntallKm(samling._id)]: undefined,
            ...nullstilteReisemåteFeil(samling._id),
        }),
        {}
    );

const validerAdresseOgAvstand = (samling: Samling, locale: Locale): Valideringsfeil => {
    const feilAdresse = validerAdresse(
        samling.adresse,
        locale,
        samlingerTekster.adresse_spørsmål,
        adresseFeilIderForSamling(samling._id)
    );

    let feil: Valideringsfeil = feilAdresse;

    const km = samling.antallKilometerEnVei?.verdi;
    if (!harVerdi(km)) {
        feil = {
            ...feil,
            [errorKeyAntallKm(samling._id)]: {
                id: errorKeyAntallKm(samling._id),
                melding: samlingerTekster.antall_km.feilmelding[locale],
            },
        };
    } else if (isNaN(Number(km)) || Number(km) <= 0) {
        feil = {
            ...feil,
            [errorKeyAntallKm(samling._id)]: {
                id: errorKeyAntallKm(samling._id),
                melding: samlingerTekster.antall_km.feilmelding_ugyldig[locale],
            },
        };
    }

    return feil;
};

export const validerSamlingUnderRedigering = (
    samling: Samling,
    locale: Locale,
    erFørste: boolean
): Valideringsfeil => {
    const keyFom = errorKeyFom(samling._id);
    const keyTom = errorKeyTom(samling._id);
    const keyErObligatorisk = errorKeyErObligatorisk(samling._id);
    let feil: Valideringsfeil = {};

    if (!harVerdi(samling.fom?.verdi)) {
        feil = {
            ...feil,
            [keyFom]: {
                id: keyFom,
                melding: samlingerTekster.dato.feilmelding_fom[locale],
            },
        };
    }

    if (!harVerdi(samling.tom?.verdi)) {
        feil = {
            ...feil,
            [keyTom]: {
                id: keyTom,
                melding: samlingerTekster.dato.feilmelding_tom[locale],
            },
        };
    }

    if (harVerdi(samling.fom?.verdi) && harVerdi(samling.tom?.verdi)) {
        if (!erDatoEtterEllerLik(samling.fom!.verdi, samling.tom!.verdi)) {
            feil = {
                ...feil,
                [keyTom]: {
                    id: keyTom,
                    melding: samlingerTekster.dato.feilmelding_tom_før_fom[locale],
                },
            };
        }
    }

    if (!harVerdi(samling.erObligatorisk?.verdi)) {
        feil = {
            ...feil,
            [keyErObligatorisk]: {
                id: keyErObligatorisk,
                melding: samlingerTekster.radio_samling_obligatorisk.feilmelding[locale],
            },
        };
    }

    if (!erFørste && !harVerdi(samling._brukSammeAdresseSomForrige?.verdi)) {
        feil = {
            ...feil,
            [errorKeyBrukSammeAdresse(samling._id)]: {
                id: errorKeyBrukSammeAdresse(samling._id),
                melding: samlingerTekster.radio_brukSammeAdresseSomForrige.feilmelding[locale],
            },
        };
    }

    const viserAdresse = erFørste || samling._brukSammeAdresseSomForrige?.verdi === 'NEI';
    if (viserAdresse) {
        feil = { ...feil, ...validerAdresseOgAvstand(samling, locale) };
    }

    feil = {
        ...feil,
        ...validerReisemåte(samling.reisemåte, locale, samling._id, reisemåteTekster),
    };

    if (
        samling.reisemåte?.hvilkeTransportmidlerBleBenyttet?.verdier.some(
            (felt) => felt.verdi === 'PRIVAT_BIL'
        ) &&
        samling.reisemåte.unntakFraOffentligTransport?.årsaker?.verdier.some(
            (felt) => felt.verdi === 'FRAKT_AV_NØDVENDIG_UTSTYR'
        )
    ) {
        const keyBeskrivelseAvNødvendigUtstyr = errorKeyBeskrivelseAvNødvendigUtstyr(samling._id);
        const beskrivelse =
            samling.reisemåte.unntakFraOffentligTransport?.beskrivelseAvNødvendigUtstyr?.verdi;
        const utstyrstekster =
            reisemåteTekster.unntakFraOffentligTransport.beskrivelse_av_nødvendig_utstyr;

        if (!beskrivelse?.trim()) {
            feil = {
                ...feil,
                [keyBeskrivelseAvNødvendigUtstyr]: {
                    id: keyBeskrivelseAvNødvendigUtstyr,
                    melding: utstyrstekster.feilmelding[locale],
                },
            };
        } else if (beskrivelse.length > maksLengdeUtstyrsbeskrivelse) {
            feil = {
                ...feil,
                [keyBeskrivelseAvNødvendigUtstyr]: {
                    id: keyBeskrivelseAvNødvendigUtstyr,
                    melding: utstyrstekster.feilmelding_for_lang[locale],
                },
            };
        }
    }

    return feil;
};

export const validerSamlinger = (samlinger: Samling[], locale: Locale): Valideringsfeil =>
    samlinger.reduce(
        (acc, samling, index) => ({
            ...acc,
            ...validerSamlingUnderRedigering(samling, locale, index === 0),
        }),
        {}
    );
