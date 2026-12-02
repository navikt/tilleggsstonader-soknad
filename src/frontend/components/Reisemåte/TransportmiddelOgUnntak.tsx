import { Dispatch, SetStateAction } from 'react';

import { Heading, InlineMessage, VStack } from '@navikt/ds-react';

import { TransportmiddelOgUnntakTekster, UnntakFraOffentligTransportTekster } from './tekster';
import {
    finnValgteTransportmidler,
    nullstillEllerBeholdVerdi,
    vurderDrosjeFelterForNullstilling,
    vurderOffentligTransportFelterForNullstilling,
    vurderPrivatBilFelterForNullstillng,
    vurderUnntakFeilForNullstilling,
} from './transportmiddelUtils';
import { UnntakIkkeOffentligTransport } from './UnntakFraOffentligTransport';
import { errorKeyHvilkeTransportmidlerBleBenyttet, errorKeyUnntakFraPrivatBil } from './validering';
import { useSpråk } from '../../context/SpråkContext';
import { useSøknad } from '../../context/SøknadContext';
import { useValideringsfeil } from '../../context/ValideringsfeilContext';
import { Reisemåte, Transportmiddel, ÅrsakKanIkkeBenytteEgenBil } from '../../typer/reisemåte';
import { EnumFlereValgFelt } from '../../typer/skjema';
import { Skjematype } from '../../typer/skjematyper';
import { LocaleCheckboxGroup } from '../Teksthåndtering/LocaleCheckboxGroup';

export const TransportmiddelOgUnntak: React.FC<{
    samlingId: number;
    reisemåte: Reisemåte | undefined;
    settReisemåte: Dispatch<SetStateAction<Reisemåte | undefined>>;
    tekster: TransportmiddelOgUnntakTekster;
    unntakFraOffentligTransportTekster: UnntakFraOffentligTransportTekster;
}> = ({ samlingId, reisemåte, settReisemåte, tekster, unntakFraOffentligTransportTekster }) => {
    const { locale } = useSpråk();
    const { skjematype } = useSøknad();
    const { valideringsfeil, settValideringsfeil } = useValideringsfeil();

    const transportmidlerHuketAv = finnValgteTransportmidler(
        reisemåte?.hvilkeTransportmidlerBleBenyttet
    );

    const privatBilHuketAv = transportmidlerHuketAv.includes('PRIVAT_BIL');
    const drosjeHuketAv = transportmidlerHuketAv.includes('DROSJE');

    const oppdaterHvilkeTransportmidler = (felt: EnumFlereValgFelt<Transportmiddel>) => {
        const inkluderteTransportmidler = finnValgteTransportmidler(felt);

        settReisemåte((prev) => {
            let unntakFraOffentligTransport = nullstillEllerBeholdVerdi(
                inkluderteTransportmidler,
                ['PRIVAT_BIL', 'DROSJE'],
                prev?.unntakFraOffentligTransport
            );
            if (unntakFraOffentligTransport && !inkluderteTransportmidler.includes('PRIVAT_BIL')) {
                unntakFraOffentligTransport = {
                    ...unntakFraOffentligTransport,
                    beskrivelseAvNødvendigUtstyr: undefined,
                };
            }

            return {
                ...prev,
                hvilkeTransportmidlerBleBenyttet: felt,

                unntakFraOffentligTransport,

                unntakFraPrivatBil: nullstillEllerBeholdVerdi(
                    inkluderteTransportmidler,
                    ['DROSJE'],
                    prev?.unntakFraPrivatBil
                ),

                offentligTransport: nullstillEllerBeholdVerdi(
                    inkluderteTransportmidler,
                    ['OFFENTLIG_TRANSPORT'],
                    prev?.offentligTransport
                ),
                privatBil: nullstillEllerBeholdVerdi(
                    inkluderteTransportmidler,
                    ['PRIVAT_BIL'],
                    prev?.privatBil
                ),
                drosje: nullstillEllerBeholdVerdi(
                    inkluderteTransportmidler,
                    ['DROSJE'],
                    prev?.drosje
                ),
            };
        });

        // Nullstiller feil for de ulike grenene
        settValideringsfeil((prev) => ({
            ...prev,
            [errorKeyHvilkeTransportmidlerBleBenyttet(samlingId)]: undefined,
            ...vurderOffentligTransportFelterForNullstilling(inkluderteTransportmidler, samlingId),
            ...vurderPrivatBilFelterForNullstillng(inkluderteTransportmidler, samlingId),
            ...vurderDrosjeFelterForNullstilling(inkluderteTransportmidler, samlingId),
            ...vurderUnntakFeilForNullstilling(inkluderteTransportmidler, samlingId),
        }));
    };

    const oppdaterUnntakFraPrivatBil = (felt: EnumFlereValgFelt<ÅrsakKanIkkeBenytteEgenBil>) => {
        settReisemåte((prev) => ({
            ...prev,
            unntakFraPrivatBil: felt,
        }));

        settValideringsfeil((prev) => ({
            ...prev,
            [errorKeyUnntakFraPrivatBil(samlingId)]: undefined,
        }));
    };

    const helsemessigeÅrsakerBilValgt = reisemåte?.unntakFraPrivatBil?.verdier
        .map((v) => v.verdi)
        .includes('HELSEMESSIGE_ÅRSAKER');

    return (
        <VStack gap="space-24">
            <Heading size="small">{tekster.tittel[locale]}</Heading>
            <VStack gap="space-16">
                <LocaleCheckboxGroup
                    id={valideringsfeil[errorKeyHvilkeTransportmidlerBleBenyttet(samlingId)]?.id}
                    tekst={tekster.check_hvilke_transportmidler}
                    onChange={oppdaterHvilkeTransportmidler}
                    value={reisemåte?.hvilkeTransportmidlerBleBenyttet?.verdier ?? []}
                    error={
                        valideringsfeil[errorKeyHvilkeTransportmidlerBleBenyttet(samlingId)]
                            ?.melding
                    }
                />

                {(drosjeHuketAv || privatBilHuketAv) && (
                    <InlineMessage status="info">
                        {tekster.info_ikke_offentlig_transport_reise_til_samling[locale]}
                    </InlineMessage>
                )}
            </VStack>

            {(privatBilHuketAv || drosjeHuketAv) && (
                <UnntakIkkeOffentligTransport
                    samlingId={samlingId}
                    unntakFraOffentligTransport={reisemåte?.unntakFraOffentligTransport}
                    settReisemåte={settReisemåte}
                    tekster={unntakFraOffentligTransportTekster}
                    visUtstyrsbeskrivelse={
                        skjematype === Skjematype.SØKNAD_REISE_TIL_SAMLING && privatBilHuketAv
                    }
                />
            )}

            {drosjeHuketAv && (
                <VStack gap="space-16">
                    <LocaleCheckboxGroup
                        id={valideringsfeil[errorKeyUnntakFraPrivatBil(samlingId)]?.id}
                        tekst={tekster.check_kan_ikke_benytte_egen_bil_begrunnelse}
                        onChange={oppdaterUnntakFraPrivatBil}
                        value={reisemåte?.unntakFraPrivatBil?.verdier ?? []}
                        error={valideringsfeil[errorKeyUnntakFraPrivatBil(samlingId)]?.melding}
                    />
                    {helsemessigeÅrsakerBilValgt && (
                        <InlineMessage status="info">
                            {tekster.info_helsemessige_årsaker_valg[locale]}
                        </InlineMessage>
                    )}
                </VStack>
            )}
        </VStack>
    );
};
