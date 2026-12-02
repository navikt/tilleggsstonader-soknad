import { Dispatch, SetStateAction } from 'react';

import { InlineMessage, TextField, VStack } from '@navikt/ds-react';

import { UnntakFraOffentligTransportTekster } from './tekster';
import {
    errorKeyBeskrivelseAvNødvendigUtstyr,
    errorKeyUnntakFraOffentligTransport,
    errorKeyUnntakFraOffentligTransportBarnehageAdresse,
    errorKeyUnntakFraOffentligTransportBarnehagePostnummer,
    maksLengdeUtstyrsbeskrivelse,
} from './validering';
import { useSpråk } from '../../context/SpråkContext';
import { useValideringsfeil } from '../../context/ValideringsfeilContext';
import {
    UnntakFraOffentligTransport,
    Reisemåte,
    ÅrsakKanIkkeBenytteOffentligTransport,
    LeveringOgHentingIBarnehage,
} from '../../typer/reisemåte';
import { EnumFlereValgFelt } from '../../typer/skjema';
import { LocaleCheckboxGroup } from '../Teksthåndtering/LocaleCheckboxGroup';
import { LocaleTextarea } from '../Teksthåndtering/LocaleTextarea';
import { LocaleTextField } from '../Teksthåndtering/LocaleTextField';

export const UnntakIkkeOffentligTransport: React.FC<{
    unntakFraOffentligTransport: UnntakFraOffentligTransport | undefined;
    samlingId: number;
    settReisemåte: Dispatch<SetStateAction<Reisemåte | undefined>>;
    tekster: UnntakFraOffentligTransportTekster;
    visUtstyrsbeskrivelse?: boolean;
}> = ({
    unntakFraOffentligTransport,
    samlingId,
    settReisemåte,
    tekster,
    visUtstyrsbeskrivelse = false,
}) => {
    const { locale } = useSpråk();
    const { valideringsfeil, settValideringsfeil } = useValideringsfeil();

    const kanIkkeReiseOffentligBegrunnelser =
        unntakFraOffentligTransport?.årsaker?.verdier.map((v) => v.verdi) ?? [];

    const helsemessigeÅrsakerOffentligValgt =
        kanIkkeReiseOffentligBegrunnelser.includes('HELSEMESSIGE_ÅRSAKER');
    const dårligTransporttilbudValgt =
        kanIkkeReiseOffentligBegrunnelser.includes('DÅRLIG_TRANSPORTTILBUD');
    const leveringHentingIBarnehageValgt = kanIkkeReiseOffentligBegrunnelser.includes(
        'LEVERING_HENTING_I_BARNEHAGE'
    );
    const utstyrErValgt =
        visUtstyrsbeskrivelse &&
        kanIkkeReiseOffentligBegrunnelser.includes('FRAKT_AV_NØDVENDIG_UTSTYR');
    const utstyrFeilKey = errorKeyBeskrivelseAvNødvendigUtstyr(samlingId);

    const oppdaterÅrsaker = (årsaker: EnumFlereValgFelt<ÅrsakKanIkkeBenytteOffentligTransport>) => {
        const barnehageErInkludert = årsaker.verdier.some(
            (v) => v.verdi === 'LEVERING_HENTING_I_BARNEHAGE'
        );
        const utstyrErInkludert =
            visUtstyrsbeskrivelse &&
            årsaker.verdier.some((v) => v.verdi === 'FRAKT_AV_NØDVENDIG_UTSTYR');

        settReisemåte((prev) => ({
            ...prev,
            unntakFraOffentligTransport: {
                årsaker: årsaker,
                beskrivelseAvNødvendigUtstyr: utstyrErInkludert
                    ? prev?.unntakFraOffentligTransport?.beskrivelseAvNødvendigUtstyr
                    : undefined,
                leveringOgHentingIBarnehage: barnehageErInkludert
                    ? prev?.unntakFraOffentligTransport?.leveringOgHentingIBarnehage
                    : undefined,
            },
        }));

        // Nullstiller felter for barnehage dersom årsaken ikke er valgt
        settValideringsfeil((prev) => ({
            ...prev,
            [errorKeyUnntakFraOffentligTransport(samlingId)]: undefined,
            [utstyrFeilKey]: utstyrErInkludert ? prev[utstyrFeilKey] : undefined,
            [errorKeyUnntakFraOffentligTransportBarnehagePostnummer(samlingId)]:
                barnehageErInkludert
                    ? valideringsfeil[
                          errorKeyUnntakFraOffentligTransportBarnehagePostnummer(samlingId)
                      ]
                    : undefined,
            [errorKeyUnntakFraOffentligTransportBarnehageAdresse(samlingId)]: barnehageErInkludert
                ? valideringsfeil[errorKeyUnntakFraOffentligTransportBarnehageAdresse(samlingId)]
                : undefined,
        }));
    };

    const oppdaterLeveringOgHentingIBarnehage = (
        felt: Partial<LeveringOgHentingIBarnehage>,
        errorKey: string
    ) => {
        settReisemåte((prev) => ({
            ...prev,
            unntakFraOffentligTransport: {
                ...prev?.unntakFraOffentligTransport,
                leveringOgHentingIBarnehage: {
                    ...prev?.unntakFraOffentligTransport?.leveringOgHentingIBarnehage,
                    ...felt,
                },
            },
        }));

        settValideringsfeil((prev) => ({
            ...prev,
            [errorKey]: undefined,
        }));
    };

    return (
        <VStack gap="space-24">
            <VStack gap="space-16">
                <LocaleCheckboxGroup
                    id={valideringsfeil[errorKeyUnntakFraOffentligTransport(samlingId)]?.id}
                    tekst={tekster.check_kan_ikke_reise_offentlig_begrunnelse}
                    onChange={oppdaterÅrsaker}
                    value={unntakFraOffentligTransport?.årsaker?.verdier ?? []}
                    error={valideringsfeil[errorKeyUnntakFraOffentligTransport(samlingId)]?.melding}
                />
                {dårligTransporttilbudValgt && (
                    <InlineMessage status="info">
                        {tekster.info_dårlig_transporttilbud_valg[locale]}
                    </InlineMessage>
                )}
                {helsemessigeÅrsakerOffentligValgt && (
                    <InlineMessage status="info">
                        {tekster.info_helsemessige_årsaker_valg[locale]}
                    </InlineMessage>
                )}
            </VStack>
            {utstyrErValgt && (
                <LocaleTextarea
                    id={utstyrFeilKey}
                    tekst={tekster.beskrivelse_av_nødvendig_utstyr}
                    autoComplete="off"
                    maxLength={maksLengdeUtstyrsbeskrivelse}
                    value={unntakFraOffentligTransport?.beskrivelseAvNødvendigUtstyr?.verdi ?? ''}
                    error={valideringsfeil[utstyrFeilKey]?.melding}
                    onChange={(felt) => {
                        settReisemåte((prev) => ({
                            ...prev,
                            unntakFraOffentligTransport: {
                                ...prev?.unntakFraOffentligTransport,
                                beskrivelseAvNødvendigUtstyr: felt,
                            },
                        }));
                        settValideringsfeil((prev) => ({
                            ...prev,
                            [utstyrFeilKey]: undefined,
                        }));
                    }}
                />
            )}
            {leveringHentingIBarnehageValgt && (
                <>
                    <LocaleTextField
                        id={
                            valideringsfeil[
                                errorKeyUnntakFraOffentligTransportBarnehageAdresse(samlingId)
                            ]?.id
                        }
                        error={
                            valideringsfeil[
                                errorKeyUnntakFraOffentligTransportBarnehageAdresse(samlingId)
                            ]?.melding
                        }
                        tekst={tekster.barnehage_adresse}
                        value={
                            unntakFraOffentligTransport?.leveringOgHentingIBarnehage?.gateadresse
                                ?.verdi ?? ''
                        }
                        onChange={(e) =>
                            oppdaterLeveringOgHentingIBarnehage(
                                {
                                    gateadresse: {
                                        label: tekster.barnehage_adresse.label[locale],
                                        verdi: e.target.value,
                                    },
                                },
                                errorKeyUnntakFraOffentligTransportBarnehageAdresse(samlingId)
                            )
                        }
                    />
                    <TextField
                        id={
                            valideringsfeil[
                                errorKeyUnntakFraOffentligTransportBarnehagePostnummer(samlingId)
                            ]?.id
                        }
                        error={
                            valideringsfeil[
                                errorKeyUnntakFraOffentligTransportBarnehagePostnummer(samlingId)
                            ]?.melding
                        }
                        label={tekster.barnehage_postnummer.label[locale]}
                        value={
                            unntakFraOffentligTransport?.leveringOgHentingIBarnehage?.postnummer
                                ?.verdi ?? ''
                        }
                        onChange={(e) =>
                            oppdaterLeveringOgHentingIBarnehage(
                                {
                                    postnummer: {
                                        label: tekster.barnehage_postnummer.label[locale],
                                        verdi: e.target.value,
                                    },
                                },
                                errorKeyUnntakFraOffentligTransportBarnehagePostnummer(samlingId)
                            )
                        }
                        htmlSize={10}
                    />
                </>
            )}
        </VStack>
    );
};
