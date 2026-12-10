// Grunnfagenes prøvebanker. V3-spørsmåls-ID-er, fasiter og beståttkrav er bevart; nye anvendelsescase og arkiverte distraktorrevisjoner.
const courseTests = {
  "skrivekunst": [
    {
      "id": "skrivekunst-1",
      "version": 3,
      "questions": [
        {
          "id": "skrivekunst-1-1",
          "prompt": "Hvilken detalj konkretiserer nervøsitet?",
          "correct": "Hun brettet billetten flere ganger.",
          "distractors": [
            "Hun var veldig nervøs.",
            "Hun følte en ubeskrivelig uro.",
            "Stemningen var intens."
          ],
          "explanation": "Handling gir leseren et observerbart holdepunkt.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "skrivekunst-1-2",
          "prompt": "Hva bør avgjøre valg av detalj?",
          "correct": "Detaljens funksjon i teksten.",
          "distractors": [
            "Detaljens lengde.",
            "Hvor sjelden ordet er.",
            "Antall adjektiver."
          ],
          "explanation": "En detalj bør bidra til situasjonen eller forståelsen.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "skrivekunst-1-3",
          "prompt": "Hva skiller hensikt fra budskap?",
          "correct": "Hensikt gjelder hva teksten skal gjøre; budskap hva den uttrykker.",
          "distractors": [
            "De er alltid identiske.",
            "Budskap er setningslengde.",
            "Hensikt er alltid en moral."
          ],
          "explanation": "Tekstens funksjon kan være å undersøke et spørsmål uten fasit.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 1
        },
        {
          "id": "skrivekunst-1-4",
          "prompt": "Hvordan kan setningsrytme påvirke en scene?",
          "correct": "Den kan variere tempo og vektlegging.",
          "distractors": [
            "Rytme bestemmes primært av hvor mange adjektiver en scene inneholder.",
            "Rytme bør holde samme tempo gjennom scenen for å gi kontinuitet.",
            "Setningsrytme markerer tekstens sjanger, men har liten betydning for leserens opplevelse av handlingen."
          ],
          "explanation": "Rytme er et funksjonelt valg.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 3
        },
        {
          "id": "skrivekunst-1-5",
          "prompt": "Hva gjør en metafor funksjonell?",
          "correct": "Den belyser en relevant likhet.",
          "distractors": [
            "Den er så uklar som mulig.",
            "Den erstatter alle konkrete detaljer.",
            "Den må rime."
          ],
          "explanation": "Metaforen skal bidra til mening.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 4
        },
        {
          "id": "skrivekunst-1-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En tekst sier: «Hun var utålmodig.» Hvilken omskriving lar handlingen bære betydningen?",
          "correct": "Hun så på klokken, la mobilen i lomma og tok den opp igjen.",
          "distractors": [
            "Hun ventet med en uvanlig sterk utålmodighet.",
            "Hun var rastløs, men forsøkte å være tålmodig.",
            "Hun betraktet den uvanlig flotte klokken på veggen."
          ],
          "explanation": "Gjennom gjentatte handlinger får leseren observerbart belegg for en tolkning."
        },
        {
          "id": "skrivekunst-1-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En scene handler om en oppsigelse. Hvilken detalj er mest relevant dersom målet er å vise at den ansatte mister tilgang til arbeidsplassen?",
          "correct": "Adgangskortet blinker rødt ved døren.",
          "distractors": [
            "Kaffen er mørkere enn vanlig.",
            "Møterommet har tolv stoler.",
            "Vinduene vender mot øst."
          ],
          "explanation": "Adgangskortet gjør en konsekvens av oppsigelsen konkret."
        },
        {
          "id": "skrivekunst-1-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En forfatter vil undersøke ensomhet uten å gi leseren en ferdig moralsk konklusjon. Hvilket valg passer hensikten?",
          "correct": "La to karakterers ulike erfaringer utvikle spørsmålet.",
          "distractors": [
            "Avslutt hvert avsnitt med at ensomhet er galt.",
            "Fjern alle motstridende erfaringer fra fortellingen.",
            "Begynn med en definisjon og gjenta den til slutt."
          ],
          "explanation": "Undersøkende litteratur kan gi rom for flere erfaringer uten å miste retning."
        },
        {
          "id": "skrivekunst-1-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "«Hun låste døren, slo av lyset, gikk ned trappen og stanset da hun hørte lyden.» Hvilken revisjon fremhever stansen?",
          "correct": "Hun låste døren, slo av lyset og gikk ned trappen. Så stanset hun. En lyd.",
          "distractors": [
            "Hun foretok låsing, slukking og nedstigning før hun stanset.",
            "Hun låste. Hun slukket. Hun gikk. Hun stanset. Hun hørte.",
            "Etter at hun hadde låst døren og slukket lyset, stanset hun på grunn av en lyd."
          ],
          "explanation": "Variasjonen mellom flyt og korte avsluttende enheter gir stansen særskilt vekt."
        },
        {
          "id": "skrivekunst-1-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En novelle bruker en tom stol som tilbakevendende bilde på fravær. Hva vil styrke bildets funksjon?",
          "correct": "La stolens betydning endres gjennom karakterens handlinger.",
          "distractors": [
            "Forklar i hver scene at stolen symboliserer fravær.",
            "Erstatt stolen med stadig mer kompliserte bilder.",
            "Legg inn flere symboler uten forbindelse til konflikten."
          ],
          "explanation": "Et bilde kan utvikle mening gjennom situasjoner fremfor gjentatt forklaring."
        },
        {
          "id": "skrivekunst-1-11",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En tekst skal få leseren til å forstå hvordan et verksted fungerer. Hvilken åpning er mest formålstjenlig?",
          "correct": "Følg en bestilling fra mottak til ferdig arbeid.",
          "distractors": [
            "Innled med verkstedets fulle slektshistorie.",
            "Start med en generell definisjon av arbeidsliv.",
            "Beskriv alle maskiner i alfabetisk orden."
          ],
          "explanation": "En konkret prosess organiserer informasjonen etter leserens behov."
        },
        {
          "id": "skrivekunst-1-12",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En novelle skal utforske et vanskelig valg. Hva bør innledningen først etablere?",
          "correct": "En situasjon der valget får betydning.",
          "distractors": [
            "En uttømmende forklaring av novellens moral.",
            "En oversikt over alle mulige sjangre.",
            "En oppsummering av sluttens løsning."
          ],
          "explanation": "Situasjonen gir leseren et spørsmål å følge."
        },
        {
          "id": "skrivekunst-1-13",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "«Kommunen foretok en forbedring av tilgjengeligheten.» Hvilken formulering er mer konkret dersom fakta er at en rampe ble bygget?",
          "correct": "Kommunen bygde en rampe ved inngangen.",
          "distractors": [
            "Tilgjengeligheten ble betydelig optimalisert.",
            "Det oppsto en bedre tilgjengelighet.",
            "Kommunen gjennomførte et viktig løft."
          ],
          "explanation": "Aktør, handling og objekt blir tydelige."
        },
        {
          "id": "skrivekunst-1-14",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "Hvilket ordvalg gir størst presisjon når personen går raskt og ujevnt?",
          "correct": "Hun hastet ned trappen, to trinn om gangen.",
          "distractors": [
            "Hun beveget seg på en interessant måte.",
            "Hun gikk svært spesielt.",
            "Hun hadde en dynamisk fremdrift."
          ],
          "explanation": "Konkrete verb og handlinger erstatter vurderingsord."
        },
        {
          "id": "skrivekunst-1-15",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "Et avsnitt begynner med togets ankomst og slutter med en ny persons barndom. Hva bør undersøkes?",
          "correct": "Om temaskiftet krever et nytt avsnitt eller en overgang.",
          "distractors": [
            "Om hvert avsnitt har samme antall ord.",
            "Om alle setninger kan få lik lengde.",
            "Om alle verb bør stå sist."
          ],
          "explanation": "Avsnitt organiserer sammenheng og informasjonsflyt."
        },
        {
          "id": "skrivekunst-1-16",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "Tre setninger begynner med «Han gikk». Hva avgjør om gjentakelsen bør beholdes?",
          "correct": "Om den gir tilsiktet rytme eller bare skaper monotoni.",
          "distractors": [
            "Om gjentakelser finnes i andre bøker.",
            "Om ordet står først i alfabetet.",
            "Om hver setning inneholder et adjektiv."
          ],
          "explanation": "Gjentakelse kan være funksjonell eller overflødig."
        },
        {
          "id": "skrivekunst-1-17",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En tekst omtaler et komplisert regelverk som en labyrint. Hva gjør metaforen treffende?",
          "correct": "Den uttrykker at veien gjennom reglene er vanskelig å orientere seg i.",
          "distractors": [
            "Den viser at alle regler har samme formål.",
            "Den dokumenterer antallet bestemmelser.",
            "Den beviser at regelverket er ulovlig."
          ],
          "explanation": "Metaforen belyser en relevant likhet, ikke et faktabevis."
        },
        {
          "id": "skrivekunst-1-18",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "Et symbol forklares straks etter hver forekomst. Hva kan en revisjon prøve?",
          "correct": "La situasjonene og kontrastene utvikle betydningen.",
          "distractors": [
            "Erstatt symbolet med en lengre forklaring.",
            "Fjern alle hendelser rundt symbolet.",
            "Gi symbolet en ny definisjon hver gang."
          ],
          "explanation": "Leseren kan utlede mening fra bruken av symbolet."
        },
        {
          "id": "skrivekunst-1-19",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En sakprosatekst kaller en bygning «fantastisk». Hvilken revisjon gir kunnskap?",
          "correct": "Beskriv den høye glasshallen og de synlige stålsøylene.",
          "distractors": [
            "Bruk «eksepsjonelt fantastisk».",
            "Gjenta vurderingen i ingressen.",
            "Bytt til «unik» uten begrunnelse."
          ],
          "explanation": "Egenskaper gir leseren et selvstendig grunnlag for vurdering."
        },
        {
          "id": "skrivekunst-1-20",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En instruksjon inneholder fire handlinger i én lang setning. Hva kan gjøre den lettere å følge?",
          "correct": "Del opp etter handlingsrekkefølge og behold nødvendige forbindelser.",
          "distractors": [
            "Fjern alle tidsmarkører.",
            "Sett handlingene i tilfeldig rekkefølge.",
            "Slå sammen instruksjonen med bakgrunnshistorien."
          ],
          "explanation": "Setningsstruktur kan støtte oppgavens praktiske hensikt."
        },
        {
          "id": "case-skrivekunst-1-1",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En kommune vil varsle innbyggere om stengt inngang mandag, men resten av bygget er åpent via bakdøren. Hvilken åpning tjener leserens praktiske behov best?",
          "correct": "Bruk bakdøren mandag; hovedinngangen er stengt på grunn av byggearbeid.",
          "distractors": [
            "Hovedinngangen stenges mandag på grunn av en planlagt bygningsmessig endring.",
            "Byggearbeidet mandag inngår i kommunens plan for vedlikehold av bygget.",
            "Bygget er åpent mandag, men det er enkelte endringer i adkomsten."
          ],
          "explanation": "Den første formuleringen gir både handlingsanvisning og årsak. De øvrige kan være sanne, men utelater enten den alternative inngangen eller konkret status."
        },
        {
          "id": "case-skrivekunst-2-1",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "«Han var utålmodig.» Hvilken revisjon konkretiserer utsagnet uten å fastslå mer enn handlingen viser?",
          "correct": "Han sjekket klokken tre ganger mens skjemaet ble skrevet ut.",
          "distractors": [
            "Han trippet nervøst fordi han fryktet å komme for sent.",
            "Han ventet i tjue minutter, en uvanlig lang tid for ham.",
            "Han hadde en utålmodig og rastløs fremtoning."
          ],
          "explanation": "Den første versjonen gir en konkret handling leseren kan fortolke. Frykt, vaner og karakteristikker i de andre krever tilleggsgrunnlag."
        },
        {
          "id": "case-skrivekunst-3-1",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En fortelling har tre rolige setninger om en perrong, før karakteren oppdager at toget kjører. Hvilken rytmisk revisjon understøtter vendepunktet best?",
          "correct": "Han passerte kiosken, benkene og billettautomaten. Dørene lukket seg. Han løp.",
          "distractors": [
            "Han passerte kiosken. Benkene. Billettautomaten. Dørene. Han løp.",
            "Mens han passerte kiosken, benkene og billettautomaten, lukket dørene seg, og han begynte å løpe.",
            "Han løp. Dørene lukket seg. Tidligere hadde han passert kiosken, benkene og billettautomaten."
          ],
          "explanation": "Den første versjonen etablerer et rolig forløp og et markert temposkifte. Den andre har ikke samme kontrast, den tredje jevner ut rytmen, den fjerde endrer rekkefølgen."
        },
        {
          "id": "case-skrivekunst-4-1",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En fortelling bruker en nøkkel som motiv ved åpning og avslutning. Hvilket grep gjør gjentakelsen mest kompositorisk virksom?",
          "correct": "Nøkkelen gir adgang i åpningen, men legges frivillig fra seg i avslutningen.",
          "distractors": [
            "Nøkkelen beskrives med stadig flere adjektiver gjennom hele teksten.",
            "Fortelleren forklarer ved hver forekomst at nøkkelen betyr frihet.",
            "Nøkkelen erstattes i avslutningen av et annet symbol på frihet."
          ],
          "explanation": "Samme gjenstand får en endret handlingsfunksjon. Det er sterkere motivarbeid enn gjentatt dekorasjon eller en fast symbolforklaring."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    },
    {
      "id": "skrivekunst-2",
      "version": 3,
      "questions": [
        {
          "id": "skrivekunst-2-1",
          "prompt": "Hva innebærer avgrenset fokalisering?",
          "correct": "Informasjonen begrenses til et bestemt perspektiv.",
          "distractors": [
            "Alle personers tanker er tilgjengelige.",
            "Fortellingen må være i første person.",
            "Fortelleren må være forfatteren."
          ],
          "explanation": "Perspektiv styrer hvilken informasjon leseren får.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 5
        },
        {
          "id": "skrivekunst-2-2",
          "prompt": "Når er referat nyttig?",
          "correct": "Når et lengre tidsrom kan sammenfattes uten å miste nødvendig mening.",
          "distractors": [
            "Når hvert øyeblikk i et avgjørende møte må oppleves i sanntid.",
            "Når en replikkveksling bærer historiens viktigste konflikt og ordvalget i hver replikk er avgjørende.",
            "Når leserens kunnskap om scenens sanseinntrykk er nødvendig for å forstå vendepunktet."
          ],
          "explanation": "Referat komprimerer tid.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 6
        },
        {
          "id": "skrivekunst-2-3",
          "prompt": "Hvordan vises motivasjon gjennom handling?",
          "correct": "La karakterens valg og konsekvenser gi grunnlag for forståelse.",
          "distractors": [
            "Forklar alle følelser på forhånd.",
            "Gi karakteren et langt navn.",
            "Fjern konflikten."
          ],
          "explanation": "Valg kan vise hva som står på spill.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 7
        },
        {
          "id": "skrivekunst-2-4",
          "prompt": "Hva er undertekst?",
          "correct": "Mening leseren kan slutte fra det som sies og gjøres.",
          "distractors": [
            "En fotnote.",
            "En ordrett gjentakelse.",
            "En overskrift."
          ],
          "explanation": "Undertekst oppstår i forholdet mellom uttrykk og implisitt mening.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 8
        },
        {
          "id": "skrivekunst-2-5",
          "prompt": "Hva er et perspektivbrudd?",
          "correct": "Fortelleren gir tilgang til kunnskap utenfor det etablerte perspektivet uten begrunnelse.",
          "distractors": [
            "Et nytt avsnitt.",
            "En dialogpause.",
            "En beskrivelse av rommet."
          ],
          "explanation": "Perspektivbrudd må vurderes mot fortellingens etablerte regler.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 5
        },
        {
          "id": "skrivekunst-2-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "Fortellingen følger Livs avgrensede perspektiv. Hun ser naboen gå raskt. Hvilken setning holder perspektivet?",
          "correct": "Naboen gikk fort; Liv lurte på om han var forsinket.",
          "distractors": [
            "Naboen gikk fort fordi han fryktet en oppsigelse.",
            "Naboen husket den hemmelige samtalen fra i går.",
            "Naboen planla å flytte uten at Liv visste det."
          ],
          "explanation": "Liv kan observere tempoet og gjøre en uttrykkelig antakelse, men ikke vite naboens tanker."
        },
        {
          "id": "skrivekunst-2-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En roman skal skildre fem år med rutine før et avgjørende møte. Hvilken disponering tjener dette målet?",
          "correct": "Sammenfatt rutinen og dramatiser det avgjørende møtet.",
          "distractors": [
            "Dramatiser hver enkelt arbeidsdag like utførlig.",
            "Referer møtet i én bisetning og dramatiser hele rutinen.",
            "Gjengi bare en kalender med møtedatoer."
          ],
          "explanation": "Referat og scene fordeler oppmerksomheten etter hendelsenes betydning."
        },
        {
          "id": "skrivekunst-2-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En person ønsker å bli værende i hjembyen, men har fått jobb et annet sted. Hva viser konflikten gjennom handling?",
          "correct": "Hun bestiller flyttebil og avbestiller den samme kveld.",
          "distractors": [
            "Fortelleren opplyser at hun har motstridende følelser.",
            "Hun sier at hjemstedet har vakre omgivelser.",
            "Fortelleren forklarer hva en konflikt er."
          ],
          "explanation": "De motstridende handlingene viser at to ønsker står mot hverandre."
        },
        {
          "id": "skrivekunst-2-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "«Du kunne ha ringt.» «Jeg hadde ikke strøm.» Hvilken videre replikk gir mest undertekst om et gjentatt tillitsbrudd?",
          "correct": "«Det hadde du ikke sist heller.»",
          "distractors": [
            "«En telefon trenger elektrisk strøm.»",
            "«Jeg er sint på grunn av gjentatte tillitsbrudd.»",
            "«Telefonen din har en svart skjerm.»"
          ],
          "explanation": "Replikken viser et mønster og lar leseren utlede konflikten."
        },
        {
          "id": "skrivekunst-2-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En scene er fortalt tett fra et barns perspektiv. Hvilket tillegg skaper et ubegrunnet perspektivbrudd?",
          "correct": "Moren angret i hemmelighet på ekteskapet sitt.",
          "distractors": [
            "Moren la brevet i skuffen.",
            "Barnet syntes moren snakket lavere enn vanlig.",
            "Barnet så at brevet var brettet to ganger."
          ],
          "explanation": "Tilgang til morens private tanker bryter med barnets etablerte kunnskapsramme."
        },
        {
          "id": "skrivekunst-2-11",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En jeg-forteller hører en dør smelle i naborommet. Hvilken opplysning kan fortelleren gi uten perspektivskifte?",
          "correct": "Jeg hørte døren smelle.",
          "distractors": [
            "Naboen smalt døren for å hevne seg.",
            "Naboen husket et tidligere krangel.",
            "Naboen bestemte seg i hemmelighet for å flytte."
          ],
          "explanation": "Fortelleren kan gjengi det vedkommende sanser."
        },
        {
          "id": "skrivekunst-2-12",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "Hva er forskjellen på forteller og forfatter i en fiktiv roman?",
          "correct": "Fortelleren er tekstens formidlende instans, ikke nødvendigvis forfatteren.",
          "distractors": [
            "De har alltid samme erfaringer.",
            "Fortelleren er alltid hovedpersonen.",
            "Forfatteren er en figur i hver scene."
          ],
          "explanation": "Fortellerens stemme er et litterært valg."
        },
        {
          "id": "skrivekunst-2-13",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Et møte varer én time, men bare en replikk endrer forholdet mellom to personer. Hva bør dramatiseres?",
          "correct": "Replikken og den relevante reaksjonen.",
          "distractors": [
            "Hvert minutt av møtet like utførlig.",
            "Bare klokkeslettet da møtet sluttet.",
            "En liste over alle uvedkommende deltakere."
          ],
          "explanation": "Sceneformen fremhever betydningsfulle hendelser."
        },
        {
          "id": "skrivekunst-2-14",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En fortelling går fra 1990 til 2000 på én setning. Hvilket grep er dette primært?",
          "correct": "Tidskomprimering gjennom referat eller utelatelse.",
          "distractors": [
            "Et skifte til allvitende forteller.",
            "En dialogpause.",
            "En metafor for et tiår."
          ],
          "explanation": "Fortalt tid kan omfatte mer enn tekstens omfang."
        },
        {
          "id": "skrivekunst-2-15",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En karakter har lovet å hjelpe, men velger å bli hjemme. Hva kan utvikle karakteren?",
          "correct": "Vis valget og hva det får å si for forholdet.",
          "distractors": [
            "Oppgi bare karakterens høyde.",
            "Forklar at karakterer alltid er uforutsigbare.",
            "Gi karakteren flere navn."
          ],
          "explanation": "Valg og konsekvenser konkretiserer karakteren."
        },
        {
          "id": "skrivekunst-2-16",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En person sier at hun aldri lyver, men skjuler et brev. Hva oppstår?",
          "correct": "En spenning mellom selvbilde og handling.",
          "distractors": [
            "En feil i tegnsettingen.",
            "Et nødvendig skifte av forteller.",
            "En objektiv beskrivelse av alle mennesker."
          ],
          "explanation": "Motsetningen kan gjøre karakteren sammensatt."
        },
        {
          "id": "skrivekunst-2-17",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "To karakterer snakker om været etter en konflikt. Hva kan gi samtalen undertekst?",
          "correct": "En replikk som knytter været til en uteblitt avtale.",
          "distractors": [
            "En nøyaktig meteorologisk rapport uten relevans.",
            "En forklaring av alle følelser mellom hver replikk.",
            "En ny scene uten forbindelse til konflikten."
          ],
          "explanation": "Hverdagsreplikken kan bære relasjonell betydning."
        },
        {
          "id": "skrivekunst-2-18",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En dialog gjentar nøyaktig det fortelleren nettopp har forklart. Hva er en nyttig revisjon?",
          "correct": "Gi replikkene en ny funksjon, eller fjern gjentakelsen.",
          "distractors": [
            "Legg inn flere identiske replikker.",
            "Gjør alle replikkene lengre.",
            "Bytt ut alle navn med pronomen."
          ],
          "explanation": "Dialog bør tilføre handling, informasjon eller spenning."
        },
        {
          "id": "skrivekunst-2-19",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En forteller omtaler to personers tanker i samme avsnitt. Når kan det være konsistent?",
          "correct": "Når fortellingen har etablert tilgang til begge perspektivene.",
          "distractors": [
            "Når avsnittet er kort nok.",
            "Når begge personer har samme navn.",
            "Når handlingen foregår utendørs."
          ],
          "explanation": "Perspektivreglene må etableres og følges."
        },
        {
          "id": "skrivekunst-2-20",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En karakterisering sier bare «han var modig». Hvilken scene konkretiserer egenskapen?",
          "correct": "Han tar ordet for en kollega selv om det kan koste ham noe.",
          "distractors": [
            "Han har en blå jakke.",
            "Han omtales som modig tre ganger.",
            "Han leser en definisjon av mot."
          ],
          "explanation": "Handling under motstand viser egenskapen."
        },
        {
          "id": "case-skrivekunst-5-1",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En novelle er tett knyttet til Annas perspektiv. Hun ser at en kollega fjerner et ark før møtet. Hvilken formulering holder perspektivgrensen?",
          "correct": "Kollegaen skjøv arket inn i mappen. Anna lurte på om det var ment for henne.",
          "distractors": [
            "Kollegaen skjulte arket fordi han visste hva Anna hadde oppdaget.",
            "Kollegaen var redd, men Anna misforsto følelsen som skyld.",
            "Anna så arket og forsto straks hva kollegaen hadde planlagt."
          ],
          "explanation": "Det observerbare og Annas antakelse skilles. De andre tilfører den andres tanker eller gjør Annas fortolkning sikker uten at caset gir grunnlag."
        },
        {
          "id": "case-skrivekunst-6-1",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En fortelling dekker en måned med like arbeidsdager, før en uventet oppsigelse. Hvordan fordeles scenisk plass mest målrettet?",
          "correct": "Komprimer de gjentatte dagene, og gi oppsigelsen en scene med konkrete handlinger og replikk.",
          "distractors": [
            "Gi hver arbeidsdag like mye scenisk plass for å bevare kronologien.",
            "Fortell både arbeidsdagene og oppsigelsen i ett kort referat for å holde tempoet jevnt.",
            "Begynn med et detaljert referat av oppsigelsen og gjenta det senere som scene uten ny informasjon."
          ],
          "explanation": "Scenisk tid kan prioriteres etter hendelsens funksjon. Gjentakelser kan komprimeres, mens vendepunktet får konkret utfoldelse."
        },
        {
          "id": "case-skrivekunst-7-1",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En karakter vil rekke siste buss, men finner en lommebok ved kiosken. Hva er den mest presise måten å vise et motsetningsfylt valg på?",
          "correct": "Hun løp mot bussen, stoppet ved døren og gikk tilbake til kiosken med lommeboken.",
          "distractors": [
            "Hun tenkte at hun måtte velge mellom egoisme og altruisme.",
            "Hun leverte lommeboken etter at hun hadde fått vite at bussen var innstilt.",
            "Hun ga lommeboken til en venn og rakk bussen uten ytterligere problem."
          ],
          "explanation": "Den første versjonen bevarer de to handlingsalternativene og kostnaden ved valget. De andre forklarer valget abstrakt eller fjerner motstanden."
        },
        {
          "id": "case-skrivekunst-8-1",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "To søsken snakker om salg av et arvet bord. Hvilken replikkveksling gir den tydeligste underteksten om beslutningsrett?",
          "correct": "– Jeg har bestilt bilen. – Til hvilket bord? – Det står jo her. – Jeg har ikke sagt ja.",
          "distractors": [
            "– Skal vi selge bordet? – Ja, det synes jeg. – Da er vi enige.",
            "– Jeg er sint fordi du bestemmer. – Jeg bestemmer fordi jeg vil bli ferdig.",
            "– Bilen kommer klokken tre. – Bordet er stort. – Det blir tungt."
          ],
          "explanation": "Den første replikken forutsetter en beslutning, den neste utfordrer den. De andre viser enighet, forklarer konflikten direkte eller blir ved det praktiske."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    },
    {
      "id": "skrivekunst-3",
      "version": 3,
      "questions": [
        {
          "id": "skrivekunst-3-1",
          "prompt": "Hva skaper funksjonell konflikt?",
          "correct": "Et hinder eller motstridende mål med betydning for handlingen.",
          "distractors": [
            "Alltid fysisk vold.",
            "Flest mulig bipersoner.",
            "Et vanskelig ord."
          ],
          "explanation": "Konflikt kan være indre, relasjonell eller situasjonell.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 9
        },
        {
          "id": "skrivekunst-3-2",
          "prompt": "Når bidrar miljøbeskrivelse til fortellingen?",
          "correct": "Når miljøet påvirker forståelse, situasjon eller handling.",
          "distractors": [
            "Når den lister alt i rommet.",
            "Når den alltid innleder et kapittel.",
            "Når den gjentar tittelen."
          ],
          "explanation": "Detaljer velges etter funksjon.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 10
        },
        {
          "id": "skrivekunst-3-3",
          "prompt": "Hva er et motiv?",
          "correct": "Et gjenkjennelig element som kan gjentas og utvikles.",
          "distractors": [
            "Alltid tekstens moral.",
            "Fortellerens navn.",
            "Et avsnitt uten verb."
          ],
          "explanation": "Motiv og tema er ikke det samme.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 11
        },
        {
          "id": "skrivekunst-3-4",
          "prompt": "Hva kjennetegner en virkningsfull avslutning?",
          "correct": "Den kan endre eller utdype leserens forståelse.",
          "distractors": [
            "Den må forklare alle symboler.",
            "Den må alltid overraske.",
            "Den skal gjenta ingressen."
          ],
          "explanation": "Avslutningen bør ha en funksjon i helheten.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 9
        },
        {
          "id": "skrivekunst-3-5",
          "prompt": "Hva bør revisjon undersøke først?",
          "correct": "Om komposisjon, perspektiv og innhold fungerer.",
          "distractors": [
            "Om tittel og innledning gir størst mulig språklig effekt uavhengig av resten av teksten.",
            "Om setningslengde og tegnsetting følger den valgte stilnormen før tekstens struktur vurderes.",
            "Om ordforrådet kan varieres uten å undersøke hva leseren trenger å forstå."
          ],
          "explanation": "Strukturelle problemer bør vurderes før finpuss.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 12
        },
        {
          "id": "skrivekunst-3-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En hovedperson vil levere et brev før toget går. Hvilket hinder utvikler konflikten mest direkte?",
          "correct": "Mottakeren er på vei bort, og telefonen er avslått.",
          "distractors": [
            "Hovedpersonen oppdager en ny farge på stasjonsveggen.",
            "Fortelleren beskriver stasjonens byggeår uten forbindelse til brevet.",
            "En fremmed forteller en historie uten betydning for valget."
          ],
          "explanation": "Hindringen påvirker målet og tvinger frem et valg."
        },
        {
          "id": "skrivekunst-3-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "To personer har en hemmelig samtale på et offentlig sted. Hvilken miljødetalj påvirker situasjonen?",
          "correct": "De må avbryte hver gang noen går forbi bordet.",
          "distractors": [
            "Bordet er produsert av en ukjent møbelfabrikk.",
            "Kafeen har en blå meny som ingen bruker.",
            "Veggene ble malt på en dato som ikke angår scenen."
          ],
          "explanation": "Forbipasserende påvirker samtalens mulighet og rytme."
        },
        {
          "id": "skrivekunst-3-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "Et ur dukker opp ved avreise, venting og gjenforening. Hvordan kan det utvikles som motiv?",
          "correct": "La uret få forskjellig betydning når karakterens forhold til tid endres.",
          "distractors": [
            "Forklar at uret alltid har nøyaktig én symbolsk mening.",
            "Bytt uret ut med et tilfeldig objekt hver gang.",
            "Plasser uret bare i tittelen uten forbindelse til handlingen."
          ],
          "explanation": "Gjentakelse med variasjon kan utvikle motivets funksjon."
        },
        {
          "id": "skrivekunst-3-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En fortelling begynner med at en datter oppbevarer et uåpnet brev. Hvilken avslutning utvikler åpningssituasjonen?",
          "correct": "Hun åpner brevet og tar et valg som endrer forholdet til avsenderen.",
          "distractors": [
            "Fortelleren gjentar at brevet fremdeles er uåpnet uten ny betydning.",
            "Et nytt brev fra en ukjent person introduseres uten forbindelse.",
            "Fortelleren gir en generell definisjon av familier."
          ],
          "explanation": "Avslutningen fører den etablerte konflikten videre og endrer forståelsen."
        },
        {
          "id": "skrivekunst-3-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Et utkast har uklart perspektiv og et avsnitt som gjentar tidligere informasjon. Hva er den mest hensiktsmessige første revisjonen?",
          "correct": "Avklar perspektiv og fjern gjentakelsen før språkvask.",
          "distractors": [
            "Bytt ut alle adjektiv før du vurderer komposisjonen.",
            "Rett tegnsetting uten å endre informasjonsrekkefølgen.",
            "Øk ordantallet for å forklare hvert avsnitt mer."
          ],
          "explanation": "Strukturelle og funksjonelle problemer bør løses før finpuss."
        },
        {
          "id": "skrivekunst-3-11",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En fortelling introduserer en låst skuff i åpningen. Hva skaper god forventningsstyring?",
          "correct": "La skuffen få en betydning i den senere konflikten.",
          "distractors": [
            "Glem skuffen uten at fraværet har funksjon.",
            "Gjenta bare at skuffen er låst i alle avsnitt.",
            "Bytt tema før den etablerte konflikten utvikles."
          ],
          "explanation": "Et etablert element kan skape forventning som fortellingen bearbeider."
        },
        {
          "id": "skrivekunst-3-12",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En tekst har tre scener med samme konflikt og samme utfall. Hva bør revideres?",
          "correct": "La hver scene endre situasjonen eller leserens forståelse.",
          "distractors": [
            "Legg til en fjerde identisk scene.",
            "Fjern alle overgangene mellom scenene.",
            "Gi hver scene like mange ord."
          ],
          "explanation": "Komposisjon trenger utvikling, ikke bare gjentakelse."
        },
        {
          "id": "skrivekunst-3-13",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En scene foregår på en ferge i tåke. Hvilken detalj får funksjon når personene leter etter en annen passasjer?",
          "correct": "De mister hverandre av syne ved rekken.",
          "distractors": [
            "Fergens malingskode oppgis uten relevans.",
            "Fortelleren lister alle seter.",
            "Det oppgis en tilfeldig havn i et annet land."
          ],
          "explanation": "Miljøet påvirker handlingens muligheter."
        },
        {
          "id": "skrivekunst-3-14",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En miljøbeskrivelse består av mange farger og lukter. Hva er en god revisjonsprøve?",
          "correct": "Behold sanseinntrykk som er relevante for perspektiv og situasjon.",
          "distractors": [
            "Fjern alle sanseinntrykk uansett funksjon.",
            "Øk antallet sanseinntrykk i hver setning.",
            "Bruk bare adjektiver med samme lengde."
          ],
          "explanation": "Detaljer bør velges, ikke bare akkumuleres."
        },
        {
          "id": "skrivekunst-3-15",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En person roser en «effektiv» prosess mens scenen viser at alle venter. Hva skaper ironien?",
          "correct": "Motsetningen mellom utsagnet og situasjonen.",
          "distractors": [
            "At ordet effektiv er kort.",
            "At scenen har en bestemt dato.",
            "At alle personene sier det samme uten kontrast."
          ],
          "explanation": "Ironi kan oppstå i avstanden mellom uttrykk og kontekst."
        },
        {
          "id": "skrivekunst-3-16",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "To lesere tolker en avslutning forskjellig. Når kan begge tolkningene være holdbare?",
          "correct": "Når begge har støtte i konkrete trekk ved teksten.",
          "distractors": [
            "Når de bygger på hendelser som ikke finnes i teksten.",
            "Når begge ignorerer fortellingens etablerte ramme.",
            "Når tolkningene er tilfeldig valgt."
          ],
          "explanation": "Flertydighet trenger tekstlige holdepunkter."
        },
        {
          "id": "skrivekunst-3-17",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En revisjon gjør alle setninger kortere, men ødelegger en bevisst langsom scene. Hva bør gjøres?",
          "correct": "Vurder rytmen mot scenens funksjon før endringen beholdes.",
          "distractors": [
            "Behold endringen fordi korte setninger alltid er best.",
            "Fjern scenen fordi den er langsom.",
            "Bytt sjanger uten å vurdere hensikten."
          ],
          "explanation": "Revisjon skal forbedre funksjonen, ikke følge mekaniske regler."
        },
        {
          "id": "skrivekunst-3-18",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En fiktiv scene skal omskrives til dokumentarisk sakprosa. Hva endres i kvalitetskravet?",
          "correct": "Konkrete hendelser og sitater må dokumenteres.",
          "distractors": [
            "Alle fortellergrep blir forbudt.",
            "Alle setninger må være i passiv.",
            "Kildene kan erstattes av realistiske detaljer."
          ],
          "explanation": "Sjangeren endrer dokumentasjonskravet."
        },
        {
          "id": "skrivekunst-3-19",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En novelle inneholder et tilbakevendende tog. Hva er forskjellen på motiv og tema?",
          "correct": "Toget kan være motiv; avskjed kan være et tema.",
          "distractors": [
            "Toget er alltid temaet; avskjed er alltid motivet.",
            "Motiv og tema betyr bare tittel.",
            "Tema må være en gjenstand."
          ],
          "explanation": "Motiv er et tekstlig element, tema et mer overordnet meningsspørsmål."
        },
        {
          "id": "skrivekunst-3-20",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En tekst har et tydelig budskap, men overforklarer alle slutninger. Hva er en målrettet revisjon?",
          "correct": "Fjern forklaringer som allerede fremgår av handling eller belegg.",
          "distractors": [
            "Fjern alle fakta og behold budskapet.",
            "Legg til en oppsummering etter hvert avsnitt.",
            "Erstatt alle konkrete situasjoner med abstrakte begreper."
          ],
          "explanation": "Leseren trenger sammenheng, ikke nødvendigvis dobbeltforklaring."
        },
        {
          "id": "case-skrivekunst-9-1",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En avsløring viser at et brev var en kopi. Hvilken tidligere detalj gir avsløringen en rettferdig forberedelse uten å røpe den?",
          "correct": "Mottakeren kjenner igjen søsterens håndskrift på en uvanlig ny konvolutt.",
          "distractors": [
            "Fortelleren slår fast at brevet er den opprinnelige originalen.",
            "En tilfeldig person nevner at alle dokumenter alltid kopieres.",
            "Fortelleren skjuler at brevet eksisterer helt til avslutningen."
          ],
          "explanation": "Den første detaljen kan forstås på en måte før avsløringen og på en annen etterpå. Den andre motsier avsløringen, den tredje er påfallende, den fjerde mangler forberedelse."
        },
        {
          "id": "case-skrivekunst-10-1",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En scene krever at hovedpersonen ikke kan levere en nøkkel etter stengetid. Hvilken miljødetalj får tydeligst handlingsfunksjon?",
          "correct": "Nøkkelkassen står synlig bak glasset i den låste døren.",
          "distractors": [
            "Gangen har en grønn vegg som minner om barndommen.",
            "En stol har slitt trekk og en flekk på armlenet.",
            "Bygningen har en symmetrisk fasade mot gaten."
          ],
          "explanation": "Glass og lås gjør konflikten fysisk forståelig. De andre detaljene kan tjene andre funksjoner, men caset etablerer ingen slik forbindelse."
        },
        {
          "id": "case-skrivekunst-11-1",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En karakter legger en nøkkel på bordet før hun går. En kritiker tolker handlingen som brudd, en annen som praktisk overlevering. Hvordan bør lesningene prøves?",
          "correct": "Sammenlign de foregående replikkene, nøkkelens tidligere funksjon og avslutningens handling.",
          "distractors": [
            "Gi begge lesninger samme vekt fordi en nøkkel kan ha flere betydninger.",
            "Velg bruddlesningen fordi den har størst dramatisk kraft.",
            "Velg praktisk overlevering fordi gjenstanden har en praktisk funksjon."
          ],
          "explanation": "Flertydighet åpner flere lesninger, men tekstlig belegg avgjør deres relative styrke."
        },
        {
          "id": "case-skrivekunst-12-1",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En historisk artikkel har sikker dato for en skoleåpning, men ingen beskrivelser av elevenes reaksjoner. Hvilken revisjon passer faktasjangeren?",
          "correct": "Skolen åpnet i 1904. Den nye bygningen hadde tre undervisningsrom, ifølge den dokumenterte romlisten.",
          "distractors": [
            "Skolen åpnet i 1904, og elevene må ha vært spente på de nye rommene.",
            "Skolen åpnet i 1904. Tenk deg hvordan elevene følte seg da døren gikk opp.",
            "Skolen åpnet muligens i 1904, siden vi ikke vet hvordan elevene reagerte."
          ],
          "explanation": "Dokumentert dato og rombruk kan beskrives konkret. Manglende kunnskap om følelser gjør ikke den sikre åpningen usikker."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    }
  ],
  "retorikk": [
    {
      "id": "retorikk-1",
      "version": 3,
      "questions": [
        {
          "id": "retorikk-1-1",
          "prompt": "Hva er kairos?",
          "correct": "Det passende tidspunktet eller anledningen for en ytring.",
          "distractors": [
            "En type syllogisme.",
            "En persons yrkestittel.",
            "Antall argumenter."
          ],
          "explanation": "Kairos gjelder situasjon og tidspunkt.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "retorikk-1-2",
          "prompt": "Hva er aptum?",
          "correct": "At uttrykket passer formål, situasjon og mottaker.",
          "distractors": [
            "At alle påstander er populære.",
            "At talen varer fem minutter.",
            "At argumentet har rim."
          ],
          "explanation": "Tilpasning skal ikke endre fakta.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "retorikk-1-3",
          "prompt": "Hva gjelder ethos?",
          "correct": "Avsenderens fremståtte troverdighet.",
          "distractors": [
            "Bare følelsesappell.",
            "Antall kilder.",
            "Konklusjonens lengde."
          ],
          "explanation": "Ethos er troverdighet, ikke garanti for sannhet.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 3
        },
        {
          "id": "retorikk-1-4",
          "prompt": "Hva er et premiss?",
          "correct": "En opplysning eller antakelse som støtter en konklusjon.",
          "distractors": [
            "En konklusjon uten støtte.",
            "En pyntesetning.",
            "En motstanders navn."
          ],
          "explanation": "Premisser må vurderes selvstendig.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 4
        },
        {
          "id": "retorikk-1-5",
          "prompt": "Kan et overbevisende argument være feil?",
          "correct": "Ja, retorisk virkning og holdbarhet er ulike spørsmål.",
          "distractors": [
            "Nei, virkning beviser sannhet.",
            "Bare i muntlige taler.",
            "Bare hvis ingen lytter."
          ],
          "explanation": "Retorisk effektivitet er ikke sannhetsbevis.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 1
        },
        {
          "id": "retorikk-1-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "Kommunen skal avgjøre en plansak i morgen. En innbygger har nye relevante opplysninger i dag. Hvilket valg utnytter kairos?",
          "correct": "Send opplysningene før beslutningen, til riktig mottaker.",
          "distractors": [
            "Vent til neste års planprosess selv om fristen er i morgen.",
            "Send bare til en mottaker uten ansvar for saken.",
            "Endre fakta slik at saken passer tidspunktet."
          ],
          "explanation": "Kairos gjelder en relevant anledning, ikke tilpasning av fakta."
        },
        {
          "id": "retorikk-1-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En forsker forklarer samme vedtak for fagfolk og skoleelever. Hva er en god tilpasning?",
          "correct": "Behold påstandene, men tilpass forklaring, begreper og eksempler.",
          "distractors": [
            "Fjern begrensninger for elevene, men ikke fagfolkene.",
            "Bruk de samme tekniske begrepene uansett forkunnskap.",
            "Endre konklusjonen etter hva gruppene ønsker å høre."
          ],
          "explanation": "Aptum handler om formens egnethet til mottaker og situasjon."
        },
        {
          "id": "retorikk-1-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En lege omtaler et medisinsk spørsmål utenfor sitt eget fagfelt. Hvordan vurderes ethos redelig?",
          "correct": "Vurder relevant kompetanse og belegg, ikke tittelen alene.",
          "distractors": [
            "Anse tittelen som tilstrekkelig dokumentasjon.",
            "Avvis alt fordi personen ikke er spesialist på akkurat spørsmålet.",
            "Gi uttalelsen større vekt jo sikrere legen høres ut."
          ],
          "explanation": "Troverdighet og relevant kompetanse må holdes adskilt fra sannhetsbelegg."
        },
        {
          "id": "retorikk-1-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "«Sykkelparkeringen er full hver arbeidsdag. Derfor bør kapasiteten utredes.» Hva er premisset?",
          "correct": "Sykkelparkeringen er full hver arbeidsdag.",
          "distractors": [
            "Kapasiteten bør utredes.",
            "Utredningen bør konkludere med utbygging.",
            "Alle ansatte ønsker å sykle."
          ],
          "explanation": "Premisset er opplysningen som støtter forslaget."
        },
        {
          "id": "retorikk-1-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En tale begeistrer publikum, men bruker uriktige tall. Hva følger av applausen?",
          "correct": "Talen kan ha retorisk virkning uten at tallene er holdbare.",
          "distractors": [
            "Publikums reaksjon gjør tallene mer sannsynlige.",
            "Tallene er akseptable fordi formålet er overbevisning.",
            "Talen har ingen retorisk virkning når tallene er feil."
          ],
          "explanation": "Virkning og sannhet er to forskjellige vurderinger."
        },
        {
          "id": "retorikk-1-11",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "Et argument vurderes som overbevisende, men premisset er ubekreftet. Hvilken konklusjon er riktig?",
          "correct": "Virkningen kan være god selv om sannhetsgrunnlaget er svakt.",
          "distractors": [
            "Virkningen gjør premisset sant.",
            "Et ubekreftet premiss betyr at ingen ble overbevist.",
            "Premisset er bevist hvis avsenderen er populær."
          ],
          "explanation": "Retorisk virkning og argumentativ holdbarhet er separate."
        },
        {
          "id": "retorikk-1-12",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En kampanje får bred tilslutning. Hva må fortsatt undersøkes?",
          "correct": "Om påstandene er sanne og slutningene holdbare.",
          "distractors": [
            "Bare antall tilhengere.",
            "Bare hvor lenge kampanjen varer.",
            "Om kampanjen har et slagord."
          ],
          "explanation": "Tilslutning kan ikke erstatte belegg."
        },
        {
          "id": "retorikk-1-13",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "Et innlegg skal besvare et forslag i en høring. Hva er det retoriske problemet?",
          "correct": "Å svare på et konkret forslag innenfor høringens rammer.",
          "distractors": [
            "Å skrive lengst mulig.",
            "Å endre forslagets ordlyd uten å si fra.",
            "Å velge en tilfeldig mottaker."
          ],
          "explanation": "Den retoriske situasjonen gir ytringen formål og vilkår."
        },
        {
          "id": "retorikk-1-14",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En teknisk rapport omskrives for innbyggere. Hva bør beholdes?",
          "correct": "De faktiske påstandene og vesentlige forbeholdene.",
          "distractors": [
            "Alle fagord uansett leserens behov.",
            "Den opprinnelige setningslengden.",
            "Bare rapportens positive funn."
          ],
          "explanation": "Tilpasning av språk skal ikke fordreie innholdet."
        },
        {
          "id": "retorikk-1-15",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En tale viser hvordan et stengt tilbud rammer en konkret familie. Hvilken appellform står særlig sentralt?",
          "correct": "Pathos, dersom eksempelet belyser menneskelige konsekvenser.",
          "distractors": [
            "Logos alene, fordi familien har navn.",
            "Ethos alene, fordi talen er muntlig.",
            "Kairos, fordi familien har en adresse."
          ],
          "explanation": "Følelsesappell kan være relevant, men trenger redelig belegg."
        },
        {
          "id": "retorikk-1-16",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En taler viser til et kontrollert regnskap for å begrunne en kostnad. Hva er den primære appellformen?",
          "correct": "Logos.",
          "distractors": [
            "Pathos.",
            "Kairos.",
            "Aptum."
          ],
          "explanation": "Regnskapet fungerer som belegg i argumentasjonen."
        },
        {
          "id": "retorikk-1-17",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "«Lokalet rommer 30, og 40 er påmeldt. Vi bør flytte kurset.» Hva er et underforstått premiss?",
          "correct": "Lokalet må ha plass til deltakerne.",
          "distractors": [
            "Alle 40 ønsker å avlyse.",
            "Det nye lokalet må være dyrere.",
            "Kapasitet er irrelevant for kurs."
          ],
          "explanation": "Det normative kriteriet knytter fakta til handlingsforslaget."
        },
        {
          "id": "retorikk-1-18",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "«Biblioteket har 500 besøk daglig. Det bør utvides.» Hva er en relevant kontroll?",
          "correct": "Om kapasiteten faktisk er utilstrekkelig og utvidelse er en egnet løsning.",
          "distractors": [
            "Om tallet kan rundes opp til 1000.",
            "Om biblioteket har et fint navn.",
            "Om alle besøkende er enige i forslaget."
          ],
          "explanation": "Et handlingsforslag trenger både belegg og relevante kriterier."
        },
        {
          "id": "retorikk-1-19",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En avsender bruker egen erfaring som belegg for en nasjonal påstand. Hva er problemet?",
          "correct": "Erfaringen kan styrke ethos, men dokumenterer ikke hele befolkningen.",
          "distractors": [
            "Erfaringen kan generaliseres nasjonalt dersom fortelleren har lang yrkeserfaring.",
            "Erfaringen gir direkte belegg for nasjonale forhold hvis den presenteres som et typisk eksempel.",
            "Erfaringens representativitet kan erstattes av en sterk følelsesmessig appell."
          ],
          "explanation": "Troverdighet og representativitet er forskjellige."
        },
        {
          "id": "retorikk-1-20",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "To innledninger bruker samme dokumentasjon, men én er tilpasset et fagseminar og én en avis. Hvilket prinsipp vises?",
          "correct": "Aptum – form tilpasset situasjon og mottaker.",
          "distractors": [
            "Deduksjon – slutning fra premisser.",
            "Stråmann – fordreining av motparten.",
            "Induksjon – generalisering fra utvalg."
          ],
          "explanation": "Tilpasning kan skje uten å endre fakta."
        },
        {
          "id": "case-retorikk-1-1",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "Et forslag om kveldsåpent bibliotek skal begrunnes før effekten er målt. Hvilket argument er faglig redelig og samtidig handlingsrettet?",
          "correct": "Prøv to ekstra kvelder og mål bruken før en permanent beslutning.",
          "distractors": [
            "Innfør tilbudet permanent, siden flere åpningstimer nødvendigvis gir bedre tilgang.",
            "Avstå fra tiltaket inntil enhver mulig effekt er kjent.",
            "Innfør tiltaket fordi tilhengerne har sterkere engasjement enn motstanderne."
          ],
          "explanation": "Et tidsavgrenset forsøk er en begrunnet handling under usikkerhet. Det lover ikke resultater som ennå ikke er målt."
        },
        {
          "id": "case-retorikk-2-1",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "Et budsjettutvalg og en brukergruppe skal høre om samme forsøk på 40 000 kroner. Hva kan taleren legitimt variere?",
          "correct": "Rekkefølge og forklaring: kostnad først for utvalget, praktisk tilgjengelighet først for brukerne.",
          "distractors": [
            "Oppgi kostnaden til utvalget, men omtale forsøket som kostnadsfritt overfor brukerne uten presisering.",
            "Presentere forventet effekt som målt overfor brukerne, men som hypotese overfor utvalget.",
            "Gi de to gruppene ulike datoer dersom det gjør budskapet mer relevant."
          ],
          "explanation": "Aptum gjelder situasjonstilpasset form, ikke endring av faktastatus eller vesentlig informasjon."
        },
        {
          "id": "case-retorikk-3-1",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En fagperson argumenterer for flere fritidsplasser med erfaring fra feltet, et dokumentert søkertall og en konkret beskrivelse av en søker uten plass. Hva er mest presis analyse?",
          "correct": "Erfaringen kan styrke ethos, søkertallet støtter logos, og situasjonsbeskrivelsen kan vekke pathos.",
          "distractors": [
            "Erfaringen utgjør logos, mens tallene primært gir ethos.",
            "Søkertallet er pathos fordi det gjelder mennesker, og erfaringen er tilstrekkelig belegg.",
            "Alle tre elementene er logos fordi de inngår i et argument."
          ],
          "explanation": "Appellformene kan samvirke, men skill troverdighet, slutningsgrunnlag og følelsesmessig appell."
        },
        {
          "id": "case-retorikk-4-1",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "Premiss: Mandag har færre registrerte besøk enn lørdag. Konklusjon: Mandagstilbudet bør avvikles. Hvilken underforstått slutningsregel trenger mest kontroll?",
          "correct": "At lavere registrert besøkstall er tilstrekkelig grunn til avvikling når behov, åpningstid og alternativer vurderes.",
          "distractors": [
            "At mandag og lørdag er forskjellige ukedager.",
            "At de registrerte besøkstallene kan uttrykkes som heltall.",
            "At mandagstilbudet faktisk eksisterer i den undersøkte perioden."
          ],
          "explanation": "Hovedgapet ligger i overgangen fra empirisk sammenligning til normativ beslutning, ikke i de trivielle premissene."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    },
    {
      "id": "retorikk-2",
      "version": 3,
      "questions": [
        {
          "id": "retorikk-2-1",
          "prompt": "Hva undersøker Toulmins hjemmel?",
          "correct": "Forbindelsen mellom belegg og påstand.",
          "distractors": [
            "Tittelens lengde.",
            "Antall metaforer.",
            "Publikums alder."
          ],
          "explanation": "Hjemmelen gjør slutningen tydelig.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 5
        },
        {
          "id": "retorikk-2-2",
          "prompt": "Hva er induksjon?",
          "correct": "En slutning fra observasjoner til en mer generell påstand.",
          "distractors": [
            "En slutning som alltid er sikker.",
            "En ren definisjon.",
            "Et angrep på avsenderen."
          ],
          "explanation": "Induksjon krever vurdering av datagrunnlaget.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 6
        },
        {
          "id": "retorikk-2-3",
          "prompt": "Hva viser tidsrekkefølge alene?",
          "correct": "At én hendelse kom før en annen, ikke nødvendigvis årsak.",
          "distractors": [
            "At den første hendelsen forårsaket den andre.",
            "At begge hendelser er falske.",
            "At en tredje årsak er umulig."
          ],
          "explanation": "Årsak krever mer belegg.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 8
        },
        {
          "id": "retorikk-2-4",
          "prompt": "Hvordan håndteres det sterkeste motargumentet?",
          "correct": "Gjengi det redelig og vurder om det endrer konklusjonen.",
          "distractors": [
            "Velg et svakere argument i stedet.",
            "Tillegg motstanderen et motiv.",
            "Utelat relevante innvendinger."
          ],
          "explanation": "Redelig uenighet kan styrke vurderingen.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 10
        },
        {
          "id": "retorikk-2-5",
          "prompt": "Hva er en overgeneralisering?",
          "correct": "En konklusjon om en større gruppe enn dataene dekker.",
          "distractors": [
            "En nøyaktig avgrensning.",
            "Et dokumentert enkeltfunn.",
            "En tydelig definisjon."
          ],
          "explanation": "Utvalg og konklusjon må samsvare.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 7
        },
        {
          "id": "retorikk-2-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "«Det har vært tre strømbrudd denne måneden, derfor bør anlegget undersøkes.» Hvilken hjemmel knytter premisset til konklusjonen?",
          "correct": "Gjentatte avbrudd kan gi grunn til å undersøke driftsstabiliteten.",
          "distractors": [
            "Alle anlegg med strømbrudd må skiftes ut straks.",
            "Tre strømbrudd beviser at anlegget er feilkonstruert.",
            "Undersøkelsen vil nødvendigvis finne årsaken."
          ],
          "explanation": "Hjemmelen støtter den avgrensede konklusjonen om undersøkelse."
        },
        {
          "id": "retorikk-2-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Fire tilfeldige bussavganger var forsinket. Hvilken induktiv slutning er mest redelig?",
          "correct": "Observasjonene gir grunn til å undersøke punktligheten i et større utvalg.",
          "distractors": [
            "Alle bussavganger er forsinket.",
            "Fire forsinkelser viser årsaken til problemet.",
            "Ingen andre avganger kan ha vært punktlige."
          ],
          "explanation": "Et lite utvalg kan begrunne videre undersøkelse, ikke en sikker totalpåstand."
        },
        {
          "id": "retorikk-2-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "Salget steg etter at en butikk byttet logo. Hva bør undersøkes før logoen gis æren?",
          "correct": "Samtidige prisendringer, sesong og kundetrafikk.",
          "distractors": [
            "Bare hvor mye den nye logoen kostet.",
            "Om logoen har et mer moderne uttrykk.",
            "Om butikksjefen likte logoen."
          ],
          "explanation": "Alternative forklaringer må vurderes før en årsakspåstand."
        },
        {
          "id": "retorikk-2-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En taler vil utvide åpningstiden, mens motstanderne viser til bemanningskostnad. Hva er en redelig respons?",
          "correct": "Undersøk kostnaden og foreslå et avgrenset forsøk hvis den kan forsvares.",
          "distractors": [
            "Svar at motstanderne ikke bryr seg om brukerne.",
            "Bytt tema til hvor pent bygget er.",
            "Hevd at flere åpningstimer alltid betaler seg selv."
          ],
          "explanation": "En relevant innvending må kunne endre eller avgrense forslaget."
        },
        {
          "id": "retorikk-2-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En frivillig spørreundersøkelse besvares av 60 av 600 medlemmer; 45 støtter tiltaket. Hvilken påstand er dekkende?",
          "correct": "Tre av fire respondenter støtter tiltaket.",
          "distractors": [
            "Tre av fire medlemmer støtter tiltaket.",
            "45 prosent av medlemmene støtter tiltaket.",
            "De fleste som ikke svarte, er mot tiltaket."
          ],
          "explanation": "Prosenten gjelder respondentene, ikke automatisk alle medlemmer."
        },
        {
          "id": "retorikk-2-11",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En påstand har belegg, men leseren forstår ikke hvorfor belegget støtter den. Hva bør eksplisiteres?",
          "correct": "Hjemmelen i argumentet.",
          "distractors": [
            "Talerens alder.",
            "Alle alternative skrifttyper.",
            "En ny konklusjon uten forbindelse."
          ],
          "explanation": "Hjemmelen forklarer forbindelsen mellom belegg og påstand."
        },
        {
          "id": "retorikk-2-12",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Alle lokaler over kapasiteten må stenges. Dette lokalet er over kapasiteten. Hva følger hvis premissene holder?",
          "correct": "Lokalet må stenges.",
          "distractors": [
            "Lokalet må undersøkes før det kan avgjøres om stengeregelen gjelder.",
            "Alle lokaler som har vært i bruk samtidig med dette lokalet, må stenges.",
            "Lokalet må reduseres til halv kapasitet i stedet for å stenges."
          ],
          "explanation": "Dette er en deduktiv slutning fra de gitte premissene."
        },
        {
          "id": "retorikk-2-13",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En maskin stopper, og flere årsaker er mulige. Å velge den best underbygde foreløpige forklaringen er hva?",
          "correct": "Abduksjon.",
          "distractors": [
            "Deduksjon med sikker konklusjon.",
            "En definisjon.",
            "Et personangrep."
          ],
          "explanation": "Abduksjon søker en forklaring som passer observasjonene."
        },
        {
          "id": "retorikk-2-14",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "Tre artikler bygger på én pressemelding. Hvor mange uavhengige bekreftelser gir de i seg selv?",
          "correct": "Ingen utover den felles opphavskilden.",
          "distractors": [
            "Tre uavhengige bekreftelser.",
            "Fire uavhengige bekreftelser.",
            "Et representativt utvalg av alle medier."
          ],
          "explanation": "Gjengivelse av samme kilde skaper ikke uavhengig belegg."
        },
        {
          "id": "retorikk-2-15",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En skole endrer timeplan og fraværet faller samtidig. Hva styrker en årsaksvurdering?",
          "correct": "Undersøk andre endringer og sammenlign relevante perioder eller grupper.",
          "distractors": [
            "Anta at timeplanen er årsaken fordi den kom først.",
            "Spør bare den som foreslo timeplanen.",
            "Ignorer fraværsdata før endringen."
          ],
          "explanation": "Alternative forklaringer og sammenligninger styrker vurderingen."
        },
        {
          "id": "retorikk-2-16",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "«Enten bygger vi en ny hall, eller så bryr vi oss ikke om idretten.» Hvilken feil er sentral?",
          "correct": "Falskt dilemma: andre løsninger utelates.",
          "distractors": [
            "En deduktivt gyldig slutning.",
            "En presis analogi.",
            "Et representativt utvalg."
          ],
          "explanation": "Argumentet fremstiller to alternativer som uttømmende uten belegg."
        },
        {
          "id": "retorikk-2-17",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En motstander ønsker en gradvis reform. Du hevder at vedkommende ønsker å avskaffe hele ordningen. Hva er feilen?",
          "correct": "Stråmann: standpunktet er fordreid.",
          "distractors": [
            "Induksjon: et utvalg generaliseres.",
            "Abduksjon: en forklaring velges.",
            "Kairos: tidspunktet er feil."
          ],
          "explanation": "Redelig argumentasjon må møte det faktiske standpunktet."
        },
        {
          "id": "retorikk-2-18",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En innvending viser at forslaget er for dyrt i nåværende form. Hva er et faglig godt svar?",
          "correct": "Avgrens forslaget eller vis relevant dokumentasjon på kostnadene.",
          "distractors": [
            "Gjenta hovedpåstanden høyere.",
            "Avvis innvendingen fordi den kommer fra en motstander.",
            "Bytt til et annet tema."
          ],
          "explanation": "En god gjendrivelse behandler innvendingens substans."
        },
        {
          "id": "retorikk-2-19",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En ekspert uttaler seg om et felt utenfor sin kompetanse. Hva må vurderes?",
          "correct": "Om uttalelsen har relevant faglig grunnlag for akkurat denne påstanden.",
          "distractors": [
            "Om eksperten har mange følgere.",
            "Om tittelen kan brukes som erstatning for belegg.",
            "Om uttalelsen passer konklusjonen."
          ],
          "explanation": "Ekspertargumenter krever relevant kompetanse."
        },
        {
          "id": "retorikk-2-20",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "To byer sammenlignes for å begrunne et tiltak, men har helt ulike transportbehov. Hva bør undersøkes?",
          "correct": "Om likhetene er relevante for den konkrete slutningen.",
          "distractors": [
            "Om begge bynavn har samme lengde.",
            "Om eksemplene kan gjentas flere ganger.",
            "Om forskjellene kan utelates for å forenkle argumentet."
          ],
          "explanation": "En analogi må hvile på relevante likheter."
        },
        {
          "id": "case-retorikk-5-1",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En sammenligning bygger på 4 prosent fravær ved skole A og 6 prosent ved B. Hvilket ledd i Toulmins modell gir den nødvendige forbindelsen til påstanden om lavere fravær?",
          "correct": "Hjemmelen: tallene må måle sammenlignbart fravær i samme relevante periode.",
          "distractors": [
            "Belegget: tallene er 4 og 6 prosent.",
            "Styrkemarkøren: påstanden gjelder foreløpig.",
            "Unntaket: en registreringsendring kan bryte sammenligningen."
          ],
          "explanation": "Belegget er tallene; hjemmelen er regelen som tillater slutningen. Styrkemarkør og unntak avgrenser den, men utgjør ikke selve forbindelsen."
        },
        {
          "id": "case-retorikk-6-1",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Fem registrerte saker har blitt forsinket etter et systemskifte. En analytiker foreslår at dataimporten kan være årsaken. Hvilken slutningstype beskriver hypotesen?",
          "correct": "Abduksjon: en mulig forklaring på observasjonene som må prøves.",
          "distractors": [
            "Induksjon: alle senere saker vil nødvendigvis bli forsinket.",
            "Deduksjon: systemskiftet må ha forårsaket forsinkelsene.",
            "Deduksjon: fem observasjoner etablerer en allmenn regel."
          ],
          "explanation": "Abduksjon formulerer en mulig forklaring. Det er ikke et deduktivt bevis eller en statistisk generalisering."
        },
        {
          "id": "case-retorikk-7-1",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "Tre avisartikler viser til samme undersøkelse av 100 medlemmer i én forening. Hvilken konklusjon er proporsjonal med belegget?",
          "correct": "Undersøkelsen viser det rapporterte resultatet for det undersøkte utvalget; de tre artiklene gir ikke selvstendige målinger.",
          "distractors": [
            "Tre redaksjoner har bekreftet resultatet uavhengig for hele medlemsmassen.",
            "Utvalget på 100 er stort nok til å representere alle innbyggere uten videre kontroll.",
            "Resultatet er uten verdi fordi det er gjengitt i flere medier."
          ],
          "explanation": "Kildeavhengighet begrenser antall uavhengige belegg; utvalgets representativitet er et separat spørsmål."
        },
        {
          "id": "case-retorikk-8-1",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "Ventetiden faller etter et IT-skifte, samtidig som bemanningen øker. Hvilket datagrunnlag er mest direkte relevant for å skille forklaringene?",
          "correct": "Sammenlignbare data om saksvolum, bemanning, systembruk og ventetid før og etter, med variasjon som kan skille tiltakene.",
          "distractors": [
            "En undersøkelse av hvor fornøyde ansatte er med systemets utseende.",
            "Den totale nedgangen i ventetid uten data om endrede arbeidsforhold.",
            "En liste over andre systemskifter som også fant sted samme år."
          ],
          "explanation": "Årsaksprøven trenger informasjon som kan skille konkurrerende mekanismer, ikke bare samtidighet eller generell likhet."
        },
        {
          "id": "case-retorikk-9-1",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En debattant avviser en innvending om usammenlignbare tall med at kritikeren tidligere har tatt feil. Hvilket svar er mest faglig presist?",
          "correct": "Undersøk sammenlignbarheten direkte; tidligere feil avgjør ikke om denne innvendingen holder.",
          "distractors": [
            "Avvis kritikerens innvending fordi troverdighet aldri er relevant for argumenter.",
            "Godta kritikerens innvending uten kontroll fordi avvisningen var usaklig.",
            "Undersøk hvor mange ganger kritikeren har tatt feil, og bruk antallet som mål på dagens innvending."
          ],
          "explanation": "Personens historikk avgjør ikke den konkrete metodiske innvendingens holdbarhet. Det er heller ikke grunnlag for å godta den automatisk."
        },
        {
          "id": "case-retorikk-10-1",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En taler vil svare på alternativet dagveiledning i stedet for kveldsåpent. Hvilken gjengivelse er et redelig motargument?",
          "correct": "Dagveiledning kan dekke behov som kveldsåpent ikke dekker; sammenlign målgrupper og faktisk bruk ved lik kostnad.",
          "distractors": [
            "Motstanderne vil helst holde biblioteket utilgjengelig om kvelden.",
            "Dagveiledning er irrelevant fordi kveldsåpent er det foreslåtte tiltaket.",
            "Alternativet er å bruke pengene på ingenting."
          ],
          "explanation": "Motargumentet bevarer den reelle alternativkostnaden. De øvrige fordreier eller avviser alternativet uten faglig prøving."
        }
      ],
      "attemptSize": 6,
      "minApplied": 4
    },
    {
      "id": "retorikk-3",
      "version": 3,
      "questions": [
        {
          "id": "retorikk-3-1",
          "prompt": "Hva handler inventio om?",
          "correct": "Å finne og utvikle relevant stoff og argumenter.",
          "distractors": [
            "Å velge skrifttype.",
            "Å avslutte en debatt.",
            "Å memorere datoer."
          ],
          "explanation": "Inventio gjelder stoffinnsamling og argumentvalg.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 11
        },
        {
          "id": "retorikk-3-2",
          "prompt": "Hva handler dispositio om?",
          "correct": "Å ordne stoffet i en hensiktsmessig struktur.",
          "distractors": [
            "Å endre belegget etter publikum.",
            "Å velge talerens klær.",
            "Å telle ord."
          ],
          "explanation": "Disposisjon gir argumentene rekkefølge.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 11
        },
        {
          "id": "retorikk-3-3",
          "prompt": "Hva er en god funksjon for retoriske figurer?",
          "correct": "Å tydeliggjøre eller forsterke relevant mening.",
          "distractors": [
            "Å skjule manglende belegg.",
            "Å erstatte premissene.",
            "Å forlenge enhver setning."
          ],
          "explanation": "Stil skal støtte innholdet.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 12
        },
        {
          "id": "retorikk-3-4",
          "prompt": "Hvordan bør en taler møte et relevant spørsmål?",
          "correct": "Svare på spørsmålet og avklare det som er usikkert.",
          "distractors": [
            "Gjenta et slagord uansett.",
            "Angripe spørsmålsstilleren.",
            "Oppgi en oppdiktet kilde."
          ],
          "explanation": "Responsen skal være saklig og relevant.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 13
        },
        {
          "id": "retorikk-3-5",
          "prompt": "Hva er en redelig publikumstilpasning?",
          "correct": "Velge relevant språk og eksempler uten å endre fakta.",
          "distractors": [
            "Skifte fakta etter målgruppen.",
            "Skjule vesentlige motbevis.",
            "Utelate alle begrensninger."
          ],
          "explanation": "Form kan variere, fakta skal ikke fordreies.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 14
        },
        {
          "id": "retorikk-3-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "Du skal argumentere for et nytt busstilbud. Hvilket arbeid hører først og fremst til inventio?",
          "correct": "Samle relevant dokumentasjon om reisebehov, kostnad og alternativer.",
          "distractors": [
            "Flytt konklusjonen til slutten av manuskriptet.",
            "Øv på pustepauser under fremføringen.",
            "Velg skrifttype til presentasjonen."
          ],
          "explanation": "Inventio er utvikling av stoff og argumenter."
        },
        {
          "id": "retorikk-3-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En tale har gode argumenter, men springer mellom kostnad, behov og løsning. Hvilket grep gjelder dispositio?",
          "correct": "Ordne stoffet fra problem til alternativer og begrunnet forslag.",
          "distractors": [
            "Finn et nytt statistisk materiale uten å endre rekkefølgen.",
            "Legg inn flere metaforer i alle avsnitt.",
            "Øv talen med større stemmevolum."
          ],
          "explanation": "Dispositio organiserer argumentenes rekkefølge."
        },
        {
          "id": "retorikk-3-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En taler sier «Ikke flere planer, men flere avganger». Hva bør avgjøre om formuleringen beholdes?",
          "correct": "Om kontrasten uttrykker en reell og relevant forskjell.",
          "distractors": [
            "Om setningen er mer minneverdig enn belegget.",
            "Om den kan erstatte dokumentasjonen om rutetilbudet.",
            "Om den gjør alle motargumenter overflødige."
          ],
          "explanation": "En retorisk figur er god når den understøtter en holdbar tanke."
        },
        {
          "id": "retorikk-3-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "Under en debatt blir du spurt om en kostnad du ikke har beregnet. Hva er beste respons?",
          "correct": "Forklar hva du vet, og si hvilken beregning som mangler.",
          "distractors": [
            "Oppgi et anslag uten å merke det som usikkert.",
            "Gjenta fordelen ved forslaget uten å svare på kostnaden.",
            "Si at spørsmålet er irrelevant fordi du støtter tiltaket."
          ],
          "explanation": "En presis respons skiller kjent informasjon fra uavklart kunnskap."
        },
        {
          "id": "retorikk-3-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "To målgrupper har ulike økonomiske interesser. Hvordan kan samme argument tilpasses redelig?",
          "correct": "Velg relevante konsekvenser for hver, men oppgi vesentlige motbevis og samme fakta.",
          "distractors": [
            "Bruk ulike kostnadstall til de to gruppene.",
            "Fortell hver gruppe at bare den vil bære kostnaden.",
            "Utelat ulempene når de kan svekke oppslutningen."
          ],
          "explanation": "Tilpasning gjelder fremstilling, ikke fordreining."
        },
        {
          "id": "retorikk-3-11",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "Et manus har funnet gode kilder, men mangler rekkefølge. Hvilken del av arbeidsprosessen trenger særlig oppmerksomhet?",
          "correct": "Dispositio.",
          "distractors": [
            "Inventio alene.",
            "Actio alene.",
            "Memorering alene."
          ],
          "explanation": "Dispositio organiserer det innsamlede stoffet."
        },
        {
          "id": "retorikk-3-12",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "Du øver på stemmebruk, pauser og kroppsspråk før en tale. Hvilket arbeid er dette?",
          "correct": "Actio, fremføring.",
          "distractors": [
            "Inventio, stoffinnsamling.",
            "Dispositio, argumentrekkefølge.",
            "Kildekritikk alene."
          ],
          "explanation": "Actio gjelder den muntlige fremføringen."
        },
        {
          "id": "retorikk-3-13",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "«Vi trenger tid til å lese, tid til å tenke, tid til å skrive.» Hva bør gjentakelsen gjøre?",
          "correct": "Skape rytme og understreke tre beslektede behov.",
          "distractors": [
            "Bevise at alle trenger like mye tid.",
            "Erstatte alle argumenter for tiltaket.",
            "Skjule at teksten mangler innhold."
          ],
          "explanation": "Retoriske figurer har stilistisk funksjon, ikke selvstendig beviskraft."
        },
        {
          "id": "retorikk-3-14",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En metafor om «en mur av regler» forsterker en kritikk. Hva må kontrolleres?",
          "correct": "At den ikke gir et misvisende bilde av det dokumenterte problemet.",
          "distractors": [
            "At alle lesere liker metaforen.",
            "At ordet mur står i alle avsnitt.",
            "At den erstatter faktadelen."
          ],
          "explanation": "Stil skal tjene en redelig fremstilling."
        },
        {
          "id": "retorikk-3-15",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En debattant gjengir ditt argument feil. Hva er en saklig respons?",
          "correct": "Korriger fremstillingen og svar på den relevante innvendingen.",
          "distractors": [
            "Tillegg debattanten et skjult motiv.",
            "Gjenta bare et slagord.",
            "Svar med en ubeslektet anekdote."
          ],
          "explanation": "Responsen bør klargjøre hva uenigheten faktisk gjelder."
        },
        {
          "id": "retorikk-3-16",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "Et muntlig innlegg er vanskelig å følge fordi det inneholder mange nye tall. Hva kan forbedres?",
          "correct": "Prioriter hovedtall, forklar sammenligningen og bruk tydelige pauser.",
          "distractors": [
            "Vis samtlige tall på én plansje og les dem opp i den samme rekkefølgen.",
            "Presenter hvert tall med måleenhet, men uten å forklare hvilke tall som er viktigst for slutningen.",
            "Bruk en jevn fremføringsrytme gjennom alle tallene og spar sammenligningen til avslutningen."
          ],
          "explanation": "Fremføring må støtte forståelsen av belegget."
        },
        {
          "id": "retorikk-3-17",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En forfatter oppdager en kilde som svekker eget standpunkt. Hva krever redelig revisjon?",
          "correct": "Vurder den relevante kilden og endre eller avgrens argumentet ved behov.",
          "distractors": [
            "Utelat kilden fordi den er upraktisk.",
            "Endre kildens sitat.",
            "Bruk en sterkere følelsesappell i stedet."
          ],
          "explanation": "Redelighet gjelder også uønsket dokumentasjon."
        },
        {
          "id": "retorikk-3-18",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "To grupper får ulike eksempler i samme tale. Når er dette uproblematisk?",
          "correct": "Når eksemplene er relevante og de vesentlige fakta ikke fordreies.",
          "distractors": [
            "Når begge gruppene får forskjellige tall for samme forhold.",
            "Når svakhetene skjules for den ene gruppen.",
            "Når alle innvendinger fremstilles som ugyldige."
          ],
          "explanation": "Publikumstilpasning må være faktuelt redelig."
        },
        {
          "id": "retorikk-3-19",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En argumenterende tekst slutter med tre helt nye hovedpåstander. Hva bør vurderes?",
          "correct": "Om konklusjonen heller bør samle de begrunnede argumentene.",
          "distractors": [
            "Om de nye påstandene kan erstatte alle premisser.",
            "Om alle avsnitt kan ende med nye påstander.",
            "Om konklusjonen bør flyttes tilfeldig."
          ],
          "explanation": "En konklusjon bør følge av det som er utviklet."
        },
        {
          "id": "retorikk-3-20",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En taler bruker en kontrast mellom mål og resultater. Hva gir kontrasten faglig verdi?",
          "correct": "At mål og resultater faktisk kan sammenlignes og dokumenteres.",
          "distractors": [
            "At ordlyden er dramatisk.",
            "At sammenligningen skjuler måleenhetene.",
            "At taleren slipper å forklare resultatet."
          ],
          "explanation": "Stilistisk kraft bør bygge på relevant sammenligning."
        },
        {
          "id": "case-retorikk-11-1",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En tale skal få et utvalg til å velge mellom to lokaler. Hvilken disposisjon tjener beslutningssituasjonen best?",
          "correct": "Presenter beslutningen, sammenlign relevante kriterier, prøv motargumentet og avslutt med begrunnet anbefaling.",
          "distractors": [
            "Begynn med talerens biografi, presenter alle data kronologisk og la utvalget selv finne anbefalingen.",
            "Presenter anbefalingen, gjenta den med flere appellformer og utelat de mest krevende kriteriene.",
            "Presenter først alle innvendinger mot begge lokaler og avslutt med de historiske leieprisene."
          ],
          "explanation": "Disposisjonen skal gjøre beslutningsspørsmålet og begrunnelsen tilgjengelig. En liste med stoff eller gjentatt anbefaling er ikke nok."
        },
        {
          "id": "case-retorikk-12-1",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En virksomhet har én digital innsending, men to separate manuelle behandlingsledd. Hvilken retorisk kontrast har best dekning?",
          "correct": "Én innsending, to manuelle behandlingsledd.",
          "distractors": [
            "Digitalt i navnet, papirløst i praksis.",
            "Enkel for alle, umulig for ansatte.",
            "Fra ett system til fullstendig kaos."
          ],
          "explanation": "Den første parallellismen uttrykker de dokumenterte forholdene uten å introdusere udokumenterte virkninger eller vurderinger."
        },
        {
          "id": "case-retorikk-13-1",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "I en debatt blir taleren spurt om finansieringen av et forslag. Den er ikke avklart. Hvilken respons er mest redelig og relevant?",
          "correct": "Finansieringen er uavklart; før vedtak må kostnad, finansieringsalternativer og eventuelt omfang legges fram.",
          "distractors": [
            "Kostnaden blir neppe et problem, siden formålet er viktig.",
            "Finansieringen kan diskuteres etter at tiltaket er gjennomført.",
            "Motparten må først bevise at tiltaket ikke virker."
          ],
          "explanation": "Responsen erkjenner den konkrete mangelen og beskriver hva som må avklares før beslutning."
        },
        {
          "id": "case-retorikk-14-1",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En meningsmåling viser 70 prosent støtte blant de spurte. Hvilken avslutning skiller faktisk tilslutning fra normativ anbefaling?",
          "correct": "70 prosent av de spurte støtter forslaget. Jeg anbefaler det på grunn av de oppgitte fordelene og kostnadene.",
          "distractors": [
            "Vi er alle enige om at forslaget er riktig.",
            "Målingen viser at forslaget objektivt er det beste.",
            "Et mindretall er imot; derfor kan forslaget ikke begrunnes faglig."
          ],
          "explanation": "Støtte i et utvalg er en empirisk opplysning. En normativ anbefaling trenger en egen begrunnelse."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    }
  ],
  "journalistikk": [
    {
      "id": "journalistikk-1",
      "version": 3,
      "questions": [
        {
          "id": "journalistikk-1-1",
          "prompt": "Hva er en pressemelding primærkilde til?",
          "correct": "Avsenderens uttalelse eller kunngjøring.",
          "distractors": [
            "Alle påståtte virkninger.",
            "Allmennhetens mening.",
            "En uavhengig konsekvensanalyse."
          ],
          "explanation": "Kildens rolle må avgrenses.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 3
        },
        {
          "id": "journalistikk-1-2",
          "prompt": "Hva bør en nyhetsingress gi først?",
          "correct": "Hovedopplysningen og vesentlig konsekvens.",
          "distractors": [
            "Redaksjonens private følelser.",
            "Hele kildeloggen.",
            "En generell historisk refleksjon."
          ],
          "explanation": "Nyheten bør komme tidlig.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 5
        },
        {
          "id": "journalistikk-1-3",
          "prompt": "Hva skiller hendelsesdato fra publiseringsdato?",
          "correct": "Når noe skjedde, og når saken ble offentliggjort.",
          "distractors": [
            "De er alltid samme dag.",
            "Publiseringsdato er alltid før hendelsen.",
            "Ingen forskjell."
          ],
          "explanation": "Tidsstatus må være presis.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "journalistikk-1-4",
          "prompt": "Hva gjør en god vinkel?",
          "correct": "Avgrenser saken uten å forhåndsbestemme resultatet.",
          "distractors": [
            "Fjerner motstridende fakta.",
            "Bestemmer skyld før research.",
            "Garanterer mange klikk."
          ],
          "explanation": "Vinkelen må tåle undersøkelsen.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "journalistikk-1-5",
          "prompt": "Hva bør en tittel gjøre?",
          "correct": "Gjengi hovedopplysningen uten å overdrive.",
          "distractors": [
            "Love virkninger uten belegg.",
            "Legge til en ubekreftet påstand.",
            "Gjenta alle avsnitt."
          ],
          "explanation": "Tittel og dekning må samsvare.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 6
        },
        {
          "id": "journalistikk-1-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En bedrift opplyser i en pressemelding at den vil skape 100 jobber. Hva dokumenterer meldingen direkte?",
          "correct": "Bedriftens plan eller forventning om 100 jobber.",
          "distractors": [
            "At 100 personer allerede er ansatt.",
            "At samfunnets netto sysselsetting øker med 100.",
            "At uavhengige eksperter støtter prosjektet."
          ],
          "explanation": "En partskilde dokumenterer hva parten opplyser, ikke automatisk virkningen."
        },
        {
          "id": "journalistikk-1-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "Et bibliotek stenger i to uker på grunn av reparasjon. Hvilken ingress prioriterer leserens behov?",
          "correct": "Biblioteket holder stengt fra 3. til 17. juni på grunn av reparasjon av taket.",
          "distractors": [
            "Biblioteker har gjennom historien vært viktige møtesteder.",
            "Reparasjoner kan være krevende for både håndverkere og lesere.",
            "Et gammelt bygg kan ha mange vedlikeholdsbehov."
          ],
          "explanation": "Hendelse, tidsrom og årsak gir leseren det vesentlige i den fiktive saken."
        },
        {
          "id": "journalistikk-1-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En beslutning tas mandag 3. juni og omtales fredag 7. juni. Hvordan dateres nyheten?",
          "correct": "Oppgi 3. juni som vedtaksdato og 7. juni som publiseringsdato.",
          "distractors": [
            "Oppgi 7. juni som vedtaksdato fordi saken er ny.",
            "Bruk bare ordet «i dag» uten dato.",
            "Dater publiseringen 3. juni selv om den skjer 7. juni."
          ],
          "explanation": "Hendelse og publisering er ulike tidsopplysninger."
        },
        {
          "id": "journalistikk-1-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "Et prosjekt har fått støtte, men byggestart er ikke vedtatt. Hvilken vinkel er mest presis?",
          "correct": "Prosjektet har fått finansiering; tidspunktet for byggestart er uavklart.",
          "distractors": [
            "Byggingen starter nå etter at støtten er gitt.",
            "Prosjektet er ferdig finansiert og sikret gjennomføring.",
            "Byggestarten utsettes fordi støtten er for liten."
          ],
          "explanation": "Vinkelen følger dokumentert status og introduserer ikke ubegrunnede årsaker."
        },
        {
          "id": "journalistikk-1-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Et forslag om høyere avgift er sendt på høring. Hvilken tittel dekker saken?",
          "correct": "Forslag om høyere avgift sendt på høring",
          "distractors": [
            "Avgiften øker etter nytt vedtak",
            "Innbyggerne må betale mer fra neste måned",
            "Regjeringen har avsluttet avgiftsdebatten"
          ],
          "explanation": "Høring er ikke det samme som vedtak eller ikrafttredelse."
        },
        {
          "id": "journalistikk-1-11",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En offentlig etat sender et positivt budskap om egen innsats. Hva er journalistens selvstendige oppgave?",
          "correct": "Undersøke hva påstandene betyr og kontrollere dem mot relevant dokumentasjon.",
          "distractors": [
            "Publisere meldingen uendret som en uavhengig vurdering.",
            "Avvise alle etatens opplysninger uten kontroll.",
            "Skrive en kommentar før saken er undersøkt."
          ],
          "explanation": "Journalistikk har en undersøkende og uavhengig funksjon."
        },
        {
          "id": "journalistikk-1-12",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En kilde tilbyr en ferdig artikkel mot at kritiske opplysninger utelates. Hva bør redaksjonen gjøre?",
          "correct": "Bevare redaksjonell uavhengighet og undersøke saken på egne premisser.",
          "distractors": [
            "Godta vilkåret hvis artikkelen er godt skrevet.",
            "Utelate kildeavtalen og publisere som egen research.",
            "La kilden bestemme vinklingen permanent."
          ],
          "explanation": "Bindinger må ikke overstyre den redaksjonelle undersøkelsen."
        },
        {
          "id": "journalistikk-1-13",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En lokal vannstenging rammer mange beboere. Hva gjør saken relevant?",
          "correct": "Konsekvensen for dem som trenger vann og den lokale aktualiteten.",
          "distractors": [
            "At hendelsen kan omtales med mange adjektiver.",
            "At redaksjonen kan bruke et gammelt bilde.",
            "At hendelsen har en komplisert teknisk betegnelse."
          ],
          "explanation": "Vesentlighet, nærhet og aktualitet er relevante nyhetskriterier."
        },
        {
          "id": "journalistikk-1-14",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En journalist finner et vedtak i en protokoll. Hva bør kildeloggen registrere?",
          "correct": "Påstanden, dokumentets dato og relevant avsnitt eller side.",
          "distractors": [
            "Bare dokumentets filstørrelse.",
            "Bare journalistens mening om vedtaket.",
            "Et anslag på antall lesere."
          ],
          "explanation": "Sporbarhet gjør påstanden kontrollerbar."
        },
        {
          "id": "journalistikk-1-15",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En rapport omtaler 30 tilfeller, mens en artikkel sier 300. Hva gjør du?",
          "correct": "Kontroller originalrapportens tall, enhet og sammenheng.",
          "distractors": [
            "Velg 300 fordi flere nettsteder bruker tallet.",
            "Bruk gjennomsnittet 165.",
            "Utelat kontrollen fordi tallene er omtrentlige."
          ],
          "explanation": "Faktasjekk krever kontroll av original og kontekst."
        },
        {
          "id": "journalistikk-1-16",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En sak har to kilder med direkte kunnskap og én med bare en antakelse. Hva betyr kildebredde?",
          "correct": "Bruk relevante perspektiver og avgrens hva hver kilde faktisk vet.",
          "distractors": [
            "Velg én kilde fra hvert perspektiv og gi påstandene tilsvarende vekt i teksten.",
            "Bruk de direkte kildene som belegg og la den tredje kilden bekrefte deres felles tolkning.",
            "Prioriter de to kildene med direkte kunnskap og utelat den tredje også dersom antakelsen gir et relevant kontrollspørsmål."
          ],
          "explanation": "Kildebredde er ikke mekanisk lik vekt."
        },
        {
          "id": "journalistikk-1-17",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En nyhet har seks avsnitt før leseren får vite hva som skjedde. Hva bør flyttes frem?",
          "correct": "Hovedhendelsen og dens vesentlige konsekvens.",
          "distractors": [
            "Alle tidligere bakgrunnsdetaljer.",
            "Journalistens arbeidslogg.",
            "Et avsluttende retorisk spørsmål."
          ],
          "explanation": "Nyhetskomposisjon prioriterer det vesentlige først."
        },
        {
          "id": "journalistikk-1-18",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Et anbud har maksimalramme på 10 millioner, men ingen utbetalinger er dokumentert. Hva er en presis tittel?",
          "correct": "Anbud har maksimalramme på 10 millioner kroner.",
          "distractors": [
            "Kommunen har brukt 10 millioner kroner.",
            "Leverandøren fikk utbetalt 10 millioner kroner.",
            "Prosjektet kostet nøyaktig 10 millioner kroner."
          ],
          "explanation": "Maksimalramme er ikke faktisk pengebruk."
        },
        {
          "id": "journalistikk-1-19",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En tidligere ansatt omtaler rykter om en beslutning. Hva bør skje?",
          "correct": "Skill vedkommendes førstehåndskunnskap fra andres referater og kontroller vedtaket.",
          "distractors": [
            "Presenter alle ryktene som egne observasjoner.",
            "Sløyf attribusjon for å gjøre teksten enklere.",
            "Behandle ryktene som et offisielt vedtak."
          ],
          "explanation": "Kildens tilgang til opplysningene avgjør beleggets rekkevidde."
        },
        {
          "id": "journalistikk-1-20",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En notis har plass til to setninger. Hvilket valg er mest hensiktsmessig?",
          "correct": "Hovedopplysning, relevant tidspunkt og nødvendig attribusjon.",
          "distractors": [
            "Generell innledning og en dramatisk konklusjon uten fakta.",
            "Alle bakgrunnsdetaljer uten hovedopplysningen.",
            "To påstander uten kilde eller status."
          ],
          "explanation": "Notisen konsentrerer nyheten uten å miste presisjon."
        },
        {
          "id": "case-journalistikk-1-1",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En virksomhet tilbyr en redaksjon eksklusiv tilgang hvis artikkelen bruker virksomhetens egen kvalitetsrangering. Hva bør redaksjonen gjøre?",
          "correct": "Vurdere nyhetsverdien selvstendig og avstå fra vilkåret som gir virksomheten kontroll over en udokumentert vurdering.",
          "distractors": [
            "Gjengi rangeringen med attribusjon og godta kravet om at den må stå i tittelen.",
            "Godta vilkåret dersom redaksjonen får kontrollere de øvrige faktaene.",
            "Publisere rangeringen som kommentar, men la virksomheten godkjenne ordlyden."
          ],
          "explanation": "Attribusjon kan vise hvem som hevder noe, men redaksjonell uavhengighet omfatter også valg av tittel, vinkling og publiserbart belegg."
        },
        {
          "id": "case-journalistikk-2-1",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "Et utvalg vedtar lengre åpningstid ved biblioteket og diskuterer et nytt møtelokale. Hva er beste vinkling for en lokal nyhet rettet mot bibliotekbrukere?",
          "correct": "Vedtaket om lengre åpningstid, med presisering av hva som ennå er uavklart om oppstart.",
          "distractors": [
            "Møtets nye lokale, siden endringen er gjennomført mens åpningstiden ennå ikke er endret.",
            "Utvalgets samlede dagsorden, fordi alle saker bør få like mye plass.",
            "Den forventede økningen i besøk, fordi dette er tiltakets antatte formål."
          ],
          "explanation": "Nyhetsvinkling følger dokumentert endring og målgruppens relevans. Forventet virkning kan omtales som forventning, ikke resultat."
        },
        {
          "id": "case-journalistikk-3-1",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "Et nettsted og to aviser gjengir en pressemelding om at et lokale stenger. En oppdatert offentlig oversikt viser fortsatt åpent. Hva bør researchen prioritere?",
          "correct": "Avklar avdeling, dato og betydningen av stengingen med originalkilden og en aktuell bekreftelse på driftsstatus.",
          "distractors": [
            "Bruk pressemeldingen fordi den er den opprinnelige kilden til de tre artiklene.",
            "Bruk den offentlige oversikten fordi en offisiell oversikt har høyere autoritet enn presseomtale.",
            "Oppgi begge versjoner som like sannsynlige og avslutt kontrollen."
          ],
          "explanation": "Motstridende opplysninger kan gjelde ulike perioder, avdelinger eller planlagt og faktisk status. Opphav og aktualitet må undersøkes."
        },
        {
          "id": "case-journalistikk-4-1",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "Et datasett viser 120 klager blant 2 000 brukere og senere 150 klager blant 3 000 brukere. Hvilken faktasjekk er mest presis?",
          "correct": "Antallet klager steg 25 prosent; klageandelen falt ett prosentpoeng, fra 6 til 5 prosent.",
          "distractors": [
            "Antallet klager steg 25 prosent; klageandelen falt 1 prosent relativt.",
            "Klageandelen falt 20 prosent, fordi differansen er én av fem prosent.",
            "Antallet klager steg 30 prosent, men den relative andelen falt ett prosentpoeng."
          ],
          "explanation": "Relativ økning i antall er 30/120. Andelen endres fra 6 til 5 prosent, altså ett prosentpoeng eller omtrent 16,7 prosent relativ nedgang."
        },
        {
          "id": "case-journalistikk-5-1",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En nyhetssak har fire sikre fakta: et tiltak ble vedtatt, rammen er 80 000 kroner, det varer åtte uker, og startdato er uavklart. Hvilken ingress gir best prioritering?",
          "correct": "Utvalget vedtok et åtteukers forsøk til 80 000 kroner. Startdatoen er ennå ikke fastsatt.",
          "distractors": [
            "Utvalget har diskutert et tiltak i flere møter. Nå foreligger en budsjettramme på 80 000 kroner.",
            "Et tiltak til 80 000 kroner starter snart. Utvalget vedtok det etter flere møter.",
            "Utvalget vil gjennomføre et omfattende forsøk. Det skal vare i åtte uker."
          ],
          "explanation": "Den første ingressen samler status, omfang, kostnad og praktisk kunnskapsgrense. De andre underprioriterer eller forskutterer hovedopplysningen."
        },
        {
          "id": "case-journalistikk-6-1",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En rapport om fjorårets fravær publiseres i dag. Hvilken notistittel skiller nyhetstid og måleperiode best?",
          "correct": "Ny rapport viser økt registrert fravær i fjor.",
          "distractors": [
            "Fraværet øker i dag, viser ny rapport.",
            "Fraværet har økt siden rapporten ble publisert.",
            "Ny rapport dokumenterer økt fravær i år."
          ],
          "explanation": "Publiseringen er dagens hendelse; dataene gjelder fjoråret. En presis tittel binder ikke målingen til feil periode."
        }
      ],
      "attemptSize": 6,
      "minApplied": 4
    },
    {
      "id": "journalistikk-2",
      "version": 3,
      "questions": [
        {
          "id": "journalistikk-2-1",
          "prompt": "Hva må avklares i et intervju?",
          "correct": "Premisser og hvordan opplysningene skal brukes.",
          "distractors": [
            "At alle svar støtter vinkelen.",
            "At sitater kan oppdiktes.",
            "At kilden aldri korrigerer fakta."
          ],
          "explanation": "Klare premisser støtter redelig kildearbeid.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 7
        },
        {
          "id": "journalistikk-2-2",
          "prompt": "Hva skiller reportasjeobservasjon fra rekonstruksjon?",
          "correct": "Egen observasjon er sett av journalisten; rekonstruksjon må dokumenteres og merkes.",
          "distractors": [
            "Egen observasjon gjelder dagens situasjon, mens rekonstruksjon alltid gjelder en historisk hendelse.",
            "En rekonstruksjon kan behandles som egen observasjon dersom journalisten selv har arrangert den.",
            "En rekonstruksjon trenger bare merking når den endelige fremstillingen inneholder bilder."
          ],
          "explanation": "Leseren må kunne skille dokumentasjonsformene.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 8
        },
        {
          "id": "journalistikk-2-3",
          "prompt": "Et tall går fra 80 til 100. Hva er økningen?",
          "correct": "25 prosent.",
          "distractors": [
            "20 prosent.",
            "80 prosent.",
            "100 prosent."
          ],
          "explanation": "20 delt på 80 er 25 prosent.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 12
        },
        {
          "id": "journalistikk-2-4",
          "prompt": "Hva er en god forklaring av et komplisert vedtak?",
          "correct": "Skille vedtak, forslag, virkeområde og konsekvenser.",
          "distractors": [
            "Behandle alle forslag som vedtatt.",
            "Bare gjengi slagordet.",
            "Fjerne alle datoer."
          ],
          "explanation": "Status og omfang gir forståelse.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 10
        },
        {
          "id": "journalistikk-2-5",
          "prompt": "Hva gjør undersøkende journalistikk etterprøvbar?",
          "correct": "Dokumenterte påstander og kontrollerte kildeforbindelser.",
          "distractors": [
            "En sterk overskrift alene.",
            "Anonyme rykter alene.",
            "Ingen revisjonslogg."
          ],
          "explanation": "Undersøkelsen må kunne kontrolleres.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 11
        },
        {
          "id": "journalistikk-2-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En kilde ønsker å gi bakgrunnsopplysninger, men er usikker på om navnet vil brukes. Hva gjør journalisten før intervjuet?",
          "correct": "Avklar premissene for navngivning og bruk av opplysningene.",
          "distractors": [
            "Lov anonymitet først og avklar premissene etter publisering.",
            "Bruk navnet med mindre kilden protesterer offentlig.",
            "Anta at bakgrunnsopplysninger alltid er sitatbare."
          ],
          "explanation": "Tydelige premisser må avklares før opplysningene brukes."
        },
        {
          "id": "journalistikk-2-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "Journalisten har ikke vært på en brannscene, men har video fra en nabo. Hvilken åpning er redelig?",
          "correct": "På naboens video ses røyk stige fra taket.",
          "distractors": [
            "Jeg sto i gaten og så røyken stige.",
            "Røyken luktet sterkt av brent plast.",
            "Naboen var livredd da brannen oppsto."
          ],
          "explanation": "Attribuert bildeobservasjon er noe annet enn egen tilstedeværelse eller sansning."
        },
        {
          "id": "journalistikk-2-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Antall registrerte besøk stiger fra 120 til 150. Hvordan uttrykkes økningen?",
          "correct": "30 flere besøk, tilsvarende 25 prosent.",
          "distractors": [
            "30 flere besøk, tilsvarende 30 prosent.",
            "150 flere besøk, tilsvarende 25 prosent.",
            "25 flere besøk, tilsvarende 20 prosent."
          ],
          "explanation": "Endringen 30 deles på opprinnelig verdi 120."
        },
        {
          "id": "journalistikk-2-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En ny lov er vedtatt, men forskriftene er ikke ferdige. Hva bør forklaringen skille?",
          "correct": "Lovvedtaket, ikrafttredelsen og detaljene som ennå ikke er fastsatt.",
          "distractors": [
            "Vedtaket og alle antatte praktiske konsekvenser som sikre fakta.",
            "Bare den politiske begrunnelsen for loven.",
            "Bare datoen for det første forslaget."
          ],
          "explanation": "Leseren trenger status og virkeområde, ikke antatte detaljregler."
        },
        {
          "id": "journalistikk-2-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En artikkel bygger på tre aviser som alle gjengir samme pressemelding. Hvordan styrkes etterprøvbarheten?",
          "correct": "Finn originaldokumentet og søk uavhengig bekreftelse av sentrale påstander.",
          "distractors": [
            "Tell de tre avisene som tre uavhengige bekreftelser.",
            "Velg den mest dramatiske overskriften som hovedkilde.",
            "Erstatt kildene med en generell formulering om eksperter."
          ],
          "explanation": "Flere gjengivelser av samme utsagn er ikke uavhengige kilder."
        },
        {
          "id": "journalistikk-2-11",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En kilde sier at et sitat er gjengitt med feil betydning. Hva bør journalisten undersøke?",
          "correct": "Opptaket eller notatene og sitatets sammenheng.",
          "distractors": [
            "Om sitatet har fått mange reaksjoner.",
            "Om kilden liker hele artikkelen.",
            "Om formuleringen kan gjøres mer dramatisk."
          ],
          "explanation": "Sitatkontroll gjelder korrekt gjengivelse og kontekst."
        },
        {
          "id": "journalistikk-2-12",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En reportasje beskriver en ventende person. Hvilken detalj kan journalisten bruke etter egen observasjon?",
          "correct": "Personen ser flere ganger mot døren.",
          "distractors": [
            "Personen frykter et bestemt utfall uten å ha sagt det.",
            "Personen hadde en hemmelig plan i går.",
            "Personen føler seg sviktet, uten samtale eller belegg."
          ],
          "explanation": "Observasjon og fortolkning må skilles."
        },
        {
          "id": "journalistikk-2-13",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "Et portrett inneholder en privat detalj uten forbindelse til personens offentlige virke. Hva bør vurderes?",
          "correct": "Om detaljen har en legitim redaksjonell funksjon.",
          "distractors": [
            "Om detaljen kan skape mest mulig oppmerksomhet.",
            "Om alle private detaljer må publiseres.",
            "Om en lengre detalj automatisk gir bedre portrett."
          ],
          "explanation": "Personlige detaljer trenger relevans og redaksjonell begrunnelse."
        },
        {
          "id": "journalistikk-2-14",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En feature bruker tre scener med samme informasjon. Hva bør revideres?",
          "correct": "La hver scene tilføre ny dokumentert innsikt.",
          "distractors": [
            "Legg inn flere like scener.",
            "Erstatt alle scener med oppdiktede replikker.",
            "Behold gjentakelsen fordi feature alltid er lang."
          ],
          "explanation": "Fordypning trenger funksjonell komposisjon."
        },
        {
          "id": "journalistikk-2-15",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "Et vedtak gjelder bare nye søknader, ikke eksisterende tillatelser. Hva bør forklaringen gjøre?",
          "correct": "Forklare virkeområdet og forskjellen mellom gruppene.",
          "distractors": [
            "Omtale vedtaket som et totalt forbud.",
            "Utelate unntaket for å gjøre saken kortere.",
            "Påstå at alle eksisterende tillatelser blir trukket tilbake."
          ],
          "explanation": "Virkeområdet er avgjørende for forståelsen."
        },
        {
          "id": "journalistikk-2-16",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En journalist finner en alvorlig påstand i et regneark. Hva er neste faglige steg?",
          "correct": "Kontroller datagrunnlaget og relevante originaldokumenter.",
          "distractors": [
            "Publiser straks uten å kontrollere enheter.",
            "Fjern alle avvikende rader uten grunn.",
            "Gi regnearket status som endelig bevis."
          ],
          "explanation": "Undersøkende journalistikk krever etterprøvbar kontroll."
        },
        {
          "id": "journalistikk-2-17",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En prosentandel øker fra 20 til 25 prosent. Hvor stor er endringen i prosentpoeng?",
          "correct": "5 prosentpoeng.",
          "distractors": [
            "25 prosentpoeng.",
            "20 prosentpoeng.",
            "125 prosentpoeng."
          ],
          "explanation": "Forskjellen mellom to prosentandeler måles i prosentpoeng."
        },
        {
          "id": "journalistikk-2-18",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Et selskap oppgir egne skademeldinger. Hva kan tallene ikke uten videre beskrive?",
          "correct": "Alle skader i hele befolkningen.",
          "distractors": [
            "Selskapets registrerte meldinger.",
            "Endring i selskapets egne tall.",
            "Den oppgitte perioden."
          ],
          "explanation": "Datagrunnlagets avgrensning må bevares."
        },
        {
          "id": "journalistikk-2-19",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En scene rekonstrueres fra et intervju. Hvordan bør den formidles?",
          "correct": "Gjør rekonstruksjonens kilde og status tydelig.",
          "distractors": [
            "Presenter den som journalistens egen observasjon.",
            "Legg inn sanseinntrykk som ingen har beskrevet.",
            "Bruk sitater uten å vite om de ble sagt."
          ],
          "explanation": "En rekonstruert scene må kunne spores til dokumentasjon."
        },
        {
          "id": "journalistikk-2-20",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En forklaring bruker MW og MWh som om de var samme enhet. Hva må rettes?",
          "correct": "Skill effekt fra energi over tid.",
          "distractors": [
            "Fjern alle enheter og behold tallene.",
            "Gjør begge enhetene om til prosent.",
            "Bruk den korteste forkortelsen i hele saken."
          ],
          "explanation": "Presis begrepsbruk forhindrer misvisende sammenligninger."
        },
        {
          "id": "case-journalistikk-7-1",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En intervjukilde sier: «Dette vet jeg fra en kollega, men jeg har sett det samme dokumentet.» Hva er den beste oppfølgingen?",
          "correct": "Spør hvilke deler kilden selv har lest eller observert, hva kollegaen opplyste, og om dokumentet kan kontrolleres.",
          "distractors": [
            "Be kilden gjenta opplysningen med egne ord, slik at den kan brukes som førstehåndsutsagn.",
            "Be om kollegaens navn og regn deretter de to som uavhengige kilder.",
            "Bruk dokumenthenvisningen som bekreftelse på at hele opplysningen er korrekt."
          ],
          "explanation": "Intervjuet må skille kildens faktiske tilgang fra videreformidling. Dokumentet kan kontrollere noe, men ikke nødvendigvis hele utsagnet."
        },
        {
          "id": "case-journalistikk-8-1",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En reporter observerer tre personer i kø ved en skranke. Én sier at hun har ventet lenge. Hva kan reportasjen si?",
          "correct": "Tre personer sto i kø. Én av dem fortalte at hun hadde ventet lenge.",
          "distractors": [
            "Tre personer sto lenge i kø, og alle opplevde ventetiden som urimelig.",
            "Køen viser at skranken har hatt for lav kapasitet hele dagen.",
            "Tre personer sto i kø, trolig fordi bemanningen var redusert."
          ],
          "explanation": "Observasjonens rekkevidde er antall og situasjon. Én persons utsagn gjelder hennes erfaring, ikke hele køen eller årsaken."
        },
        {
          "id": "case-journalistikk-9-1",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En portrettkilde forteller at verkstedet åpnet i 2005 og viser en arbeidsbenk. Hva er en god inngang til portrettet?",
          "correct": "Beskriv den observerte arbeidsbenken og attribuer opplysningen om åpningen; undersøk betydningen av arbeidet i intervjuet.",
          "distractors": [
            "Bruk arbeidsbenken som bevis på at kilden alltid har foretrukket ensomt arbeid.",
            "Slå fast at verkstedet er fra 2005 fordi kilden eier det nå.",
            "Beskriv kildens stolthet som et sikkert indre motiv fordi han viser fram arbeidsplassen."
          ],
          "explanation": "Konkrete detaljer og attribuert livshistorie kan kombineres. Psykologisk karakterisering og historiske datoer må ha passende grunnlag."
        },
        {
          "id": "case-journalistikk-10-1",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En regel krever svar innen ti dager; en rapport viser at 72 av 100 undersøkte saker fikk svar innen fristen. Hvilken forklaring holder?",
          "correct": "Regelen fastsetter fristen. Rapporten måler etterlevelse i utvalget, men viser ikke i seg selv regelens effekt.",
          "distractors": [
            "Regelen har forbedret saksbehandlingen med 72 prosent.",
            "28 prosent av alle kommunens saker bryter loven.",
            "Rapporten viser at regelen ikke fungerer, siden ikke alle i utvalget oppfyller den."
          ],
          "explanation": "Norm, observert etterlevelse, utvalgets omfang og kausal effekt er forskjellige spørsmål."
        },
        {
          "id": "case-journalistikk-11-1",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "Et vedtak viser 100 000 kroner, et regnskap 120 000. Hvilken undersøkelse bør gå foran en påstand om overforbruk?",
          "correct": "Kontroller regnskapsperiode, budsjettpost, tilleggsvedtak og eventuelle avgrensningsforskjeller; forelegg det konkrete avviket.",
          "distractors": [
            "Intervju den ansvarlige først og behandle svaret som avgjørende for om overforbruk er bevist.",
            "Publiser beløpsforskjellen som overforbruk dersom begge dokumentene er offentlige.",
            "Undersøk om tilsvarende beløpsforskjeller finnes i andre kommuner og bruk det som forklaring."
          ],
          "explanation": "Dokumentene kan måle ulike forhold. Korrekt sammenligning og redelig svarmulighet er nødvendig før en belastende konklusjon."
        },
        {
          "id": "case-journalistikk-12-1",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Registrerte besøk faller fra 250 til 200 i sammenlignbare perioder. Antall unike personer er ukjent. Hvilken tittel er best?",
          "correct": "20 prosent færre registrerte besøk.",
          "distractors": [
            "Hver femte bruker har sluttet å komme.",
            "Besøksandelen falt 20 prosentpoeng.",
            "Besøkstallet er 25 prosent lavere enn før."
          ],
          "explanation": "Nedgangen er 50/250 = 20 prosent. Besøk er en registreringsenhet, ikke nødvendigvis personer."
        }
      ],
      "attemptSize": 6,
      "minApplied": 4
    },
    {
      "id": "journalistikk-3",
      "version": 3,
      "questions": [
        {
          "id": "journalistikk-3-1",
          "prompt": "Hva skiller kommentar fra nyhet?",
          "correct": "Kommentaren uttrykker en vurdering; faktapåstander må fortsatt holde.",
          "distractors": [
            "Kommentaren trenger aldri fakta.",
            "Nyheter kan ikke ha kilder.",
            "Kommentar må være anonym."
          ],
          "explanation": "Sjanger gir ulike formål, ikke fritak fra redelighet.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 14
        },
        {
          "id": "journalistikk-3-2",
          "prompt": "Hva kjennetegner et essay?",
          "correct": "En prøvende tanke som utvikles gjennom eksempler og refleksjon.",
          "distractors": [
            "En påstand som aldri utfordres.",
            "En liste uten sammenheng.",
            "En udokumentert nyhetsreportasje."
          ],
          "explanation": "Essayet kan undersøke fremfor å konkludere entydig.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 13
        },
        {
          "id": "journalistikk-3-3",
          "prompt": "Når er samtidig imøtegåelse særlig relevant?",
          "correct": "Ved sterke beskyldninger av faktisk art.",
          "distractors": [
            "Ved ethvert kritisk verdivalg, uavhengig av om noen tilskrives konkrete faktiske handlinger.",
            "Når en berørt person selv har bedt om å bli intervjuet, uavhengig av innholdet.",
            "Først når en belastende faktisk påstand er publisert og den omtalte vil korrigere den."
          ],
          "explanation": "Berørte må få reell anledning til å svare etter presseetiske regler.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 15
        },
        {
          "id": "journalistikk-3-4",
          "prompt": "Hva bør en rettelse gjøre?",
          "correct": "Tydeliggjøre hva som var feil og gi korrekt opplysning.",
          "distractors": [
            "Skjule en vesentlig endring.",
            "Fjerne all historikk automatisk.",
            "Legge til spekulasjon."
          ],
          "explanation": "Redaksjonell integritet krever synlige rettelser når relevant.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 16
        },
        {
          "id": "journalistikk-3-5",
          "prompt": "Hva må illustrasjoner merkes som?",
          "correct": "Illustrasjon eller rekonstruksjon når de ikke dokumenterer hendelsen.",
          "distractors": [
            "Fotografi uansett opphav.",
            "Øyenvitneskildring.",
            "Primærkilde til en hendelse."
          ],
          "explanation": "Visuell fremstilling må ikke villede.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 15
        },
        {
          "id": "journalistikk-3-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En artikkel anbefaler at kommunen endrer et vedtak. Hvordan bør den presenteres?",
          "correct": "Merk den som kommentar og dokumenter faktapåstandene.",
          "distractors": [
            "Merk den som nyhet for å gi anbefalingen større autoritet.",
            "Utelat kildene fordi anbefalingen er en mening.",
            "Presenter anbefalingen som et vedtak som allerede er gjort."
          ],
          "explanation": "Normative vurderinger og faktiske opplysninger må skilles."
        },
        {
          "id": "journalistikk-3-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "Et essay om digital læring bruker én studie. Hvilken videreutvikling passer sjangeren og belegget?",
          "correct": "Undersøk hva studien viser og utfordre egen tanke med andre mulige erfaringer.",
          "distractors": [
            "La én studie bevise varig svekkelse hos alle lesere.",
            "Erstatt studiens begrensninger med en litterær metafor.",
            "Konkluder før eksemplene undersøkes."
          ],
          "explanation": "Et essay kan prøve en tanke uten å gjøre et begrenset funn universelt."
        },
        {
          "id": "journalistikk-3-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "En næringsdrivende beskyldes for en konkret alvorlig handling. Hva må redaksjonen særlig avklare før publisering?",
          "correct": "Dokumentasjonen og en reell mulighet for vedkommende til samtidig imøtegåelse.",
          "distractors": [
            "Om en generell invitasjon til leserkommentarer kan erstatte kontakt.",
            "Om beskyldningen kan settes i spørsmålsform for å slippe kontroll.",
            "Om saken kan publiseres først og svaret innhentes senere som standard."
          ],
          "explanation": "Sterke faktiske beskyldninger krever særskilt kildearbeid og presseetisk vurdering."
        },
        {
          "id": "journalistikk-3-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En publisert sak oppgir feil dato for en viktig beslutning. Hva er redelig fremgangsmåte?",
          "correct": "Rett datoen og gjør den vesentlige rettelsen tydelig for leseren.",
          "distractors": [
            "Endre datoen og lat som den alltid har vært riktig.",
            "Slett også korrekte opplysninger for å unngå omtale av feilen.",
            "Behold datoen fordi saken er publisert."
          ],
          "explanation": "Åpen korrigering gjør feilen og den riktige opplysningen forståelig."
        },
        {
          "id": "journalistikk-3-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "En redaksjon lager et KI-assistert bilde av en rekonstruert hendelse. Hvordan bør det merkes?",
          "correct": "Som illustrasjon eller rekonstruksjon, slik at det ikke fremstår som fotografisk dokumentasjon.",
          "distractors": [
            "Som pressefoto fordi motivet ser realistisk ut.",
            "Som arkivfoto uten å undersøke opphav.",
            "Uten merking dersom bildet stemmer med redaksjonens antakelse."
          ],
          "explanation": "Visuell realisme er ikke dokumentarisk belegg."
        },
        {
          "id": "journalistikk-3-11",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "Et essay åpner med en personlig observasjon. Hvordan kan den utvikles faglig?",
          "correct": "Prøv observasjonen mot andre erfaringer og relevant kunnskap.",
          "distractors": [
            "Gjør observasjonen til en universell regel uten belegg.",
            "Avslutt alle avsnitt med samme konklusjon.",
            "Fjern alle motstridende eksempler."
          ],
          "explanation": "Essayet utvikler tanken gjennom undersøkelse."
        },
        {
          "id": "journalistikk-3-12",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "Et essay bruker en metafor som om den beviste en vitenskapelig årsak. Hva bør revideres?",
          "correct": "Skill den litterære analogien fra det empiriske belegget.",
          "distractors": [
            "Legg til flere metaforer som bevis.",
            "Fjern alle kilder fordi teksten er et essay.",
            "Gjør årsakspåstanden mer kategorisk."
          ],
          "explanation": "Litterære grep er ikke empirisk dokumentasjon."
        },
        {
          "id": "journalistikk-3-13",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En analyse undersøker mulige konsekvenser av et vedtak. Hvordan bør den skille seg fra en kommentar?",
          "correct": "Synliggjør analysegrunnlaget og skill mulige følger fra normative anbefalinger.",
          "distractors": [
            "Presenter alle vurderinger som allerede inntrufne hendelser.",
            "Merk ingen av tekstene med sjanger.",
            "Gi alle mulige følger samme sannsynlighet uten grunn."
          ],
          "explanation": "Sjanger og status må være forståelige."
        },
        {
          "id": "journalistikk-3-14",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En kommentar har en sterk påstand om et offentlig tilbud. Hva styrker argumentasjonen?",
          "correct": "Kontroller dagens tilbud og møt relevante innvendinger.",
          "distractors": [
            "Gjenta påstanden oftere.",
            "Fjern opplysninger som svekker kritikken.",
            "Bytt alle faktapåstander med spørsmålstegn."
          ],
          "explanation": "En kommentar trenger holdbare faktapremisser."
        },
        {
          "id": "journalistikk-3-15",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "En artikkel identifiserer en person i en uavklart sak. Hva bør vurderes særskilt?",
          "correct": "Identifiseringsbehov, belastning og korrekt rettslig status.",
          "distractors": [
            "Om navnet gir flere klikk.",
            "Om identifisering er vanlig i andre aviser.",
            "Om personen har et lett gjenkjennelig bilde."
          ],
          "explanation": "Presseetisk vurdering krever konkret begrunnelse."
        },
        {
          "id": "journalistikk-3-16",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "En redaksjon mottar et svar på en sterk faktapåstand før publisering. Hva bør den gjøre?",
          "correct": "Behandle svaret redelig og ta med relevante opplysninger.",
          "distractors": [
            "Fjerne svaret fordi det motsier vinklingen.",
            "Gjengi bare en løsrevet setning som fordreier meningen.",
            "Utsette all kildekontroll til etter publisering."
          ],
          "explanation": "Imøtegåelse skal ha reell betydning i fremstillingen."
        },
        {
          "id": "journalistikk-3-17",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En artikkel oppdateres fordi et forslag er blitt vedtatt. Hva må dokumenteres?",
          "correct": "Den nye statusen og tidspunktet for oppdateringen.",
          "distractors": [
            "Bare at teksten er blitt lengre.",
            "En ny publiseringsdato som skjuler den gamle hendelsen.",
            "At alle tidligere forslag var vedtak."
          ],
          "explanation": "Oppdatering må bevare korrekt tids- og statushistorikk."
        },
        {
          "id": "journalistikk-3-18",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En artikkel har tre gjentatte forbehold om samme avgrensning. Hva kan redigering gjøre?",
          "correct": "Samle avgrensningen der den er relevant uten å fjerne vesentlig usikkerhet.",
          "distractors": [
            "Fjern avgrensningen helt.",
            "Gjenta den også i tittelen.",
            "Erstatt kildehenvisningen med et slagord."
          ],
          "explanation": "Presisjon og lesbarhet kan forenes uten gjentakelse."
        },
        {
          "id": "journalistikk-3-19",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "Et foto av en annen hendelse brukes til å illustrere en nyhet. Hva må være tydelig?",
          "correct": "At det er et illustrerende arkivfoto, ikke et bilde fra den aktuelle hendelsen.",
          "distractors": [
            "At bildet er realistisk nok til å stå uten merking.",
            "At alle arkivfoto er fra dagens hendelse.",
            "At bildets dato bør endres til dagens dato."
          ],
          "explanation": "Bildebruk må ikke skape falsk dokumentasjon."
        },
        {
          "id": "journalistikk-3-20",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En lederartikkel foreslår et tiltak. Hva skal leseren kunne skille?",
          "correct": "Redaksjonens anbefaling fra de dokumenterte opplysningene som støtter den.",
          "distractors": [
            "Anbefalingen fra tittelen alene.",
            "Alle meninger fra alle kilder uten kontekst.",
            "En påstand fra sitt avsendernavn, men ikke belegget."
          ],
          "explanation": "Normative og empiriske ledd må være tydelige."
        },
        {
          "id": "case-journalistikk-13-1",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "Et essay tar utgangspunkt i en tom, reservert stol. Hvilket grep utvikler en prøvende tanke fremfor en ubekreftet generalisering?",
          "correct": "Undersøk spenningen mellom forutsigbarhet for den som har reservert, og tilgang for den som venter.",
          "distractors": [
            "Bruk stolen som bevis på at alle offentlige regler er dårlig utformet.",
            "Legg til flere tomme stoler som dekorasjon uten å endre hovedpåstanden.",
            "Konkluder med at reservasjon aldri bør tillates før motargumentet presenteres."
          ],
          "explanation": "Essayet kan utvikle en avgrenset problemstilling gjennom detaljen og prøve dens ulike sider."
        },
        {
          "id": "case-journalistikk-14-1",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En leder støtter et prøveprosjekt som ennå ikke er gjennomført. Hvilken formulering skiller anbefaling og belegg best?",
          "correct": "Vi støtter forsøket fordi det gir mulighet til å undersøke behovet. Virkningen er ennå ikke målt.",
          "distractors": [
            "Prosjektet er dokumentert vellykket fordi redaksjonen støtter det.",
            "Prosjektet bør videreføres fordi det har fått en budsjettramme.",
            "Resultatene blir positive, men redaksjonen har foreløpig ikke tilgang til målingene."
          ],
          "explanation": "En leder kan argumentere normativt, men kan ikke gjøre forventning eller støtte til dokumentert effekt."
        },
        {
          "id": "case-journalistikk-15-1",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "En kilde kritiserer åpningstidene og hevder samtidig at en navngitt leder har skjult penger. Hva krever de to utsagnene?",
          "correct": "Vurderingsutsagnet og den konkrete belastende påstanden må behandles særskilt; sistnevnte krever dokumentasjon og vurdering av samtidig imøtegåelse.",
          "distractors": [
            "Begge kan gjengis som meninger når avsenderen navngis.",
            "Begge må behandles som like sterke faktiske beskyldninger fordi de kom i samme intervju.",
            "Den belastende påstanden kan gjengis uten ekstra kontroll dersom det står tydelig at kilden hevder det."
          ],
          "explanation": "Påstandstype avgjøres av innhold og kontekst. Attribusjon alene erstatter ikke dokumentasjon eller relevant imøtegåelse."
        },
        {
          "id": "case-journalistikk-16-1",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En redaksjon retter besøkstall fra 200 til 225, med utgangspunkt 250. Hva omfatter en dekkende rettelse?",
          "correct": "Korriger nedgangen fra 20 til 10 prosent i artikkel, tittel og relevante delingsflater, og forklar endringen.",
          "distractors": [
            "Korriger 200 til 225 i brødteksten og la prosenten stå fordi den ble beregnet riktig på det gamle grunnlaget.",
            "Endre prosenten i tittelen, men behold den opprinnelige regneoperasjonen i teksten.",
            "Publiser en ny notis uten å forklare hvorfor den gamle opplysningen var feil."
          ],
          "explanation": "Tallrettelsen endrer den avledede konklusjonen. Leseren skal kunne forstå både feilen og den korrigerte opplysningen."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    }
  ],
  "historieskriving": [
    {
      "id": "historieskriving-1",
      "version": 3,
      "questions": [
        {
          "id": "historieskriving-1-1",
          "prompt": "Hva er historiografi?",
          "correct": "Studiet av hvordan historie er skrevet og fortolket.",
          "distractors": [
            "Bare oppramsing av årstall.",
            "En bestemt arkitekturstil.",
            "Et steds koordinater."
          ],
          "explanation": "Historiografi undersøker historiefagets fremstillinger.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 1
        },
        {
          "id": "historieskriving-1-2",
          "prompt": "Hva kan et historisk fasadefoto normalt dokumentere direkte?",
          "correct": "Bygningens synlige utseende på opptakstidspunktet.",
          "distractors": [
            "Hvilke deler av fasaden som skriver seg fra den opprinnelige byggefasen, uten ytterligere kilder.",
            "Hvilken virksomhet som faktisk brukte alle rommene på opptakstidspunktet.",
            "Hvilke av fasadens trekk som ble endret i den neste ombyggingen."
          ],
          "explanation": "Kildens belegg må avgrenses til det den viser.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "historieskriving-1-3",
          "prompt": "Skolen grunnlagt 1842, bygget åpnet 1891. Hva følger?",
          "correct": "Institusjonen er eldre enn den nåværende hovedbygningen.",
          "distractors": [
            "Hovedbygningen er fra 1842.",
            "Skolen ble grunnlagt i 1891.",
            "Begge datoer gjelder samme hendelse."
          ],
          "explanation": "Institusjon og bygning har ulik kronologi.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 4
        },
        {
          "id": "historieskriving-1-4",
          "prompt": "To hendelser følger etter hverandre. Hva krever en årsakspåstand?",
          "correct": "Dokumentasjon eller begrunnet mekanisme utover tidsrekkefølgen.",
          "distractors": [
            "Bare to dateringer.",
            "En dramatisk ingress.",
            "Et kjent navn."
          ],
          "explanation": "Kronologi alene beviser ikke årsak.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 5
        },
        {
          "id": "historieskriving-1-5",
          "prompt": "Hva er kontinuitet?",
          "correct": "Forhold som vedvarer gjennom en periode.",
          "distractors": [
            "Alle endringer.",
            "En eksakt datering.",
            "Et ubekreftet rykte."
          ],
          "explanation": "Kontinuitet må undersøkes sammen med endring.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 6
        },
        {
          "id": "historieskriving-1-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "To historikere forklarer samme skolereform forskjellig. Hvilken undersøkelse er historiografisk?",
          "correct": "Sammenlign deres kildevalg, spørsmål og forklaringer.",
          "distractors": [
            "Registrer bare reformens dato.",
            "Mål størrelsen på skolebygningen.",
            "Finn den mest populære av de to historikerne."
          ],
          "explanation": "Historiografi undersøker hvordan historiske fremstillinger blir til."
        },
        {
          "id": "historieskriving-1-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "Et fotografi fra 1920 viser at et hus hadde to etasjer. Hvilken påstand kan bildet alene støtte?",
          "correct": "Huset fremstår med to etasjer på fotografiet fra 1920.",
          "distractors": [
            "Huset ble oppført i 1920.",
            "Eieren ønsket å vise sin velstand.",
            "Huset har aldri senere blitt ombygd."
          ],
          "explanation": "Bildet dokumenterer synlige forhold på opptakstidspunktet."
        },
        {
          "id": "historieskriving-1-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En forening ble stiftet i 1870, flyttet inn i et hus fra 1820 i 1902. Hvilken formulering er presis?",
          "correct": "Foreningen ble stiftet i 1870 og tok huset fra 1820 i bruk i 1902.",
          "distractors": [
            "Foreningens hovedsete ble oppført i 1870.",
            "Foreningen ble grunnlagt i huset i 1820.",
            "Huset ble reist til foreningen i 1902."
          ],
          "explanation": "Stiftelse, byggeår og innflytting er forskjellige hendelser."
        },
        {
          "id": "historieskriving-1-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "Et verksted stengte to år etter åpningen av en ny vei. Regnskap og eierens begrunnelse mangler. Hva kan du skrive?",
          "correct": "Verkstedet stengte to år etter at veien åpnet.",
          "distractors": [
            "Veien gjorde verkstedet ulønnsomt.",
            "Eieren ønsket ikke å konkurrere med veien.",
            "Veien var sannsynligvis den eneste årsaken."
          ],
          "explanation": "Tidsrekkefølgen er kjent, men årsaksforklaringen mangler belegg."
        },
        {
          "id": "historieskriving-1-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Et rådhus ble ombygd i 1900, men beholdt kommunal funksjon. Hva er kontinuiteten?",
          "correct": "Bygningens bruk som kommunal institusjon.",
          "distractors": [
            "Alle opprinnelige bygningsdetaljer.",
            "Ombyggingen i seg selv.",
            "Den tidligere rominndelingen uavhengig av kildene."
          ],
          "explanation": "Funksjonen vedvarte selv om bygningen endret seg."
        },
        {
          "id": "historieskriving-1-11",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "To historiebøker legger ulik vekt på økonomi og politiske institusjoner. Hva undersøkes historiografisk?",
          "correct": "Hvordan spørsmål, metode og kildevalg former fremstillingene.",
          "distractors": [
            "Hvilken bok som har flest sider alene.",
            "Om begge har samme omslagsfarge.",
            "Om én bok kan erstatte all videre undersøkelse."
          ],
          "explanation": "Historiografi sammenligner historiske fremstillinger og deres grunnlag."
        },
        {
          "id": "historieskriving-1-12",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En byggetegning viser en planlagt fløy. Hva dokumenterer den direkte?",
          "correct": "At fløyen var tegnet eller planlagt i dokumentet.",
          "distractors": [
            "At fløyen sikkert ble bygget akkurat slik.",
            "At eieren var fornøyd med byggingen.",
            "At ingen endringer senere fant sted."
          ],
          "explanation": "Plan og faktisk utførelse må skilles."
        },
        {
          "id": "historieskriving-1-13",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En lokal mølle var viktig for én bydel. Hvilket spørsmål avgjør dens plass i en lokalhistorie?",
          "correct": "Hvordan virksomheten påvirket bydelens arbeid, bosetting eller bruk av området.",
          "distractors": [
            "Om møllen var størst i hele verden.",
            "Om alle innbyggere kjenner navnet.",
            "Om møllen har flest fotografier."
          ],
          "explanation": "Historisk betydning avhenger av spørsmål og skala."
        },
        {
          "id": "historieskriving-1-14",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En tekst om en gate inneholder mange nasjonale politiske hendelser uten stedstilknytning. Hva bør vurderes?",
          "correct": "Om hendelsene faktisk forklarer gatens historie.",
          "distractors": [
            "Om alle nasjonale hendelser bør beholdes automatisk.",
            "Om teksten kan dobles i lengde.",
            "Om stedets navn bør fjernes."
          ],
          "explanation": "Tematisk avgrensning prioriterer relevant kontekst."
        },
        {
          "id": "historieskriving-1-15",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En fabrikk går fra vannkraft til elektrisk drift. Hva kan gi grunnlag for periodisering?",
          "correct": "Den dokumenterte endringen i teknologi og drift.",
          "distractors": [
            "Et tilfeldig rundt årstall uten sammenheng.",
            "Antall avsnitt i artikkelen.",
            "At et årstall ser dramatisk ut."
          ],
          "explanation": "Perioder bør knyttes til dokumenterte endringer."
        },
        {
          "id": "historieskriving-1-16",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En kilde sier at en eier oppga høye kostnader som årsak til nedleggelse. Hva kan skrives?",
          "correct": "Eieren oppga høye kostnader som begrunnelse.",
          "distractors": [
            "Kostnadene var sikkert den eneste årsaken.",
            "Alle ansatte ønsket nedleggelse.",
            "Regnskapet beviser årsaken selv om det mangler."
          ],
          "explanation": "Uttalt motiv må skilles fra en kontrollert årsaksforklaring."
        },
        {
          "id": "historieskriving-1-17",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En bygning får nytt interiør, men fortsetter som teater. Hvilken fremstilling viser kontinuitet og endring?",
          "correct": "Teaterfunksjonen vedvarer, mens interiøret endres.",
          "distractors": [
            "Alt er uendret fordi funksjonen er den samme.",
            "Alt er nytt fordi interiøret endres.",
            "Bygningens alder kan ikke omtales."
          ],
          "explanation": "Forskjellige trekk kan endres eller vedvare samtidig."
        },
        {
          "id": "historieskriving-1-18",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "To bøker gjengir samme arkivdokument. Hva betyr dette for kildeuavhengighet?",
          "correct": "De kan være avhengige av samme opprinnelige belegg.",
          "distractors": [
            "De gir alltid to uavhengige primærkilder.",
            "Begge er automatisk feil.",
            "Kildeuavhengighet avhenger bare av publiseringsåret."
          ],
          "explanation": "Kildekjeden må undersøkes."
        },
        {
          "id": "historieskriving-1-19",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "Et hus dateres i kilden til omkring 1750. Hva er en presis formulering?",
          "correct": "Huset ble reist omkring 1750.",
          "distractors": [
            "Huset ble reist nøyaktig 1. januar 1750.",
            "Huset ble sikkert reist i 1749.",
            "Huset kan ikke omtales fordi dateringen er omtrentlig."
          ],
          "explanation": "En omtrentlig kildeopplysning må ikke gjøres eksakt."
        },
        {
          "id": "historieskriving-1-20",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En artikkel forklarer nedleggelse utelukkende med én teknologisk endring. Hva bør undersøkes?",
          "correct": "Om økonomi, eierskap og andre dokumenterte forhold også spilte inn.",
          "distractors": [
            "Om den ene forklaringen kan gjentas i ingressen.",
            "Om ordet teknologi kan erstattes av utvikling.",
            "Om historien kan skrives uten kilder."
          ],
          "explanation": "Historiske årsaker kan være sammensatte."
        },
        {
          "id": "case-historieskriving-1-1",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "To historikere skriver om samme nedleggelse: én om arbeidsplasser, én om bygningsbruk. Når er ulik fremstilling faglig holdbar?",
          "correct": "Når de ulike problemstillingene styrer relevant kildeutvalg, men dokumenterte hendelser og datoer ikke endres.",
          "distractors": [
            "Når de deler identiske kilder og bruker samme fortellingsstruktur.",
            "Når hver historiker velger de dokumentene som støtter ønsket konklusjon.",
            "Når den ene fremstillingen opphever den andre fordi den har et annet hovedtema."
          ],
          "explanation": "Historiografisk perspektiv kan variere uten at faktagrunnlaget blir vilkårlig."
        },
        {
          "id": "case-historieskriving-2-1",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En byggesøknad er datert 1902, en avis melder åpning i 1904, og en senere bok oppgir ferdigstillelse i 1903 uten kilde. Hva er mest presist?",
          "correct": "Søknaden og den meldte åpningen dokumenteres separat; ferdigstillelsen i 1903 føres som en opplysning som krever kontroll.",
          "distractors": [
            "Byggeåret settes til 1902 fordi samtidige primærkilder har forrang.",
            "Ferdigstillelsen settes til 1903 fordi datoen ligger mellom de to andre.",
            "Åpningsåret settes til 1904 og brukes også som byggeår for å unngå uenighet."
          ],
          "explanation": "Søknad, ferdigstillelse og åpning er forskjellige hendelser. Kildetype alene avgjør ikke alle dateringer."
        },
        {
          "id": "case-historieskriving-3-1",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En skole åpnet med 80 elever i 1901. Hvilket kildearbeid kan underbygge en påstand om at skolen hadde en særskilt regional betydning?",
          "correct": "Undersøk skolens tilbud, elevgrunnlag, geografisk rekkevidde og sammenlignbare institusjoner i perioden.",
          "distractors": [
            "Finn flest mulig jubileumstekster som omtaler skolens betydning.",
            "Dokumenter at bygningen fortsatt står og at åpningen var tidlig på 1900-tallet.",
            "Bruk en moderne elevkapasitet som mål på skolens betydning i 1901."
          ],
          "explanation": "Historisk betydning krever definert kriterium og relevant sammenligningsgrunnlag, ikke bare alder eller senere omdømme."
        },
        {
          "id": "case-historieskriving-4-1",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "Et verksted ble reist i 1900, skiftet eier i 1920, avsluttet drift i 1960 og fikk kontorer i 1965. Hva er en periodisering etter funksjon?",
          "correct": "Produksjon 1900–1960, overgangsperiode 1960–1965, kontorbruk fra 1965.",
          "distractors": [
            "Før 1920 og etter 1920, fordi eierskiftet deler historien i to.",
            "1900–1965 som én produksjonsperiode, fordi bygningen fortsatt eksisterte.",
            "1900–1920, 1920–1960 og 1960–1965 som tre likeverdige funksjonsperioder."
          ],
          "explanation": "Funksjonsperiodisering følger bruken. Eierskiftet er et relevant alternativt kriterium, ikke nødvendigvis funksjonelt vendepunkt."
        },
        {
          "id": "case-historieskriving-5-1",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "Fabrikkdrift opphørte i 1980. Omregulering ble vedtatt i 1982, men et referat viser at planene ble diskutert i 1978. Hva kan hevdes?",
          "correct": "Planene ble diskutert før nedleggelsen, men deres eventuelle betydning for beslutningen krever ytterligere belegg.",
          "distractors": [
            "Omreguleringen i 1982 førte til nedleggelsen fordi den var diskutert tidligere.",
            "Nedleggelsen kan ikke ha noen forbindelse med planene, siden vedtaket kom senere.",
            "Referatet fra 1978 dokumenterer at fabrikkeieren kjente alle planene og handlet deretter."
          ],
          "explanation": "Tidligere diskusjon gjør en årsakshypotese mulig, men dokumenterer ikke at planene påvirket den konkrete beslutningen."
        },
        {
          "id": "case-historieskriving-6-1",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Et lager får verksteddrift, men en ny tegning beholder et rom betegnet lager. Hvilken fremstilling er best?",
          "correct": "Verkstedet tok i bruk deler av anlegget; lagerfunksjon er fortsatt dokumentert i det angitte rommet.",
          "distractors": [
            "Lageret opphørte helt da verkstedet åpnet, fordi hovedfunksjonen skiftet.",
            "Verkstedet var egentlig et lager, fordi én rombetegnelse er uendret.",
            "Lager- og verksteddrift var nødvendigvis like omfattende i hele perioden."
          ],
          "explanation": "Kontinuitet og endring kan eksistere samtidig. Romfunksjon må avgrenses til det kilden faktisk viser."
        }
      ],
      "attemptSize": 6,
      "minApplied": 4
    },
    {
      "id": "historieskriving-2",
      "version": 3,
      "questions": [
        {
          "id": "historieskriving-2-1",
          "prompt": "Hva kjennetegner mikrohistorie?",
          "correct": "En avgrenset undersøkelse som kan belyse større historiske sammenhenger.",
          "distractors": [
            "Bare korte setninger.",
            "Historie uten kilder.",
            "Historie om små bygninger alene."
          ],
          "explanation": "Skalanivået er et analytisk valg.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 7
        },
        {
          "id": "historieskriving-2-2",
          "prompt": "Hva må en historisk biografi unngå?",
          "correct": "Å tillegge personen udokumenterte tanker eller motiver.",
          "distractors": [
            "Å nevne dokumenterte handlinger.",
            "Å bruke datoer.",
            "Å beskrive kontekst."
          ],
          "explanation": "Dokumentarisk fortelling skal ikke oppfinne indre liv.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 9
        },
        {
          "id": "historieskriving-2-3",
          "prompt": "Hva skiller restaurert utseende fra opprinnelig tilstand?",
          "correct": "Restaureringen kan ha endret eller gjenskapt bygningsdeler.",
          "distractors": [
            "Restaurert utseende viser i utgangspunktet den siste dokumenterte fasen før restaureringen.",
            "Når restaureringen bygger på en opprinnelig tegning, kan dagens synlige tilstand brukes som direkte belegg for at alle tegningsdetaljer faktisk ble realisert opprinnelig.",
            "En stilhistorisk samsvarende rekonstruksjon gjør det overflødig å datere de enkelte bygningsdelene."
          ],
          "explanation": "Dater synlige deler og senere inngrep separat.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 11
        },
        {
          "id": "historieskriving-2-4",
          "prompt": "Hvordan bør lokalhistorie avgrenses?",
          "correct": "Gjennom sted, tidsrom og et konkret historisk spørsmål.",
          "distractors": [
            "Ved å inkludere alt som noen gang har skjedd.",
            "Bare gjennom nåtidige meninger.",
            "Ved å fjerne alle lokale navn."
          ],
          "explanation": "Avgrensningen gir fokus uten å fordreie.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 10
        },
        {
          "id": "historieskriving-2-5",
          "prompt": "Hva er en redelig museumsrekonstruksjon?",
          "correct": "En dokumentert og tydelig merket fremstilling av en tidligere tilstand.",
          "distractors": [
            "En urørt original uansett materiale.",
            "En oppdiktet kilde.",
            "En garanti om eksakt historisk utseende."
          ],
          "explanation": "Rekonstruksjon og original må skilles.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 12
        },
        {
          "id": "historieskriving-2-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En historiker undersøker én families regnskaper for å belyse arbeidsdeling. Hva må vedkommende unngå?",
          "correct": "Å gjøre familiens erfaring representativ for alle uten ytterligere belegg.",
          "distractors": [
            "Å sammenholde regnskapene med andre kilder.",
            "Å avgrense tidsrommet for undersøkelsen.",
            "Å diskutere hva kildene faktisk kan vise."
          ],
          "explanation": "Mikrohistorie kan belyse større spørsmål uten at enkelttilfellet automatisk er representativt."
        },
        {
          "id": "historieskriving-2-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En dagbok viser at en person reiste fra byen i 1895, men nevner ikke motivet. Hvordan skriver du det?",
          "correct": "Personen reiste fra byen i 1895, slik dagboken dokumenterer.",
          "distractors": [
            "Personen flyktet fordi hun skammet seg.",
            "Hun forlot byen for å starte et friere liv.",
            "Hun må ha visst at hun aldri kom tilbake."
          ],
          "explanation": "En dokumentert handling gir ikke alene tilgang til et indre motiv."
        },
        {
          "id": "historieskriving-2-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En middelalderkirke fikk bare steinvegger ved restaurering på 1950-tallet. Hva bør stå i artikkelen?",
          "correct": "De synlige steinveggene fikk dagens utforming ved restaureringen.",
          "distractors": [
            "Kirkens bare steinvegger viser nøyaktig hvordan den så ut i middelalderen.",
            "Kirken ble opprinnelig bygget på 1950-tallet.",
            "Alle veggene er nye fordi de ble restaurert."
          ],
          "explanation": "Dagens fremtoning må skilles fra bygningens opprinnelige alder."
        },
        {
          "id": "historieskriving-2-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "Du skriver om en bygate. Hvilken avgrensning gir grunnlag for en håndterbar historisk artikkel?",
          "correct": "Hvordan gaten ble anlagt og endret gjennom en bestemt periode.",
          "distractors": [
            "Alt som har skjedd i hele byen fra middelalderen til i dag.",
            "Alle innbyggernes private liv langs gaten.",
            "En vurdering av om gaten er vakker uten historiske kilder."
          ],
          "explanation": "Et konkret historisk spørsmål gir komposisjon og retning."
        },
        {
          "id": "historieskriving-2-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Et museum rekonstruerer en tidligere sal ut fra en tegning og arkeologiske funn. Hvordan beskrives den?",
          "correct": "Som en rekonstruksjon basert på de angitte kildene.",
          "distractors": [
            "Som en fullt bevart originalsal.",
            "Som et fotografi av den historiske salen.",
            "Som en sikker kopi av alle tidligere detaljer."
          ],
          "explanation": "Rekonstruksjonens grunnlag og status må fremgå."
        },
        {
          "id": "historieskriving-2-11",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En arbeiderfamilies brev brukes til å undersøke levekår. Hva gjør fremstillingen faglig holdbar?",
          "correct": "Avgrens hva brevene viser, og sammenhold dem med annen dokumentasjon.",
          "distractors": [
            "Anta at alle arbeiderfamilier hadde identiske erfaringer.",
            "Gjør alle brevenes følelser til statistikk.",
            "Utelat familiens konkrete kontekst."
          ],
          "explanation": "Mikrohistorie forbinder enkeltmateriale med større spørsmål på en begrunnet måte."
        },
        {
          "id": "historieskriving-2-12",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En historisk fortelling åpner med nedleggelsen og går så tilbake til etableringen. Hva kreves?",
          "correct": "At tidsforskyvningen er tydelig og hendelsene dokumentert.",
          "distractors": [
            "At kronologien fremstilles som om den skjedde i motsatt rekkefølge.",
            "At alle årstall utelates.",
            "At et vendepunkt oppdiktes for dramatikk."
          ],
          "explanation": "Narrativ rekkefølge kan avvike fra hendelsesrekkefølge hvis den er tydelig."
        },
        {
          "id": "historieskriving-2-13",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En tekst om en fabrikk har flere temaer. Hva gir en historisk fortelling sammenheng?",
          "correct": "En tydelig komposisjon knyttet til dokumenterte endringer og hendelser.",
          "distractors": [
            "En forteller som oppdikter tanker hos alle aktører.",
            "En tilfeldig rekke årstall.",
            "En generell moral uten forbindelse til fabrikken."
          ],
          "explanation": "Historisk narratologi organiserer dokumentert stoff."
        },
        {
          "id": "historieskriving-2-14",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En biografi på et stedskort omtaler en kjent person uten forbindelse til stedet. Hva bør undersøkes?",
          "correct": "Personens dokumenterte tilknytning til stedet.",
          "distractors": [
            "Om personen har flest mulig biografiske detaljer.",
            "Om stedet kan få en oppdiktet rolle.",
            "Om personens berømmelse alene er tilstrekkelig."
          ],
          "explanation": "Stedstilknyttet biografi trenger en faktisk forbindelse."
        },
        {
          "id": "historieskriving-2-15",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En gate har skiftet navn flere ganger. Hvordan kan lokalhistorien gjøre endringene lesbare?",
          "correct": "Knytt navnene til riktig periode og dokumenterte endringer i gateløpet.",
          "distractors": [
            "Bruk dagens navn som om det alltid har vært det samme.",
            "Gjør alle navneendringer til årsak til utbygging.",
            "Utelat stedets geografiske sammenheng."
          ],
          "explanation": "Stedshistorie krever både tidsmessig og geografisk presisjon."
        },
        {
          "id": "historieskriving-2-16",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En bygning har en eldre hoveddel og et nyere tilbygg. Hva bør arkitekturhistorien skille?",
          "correct": "Bygningsdelene, dateringene og de dokumenterte ombyggingene.",
          "distractors": [
            "Hele bygningen som én alder uansett kilder.",
            "Alle bygningens funksjoner som én byggeperiode.",
            "Dagens fasade som sikker originaltilstand."
          ],
          "explanation": "Bygningens synlige form kan være sammensatt av flere faser."
        },
        {
          "id": "historieskriving-2-17",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Et museum viser en modell av en forsvunnet bygning. Hva bør formidles?",
          "correct": "Hva modellen bygger på, og at den er en rekonstruksjon.",
          "distractors": [
            "At modellen er den originale bygningen.",
            "At modellen beviser alle ukjente detaljer.",
            "At modellens alder er identisk med bygningens."
          ],
          "explanation": "Offentlig historie må skille original og rekonstruksjon."
        },
        {
          "id": "historieskriving-2-18",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En liten hendelse i en landsby brukes til å belyse en nasjonal lovendring. Hva må vises?",
          "correct": "Den dokumenterte forbindelsen mellom den lokale hendelsen og lovendringen.",
          "distractors": [
            "At alle landsbyer reagerte likt.",
            "At loven ble vedtatt på grunn av hendelsen uten belegg.",
            "At lokalhistorie ikke trenger nasjonal kontekst."
          ],
          "explanation": "Skalanivåer kan forbindes når forbindelsen er dokumentert."
        },
        {
          "id": "historieskriving-2-19",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En dramatisk historisk scene mangler dokumenterte replikker. Hvordan kan den likevel formidles levende?",
          "correct": "Bruk dokumenterte handlinger, sted og hendelsesrekkefølge.",
          "distractors": [
            "Oppdikt samtalen og sett den i anførselstegn.",
            "Tilskriv aktørene følelser de aldri beskrev.",
            "Erstatt hendelsen med en moderne metafor som fakta."
          ],
          "explanation": "Fortellerkraft kan bygge på dokumenterte detaljer."
        },
        {
          "id": "historieskriving-2-20",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En biografi har mange årstall, men uklart hovedemne. Hva kan redigering gjøre?",
          "correct": "Velg relevante livshendelser som belyser personens dokumenterte virke.",
          "distractors": [
            "Behold alle datoer som like viktige.",
            "Fjern alle hendelser og behold karakteristikker.",
            "Oppdikt et motiv som samler livet."
          ],
          "explanation": "Biografisk komposisjon krever avgrensning."
        },
        {
          "id": "case-historieskriving-7-1",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En kontrakt dokumenterer at en kvinne overtok et hus i 1875. Hva er en faglig forsvarlig mikrohistorisk utvidelse?",
          "correct": "Bruk kontrakten til å undersøke hennes konkrete handlingsrom og sammenlign med samtidige eiendomsregler og andre overføringer.",
          "distractors": [
            "Gjør kontrakten til bevis på at kvinner på stedet ønsket økonomisk frigjøring.",
            "Beskriv kontrakten som representativ for hele landet fordi den er en primærkilde.",
            "Unngå all kontekst fordi en enkelt sak ikke kan si noe om bredere forhold."
          ],
          "explanation": "Mikrohistorie kan undersøke større strukturer gjennom en enkeltsak, men representativitet og motiv må begrunnes separat."
        },
        {
          "id": "case-historieskriving-8-1",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En museumstekst åpner med dagens funksjon i et lager fra 1880; museet åpnet i 1975. Hvilken formulering er mest presis?",
          "correct": "Museet holder til i en lagerbygning fra 1880. Det åpnet i lokalene i 1975.",
          "distractors": [
            "Museet fra 1880 åpnet i sin nåværende form i 1975.",
            "Bygningen ble museum i 1880 og fikk ny virksomhet i 1975.",
            "Museet har eksistert på stedet siden bygningen ble reist, men åpnet først i 1975."
          ],
          "explanation": "Nåtidsorientert fremstilling er fullt mulig når bygningens alder og institusjonens åpning holdes atskilt."
        },
        {
          "id": "case-historieskriving-9-1",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En yrkesregistrering viser et skifte i 1932, og en senere slektning sier at personen ønsket frihet. Hvordan brukes opplysningene?",
          "correct": "Oppgi det dokumenterte yrkesskiftet; attribuer den senere erindringen og vurder dens tilgang til motivet.",
          "distractors": [
            "Presenter frihetsmotivet som sikkert, fordi slektningen kjente familien.",
            "Forkast erindringen uten å undersøke dens opphav, fordi den er senere.",
            "Gi yrkesskiftet som bevis på at frihetsmotivet er den mest sannsynlige årsaken."
          ],
          "explanation": "Biografisk kildekritikk skiller handling, senere erindring og kunnskap om motiv."
        },
        {
          "id": "case-historieskriving-10-1",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En institusjon ble stiftet 1885 og flyttet i 1910 til en bygning fra 1908. Hvilken metadataoppføring bevarer identiteten?",
          "correct": "Institusjon stiftet 1885; hovedbygning oppført 1908; innflytting 1910.",
          "distractors": [
            "Sted grunnlagt 1885; byggeår 1910; institusjon oppført 1908.",
            "Bygning grunnlagt 1885; institusjon åpnet 1908; renovert 1910.",
            "Stedets byggeår 1885–1910, uten særskilte hendelsesfelt."
          ],
          "explanation": "Separate felt for ulike objekter og hendelser forebygger at samme årstall får feil betydning."
        },
        {
          "id": "case-historieskriving-11-1",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En plantegning viser to etasjer og et separat tilbygg i 1906. Et fotografi fra en ukjent dato viser en dekorert fasade. Hva kan en arkitekturhistorisk tekst sikkert kombinere?",
          "correct": "Beskriv de dokumenterte etasjene og tilbygget; dater fasadedekoren først etter kontroll av fotografi og bygningsfaser.",
          "distractors": [
            "Tilskriv fasadedekoren 1906 fordi tilbygget er den eneste daterte bygningsendringen.",
            "Gi hele bygningen stilhistorisk datering ut fra fotografiets dekor alene.",
            "Bruk fotografiet som bevis for at plantegningen ble gjennomført i alle detaljer."
          ],
          "explanation": "Plan, realisert bygg og fotografiets tidspunkt må sammenholdes før man knytter konkrete fasadetrekk til en fase."
        },
        {
          "id": "case-historieskriving-12-1",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Et litografi er produsert 1840 og viser en hendelse datert 1839 i tittelen. Bildet er ikke undersøkt. Hvilken museumsetikett er mest presis?",
          "correct": "Litografi fra 1840; katalogtittelen viser til en hendelse i 1839. Bildets detaljer må undersøkes særskilt.",
          "distractors": [
            "Samtidig fotografisk dokumentasjon fra hendelsen i 1839.",
            "Kunstnerens øyenvitneskildring, publisert året etter hendelsen.",
            "Litografi fra 1839, siden hendelsen i tittelen fastsetter produksjonsåret."
          ],
          "explanation": "Medium, produksjonstid og referert hendelse er sikre katalogkategorier. De dokumenterer ikke øyenvitnestatus eller egen bildeanalyse."
        }
      ],
      "attemptSize": 6,
      "minApplied": 4
    },
    {
      "id": "historieskriving-3",
      "version": 3,
      "questions": [
        {
          "id": "historieskriving-3-1",
          "prompt": "Hva skiller litterær sakprosa fra skjønnlitteratur i dokumentasjon?",
          "correct": "Faktapåstander og rekonstruerte scener må ha belegg.",
          "distractors": [
            "Sakprosa kan oppfinne hendelser fritt.",
            "Sakprosa kan ikke ha rytme.",
            "Skjønnlitteratur må ha kilderegister."
          ],
          "explanation": "Fortellerteknikk opphever ikke dokumentasjonskravet.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 13
        },
        {
          "id": "historieskriving-3-2",
          "prompt": "Hva bør gjøres ved motstridende kilder?",
          "correct": "Undersøke avviket og avgrense påstanden til det som kan belegges.",
          "distractors": [
            "Velge den mest dramatiske datoen.",
            "Ta gjennomsnittet av årstallene.",
            "Dikta opp en forklaring."
          ],
          "explanation": "Kildekonflikt løses ikke ved gjetning.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 14
        },
        {
          "id": "historieskriving-3-3",
          "prompt": "Hva er et godt historisk avsnitt?",
          "correct": "Navngitte aktører, handlinger og relevant kontekst.",
          "distractors": [
            "Bare generelle ord om utvikling.",
            "En liste over researchmetoder.",
            "En politisk konklusjon uten belegg."
          ],
          "explanation": "Konkret prosa gir historisk innhold.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 15
        },
        {
          "id": "historieskriving-3-4",
          "prompt": "Hvor plasseres en intern kontroll av et JSON-felt?",
          "correct": "I redaksjonell dokumentasjon, ikke leserprosa.",
          "distractors": [
            "I ingressen.",
            "I historiske sitater.",
            "I artikkelens avslutning."
          ],
          "explanation": "Teknisk produksjonsmetode er ikke stedshistorie.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 16
        },
        {
          "id": "historieskriving-3-5",
          "prompt": "Hva må kontrolleres når en stedstekst revideres?",
          "correct": "At historiske fakta, kildegrunnlag og tilknyttede quizopplysninger samsvarer.",
          "distractors": [
            "At ny leserprosa er mer presis, mens eldre quizfasiter kan beholdes uavhengig av endrede faktapåstander.",
            "At kildelisten bevares i uendret form, også dersom ny research erstatter grunnlaget for en påstand.",
            "At alle endringer gis nye ID-er, også når opplysningens identitet og betydning er uendret."
          ],
          "explanation": "Revisjon må bevare faglig sammenheng.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 16
        },
        {
          "id": "historieskriving-3-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En historisk artikkel ønsker å åpne med en samtale som ikke finnes i kildene. Hva er et redelig valg?",
          "correct": "Åpne med en dokumentert hendelse uten å dikte replikkene.",
          "distractors": [
            "Skriv sannsynlige replikker i anførselstegn.",
            "Gi replikkene en fotnote som bare peker til byggeåret.",
            "Presenter en fiktiv samtale som et referat."
          ],
          "explanation": "Fortellerteknikk må ikke skape falsk dokumentasjon."
        },
        {
          "id": "historieskriving-3-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "To kilder angir 1777 og 1778 for oppføringen av en bygning. Hva gjør du før avviket er avklart?",
          "correct": "Registrer avviket og bruk en presis bredere datering der den er tilstrekkelig.",
          "distractors": [
            "Velg 1777 fordi den første kilden var lettest å finne.",
            "Påstå at byggingen startet i 1777 og ble ferdig i 1778 uten belegg.",
            "Skriv 1777,5 som kompromiss."
          ],
          "explanation": "En mulig forklaring på avviket er ikke en dokumentert løsning."
        },
        {
          "id": "historieskriving-3-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "Hvilken ingress har høyest informasjonsverdi hvis kildene dokumenterer åpning i 1851 og ny fløy i 1934?",
          "correct": "Institusjonen åpnet i 1851 og fikk en ny verkstedfløy i 1934.",
          "distractors": [
            "Institusjonen har vært viktig på mange måter gjennom historien.",
            "Her finnes spor etter utvikling og endring.",
            "Institusjonen viser hvor komplekst samfunnet alltid har vært."
          ],
          "explanation": "Konkrete daterte hendelser tilfører leseren kunnskap."
        },
        {
          "id": "historieskriving-3-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "Ved redigering av en stedstekst oppdages et avvik i metadata. Hvor skal den tekniske kontrolloppgaven dokumenteres?",
          "correct": "I en separat redaksjonell logg knyttet til stedets ID.",
          "distractors": [
            "I den historiske ingressen.",
            "I en konstruert historisk kildehenvisning.",
            "I artikkelens fortellende avslutning."
          ],
          "explanation": "Kontrolloppgaven er produksjonsdokumentasjon, ikke historisk leserprosa."
        },
        {
          "id": "historieskriving-3-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "Et byggeår fjernes fra artikkelen fordi kildene spriker. Hva må skje med et quizspørsmål om året?",
          "correct": "Kontroller eller revider spørsmålet slik at fasiten har sikkert belegg.",
          "distractors": [
            "Behold den gamle fasiten fordi quizen er en separat funksjon.",
            "Velg den datoen flest brukere svarte tidligere.",
            "Erstatt fasiten med et nytt ubekreftet årstall."
          ],
          "explanation": "Artikkel og quiz må bygge på samme faglig holdbare dokumentasjon."
        },
        {
          "id": "historieskriving-3-11",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En sakprosaforfatter bruker sceneform om en dokumentert hendelse. Hva er et legitimt grep?",
          "correct": "Ordne dokumenterte detaljer slik at hendelsen blir forståelig.",
          "distractors": [
            "Legg inn sannsynlige replikker uten å merke dem.",
            "Bytt faktiske hendelser med mer spennende alternativer.",
            "Gjør oppdiktede tanker til kildebelagt informasjon."
          ],
          "explanation": "Litterære virkemidler kan brukes uten å oppgi faktakravet."
        },
        {
          "id": "historieskriving-3-12",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En artikkel bruker metaforen «byen våknet». Hva bør vurderes?",
          "correct": "Om metaforen har en funksjon uten å erstatte den konkrete historien.",
          "distractors": [
            "Om byen faktisk er et menneske.",
            "Om metaforen kan fungere som kilde.",
            "Om alle historiske artikler må begynne slik."
          ],
          "explanation": "Stil skal støtte konkret innhold."
        },
        {
          "id": "historieskriving-3-13",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En historisk kilde motsier en foretrukket forklaring. Hva bør forfatteren gjøre?",
          "correct": "Undersøk kilden og revider eller avgrens forklaringen dersom den svekkes.",
          "distractors": [
            "Utelat kilden fordi den passer dårlig.",
            "Endre sitatet for å bevare fortellingen.",
            "Gi kilden lavere verdi uten faglig begrunnelse."
          ],
          "explanation": "Historiefaglig integritet krever åpenhet for motbelegg."
        },
        {
          "id": "historieskriving-3-14",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En kilde beskriver en historisk konflikt fra én parts ståsted. Hva bør fremstillingen gjøre?",
          "correct": "Attribuere partens utsagn og sammenholde dem med relevant dokumentasjon.",
          "distractors": [
            "Gjøre alle partens vurderinger til nøytrale fakta.",
            "Avvise hele kilden uten å undersøke den.",
            "Erstatte partens perspektiv med et oppdiktet sitat."
          ],
          "explanation": "Kildens formål og perspektiv må vurderes."
        },
        {
          "id": "historieskriving-3-15",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "«Stedet har spilt en viktig rolle i en omfattende utvikling.» Hvilken revisjon gir mest informasjon?",
          "correct": "Oppgi hvilken virksomhet som foregikk der og hvilke dokumenterte endringer som fulgte.",
          "distractors": [
            "Legg til at rollen var helt sentral.",
            "Gjenta utviklingsbegrepet i neste avsnitt.",
            "Erstatt stedet med et generelt samfunnsbegrep."
          ],
          "explanation": "Konkret historisk prosa navngir hendelser og funksjoner."
        },
        {
          "id": "historieskriving-3-16",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "En artikkel inneholder «kilden viser spor etter ...» flere ganger. Hva er en god redaksjonell løsning?",
          "correct": "Fortell de dokumenterte hendelsene i teksten og behold kildekontrollen separat.",
          "distractors": [
            "Fjern både hendelser og dokumentasjon.",
            "Gjør researchloggen til artikkelens hovedtema.",
            "Erstatt alle forbehold med sikkerhet uansett belegg."
          ],
          "explanation": "Leserprosa og kontrollgrunnlag har ulike oppgaver."
        },
        {
          "id": "historieskriving-3-17",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En ny stedstekst erstatter tidligere opplysninger om et byggeår. Hva må følge produksjonsendringen?",
          "correct": "Kontroll av kilder, påstandsregister og tilknyttede spørsmål.",
          "distractors": [
            "Bare oppdatering av toppbildet.",
            "Et nytt quizspørsmål uten dokumentasjon.",
            "Sletting av alle gamle ID-er uavhengig av behov."
          ],
          "explanation": "Integrering krever samsvar mellom tekst og kunnskapsgrunnlag."
        },
        {
          "id": "historieskriving-3-18",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "Et stedskort viser et gammelt fotografi. Hva må bevares ved oppdatering?",
          "correct": "Korrekt bildestatus og datering der den er kjent.",
          "distractors": [
            "En påstand om at fotoet er tatt i dag.",
            "En ny historisk datering basert på filnavnet alene.",
            "At bildet får en annen stedstilknytning uten kontroll."
          ],
          "explanation": "Visuell dokumentasjon må være korrekt identifisert."
        },
        {
          "id": "historieskriving-3-19",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En artikkel har en usikker eksakt datering, men sikker periode. Hva bør skje?",
          "correct": "Bruk den sikre perioden når den er tilstrekkelig og loggfør avviket.",
          "distractors": [
            "Velg eksakt årstall uten belegg.",
            "Ta bort all kronologi.",
            "Oppgi begge årstall som to separate hendelser uten belegg."
          ],
          "explanation": "Avgrensning av påstanden bevarer presisjon."
        },
        {
          "id": "historieskriving-3-20",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "To avsnitt gjentar samme byggeår og funksjon. Hva gjør revisjonen?",
          "correct": "Slå sammen gjentakelsen og bruk plassen til relevant dokumentert kontekst.",
          "distractors": [
            "Gjenta opplysningen også i avslutningen.",
            "Fjern alle årstall fra artikkelen.",
            "Erstatt den konkrete opplysningen med abstrakt prosa."
          ],
          "explanation": "Revisjon skal øke informasjonsverdi og sammenheng."
        },
        {
          "id": "case-historieskriving-13-1",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En skoleåpning er dokumentert, men ingen samtidige elevreaksjoner er kjent. Hvilken litterær sakprosateknikk har best faglig grunnlag?",
          "correct": "Bygg scenisk nærhet gjennom dokumenterte rom, tid og handlinger uten å tilskrive elever følelser.",
          "distractors": [
            "Lag en sannsynlig elevscene og presenter den uten merking fordi den er historisk typisk.",
            "Sett inn et fiktivt elevsitat med et autentisk årstall for å styrke lesbarheten.",
            "Fjern alle konkrete detaljer fordi litterær sakprosa ellers kan bli spekulativ."
          ],
          "explanation": "Litterære virkemidler kan organisere dokumentasjon; fiktive reaksjoner må ikke få status som historisk fakta."
        },
        {
          "id": "case-historieskriving-14-1",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En oppdragsgiver ber om at en dokumentert nedleggelse utelates fra en bedrifts historie. Hva bør historikeren gjøre?",
          "correct": "Vurder relevansen ut fra problemstillingen; behold nedleggelsen dersom den er sentral, og dokumenter eventuelle saklige innvendinger.",
          "distractors": [
            "Utelat den fordi oppdragsgiveren eier materialet og bestemmer historisk relevans.",
            "Behold alle negative opplysninger, også irrelevante, for å vise uavhengighet.",
            "Erstatt nedleggelsen med en positiv formulering om en ny æra, uten å nevne driftsopphøret."
          ],
          "explanation": "Uavhengighet betyr faglig utvalg basert på relevans og belegg, ikke automatisk positiv eller negativ vinkling."
        },
        {
          "id": "case-historieskriving-15-1",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "«Her finner vi spor etter en utvikling som preget området.» Kildene dokumenterer trykkeriåpning 1912, maskinhall 1928 og bibliotek 1982. Hvilken ingress er mest informativ?",
          "correct": "Trykkeriet åpnet i 1912 og fikk en ny maskinhall i 1928. Biblioteket åpnet i de tidligere lokalene i 1982.",
          "distractors": [
            "Bygningen har vært sentral i utviklingen av området siden tidlig 1900-tall.",
            "Trykkeriet åpnet i 1912 og la grunnlaget for bibliotekets utvikling i 1982.",
            "Det finnes flere kilder som tyder på at bygget hadde betydning både industrielt og kulturelt."
          ],
          "explanation": "Konkrete hendelser og funksjoner gir historisk sammenheng uten ubegrunnede årsakspåstander eller synlig researchmetode."
        },
        {
          "id": "case-historieskriving-16-1",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "Et quizspørsmål har fasiten 1902 som skolens åpningsår. Ny kontroll viser tillatelse i 1902, åpning i 1904. Hva er den mest forsvarlige revisjonen?",
          "correct": "Korriger åpning til 1904 og avgrens 1902 til tillatelsen; vurder ID og versjon ut fra om kunnskapspåstanden endres.",
          "distractors": [
            "Behold 1902 som fasit fordi spørsmåls-ID-en er etablert.",
            "Endre årstallet til 1904 og behold kildehenvisningen til tillatelsen fra 1902.",
            "Endre spørsmålet til byggeår 1902 uten videre dokumentasjon."
          ],
          "explanation": "ID-bevaring skal ikke opprettholde feil kunnskap. Hendelsesidentitet, fasit og kilde må samsvare; endring av selve påstanden kan kreve versjonering."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    }
  ],
  "avistegning": [
    {
      "id": "avistegning-1",
      "version": 3,
      "questions": [
        {
          "id": "avistegning-1-1",
          "prompt": "Hva skiller visuell kommentar fra dokumentasjon?",
          "correct": "Kommentaren uttrykker en idé eller vurdering; dokumentasjon viser en faktisk situasjon.",
          "distractors": [
            "Kommentaren skiller seg fra dokumentasjon ved at den bruker stilisering i stedet for et realistisk formspråk.",
            "Dokumentasjon er en nøytral vurdering, mens kommentar er en vurdering der kunstneren uttrykker følelser.",
            "Et naturtro bilde har dokumentarisk status uavhengig av om situasjonen er observert eller konstruert."
          ],
          "explanation": "Status og sjanger må være tydelige.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 1
        },
        {
          "id": "avistegning-1-2",
          "prompt": "Hva er en visuell metafor?",
          "correct": "En billedlig sammenstilling som uttrykker en relevant likhet.",
          "distractors": [
            "En vilkårlig etikett.",
            "En fotografisk gjengivelse alene.",
            "En dato i en ramme."
          ],
          "explanation": "Metafor lar bildet bære et poeng.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "avistegning-1-3",
          "prompt": "Hva bør en visuell tese formulere?",
          "correct": "Det motivet skal uttrykke eller undersøke.",
          "distractors": [
            "Antall streker.",
            "Bare materialets pris.",
            "Alle mulige tolkninger."
          ],
          "explanation": "Tesen styrer billedvalgene.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 3
        },
        {
          "id": "avistegning-1-4",
          "prompt": "Hvorfor undersøke historisk kontekst for en avistegning?",
          "correct": "Motiver og symboler kan bety noe annet i sin samtid.",
          "distractors": [
            "Alle symboler har evig samme betydning.",
            "Kontekst ødelegger komikk.",
            "Tegningen trenger ingen avsender."
          ],
          "explanation": "Kontekst gjør fortolkningen mer presis.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 5
        },
        {
          "id": "avistegning-1-5",
          "prompt": "Hva gjør en visuell kontrast forståelig?",
          "correct": "At motsetningen fremgår av synlige elementer.",
          "distractors": [
            "At motivet har mange etiketter.",
            "At alle figurer er identiske.",
            "At poenget bare står i bildeteksten."
          ],
          "explanation": "Kontrast må kunne leses i bildet.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 2
        },
        {
          "id": "avistegning-1-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "Et tegnet motiv viser en politiker med en enorm koffert symbolsk merket ansvar. Hvordan presenteres motivet redelig?",
          "correct": "Som visuell kommentar eller satire, ikke som dokumentasjon på en hendelse.",
          "distractors": [
            "Som en rekonstruert fotografisk observasjon.",
            "Som bevis for at politikeren faktisk bar kofferten.",
            "Som et nøytralt arkivfoto fordi motivet er gjenkjennelig."
          ],
          "explanation": "Satiren uttrykker en vurdering gjennom et billedgrep."
        },
        {
          "id": "avistegning-1-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En tegning skal uttrykke at to prosjekter konkurrerer om begrenset nettkapasitet. Hvilket motiv fungerer som metafor?",
          "correct": "To bygg kobles til én stikkontakt med plass til bare ett støpsel.",
          "distractors": [
            "To bygg vises på hver sin fasadetegning uten forbindelse.",
            "Et diagram viser to prosjektnavn uten kapasitetsopplysning.",
            "Et portrett av en politiker uten forbindelse til prosjektene."
          ],
          "explanation": "Den felles stikkontakten visualiserer en knapp ressurs."
        },
        {
          "id": "avistegning-1-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En tegner har mange mulige symboler, men ingen avgrenset idé. Hvilket spørsmål bør besvares først?",
          "correct": "Hvilken motsetning eller tanke skal bildet formidle?",
          "distractors": [
            "Hvilken farge er mest populær akkurat nå?",
            "Hvor mange symboler kan legges inn før bildet er fullt?",
            "Hvilken tekst kan forklare hvert element etterpå?"
          ],
          "explanation": "En visuell tese styrer valg av motiv og komposisjon."
        },
        {
          "id": "avistegning-1-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En tegning fra 1800-tallet bruker et symbol som dagens betrakter kan lese annerledes. Hvordan bør det analyseres?",
          "correct": "Undersøk symbolets samtidige betydning og tegningens publiseringskontekst.",
          "distractors": [
            "Bruk bare dagens betydning og anta at den er historisk identisk.",
            "Ignorer symbolet fordi det er gammelt.",
            "Tildel kunstneren et motiv uten kilder."
          ],
          "explanation": "Historisk kontekst begrenser anakronistiske tolkninger."
        },
        {
          "id": "avistegning-1-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En tegning skal vise forskjellen mellom et tomt møterom og en overfylt ventesal. Hvilket grep gjør kontrasten mest lesbar?",
          "correct": "Vis rommene side om side med tydelig forskjell i belegg.",
          "distractors": [
            "Gi begge rom samme utsnitt og samme antall personer.",
            "Legg bare en forklarende etikett under to like rom.",
            "Skjul ventesalen bak dekorative elementer."
          ],
          "explanation": "Motsetningen bør kunne sees i selve motivet."
        },
        {
          "id": "avistegning-1-11",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En historisk karikatur skal vises i undervisningen. Hva bør følger med?",
          "correct": "Opphav, publiseringskontekst og tydelig skille mellom motiv og dokumenterte hendelser.",
          "distractors": [
            "En moderne tolkning fremstilt som kunstnerens sikre motiv.",
            "En ny oppdiktet publiseringsdato.",
            "En påstand om at satire er et fotografisk referat."
          ],
          "explanation": "Kontekst er nødvendig for redelig verkforståelse."
        },
        {
          "id": "avistegning-1-12",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "To figurer står på hver side av en låst dør. Hvordan kan kontrasten bære et argument om adgang?",
          "correct": "Vis at én har nøkkel og én ikke har det.",
          "distractors": [
            "Gjør begge figurene identiske i handling og tilgang.",
            "Legg tilfeldige etiketter på døren.",
            "Fjern døren uten å erstatte motsetningen."
          ],
          "explanation": "Synlige forskjeller kan formidle en idé."
        },
        {
          "id": "avistegning-1-13",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En tegner har valgt et motiv før sakens hovedspørsmål er avklart. Hva bør gjøres først?",
          "correct": "Formuler en presis visuell tese og prøv motivet mot den.",
          "distractors": [
            "Gjør illustrasjonen ferdig før saken leses.",
            "Velg en tilfeldig fargepalett som løsning.",
            "Gi alle elementer en forklarende tekst."
          ],
          "explanation": "Arbeidsmetoden starter med forståelse og tese."
        },
        {
          "id": "avistegning-1-14",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En kommentar kritiserer insentiver i boligsalg. Hvilket motiv unngår en udokumentert beskyldning mot en identifiserbar megler?",
          "correct": "En fiktiv boligkulisse der sceneutstyret viser forskjellen mellom presentasjon og tilstand.",
          "distractors": [
            "Et portrett av en virkelig megler med oppdiktet bevismateriale.",
            "Et falskt dokument med en navngitt persons underskrift.",
            "En påstand om at alle meglere bryter loven."
          ],
          "explanation": "Verkstedet lar en abstrakt mekanisme bære kritikken."
        },
        {
          "id": "avistegning-1-15",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En artikkel foreslår en ny offentlig bytteløsning. Hvordan kan tegningen fremstille forslaget redelig?",
          "correct": "Som en tenkt alternativ organisering, ikke en allerede dokumentert løsning.",
          "distractors": [
            "Som en løsning som garantert har fjernet alle problemer.",
            "Som en faktisk fotografert offentlig tjeneste.",
            "Som et bevis på at dagens brukere er skyldige i lovbrudd."
          ],
          "explanation": "Et forslag og en dokumentert virkning har ulik status."
        },
        {
          "id": "avistegning-1-16",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "Et historisk verk inneholder mange symboler. Hva bør en analyse skille?",
          "correct": "Synlige trekk, dokumentert kontekst og tolkning.",
          "distractors": [
            "Kunstnerens antatte tanker som sikre fakta.",
            "Dagens politiske preferanse som verkets opprinnelige mening.",
            "Et katalogreferat som automatisk egen bildeobservasjon."
          ],
          "explanation": "Verkstudier trenger kildekritisk presisjon."
        },
        {
          "id": "avistegning-1-17",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Et dokument folder seg ut til en endeløs korridor. Hva er hovedgrepet?",
          "correct": "En fysisk handling gjør en abstrakt prosess synlig.",
          "distractors": [
            "En statistisk måling av korridorens lengde.",
            "En dokumentarisk plantegning.",
            "Et argument som bare ligger i en etikett."
          ],
          "explanation": "Visuell grammatikk lar handlingen bære argumentet."
        },
        {
          "id": "avistegning-1-18",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "Et skilt sier «rask behandling», mens figuren sitter i et voksende venteværelse. Hvilken komisk mekanisme er sentral?",
          "correct": "Selvmotsigelse mellom løftet og den synlige situasjonen.",
          "distractors": [
            "Ren realistisk dokumentasjon.",
            "Metonymi uten kontrast.",
            "Et nøyaktig statistisk diagram."
          ],
          "explanation": "Motsetningen mellom ord og bilde skaper den komiske vendingen."
        },
        {
          "id": "avistegning-1-19",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En katalog beskriver et verk, men studenten har ikke sett bildet. Hvordan bør analysen merkes?",
          "correct": "Som katalogbasert analyse med direkte bildeundersøkelse gjenstående.",
          "distractors": [
            "Som fullstendig egen nærlesning av bildet.",
            "Som en kontrollert beskrivelse av alle synlige detaljer.",
            "Som kunstnerens eget vitnesbyrd uansett forfatter."
          ],
          "explanation": "Katalogkunnskap og egen observasjon må skilles."
        },
        {
          "id": "avistegning-1-20",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "En tegning er lett å forstå når tittelen står under, men ikke alene. Hva er en relevant leserprøve?",
          "correct": "Undersøk hvilke synlige elementer som kan bære poenget uten tittelen.",
          "distractors": [
            "Gjør tittelen større og avslutt kontrollen.",
            "Legg til en tekstforklaring for hvert objekt.",
            "Fjern all visuell handling."
          ],
          "explanation": "Leserprøven undersøker motivets selvstendighet."
        },
        {
          "id": "case-avistegning-1-1",
          "kind": "anvendelse",
          "chapter": 1,
          "prompt": "En katalog oppgir at en avistegning ble trykt i 1920; motivet viser en låst dør. Hvilket belegg trenger en påstand om at tegningen kritiserte datidens sensur?",
          "correct": "Undersøk publiseringskontekst, tilhørende tekst og samtidige ytringsvilkår før tolkningen knyttes til konkret sensur.",
          "distractors": [
            "Bruk den låste døren som tilstrekkelig dokumentasjon på kunstnerens personlige erfaring.",
            "Bruk utgivelsesåret og dagens forståelse av symbolet som bevis for motivets opprinnelige betydning.",
            "Avgrens analysen til strek og materialbruk, og konkluder deretter om sensurspørsmålet."
          ],
          "explanation": "Historisk kontekst kan underbygge fortolkning, men et symbol alene dokumenterer ikke en bestemt hendelse eller intensjon."
        },
        {
          "id": "case-avistegning-2-1",
          "kind": "anvendelse",
          "chapter": 2,
          "prompt": "En digital søknad må skrives ut før behandling. Hvilket motiv gir den mest selvstendige visuelle argumentasjonen om dobbeltarbeid?",
          "correct": "Samme ark går fra skjermen til skriveren og tilbake gjennom en sammenhengende sirkel.",
          "distractors": [
            "En stor datamaskin står foran en liten papirbunke, begge med samme kontrast.",
            "En saksbehandler sitter ved en datamaskin under tittelen «Dobbeltarbeid».",
            "To forskjellige søknader ligger på hver sin skranke."
          ],
          "explanation": "Sirkelen viser at det samme dokumentet beveger seg gjennom begge ledd. De andre motivene viser nærhet, tekstforklaring eller parallelle oppgaver uten samme presise relasjon."
        },
        {
          "id": "case-avistegning-3-1",
          "kind": "anvendelse",
          "chapter": 3,
          "prompt": "To kontorer behandler samme skjema i hvert sitt register. Hvilket idésett prøver faktisk tre forskjellige visuelle mekanismer?",
          "correct": "To stempler på samme felt; et delt papirspor som møtes igjen; to skjermer med identisk dokument.",
          "distractors": [
            "En papirbunke i rødt, blått og grønt.",
            "Tre nærbilder av samme skriver fra forskjellige vinkler.",
            "Tre ulike figurer som hver holder et skilt med ordet dobbeltarbeid."
          ],
          "explanation": "Stempling, delt bevegelse og parallell registrering er forskjellige relasjoner, ikke bare variasjon i stil eller person."
        },
        {
          "id": "case-avistegning-4-1",
          "kind": "anvendelse",
          "chapter": 4,
          "prompt": "En notis omtaler vedtatt utvidet bibliotekåpning, men ingen resultater. Hvilken illustrasjon har best dokumentasjonsmessig dekning?",
          "correct": "En tydelig merket illustrasjon av en bibliotekdør og to ekstra tidsfelt, uten påstand om faktisk oppmøte.",
          "distractors": [
            "Et naturtro bilde av en full lesesal, omtalt som situasjonen etter vedtaket.",
            "En tegning av økende besøkskurver uten målt datagrunnlag.",
            "En jubelscene som bildeteksten presenterer som brukernes reaksjon."
          ],
          "explanation": "Vedtaket gjelder åpningstid, ikke målt bruk eller brukernes reaksjoner. Illustrasjonen må bevare riktig status."
        },
        {
          "id": "case-avistegning-5-1",
          "kind": "anvendelse",
          "chapter": 5,
          "prompt": "En museumskatalog beskriver et historisk verk, men bildefilen kan ikke åpnes. Hvilket arbeid kan leveres på dette grunnlaget?",
          "correct": "En attribuert kataloganalyse av identitet, medium og datering, med visuell analyse uttrykkelig utsatt.",
          "distractors": [
            "En full komposisjonsanalyse basert på katalogens tittel og oppgitt størrelse.",
            "En selvstendig beskrivelse av figurplassering basert på en annen tegning av samme kunstner.",
            "En vurdering av hvilke detaljer kunstneren selv så under den avbildede hendelsen."
          ],
          "explanation": "Kataloggrunnlag kan gi objektopplysninger, men erstatter ikke faktisk bildeobservasjon eller kilder til kunstnerens kunnskap."
        },
        {
          "id": "case-avistegning-6-1",
          "kind": "anvendelse",
          "chapter": 6,
          "prompt": "En avistegning skal kommentere motsetningen mellom «Én søknad» og dobbel behandling. Hvilket grep gir komikken en konkret strukturell funksjon?",
          "correct": "En enkelt innboks fører synlig til to separate utbokser med samme ark.",
          "distractors": [
            "En saksbehandler tegnes med et komisk ansiktsuttrykk og et stort hode.",
            "Tittelen sier at ordningen er absurd, mens bildet viser en ordinær skranke.",
            "Papirbunkene får mange farger for å gjøre situasjonen livlig."
          ],
          "explanation": "Den synlige fordoblingen bryter forventningen om én prosess. Ansiktsuttrykk og dekorasjon kan være komiske, men bærer ikke nødvendigvis den aktuelle tesen."
        }
      ],
      "attemptSize": 6,
      "minApplied": 4
    },
    {
      "id": "avistegning-2",
      "version": 3,
      "questions": [
        {
          "id": "avistegning-2-1",
          "prompt": "Hva er funksjonen til blikkbane?",
          "correct": "Å lede betrakterens oppmerksomhet gjennom bildet.",
          "distractors": [
            "Å diktere én politisk mening.",
            "Å fylle alle tomme flater.",
            "Å skjule hovedmotivet."
          ],
          "explanation": "Komposisjon organiserer oppmerksomhet.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 9
        },
        {
          "id": "avistegning-2-2",
          "prompt": "Hva er personifikasjon?",
          "correct": "Å gi et ikke-menneskelig element menneskelige egenskaper.",
          "distractors": [
            "Å kopiere en figur nøyaktig.",
            "Å fjerne alle objekter.",
            "Å endre bildefilformat."
          ],
          "explanation": "Personifikasjon kan gjøre en idé synlig.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 8
        },
        {
          "id": "avistegning-2-3",
          "prompt": "Hvordan vurderes et valgt materiale?",
          "correct": "Etter hvilken strek, tekstur og virkning det gir motivet.",
          "distractors": [
            "Etter pris alene.",
            "Etter antall farger alene.",
            "Alle materialer gir identisk uttrykk."
          ],
          "explanation": "Materialvalg er et uttrykksvalg.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 12
        },
        {
          "id": "avistegning-2-4",
          "prompt": "Hva kjennetegner en lesbar visuell allusjon?",
          "correct": "En gjenkjennelig forbindelse til et annet verk eller kulturmotiv.",
          "distractors": [
            "Enhver tilfeldig figur.",
            "En fotnote uten bilde.",
            "Et ubekreftet faktatall."
          ],
          "explanation": "Allusjonen krever en meningsfull referanse.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 8
        },
        {
          "id": "avistegning-2-5",
          "prompt": "Hva er et nyttig stilverksted?",
          "correct": "Prøve samme budskap i ulike uttrykk og sammenligne virkningen.",
          "distractors": [
            "Kopiere ett motiv uendret.",
            "Velge stil uavhengig av budskap.",
            "Bruke samme løsning i alle saker."
          ],
          "explanation": "Variasjon gjør valg av uttrykk bevisst.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 14
        },
        {
          "id": "avistegning-2-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En tegning har et lite hovedmotiv som drukner blant mange kontraststerke detaljer. Hvilken revisjon styrker blikkbanen?",
          "correct": "Demp konkurrerende detaljer og gi hovedmotivet tydelig kontrast.",
          "distractors": [
            "Øk kontrasten i alle elementene like mye.",
            "Legg flere piler og etiketter over hele bildet.",
            "Plasser hovedmotivet bak et nytt forgrunnselement."
          ],
          "explanation": "Komposisjon styrer oppmerksomheten gjennom prioritering."
        },
        {
          "id": "avistegning-2-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "Hvilket motiv bruker personifikasjon?",
          "correct": "En bro med hender forsøker å holde sammen to breddesider.",
          "distractors": [
            "En bro tegnes fra en realistisk synsvinkel.",
            "To broer vises i ulike fotografiske utsnitt.",
            "En kartskisse viser broens lengde."
          ],
          "explanation": "Broen får menneskelige egenskaper og en handling."
        },
        {
          "id": "avistegning-2-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "Du vil gi en scene et urolig, skissepreget uttrykk. Hvordan vurderer du materialvalget?",
          "correct": "Prøv streker og teksturer og se om uttrykket tjener scenen.",
          "distractors": [
            "Velg materialet med høyest pris.",
            "Velg bare materialet som gir høyest oppløsning.",
            "Bruk samme materiale uavhengig av motivets funksjon."
          ],
          "explanation": "Materialet vurderes ut fra hvilken kunstnerisk virkning det gir."
        },
        {
          "id": "avistegning-2-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En tegning viser to ventende personer under et enslig tre. Når fungerer det som en allusjon?",
          "correct": "Når komposisjonen gir en gjenkjennelig forbindelse til et relevant verk eller motiv.",
          "distractors": [
            "Når tegneren i ettertid kaller det en allusjon uten synlige holdepunkter.",
            "Når figurenes navn ikke står i bildet.",
            "Når scenen inneholder et vilkårlig kulturelt symbol."
          ],
          "explanation": "En allusjon krever en forståelig referanse, ikke bare en etikett."
        },
        {
          "id": "avistegning-2-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "To stilutkast uttrykker samme budskap; ett er realistisk, ett stilisert. Hva bør sammenlignes?",
          "correct": "Hvilke trekk som gjør ideen klarere og uttrykket mer egnet.",
          "distractors": [
            "Hvilket uttrykk som viser størst detaljmengde og teknisk vanskelighetsgrad.",
            "Hvilket uttrykk som ligger nærmest den opprinnelige skissen, uavhengig av budskapets lesbarhet.",
            "Hvilket uttrykk som best samsvarer med en generell stilpreferanse hos tegneren."
          ],
          "explanation": "Stilverkstedet vurderer virkning, ikke en mekanisk rangering."
        },
        {
          "id": "avistegning-2-11",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "Et hus bæres opp en trapp av budlapper, men forandrer ikke form. Hvilken idé illustrerer det?",
          "correct": "Prisøkning og fysisk bruksverdi er ikke nødvendigvis samme endring.",
          "distractors": [
            "Huset har dokumentert blitt større for hvert bud.",
            "Alle bud er ulovlige.",
            "Prisene er nøyaktig målt i tegningen."
          ],
          "explanation": "Metaforen skiller pris fra fysisk endring uten oppdiktet statistikk."
        },
        {
          "id": "avistegning-2-12",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En boligkulisse viser en fiktiv fuktflekk bak scenen. Hvilken presisering er viktig?",
          "correct": "Motivet uttrykker mulig informasjonsskjevhet, ikke dokumenterer tilstanden til en virkelig bolig.",
          "distractors": [
            "Fuktflekken beviser feil i alle boliger.",
            "Motivet viser en bestemt meglers faktiske handling.",
            "Illustrasjonen er et takstfoto."
          ],
          "explanation": "Skissekonseptet skal ikke skape falsk konkret dokumentasjon."
        },
        {
          "id": "avistegning-2-13",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "En figur får et uforholdsmessig stort ansvar symbolisert av en enorm koffert. Hvilket fortellergrep er særlig synlig?",
          "correct": "Overdrivelse gjennom størrelsesforhold.",
          "distractors": [
            "En nøyaktig måling av koffertens vekt.",
            "En fotografisk gjengivelse uten stilgrep.",
            "En historisk datering."
          ],
          "explanation": "Uproporsjonalitet kan gjøre en abstrakt belastning synlig."
        },
        {
          "id": "avistegning-2-14",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "To kontraststerke elementer trekker oppmerksomheten bort fra hovedmotivet. Hva bør prøves?",
          "correct": "Reduser deres visuelle vekt eller organiser dem som støtte for hovedmotivet.",
          "distractors": [
            "Gjør alle elementene enda større.",
            "Legg til en tredje like sterk kontrast.",
            "Fjern den tilsiktede hovedhandlingen."
          ],
          "explanation": "Blikkbane krever hierarki."
        },
        {
          "id": "avistegning-2-15",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "En tegner har tre skisser: scene, metafor og paradoks. Hva bør arbeidskortet dokumentere?",
          "correct": "Valgt tese, grep, komposisjon og risiko for misvisning.",
          "distractors": [
            "Bare filnavnene og tegnerens favorittfarge.",
            "En garanti for at alle lesere tolker dem likt.",
            "En ny faktapåstand uten kilde."
          ],
          "explanation": "Arbeidskortet forbinder billedvalg og redaksjonell redelighet."
        },
        {
          "id": "avistegning-2-16",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "Et motiv kan brukes på tre helt ulike artikler ved å skifte tittel. Hva indikerer dette?",
          "correct": "At motivet kan mangle saksspesifisitet.",
          "distractors": [
            "At motivet nødvendigvis er et godt dokumentarbilde.",
            "At alle tre artikler har samme faktagrunnlag.",
            "At tegningen ikke trenger videre kritikk."
          ],
          "explanation": "Laboratoriets avvisningstest undersøker forholdet mellom motiv og sak."
        },
        {
          "id": "avistegning-2-17",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En plansje om knapp nettkapasitet viser en ledig stikkontakt. Hva bør bildeanalysen merke seg?",
          "correct": "At den ledige kontakten svekker den tilsiktede metaforen om knapphet.",
          "distractors": [
            "At den ledige kontakten dokumenterer nasjonal nettkapasitet.",
            "At alle ledige kontakter alltid må fjernes i tegninger.",
            "At illustrasjonens tittel beviser knappheten."
          ],
          "explanation": "Konkrete synlige detaljer kan støtte eller svekke en visuell tese."
        },
        {
          "id": "avistegning-2-18",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En plansje bruker ventende industribygg som situasjonsmetafor. Hva trengs for en tydelig allusjon til et bestemt verk?",
          "correct": "Gjenkjennelige referanser som gir relevant forbindelse til verket.",
          "distractors": [
            "En vilkårlig etikett med verkets navn uten forbindelse.",
            "En oppdiktet uttalelse fra kunstneren.",
            "En realistisk tegning av hvert industribygg."
          ],
          "explanation": "Allusjon må være lesbar gjennom relevante holdepunkter."
        },
        {
          "id": "avistegning-2-19",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En blyanttegning bruker få streker for å vise en tom stol. Hva skiller materialet fra formspråket?",
          "correct": "Blyant er materialet; strekøkonomi er formspråket.",
          "distractors": [
            "Strekøkonomi er materialet; blyant er sjangeren.",
            "Begge er nødvendigvis det samme som satire.",
            "Materiale og formspråk kan bare bestemmes av filformatet."
          ],
          "explanation": "Kunstnerisk materiale, form og redaksjonell sjanger er ulike akser."
        },
        {
          "id": "avistegning-2-20",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En tegning er geometrisk stilisert og fremsetter en politisk vurdering. Hva beskriver sjangeren?",
          "correct": "Kommentartegning; geometrisk grafikk beskriver formspråket.",
          "distractors": [
            "Geometrisk grafikk som eneste mulige sjanger.",
            "Blyant som redaksjonell sjanger.",
            "Fotografisk dokumentasjon fordi formen er tydelig."
          ],
          "explanation": "Formspråk avgjør ikke alene hva slags redaksjonell ytring bildet er."
        },
        {
          "id": "case-avistegning-7-1",
          "kind": "anvendelse",
          "chapter": 7,
          "prompt": "En konstruert husholdning har 30 000 kroner i månedsinntekt og 15 000 i husleie. Hvilken visuell metafor bevarer forholdstallet uten overgeneralisering?",
          "correct": "En merket eksempelinntekt deles i to like deler, én med husnøkkel og én med øvrige utgifter.",
          "distractors": [
            "En nøkkel dekker tre firedeler av flaten for å vise at leie er dyrt.",
            "To husholdninger tegnes med samme utgiftsfordeling selv om bare én er beskrevet.",
            "En husnøkkel fyller hele budsjettflaten som symbol på press."
          ],
          "explanation": "Halvparten er det dokumenterte forholdet i øvingscaset. En illustrasjon som fremstår kvantitativ, må ikke fordreie størrelsen eller utvalget."
        },
        {
          "id": "case-avistegning-8-1",
          "kind": "anvendelse",
          "chapter": 8,
          "prompt": "Tre skisser uttrykker samme dokumenterte tese. Hvilket sett bruker kontrast, metafor og repetisjon på distinkt måte?",
          "correct": "Ett ark mot to; en sti som deler seg; samme ark stemples to ganger.",
          "distractors": [
            "Tre identiske todelte stier med ulik linjetykkelse.",
            "Tre ark tegnet i henholdsvis blyant, tusj og kull.",
            "Tre titler om dobbeltarbeid over samme motiv."
          ],
          "explanation": "Kontrast sammenstiller størrelser, metafor overfører en relasjon, repetisjon gjentar en handling. Material- og tittelvariasjon er andre valg."
        },
        {
          "id": "case-avistegning-9-1",
          "kind": "anvendelse",
          "chapter": 9,
          "prompt": "En liten rød detalj trekker blikket bort fra hovedhandlingen. Hva er en målrettet komposisjonsrevisjon?",
          "correct": "Reduser kontrasten i detaljen eller flytt den slik at den støtter den ønskede blikkbanen.",
          "distractors": [
            "Øk kontrasten i alle andre detaljer like mye som i den røde.",
            "Gjør hovedmotivet større uten å endre konkurrerende kontrast.",
            "Behold kontrasten og forklar hovedhandlingen i en lengre tittel."
          ],
          "explanation": "Den konkurrerende detaljens visuelle vekt må vurderes i forhold til tesen. Størrelse kan hjelpe, men løser ikke nødvendigvis den spesifikke kontrastkonflikten."
        },
        {
          "id": "case-avistegning-10-1",
          "kind": "anvendelse",
          "chapter": 10,
          "prompt": "Et regnskap viser en uavklart differanse. Tegningen viser en identifiserbar leder med penger i egen lomme. Hva er best redaksjonell revisjon?",
          "correct": "Fremstill den uavklarte tallforskjellen uten å tilskrive en konkret person tilegnelse av penger.",
          "distractors": [
            "Fjern lederens navn, men behold alle andre tydelige kjennetegn.",
            "Behold motivet og legg til spørsmålstegn i tittelen.",
            "Gjør pengene mindre synlige, men behold handlingen som antyder tilegnelse."
          ],
          "explanation": "Motivet tilfører en sterk faktisk beskyldning. Navnefjerning og spørsmålstegn løser ikke nødvendigvis påstands- eller identifikasjonsproblemet."
        },
        {
          "id": "case-avistegning-11-1",
          "kind": "anvendelse",
          "chapter": 11,
          "prompt": "En student har studert lærebokas illustrerte grep og skal anvende visuell kontrast. Hva er mest selvstendig faglig arbeid?",
          "correct": "Utvikle en ny gjenstandsrelasjon fra eget case og forklar hvordan kontrasten bærer tesen.",
          "distractors": [
            "Beholde lærebokmotivets komposisjon og bytte ut ett objekt uten videre vurdering.",
            "Tegne motivet på nytt med en annen strek og presentere det som en ny idé.",
            "Kopiere komposisjonen som øvingsstudie, men omtale den som et selvstendig publiseringsmotiv."
          ],
          "explanation": "Et faglig grep kan gjenbrukes. Øvingskopi, bearbeidelse og original billedidé må likevel holdes atskilt."
        },
        {
          "id": "case-avistegning-12-1",
          "kind": "anvendelse",
          "chapter": 12,
          "prompt": "En tegning fungerer i stor størrelse, men hovedobjektets tynne kontur forsvinner på mobil. Hvilket materialforsøk er mest relevant?",
          "correct": "Prøv tykkere eller mer kontrastfylt kontur rundt hovedobjektet, og sammenlign i faktisk visningsstørrelse.",
          "distractors": [
            "Øk bare filens pikseloppløsning og vis den fortsatt stort.",
            "Legg mer tekstur i bakgrunnen for å tydeliggjøre håndverket.",
            "Bruk samme strek, men legg inn en bildetekst som forklarer objektet."
          ],
          "explanation": "Problemet gjelder gjengivelse og visuelt hierarki ved liten størrelse. Oppløsning alene endrer ikke konturens relative tykkelse i visningen."
        },
        {
          "id": "case-avistegning-13-1",
          "kind": "anvendelse",
          "chapter": 13,
          "prompt": "En datagrafikk og en avistegning skal belyse økning i registrerte besøk, men ikke i unike personer. Hva er riktig sjangerforskjell?",
          "correct": "Grafikken viser målte besøk med periode og enhet; kommentaren kan bruke én figur som går gjennom samme dør flere ganger.",
          "distractors": [
            "Grafikken viser nye personer, mens kommentaren beholder besøk som måleenhet.",
            "Begge viser en like stor folkemengde fordi de formidler samme budskap.",
            "Kommentaren må vise det nøyaktige målte antallet i realistisk form for å kunne være satire."
          ],
          "explanation": "Grafikken formidler den kvantitative opplysningen; kommentaren belyser en begrepsforskjell. Ingen av dem skal gjøre besøk til unike personer."
        },
        {
          "id": "case-avistegning-14-1",
          "kind": "anvendelse",
          "chapter": 14,
          "prompt": "En stilprøve sammenligner minimalistisk, silhuettbasert og fortellende uttrykk. Hvordan undersøkes effekten av stilen mest presist?",
          "correct": "Bevar den samme tesen og sammenlign hvordan de ulike formgrepene påvirker forståelsen av handlingen.",
          "distractors": [
            "Bytt tema i hver versjon og sammenlign hvilken som får mest oppmerksomhet.",
            "Bevar samme komposisjon og vurder bare hvilken bakgrunnsfarge som er penest.",
            "Velg den mest detaljerte varianten fordi den nødvendigvis formidler mest informasjon."
          ],
          "explanation": "Et felles budskap gjør det mulig å sammenligne stilens funksjon; ulike temaer og subjektiv fargepreferanse gjør vurderingen mindre presis."
        }
      ],
      "attemptSize": 8,
      "minApplied": 5
    },
    {
      "id": "avistegning-3",
      "version": 3,
      "questions": [
        {
          "id": "avistegning-3-1",
          "prompt": "Hva kan undertekst tilføre en tegning?",
          "correct": "En mening betrakteren kan utlede utover det direkte viste.",
          "distractors": [
            "En forklaring av alle symboler.",
            "Bare dekorasjon.",
            "En garanti for én tolkning."
          ],
          "explanation": "Undertekst krever lesbare holdepunkter.",
          "topic": 1,
          "kind": "grunnlag",
          "chapter": 16
        },
        {
          "id": "avistegning-3-2",
          "prompt": "Hva er en god idéprøve?",
          "correct": "Fjerne forklarende tekst og undersøke om motivet fortsatt fungerer.",
          "distractors": [
            "Legge på flere slagord med en gang.",
            "Kopiere første idé.",
            "Gjøre alle elementer større."
          ],
          "explanation": "Prøven avdekker hvor mye bildet selv uttrykker.",
          "topic": 2,
          "kind": "grunnlag",
          "chapter": 17
        },
        {
          "id": "avistegning-3-3",
          "prompt": "Hva skiller originalitet fra ren nyhet?",
          "correct": "Et selvstendig, relevant grep som utvikler meningen.",
          "distractors": [
            "Bare en ny fil.",
            "En tilfeldig fargeendring.",
            "At motivet er vanskelig å forstå."
          ],
          "explanation": "Originalitet har en faglig funksjon.",
          "topic": 3,
          "kind": "grunnlag",
          "chapter": 15
        },
        {
          "id": "avistegning-3-4",
          "prompt": "Hva bør bildekritikk undersøke?",
          "correct": "Om motiv, komposisjon og virkemidler formidler den tilsiktede ideen.",
          "distractors": [
            "Om det estetiske uttrykket er konsistent med tegnerens øvrige arbeider, uavhengig av den aktuelle saken.",
            "Om bildet følger tekniske normer for oppløsning og fargebruk, uten å vurdere hva motivet påstår.",
            "Om betrakteren legger merke til motivet, uten å undersøke hvilken handling eller sammenheng som blir forstått."
          ],
          "explanation": "Kritikk skal undersøke funksjon og redelighet.",
          "topic": 4,
          "kind": "grunnlag",
          "chapter": 18
        },
        {
          "id": "avistegning-3-5",
          "prompt": "Hva må skilles ved en satirisk overdrivelse?",
          "correct": "Kunstnerisk grep og dokumenterbar faktapåstand.",
          "distractors": [
            "Alle farger og streker.",
            "Betrakter og skjerm.",
            "Tittel og filnavn."
          ],
          "explanation": "Satire skal ikke forveksles med dokumentasjon.",
          "topic": 5,
          "kind": "grunnlag",
          "chapter": 16
        },
        {
          "id": "avistegning-3-6",
          "topic": 1,
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En tegning viser en person som tar av seg hatten foran en tom stol. Hva tilfører undertekst?",
          "correct": "Handlingen kan la betrakteren utlede respekt eller fravær ut fra sammenhengen.",
          "distractors": [
            "En tekst som forklarer alle følelsene uten rom for tolkning.",
            "En tilfeldig ekstra figur som ikke endrer situasjonen.",
            "Et diagram over antall stoler."
          ],
          "explanation": "Undertekst oppstår når synlige holdepunkter åpner en relevant slutning."
        },
        {
          "id": "avistegning-3-7",
          "topic": 2,
          "kind": "anvendelse",
          "chapter": 17,
          "prompt": "En plakat er nødvendig for å forstå en tegning om plassmangel. Hva er en god idéprøve?",
          "correct": "Fjern plakaten og undersøk om rom og handling viser konflikten.",
          "distractors": [
            "Gjør plakaten dobbelt så stor før motivet vurderes.",
            "Legg til en ny plakat med samme forklaring.",
            "Skift bakgrunnsfarge uten å undersøke motivet."
          ],
          "explanation": "Prøven avdekker om billedideen har selvstendig uttrykkskraft."
        },
        {
          "id": "avistegning-3-8",
          "topic": 3,
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "To tegninger har samme poeng. Den ene bruker et velkjent symbol, den andre en original situasjon med tydeligere mening. Hva gjør den andre original?",
          "correct": "Det selvstendige grepet utvikler poenget gjennom en relevant handling.",
          "distractors": [
            "Den er ny fordi filen ble lagret senere.",
            "Den bruker en sjeldnere farge.",
            "Den har flere figurer enn den første."
          ],
          "explanation": "Originalitet gjelder selvstendig idé og funksjon, ikke bare ytre variasjon."
        },
        {
          "id": "avistegning-3-9",
          "topic": 4,
          "kind": "anvendelse",
          "chapter": 18,
          "prompt": "En vakker illustrasjon er teknisk gjennomført, men uttrykker ikke den tilsiktede motsetningen. Hvilken kritikk er mest nyttig?",
          "correct": "Undersøk hvilke synlige elementer som mangler eller konkurrerer med hovedideen.",
          "distractors": [
            "Gi høy vurdering fordi håndverket er godt.",
            "Krev flere detaljer uavhengig av budskapet.",
            "Forklar at alle betraktere må forstå bildet likt."
          ],
          "explanation": "Bildekritikk vurderer uttrykksfunksjon i tillegg til håndverk."
        },
        {
          "id": "avistegning-3-10",
          "topic": 5,
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En satire viser en uendelig kø. Hvordan unngår redaksjonen å fremstille overdrivelsen som statistikk?",
          "correct": "Merk motivet som satire, og dokumenter eventuelle faktiske ventetidstall separat.",
          "distractors": [
            "Sett en oppdiktet eksakt ventetid i bildeteksten.",
            "Kall tegningen en realistisk gjengivelse av alle køer.",
            "Bruk overdrivelsen som bevis på målt gjennomsnittstid."
          ],
          "explanation": "Satirisk overdrivelse og dokumentert størrelse har forskjellig status."
        },
        {
          "id": "avistegning-3-11",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "En tegner bruker et velkjent symbol, men tilfører en ny situasjon som endrer betydningen. Hva bør originalitetsvurderingen undersøke?",
          "correct": "Om den nye sammenstillingen faktisk utvikler ideen.",
          "distractors": [
            "Om symbolet aldri er brukt før i verdenshistorien.",
            "Om filen har et nytt navn.",
            "Om tegningen har flest detaljer."
          ],
          "explanation": "Originalitet kan ligge i et selvstendig meningsbærende grep."
        },
        {
          "id": "avistegning-3-12",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En figur legger en kølapp i en ramme på veggen. Hva kan underteksten uttrykke?",
          "correct": "At ventingen er blitt en langvarig del av situasjonen, hvis konteksten støtter det.",
          "distractors": [
            "En eksakt dokumentert ventetid uten tall.",
            "At figuren alltid er en navngitt person.",
            "At ingen andre tolkninger er mulige."
          ],
          "explanation": "Undertekst lar betrakteren trekke en begrunnet slutning."
        },
        {
          "id": "avistegning-3-13",
          "kind": "anvendelse",
          "chapter": 17,
          "prompt": "Første skisse viser bare en pengesekk ved et hus. Hva kan idélaboratoriet prøve?",
          "correct": "En konkret handling som viser sammenhengen mellom salgsprosessen og huset.",
          "distractors": [
            "En større pengesekk uten ny sammenheng.",
            "En ny farge på pengesekken alene.",
            "En lengre tittel som forklarer alt."
          ],
          "explanation": "Et selvstendig billedgrep går utover generiske symboler."
        },
        {
          "id": "avistegning-3-14",
          "kind": "anvendelse",
          "chapter": 18,
          "prompt": "Et bilde er vakkert, men motivet kan ikke knyttes til artikkelens poeng. Hva bør kritikken prioritere?",
          "correct": "Sammenhengen mellom tese, hovedhandling og komposisjon.",
          "distractors": [
            "Oppløsning alene.",
            "Antall farger alene.",
            "Hvor lenge arbeidet tok."
          ],
          "explanation": "Redaksjonell bildekritikk undersøker uttrykkets funksjon."
        },
        {
          "id": "avistegning-3-15",
          "kind": "anvendelse",
          "chapter": 19,
          "prompt": "Et forsidebilde er vurdert i originalformat, men ikke i faktisk mobilutsnitt. Hva kan konkluderes?",
          "correct": "Originalformatet er vurdert; mobilutsnittet gjenstår.",
          "distractors": [
            "Bildet er dermed godkjent på alle skjermstørrelser.",
            "Mobilutsnittet er automatisk bedre enn originalen.",
            "Alle beskjæringer har identisk lesbarhet."
          ],
          "explanation": "Kontrollstatus må avgrenses til det som faktisk er undersøkt."
        },
        {
          "id": "avistegning-3-16",
          "kind": "anvendelse",
          "chapter": 19,
          "prompt": "En nyhetsillustrasjon får lav score for satirisk undertekst. Må den derfor erstattes?",
          "correct": "Nei, vurder kriteriet mot bildets redaksjonelle oppgave.",
          "distractors": [
            "Ja, alle nyhetsbilder skal være satiriske.",
            "Ja, totalscore er alltid en automatisk publiseringsregel.",
            "Nei, fordi nyhetsillustrasjoner ikke trenger noen kvalitetskontroll."
          ],
          "explanation": "En rubrikk må brukes sjangerbevisst, ikke mekanisk."
        },
        {
          "id": "avistegning-3-17",
          "kind": "anvendelse",
          "chapter": 18,
          "prompt": "En bildeanalyse er gjort av én redaktør. Hva betyr en høy poengsum?",
          "correct": "En begrunnet faglig vurdering, ikke dokumentert enighet blant alle lesere.",
          "distractors": [
            "En representativ leserundersøkelse.",
            "En garanti for at alle tolkninger er riktige.",
            "En ekstern akkreditering av tegningen."
          ],
          "explanation": "Faglig skjønn og målte leserdata har ulik status."
        },
        {
          "id": "avistegning-3-18",
          "kind": "anvendelse",
          "chapter": 17,
          "prompt": "En tegning er avhengig av mange etiketter. Hva er en konkret revisjonsoppgave?",
          "correct": "Prøv å gi objektene en handling som viser forholdet mellom dem.",
          "distractors": [
            "Legg på en ny etikett for hvert objekt.",
            "Fjern all motstand mellom objektene.",
            "Erstatt hele bildet med en overskrift uten ny idé."
          ],
          "explanation": "Idéarbeid søker et motiv som selv formidler mening."
        },
        {
          "id": "avistegning-3-19",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "To forslag er visuelt forskjellige, men begge gjentar samme klisjé. Hva bør neste idéfase gjøre?",
          "correct": "Undersøke sakens konkrete mekanisme og utvikle en ny billedsituasjon.",
          "distractors": [
            "Bytte farge på begge forslagene.",
            "Velge det med flest linjer.",
            "Kopiere et tredje kjent motiv uten egen bearbeiding."
          ],
          "explanation": "Originalitet krever mer enn kosmetisk variasjon."
        },
        {
          "id": "avistegning-3-20",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En underfundig tegning blir forklart fullstendig i bildeteksten. Hva bør prøves?",
          "correct": "Fjern forklaringen som allerede bæres av bildet, men behold nødvendig faktamerking.",
          "distractors": [
            "Fjern også all nødvendig illustrasjonsmerking.",
            "Legg til en lengre forklaring av alle symboler.",
            "Gjør alle elementer helt tvetydige."
          ],
          "explanation": "Visuell selvstendighet og redaksjonell redelighet må begge bevares."
        },
        {
          "id": "case-avistegning-15-1",
          "kind": "anvendelse",
          "chapter": 15,
          "prompt": "Et nytt køsystem beholder den gamle flaskehalsen. Hvilken idé er mer presis enn den generelle klisjeen «byråkratisk skilpadde»?",
          "correct": "To brede innkanaler møter den samme smale åpningen, også etter at den ene er gjort digital.",
          "distractors": [
            "En større skilpadde med en moderne skjerm på ryggen.",
            "Et stort ur uten visuell forbindelse til køsystemet.",
            "En figur med oppgitt ansikt ved siden av ordet modernisering."
          ],
          "explanation": "Innsnevringen visualiserer mekanismen bak tesen. De øvrige uttrykker generell treghet eller misnøye uten samme konkrete forbindelse."
        },
        {
          "id": "case-avistegning-16-1",
          "kind": "anvendelse",
          "chapter": 16,
          "prompt": "En tegning viser en ryddig digital innboks, med et lite papirspor under skranken tilbake til skriveren. Hva gjør detaljen underfundig?",
          "correct": "Den endrer førsteinntrykket av forenkling når betrakteren oppdager den fortsatte papirprosessen.",
          "distractors": [
            "Den fungerer som et separat symbol som kan bety hva betrakteren ønsker.",
            "Den gjør motivet mer realistisk ved å tilføre flere detaljer.",
            "Den lar tittelen forklare at systemet har to prosesser."
          ],
          "explanation": "Undertekst oppstår gjennom forholdet mellom den første lesningen og en senere oppdagelse, ikke bare gjennom detaljmengde."
        },
        {
          "id": "case-avistegning-17-1",
          "kind": "anvendelse",
          "chapter": 17,
          "prompt": "Fem motivideer prøves for en sak om et møte uten beslutning. Én viser sovende deltakere. Hvilket utvalgskriterium bør veie tyngst?",
          "correct": "Velg en original og lesbar relasjon som viser manglende beslutning uten å konstruere deltakernes oppførsel.",
          "distractors": [
            "Velg sovende deltakere fordi gjenkjennelig personkomikk gir tydeligst reaksjon.",
            "Velg det mest detaljerte motivet uavhengig av sakens belegg.",
            "Behold alle ideene som like publiserbare siden de er satiriske."
          ],
          "explanation": "Idélaboratoriet må prøve både estetisk funksjon og hva motivet faktisk påstår. Konstruert individuell opptreden kan endre påstandsinnholdet."
        },
        {
          "id": "case-avistegning-18-1",
          "kind": "anvendelse",
          "chapter": 18,
          "prompt": "En detaljert gateillustrasjon er estetisk vellykket, men en liten person ved en stengt dør skulle bære kommentaren om tilgang. Hvilken revisjon er mest målrettet?",
          "correct": "Gjør relasjonen mellom person og dør tydeligere og demp konkurrerende bakgrunn, deretter prøv forståelsen uten tittel.",
          "distractors": [
            "Øk detaljnivået i gaten for å gi mer kontekst.",
            "Fjern personen og behold arkitekturen som hovedmotiv.",
            "Behold bildet og gi døren en lang forklarende etikett."
          ],
          "explanation": "Tesen ligger i adgangshindringen. Kompositorisk prioritering av relasjonen tjener den bedre enn generell finish eller full tekstforklaring."
        },
        {
          "id": "case-avistegning-19-1",
          "kind": "anvendelse",
          "chapter": 19,
          "prompt": "Fem forsidebilder har ulike feil: svak kontrast, feil bildestatus, ubekreftet påstand, dekorativt motiv og feil avdeling. Hva er en faglig redigeringsplan?",
          "correct": "Gjennomgå hvert bilde mot den konkrete feilen og velg en særskilt revisjon, inkludert identitets- og kildekontroll.",
          "distractors": [
            "Gi alle fem samme nye stil og behold motivene uendret.",
            "Bytt alle til nøytrale generiske illustrasjoner uten å undersøke sakstilknytning.",
            "Behold bildene med best estetisk kvalitet og kontroller bare de andre."
          ],
          "explanation": "Ulike feil krever ulike tiltak. Estetisk forbedring alene løser ikke dokumentasjonsstatus eller feil objektidentitet."
        }
      ],
      "attemptSize": 5,
      "minApplied": 3
    }
  ]
};
