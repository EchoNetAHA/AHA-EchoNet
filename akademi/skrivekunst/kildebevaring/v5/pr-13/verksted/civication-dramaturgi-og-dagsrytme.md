# Civication – dramaturgi, rom og dagsrytme

Videreføring av [Civication-verkstedet](civication.md). Gjelder litterær dramaturgi og overganger mellom faktiske spillaktiviteter, ikke utskifting av eksisterende navigasjons- eller toastmotor. Ingen ny spillmekanikk implementeres av dette dokumentet.

## 1. Diagnose av arbeidsledighetsfortellingen

Kildegrunnlag: History-Go, [arbeidsledig/scenes.json i revisjonsgrenen](https://github.com/Paradispartiet/History-Go/blob/c2824ae2d726acf27f77e97e7fe8b1f5d7812a14/data/Civication/lifestory/roles/arbeidsledig/scenes.json), tilhørende [role.json](https://github.com/Paradispartiet/History-Go/blob/c2824ae2d726acf27f77e97e7fe8b1f5d7812a14/data/Civication/lifestory/roles/arbeidsledig/role.json), [felles private scener](https://github.com/Paradispartiet/History-Go/blob/main/data/Civication/lifestory/life/scenes.json), [Min dag-visning](https://github.com/Paradispartiet/History-Go/blob/main/js/Civication/ui/CivicationLifestoryUI.js) og [runner](https://github.com/Paradispartiet/History-Go/blob/main/js/Civication/lifestory/lifestoryRunner.js). Statisk kildegjennomgang, ikke nettlesertest.

- 136 grunnscenevarianter: 117 merket hjem, 19 fordelt på ti øvrige sted-ID-er. Dette er registrerte varianter, ikke antall hendelser på én gjennomspilling.
- Morgen 13, formiddag 18, ettermiddag 81, kveld 24. Ujevn fordeling skyldes delvis alternative kontakttråder, så antall alene viser ikke faktisk spilletid.
- Rolledata beskriver tolv steder (blant annet hjem og fjernmøte) og tjue møteoppføringer. Ti av stedene er fiktive. Ingen skal gis vilkårlige koordinater.
- Dagsplanen i rollen har tomme lister dag 1–7. Andre deler av motoren kan fortsatt produsere kalenderinnhold.
- 233 felles private scenevarianter har ikke stedId. De trenger ikke alle fysisk sted.
- 36 valg med handling i grunnfortellingen: 5 gaa_til_quiz, 2 aapne_karriere, 29 aapne_livsposisjoner. Grunnfortellingen mangler valg med gaa_til_byen. Felleslivet har allerede denne handlingstypen, samt butikk og bostedsvalg.
- Min dag lagrer tilstand før CivicationLifestoryActions.perform. Den viser handlingshint for valg med handling. Runner går videre når en fase er tom. Derfor må ny navigasjon ikke konstrueres som om den automatisk registrerer fysisk besøk eller en gjennomført aktivitet.
- Scenevisningen har data-lifestory-location; stedet er ikke eksplisitt tekstlig synlig i den undersøkte renderSceneHtml-funksjonen. Dette beviser ikke at andre flater mangler stedsvisning.

## 2. Arbeidsmetode: dagen som en sammenhengende komposisjon

Dramaturgisk enhet er en levd dag, ikke et antall spørsmål. Kartet er et sted å handle, Min dag er fortellingens sammenheng, History Go er en aktivitet, og psykologirommet gir anledning til refleksjon når det har en konkret sammenheng. Ingen av dem skal være obligatoriske i alle dager.

Forfatteren registrerer (som redaksjonell plan, ikke nye JSON-felter) utgangspunkt, neste mål, tilgjengelig tid, reisemåte hvis relevant, hva spilleren faktisk kan gjøre, hvilken tilstand handlingen krever, hva som kan avbrytes, og hvilket sted eller hvilken situasjon som kan følge. Skill fysisk aktivitet fra fortalt hendelse og fra å åpne en fane. Ikke la en quiz eller et karttrykk i seg selv late som en avtale er gjennomført.

Varier mellom plikter, initiativ, møter, arbeid, fri tid, aktivitet og uventede hendelser. Et møte kan være hyggelig uten konflikt. En person kan ha egne interesser uten at spilleren skal hjelpe vedkommende. Bruk en materiell detalj eller en replikk til å bære en overgang; unngå fortellerens gjentatte evaluering av spillerens valg.

## 3. Pilot: arbeidsledig, dag 1

Eksisterende scene-ID-er nedenfor er ankerpunkter. Rekkefølgen innen fasene og valgbetingelsene må leses av runner; dette er et regiforslag, ikke en ny kalender eller påstand om dagens faktiske rekkefølge.

| Fase | Eksisterende innhold | Dramaturgisk funksjon | Forbindelse |
|---|---|---|---|
| Morgen | privat_morgen_start, meldekort_01_fristen, morgen_01_din_egen_plan | Hjem, frokost, konkret frist og dagens eget ønske | Åpne Min dag med det som faktisk gjenstår. |
| Formiddag | soknad_01_hullet, d1_nav_dokumentene, lunsj_01_pausen | Søknad, dokumentarbeid, avbrekk | Etter pliktene kan spilleren velge hvor dagen skal fortsette. |
| Ettermiddag | rytme_01_dagen_flyter | Åpen tid med reelle alternativer | Eksisterende bruk_tiden_paa_kunnskap bruker gaa_til_quiz. Kartutforsking kan utvikles med eksisterende gaa_til_byen etter kontroll av handlingskontrakten. |
| Kveld | kveld_01_middagen, privat_kveld_svar, natt_01_paa_tide_aa_sove | Mat, kontakt, avslutning | Eksisterende bestill-valg åpner butikk; vis faktiske gjøremål ved retur. |

### Konkret skriveprøve – ettermiddag

Utgangspunkt: rytme_01_dagen_flyter. Ingen endring av økonomi, oppdrag eller tilstand følger av prøveteksten.

«Klokka er halv tre. Du har resten av ettermiddagen til rådighet. På bordet ligger notatboka og telefonen. Du kan sette av litt tid til noe du vil lære, arbeide med et eget prosjekt eller gå ut og treffe folk.»

Eksisterende læringsvalg kan formuleres «Åpne History Go og finn noe du vil lære mer om». Konsekvensen skal beskrive åpning av læringsflaten, ikke ferdig quiz eller opptjent merke. Et kartvalg er en separat funksjonsendring; verken ølpris, pubbesøk eller fysisk History Go-besøk kan registreres bare ved åpning av kartet.

Alternativ retning: spilleren vil heller hvile eller arbeide hjemme. Da skal dagen fortsatt fungere, uten falsk fortelling om en tur eller en fullført læringsaktivitet.

### Videre pilot – dag 4, Ivar

Scenevariantene byhistorie-møtet må følge avtalt dag og spillerens faktiske valg. Bruk det fiktive gatehjørnet som litterært møtested, ikke automatisk en bestemt adresse i Oslo. En eventuell History Go-avstikker må være en separat, virkelig valgt aktivitet. Ved retur vises hva spilleren faktisk har gjort, ikke en påstand om at Ivar var til stede ved et fysisk sted.

## 4. Akseptanse for dramaturgisk integrering

Én sammenhengende prøvedag gjennom eksisterende funksjoner:
1. Min dag → History Go → tilbake. Ubesvarte hendelser og eventuell aktiv avtale skal være tilgjengelige; ikke simuler quizresultater.
2. Kart → Min dag. Vis kontekst og faktisk tilgjengelig neste handling; ingen tvungen fasetransisjon ved åpning av kart.
3. Min dag → frivillig refleksjon i psykologirommet → tilbake. Ingen påtvunget psykologisk tolkning eller belønning.
4. Dersom relevant toast er aktivert av en reell hendelse, skal eksisterende toastmekanisme håndtere den over flatebytter. Ingen egen litterær toastmotor.
5. En spiller som avstår fra tur eller læring, må kunne avslutte dagen uten å få oppdiktede aktivitetsresultater.
6. Ingen dobbeltføring av penger, merker, tid eller relasjoner ved retur eller reload.

Koordiner punkt 1–4 med det pågående arbeidet med Civications navigasjon og toast. Denne redaksjonelle planen skal ikke utløse konkurrerende kodeendringer eller ny fulltestsuite. Bruk eksisterende risikobaserte kontroller, med K3 ved nye integrasjoner. Gjennomføring og funksjonell verifisering gjenstår.

## 5. Videre arbeid

Prøv først dag 1 med eksisterende mekanismer. Deretter én dag med avtalt møte, én arbeidsdag og én dag uten planlagte avtaler. Vurder opplevd rytme, forståelige overganger, variasjon og karakterens egne initiativ før flere kapitler produseres.
