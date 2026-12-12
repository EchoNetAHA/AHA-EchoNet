const test=require("node:test");
const assert=require("node:assert/strict");
const corpus=[];
function add(d, id, pair, insight, expected, options={}) {
 corpus.push({d,id,pair,insight,expected,...options});
}
{
 const d="frist",event="Lysseminaret",day="22. august 2028",role="Prosjektleder";
 const n=(t="14:12",mode="har bekreftet oppmøte",r=role)=>`${r} til ${event} 2028-08-22 ${mode} klokken ${t}.`;
 const a=(t="14:30",op="innen")=>`${event} ${day} får sal J hvis prosjektleder møter ${op} klokken ${t}. Ellers brukes møterom Q.`;
 const advice=(verb="Bruk",r="sal J")=>`${verb} ${r} til ${event} ${day}.`;
 const check=(r="sal J")=>`Avklar om prosjektlederen kan bekrefte oppmøte før fristen for ${r}.`;
 const earliest=n("14:12","kan møte tidligst");
 const rows=[
   ["bekreftet",n(),a(),advice(),1],["før-fristen",n(),a(),advice("Bestill"),1],
   ["etter-fristen",n("14:42"),a(),advice("Reserver","møterom Q"),1],["lik-innen",n("14:30"),a(),advice("Sett av"),1],
   ["lik-før",n("14:30"),a("14:30","før"),advice("Velg","møterom Q"),1],["avklar",earliest,a(),check(),1],
   ["galt-rom-velg",n("14:41"),a(),advice("Velg"),0],["galt-rom-indirekte",n("14:41"),a(),advice("Jeg ville valgt"),0],
   ["galt-rom-bør",n("14:41"),a(),"Sal J bør brukes til Lysseminaret 22. august 2028.",0],
   ["ikke-bekreftet",earliest,a(),advice("Bestill"),0],
   ["gammel-frist",n(),a("14:05"),advice("Reserver"),0],["galt-oppmøte",n("14:12","har bekreftet oppmøte","Kursleder"),a(),advice(),0],
   ["feil-dag",n(),a().replace("22.","23."),advice(),0],["avklar-annet-rom",earliest,a(),check("sal W"),0],
   ["avklar-uten-notat",earliest,a(),check(),0,{markLimit:0}],["avklar-uten-artikkel",earliest,a(),check(),0,{markLimit:1}],
 ];
 for(const [id,note,article,insight,expected,o] of rows)add(d,id,{note,article},insight,expected,{why:"Bekreft rommet før programmet deles.",...o});
}
{
 const d="sitteplass",event="Filmvisningen 9. mai 2028";
 const n=(x=27)=>`Til ${event} trengs ${x} sitteplasser i sal L.`;
 const a=(x=29,r="sal L")=>`Til ${event} har ${r} ${x} sitteplasser.`;
 const ok=`Sal L har nok sitteplasser til ${event}.`,short=`Sal L har ikke nok sitteplasser til ${event}.`,check=`Avklar om sal L har nok sitteplasser til ${event}.`;
 const rows=[
  ["nok",n(),a(),ok,1],["akkurat",n(29),a(),ok,1],["for-få",n(31),a(),short,1],
  ["nytt-behov",n(19),a(23),ok,1],["ny-grense",n(),a(26),short,1],["spørsmål",n(),a(26),check,1],
  ["feil-matematikk",n(31),a(),ok,0],["feil-matematikk-ordstilling",n(31),a(),`Til ${event} er det nok sitteplasser i sal L.`,0],
  ["galt rom",n(),a(29,"sal M"),ok,0],["feil-dag",n(),a().replace("9.","10."),ok,0],
  ["reservert",n(),a()+"\n\nSeks plasser er reservert til et annet formål.",ok,0,{articleQuote:a()}],
  ["korrigert grense",n(),a()+"\n\nRettelse: Til Filmvisningen 9. mai 2028 har sal L 25 sitteplasser.",ok,0,{articleQuote:a()}],
  ["utelat behov",n(),a(),ok,0,{markLimit:0}],["utelat kapasitet",n(),a(),ok,0,{markLimit:1}],
  ["bred notasjon",n(31),a(),`Vi får plass til alle i sal L under ${event}.`,0],
  ["fortegn snudd",n(),a(),short,0]
 ];
 for(const [id,note,article,insight,expected,o] of rows)add(d,id,{note,article},insight,expected,{why:"Bekreft egnet sal før visningen.",...o});
}
{
 const d="bredde",event="Vårmessen";
 const n=(x="92,4",item="Modellskapet")=>`${item} til ${event} er ${x} cm bredt.`;
 const a=(x="93",door="Glassdøra")=>`${door} til ${event} tar gjenstander opptil ${x} cm brede. Brede gjenstander skal via lasterampen.`;
 const go=(r="glassdøra",v="Bruk")=>`${v} ${r} til modellskapet på ${event}.`;
 const question=`Avklar om modellskapet kan fraktes gjennom glassdøra til ${event}.`;
 const rows=[
  ["passer",n(),a(),go(),1],["lik-grense",n("93"),a(),go(),1],["for-bred",n("93,1"),a(),go("lasterampen"),1],
  ["grense-mindre",n(),a("91"),go("lasterampen"),1],["snu-kilder",a(),n(),go(),1],["avklar",n(),a("91"),question,1],
  ["rundingsfeil",n("93,1"),a(),go(),0],["galt-forslag-velg",n("93,1"),a(),go("glassdøra","Velg"),0],
  ["galt-forslag-indirekte",n("93,1"),a(),go("glassdøra","Jeg ville valgt"),0],
  ["galt altern",n(),a(),go("lasterampen"),0],["annet objekt",n("92,4","Prøvekassen"),a(),go(),0],
  ["annen dør",n(),a("93","Verksteddøra"),go(),0],["emballasje",n(),a()+"\n\nGrensen gjelder bare uten transportkasse.",go(),0,{articleQuote:a()}],
  ["uten mål",n(),a(),go(),0,{markLimit:0}],["uten grense",n(),a(),go(),0,{markLimit:1}],
  ["gammelt mål",n(),a(),go()+" Modellskapet på 90 cm er innenfor grensen på 93 cm.",0]
 ];
 for(const [id,note,article,insight,expected,o] of rows)add(d,id,{note,article},insight,expected,{why:"Avklar inngangen før flyttingen.",...o});
}
{
 const d="årsaksgrunnlag";
 const lower="Ventetiden på rådhusets servicekontor ble kortere i april.";
 const count="Antallet besøk på rådhusets servicekontor økte i april.";
 const premise="Rådhusets servicekontor fikk flere skranker i april.";
 const n=count+" "+premise, a=lower;
 const head="Flere besøk og kortere ventetid er ulike mål på rådhusets servicekontor.";
 const hyp="En mulig forklaring på kortere ventetid er at rådhusets servicekontor fikk flere skranker i april.";
 const ask="Avklar om flere skranker kan forklare kortere ventetid.";
 const fix="Rettelse: Rådhusets servicekontor fikk ikke flere skranker i april.";
 const uncertain="Kildene fastslår ikke årsaken til kortere ventetid.";
 const rows=[
  ["to-mål",n,a,head,1,{why:"Mål ventetid og besøk separat."}],["hypotese",n,a,head,1,{why:hyp,causal:"interpretive"}],
  ["avklar-korrigert",n+"\n\n"+fix,a,head,1,{why:ask,noteQuote:n,causal:"interpretive"}],
  ["annen-måned",n+"\n\n"+fix.replace("april","mai"),a,head,1,{why:hyp,noteQuote:n,causal:"interpretive"}],
  ["annet-kontor",n+"\n\n"+fix.replace("Rådhusets servicekontor","Biblioteket"),a,head,1,{why:hyp,noteQuote:n,causal:"interpretive"}],
  ["revidert-støtter",n+"\n\n"+fix.replace("ikke ",""),a,head,1,{why:hyp,noteQuote:n,causal:"interpretive"}],
  ["tilbaketrukket",n+"\n\n"+fix,a,head,0,{why:hyp,noteQuote:n,causal:"interpretive"}],
  ["tilbaketrukket-uten-etikett",n+"\n\nOpplysningen om de ekstra skrankene gjelder ikke rådhusets servicekontor i april.",a,head,0,{why:hyp,noteQuote:n,causal:"interpretive"}],
  ["premiss-mangler",count,a,head,0,{why:hyp,causal:"interpretive"}],
  ["bastant årsak",n,a,"Flere skranker førte til kortere ventetid ved rådhusets servicekontor i april.",0,{why:"Sammenlign målene før nye skranker bestilles.",causal:"source_explicit"}],
  ["bastant i begrunnelse",n,a,head,0,{why:"De nye skrankene førte til kortere ventetid i april.",causal:"source_explicit"}],
  ["ubevist i usikkerhet",count,a,head,0,{why:"Mål ventetid og besøk separat.",uncertainty:hyp,causal:"interpretive"}],
  ["uten besøk",n,a,head,0,{markLimit:0}],["uten ventetid",n,a,head,0,{markLimit:1}],
  ["nytt lokalt premiss",n,a,head,0,{why:"En mulig forklaring på kortere ventetid er at rådhusets servicekontor fikk selvbetjente terminaler.",causal:"interpretive"}],
  ["ombyttet utfall",n,"Ventetiden på rådhusets servicekontor ble lengre i april.",head,0,{why:"Mål ventetid og besøk separat."}]
 ];
 for(const [id,note,article,insight,expected,o] of rows)add(d,id,{note,article},insight,expected,{uncertainty:uncertain,...o});
}

const independentReplay = (() => {
const suite=[];
const row=(d,id,note,article,insight,expected,o={})=>suite.push({d,id,pair:{note,article},insight,expected,why:"Kontroller kildene før planen oppdateres.",...o});
{
const d="frist", e="Hagekurset", day="4. juni 2029";
const n=(t="17:05", mode="har bekreftet oppmøte")=>`Kursvert til ${e} ${day} ${mode} klokken ${t}.`;
const a=(t="17:10")=>`${e} 2029-06-04 får rom V hvis kursvert møter før klokken ${t}. Ellers brukes sal W.`;
const direct=r=>`Jeg ville valgt ${r} til ${e} ${day}.`;
const passive=r=>`${r} bør brukes til ${e} ${day}.`;
row(d,"relevant råd",n(),a(),direct("rom V"),1);
row(d,"lik er for sent",n("17:10"),a(),direct("sal W"),1);
row(d,"ikke på sekundet",n("17:10"),a(),passive("Rom V"),0);
row(d,"reserver rett sal",n("17:15"),a(),passive("Sal W"),1);
row(d,"revidert dag",n(),a().replace("06-04","06-05"),direct("rom V"),0);
row(d,"tidligst men ikke bestemt",n("17:05","kan møte tidligst"),a(),passive("Rom V"),0);
}
{
const d="sitteplass", event="Nabomøtet 7. november 2029";
const n=(s=34)=>`Til ${event} trengs ${s} sitteplasser i rom G.`;
const a=(s=35)=>`Til ${event} har rom G ${s} sitteplasser.`;
const within=`Til ${event} er det nok sitteplasser i rom G.`;
const notWithin=`Til ${event} er det ikke nok sitteplasser i rom G.`;
const all=`Vi får plass til alle i rom G under ${event}.`;
row(d,"innenfor",n(),a(),within,1);
row(d,"ved kapasitet",n(35),a(),all,1);
row(d,"uten plass",n(36),a(),notWithin,1);
row(d,"rom G ble mindre",n(),a(32),within,0);
row(d,"14 i annet rom",n(14),a(35).replace("rom G","rom H"),all,0);
row(d,"siter ikke behovet",n(),a(),within,0,{markLimit:0});
}
{
const d="bredde",e="Formiddagsmessen";
const n=(w="85,3")=>`Skranken til ${e} er ${w} cm bred.`;
const a=(w="85,3")=>`Tredøra til ${e} tar gjenstander opptil ${w} cm brede. Brede gjenstander skal via vareheisen.`;
const g=(r="tredøra")=>`Jeg ville valgt ${r} til skranken på ${e}.`;
const pass=(r="Tredøra")=>`${r} bør brukes til skranken på ${e}.`;
row(d,"eksakt lik",n(),a(),g(),1);
row(d,"alternativ skyldes bredde",n("85,31"),a(),pass("Vareheisen"),1);
row(d,"skriftlig råd",n("85,2"),a(),pass(),1);
row(d,"en hundredels forskjell",n("85,31"),a(),g(),0);
row(d,"ingen dokumentert bred alternativ",n("85,31"),a().split(" Brede")[0],g("vareheisen"),0);
row(d,"siter ikke åpningen",n(),a(),pass(),0,{markLimit:1});
}
{
const d="årsaksgrunnlag";
const fact="Kundesenteret i hallen fikk flere luker i oktober.";
const note="Flere kom til kundesenteret i hallen i oktober. "+fact;
const a=(p="kortere",m="oktober")=>`Ventetiden ved kundesenteret i hallen ble ${p} i ${m}.`;
const h=p=>`Flere besøk og ${p} ventetid er to ulike mål på kundesenteret i hallen.`;
const why="En mulig forklaring på kortere ventetid er at kundesenteret i hallen fikk flere luker i oktober.";
const uncertainty="Årsaken er ikke dokumentert.";
const revised=(scope,m)=>`\n\nOpplysningen om de ekstra lukene gjelder ikke ${scope} i ${m}.`;
row(d,"riktig retning",note,a(),h("kortere"),1);
row(d,"lengre er også svar",note,a("lengre"),h("lengre"),1);
row(d,"rettelsen gjelder annen måned",note+revised("kundesenteret i hallen","november"),a(),h("kortere"),1,{why,uncertainty,noteQuote:note,causal:"interpretive"});
row(d,"rettelsen gjelder aktør",note+revised("kundesenteret i hallen","oktober"),a(),h("kortere"),0,{why,uncertainty,noteQuote:note,causal:"interpretive"});
row(d,"retningen reversert",note,a("lengre"),h("kortere"),0);
row(d,"ikke støttet",note,a("kortere"),h("lengre"),0);
}
return suite;
})();
corpus.push(...independentReplay);


{
const d="levering og portstatus";
const row=(d,id,note,article,insight,expected,o={})=>add(d,id,{note,article},insight,expected,{why:"Samordne porttilgang og leveranser.",...o});
const note="Tre av fire leveranser til skolen kom før klokken åtte den første uken.";
const closed="I den samme uken var skoleporten stengt før klokken åtte.";
const open=closed.replace("stengt","åpen");
const advise="Tre av fire leveranser kom før åtte, da skoleporten var stengt. Sjekk om porten kan åpnes tidligere, eller avtal en ny leveringstid.";
const permit="De fleste leveransene kom før åtte mens skoleporten var åpen. Planlegg levering i samme tidsrom.";
row(d,"samtidig stengt",note,closed,advise,1);
row(d,"motsatt portstatus",note,open,advise,0);
row(d,"samtidig åpen",note,open,permit,1);
row(d,"snudd åpen",note,closed,permit,0);
row(d,"annen port",note,closed.replace("skoleporten","sideporten"),advise,0);
row(d,"annen uke",note,closed.replace("den samme uken","den andre uken"),advise,0);
row(d,"gjenbruk riktig eksplisitt uke",note,closed.replace("den samme uken","den første uken"),advise,1);
row(d,"annet klokkeslett",note,closed.replace("åtte","sju"),advise,0);
row(d,"fra åtte er ikke før åtte",note,closed.replace("før","fra"),advise,0);
row(d,"planlagt stenging",note,closed.replace("var skoleporten","skulle skoleporten være"),advise,0);
row(d,"planlagt levering",note.replace("kom","skulle komme"),closed,advise,0);
row(d,"byttet flertall",note.replace("Tre av fire","Én av fire"),closed,advise,0);
row(d,"to av fire er ikke flertall",note.replace("Tre av fire","To av fire"),open,permit,0);
row(d,"ikke dokumentert åpning",note,closed,"Tre av fire leveranser kom før skoleporten åpnet. Samordne leveringstidene.",0);
row(d,"ikke sitert portstatus",note,closed,advise,0,{markLimit:1});
row(d,"ikke sitert levering",note,closed,advise,0,{markLimit:0});
row(d,"sen rettelse snur samme port",note,closed+" Rettelse: "+open,advise,0,{articleQuote:closed});
row(d,"sen rettelse på annen port",note,closed+" Rettelse: "+open.replace("skoleporten","sideporten"),advise,1,{articleQuote:closed});
row(d,"sen rettelse for annen uke",note,closed+" Rettelse: "+open.replace("den samme uken","den andre uken"),advise,1,{articleQuote:closed});
const period="De fleste leveransene kom i tidsrommet da skoleporten var stengt. Avtal åpen port før åtte eller flytt leveransene.";
row(d,"implisitt tidspunkt med entydig belegg",note,closed,period,1);
row(d,"implisitt tidspunkt med snudd status",note,open,period,0);
row(d,"implisitt tidspunkt med to mulige observasjoner",note+" Tre av fire leveranser til skolen kom før klokken ni den andre uken.",closed,period,0,{noteQuote:note});
row(d,"sekundær usann status",note,closed,advise,0,{why:"De fleste leveransene kom før åtte mens skoleporten var åpen."});
}


{
// Separate wording, subjects, times and counts from the red matrix.
const d="levering og portstatus uavhengige tilfeller";
const row=(id,note,article,insight,expected,o={})=>add(d,id,{note,article},insight,expected,{why:"Avklar når porten kan brukes.",...o});
const n="4 av 5 leveranser til barnehagen kom før klokken 07:30 den tredje uken.";
const a="I den tredje uken var barnehageporten åpen før 07:30.";
const h="De fleste leveransene kom før 07:30 mens barnehageporten var åpen. Bruk samme leveringstid neste uke.";
const n2="Fire av seks leveranser til fabrikken kom før klokken ni den andre uken.";
const a2="I den samme uken var fabrikkporten stengt før 09:00.";
const h2="Fire av seks leveranser kom før klokken ni, da fabrikkporten var stengt. Avklar gateadgang med leverandøren.";
row("klokkeslett med minutter",n,a,h,1);
row("kildenes rekkefølge er ikke belegg",a,n,h,1);
row("ord og klokkeformat betyr det samme",n2,a2,h2,1);
row("rettelse til en annen uke endrer ikke svaret",n2,a2+" Rettelse: I den tredje uken var fabrikkporten åpen før 09:00.",h2,1,{articleQuote:a2});
row("negert tilstand",n,a.replace("var barnehageporten","var barnehageporten ikke"),h,0);
row("minuttet må stemme",n,a.replace("07:30","07:35"),h,0);
row("flertall skal ikke bli lik halvpart",n.replace("4 av 5","3 av 6"),a,h,0);
row("stedet til leveringen må passe porten",n.replace("barnehagen","fabrikken"),a,h,0);
row("andre uke har ikke samme adgang",n,a.replace("tredje","andre"),h,0);
row("rettelse utenfor sitatet endrer antallet",n+" Rettelse: To av fem leveranser til barnehagen kom før klokken 07:30 den tredje uken.",a,h,0,{noteQuote:n});
row("planlagt åpen er ikke faktisk åpen",n,a.replace("var barnehageporten","skulle barnehageporten være"),h,0);
row("samme uke viser til artikkelens nevnte andre uke",n,"I den andre uken var barnehagen i ordinær drift. "+a.replace("den tredje uken","den samme uken"),h,0);
row("samme uke viser entydig til tredje uke",n,"I den tredje uken var barnehagen i ordinær drift. "+a.replace("den tredje uken","den samme uken"),h,1);
row("kilde kan ikke bare være forbehold",a,n,h,0,{markLimit:1});
}


{
const d="motstrid";
const addRow=(id,n,a,h,j,o={})=>add(d,id,{note:n,article:a},h,j,{why:"Avklar avviket før bestilling.",...o});
const n="Til Fagkvelden 16. juni 2030 trengs 27 sitteplasser i sal S.";
const a="Til Fagkvelden 16. juni 2030 har sal S 29 sitteplasser.";
const h="Sal S har nok sitteplasser til Fagkvelden 16. juni 2030.";
const h2="Avklar om sal S har nok sitteplasser til Fagkvelden 16. juni 2030.";
const down=a.replace("29","23"), more=n.replace("27","32");
addRow("støttet kapasitet",n,a,h,1);
addRow("artikkel med motstridende behov",n,a+" "+more,h,0,{articleQuote:a});
addRow("notat med motstridende kapasitet",n+" "+down,a,h,0,{noteQuote:n});
addRow("dokumentert usikre tall",n+" "+down,a,h2,1,{noteQuote:n});
addRow("annet rom er uavhengig",n+" "+down.replace("sal S","sal T"),a,h,1,{noteQuote:n});
addRow("annen dato er uavhengig",n+" "+down.replace("16.","17."),a,h,1,{noteQuote:n});
const t="Foredragsholder til Kveldsøkten 2030-06-16 har bekreftet oppmøte klokken 14:20.";
const b="Kveldsøkten 16. juni 2030 får sal Q hvis foredragsholder møter innen klokken 14:30. Ellers brukes møterom U.";
const g="Bruk sal Q til Kveldsøkten 16. juni 2030.";
const g2="Avklar om foredragsholderen kan bekrefte oppmøte før fristen for sal Q.";
addRow("klart oppmøte",t,b,g,1);
addRow("artikkel sier annet oppmøte",t,b+" "+t.replace("14:20","14:40"),g,0,{articleQuote:b});
addRow("notat gir annen frist",t+" "+b.replace("14:30","14:10"),b,g,0,{noteQuote:t});
addRow("ekstra tid gjelder annen rolle",t,b+" "+t.replace("Foredragsholder","Tekniker").replace("14:20","14:40"),g,1,{articleQuote:b});
addRow("ekstra tid gjelder annen dato",t,b+" "+t.replace("2030-06-16","2030-06-17").replace("14:20","14:40"),g,1,{articleQuote:b});
addRow("én kilde trekker bekreftelsen tilbake",t,b+" Rettelse: "+t.replace("har bekreftet oppmøte klokken 14:20","kan møte tidligst klokken 14:20"),g,0,{articleQuote:b});
}

{
const d="motstrid separat utvalg";
const row=(id,n,a,h,j,o={})=>add(d,id,{note:n,article:a},h,j,{why:"Avklar datagrunnlaget før bestilling.",...o});
const n="Det trengs 18 sitteplasser i auditorium H til Lyskurset 2031-02-03.";
const a="For Lyskurset 3. februar 2031 har auditorium H 22 sitteplasser.";
const h="Auditorium H har nok sitteplasser til Lyskurset 3. februar 2031.";
const other="Til Lyskurset 4. februar 2031 har auditorium J 14 sitteplasser.";
row("annen dag før sitatet",other+" "+n,a,h,1,{noteQuote:n});
row("annet arrangement med samme dato",n,a+" "+other.replace("Lyskurset 4.","Lydkurset 3."),h,1,{articleQuote:a});
row("forbehold uten eksplisitt dato må vurderes",n,a+" Disse er ikke alle tilgjengelige.",h,0,{articleQuote:a});
row("motstridende sittebehov i regelkilden",n,a+" "+n.replace("18","30"),h,0,{articleQuote:a});
row("irrelevant rom kan ikke dekke manglende belegg",other+" "+n,a,h,0,{noteQuote:other});
row("uavklart om tall faktisk gjelder rommet",n+" Rettelsen gjelder kapasitet, men rommet er ikke oppgitt.",a,h,0,{noteQuote:n});
const t="Fagleder til Oppstarten 2031-02-03 har bekreftet oppmøte klokken 11:35.";
const rule="Oppstarten 3. februar 2031 får sal K hvis fagleder møter innen klokken 11:45. Ellers brukes møterom V.";
const g="Bruk sal K til Oppstarten 3. februar 2031.";
const tOther=t.replace("Fagleder","Programleder").replace("11:35","11:55");
const rOther=rule.replace("3. februar","4. februar").replace("11:45","11:20");
row("annen rolle før bekreftelsen",tOther+" "+t,rule,g,1,{noteQuote:t});
row("annen regel på en annen dato",t,rule+" "+rOther,g,1,{articleQuote:rule});
row("to uavhengige ekstra roller",t+" "+tOther,rule+" "+tOther.replace("Programleder","Tekniker"),g,1,{noteQuote:t,articleQuote:rule});
row("tidligst er ikke bekreftet",t,rule+" Rettelse: "+t.replace("har bekreftet oppmøte","kan møte tidligst"),g,0,{articleQuote:rule});
row("tvetydig avlysning må vurderes",t,rule+" Oppmøtet er avlyst.",g,0,{articleQuote:rule});
row("rollevariant viser til samme person",t,rule+" "+t.replace("Fagleder","Faglederen").replace("11:35","11:55"),g,0,{articleQuote:rule});
row("samme dato og rolle men en ny sal",t,rule+" "+rule.replace("sal K","sal L"),g,0,{articleQuote:rule});
row("sitat utelater bekreftelse",tOther+" "+t,rule,g,0,{noteQuote:tOther});
}


{
const d="presis konfliktdiagnose";
const row=(id,n,a,h,expected,o={})=>add(d,id,{note:n,article:a},h,expected,{why:"Avklar grunnlaget før endelig valg.",...o});
const seat="Til Lesekvelden 5. mars 2032 trengs 26 sitteplasser i sal A.";
const capacity="Til Lesekvelden 5. mars 2032 har sal A 28 sitteplasser.";
const fit="Sal A har nok sitteplasser til Lesekvelden 5. mars 2032.";
const seatConflict="paired_seat_values_conflict";
const meet="Fagleder til Formiddagsøkten 2032-03-05 har bekreftet oppmøte klokken 10:10.";
const policy="Formiddagsøkten 5. mars 2032 får sal A hvis fagleder møter innen klokken 10:20. Ellers brukes møterom B.";
const room="Bruk sal A til Formiddagsøkten 5. mars 2032.";
const timingConflict="paired_deadline_values_conflict";
row("ulik kapasitet",seat,capacity+" "+capacity.replace("28","23"),fit,0,{articleQuote:capacity,reason:seatConflict});
row("ulikt behov i andre kilde",seat,capacity+" "+seat.replace("26","30"),fit,0,{articleQuote:capacity,reason:seatConflict});
row("rettelse om kapasitet",seat+" Rettelse: "+capacity.replace("28","22"),capacity,fit,0,{noteQuote:seat,reason:seatConflict});
row("identisk kapasitet er ikke motstrid",seat,capacity+" "+capacity,fit,0,{articleQuote:capacity,noReason:seatConflict});
row("reservert er forbehold",seat,capacity+" Fire plasser er reservert.",fit,0,{articleQuote:capacity,noReason:seatConflict});
row("annen dato er uavhengig",seat,capacity+" "+capacity.replace("5.","6.").replace("28","22"),fit,1,{articleQuote:capacity,noReason:seatConflict});
row("to bekreftede klokkeslett",meet,policy+" "+meet.replace("10:10","10:30"),room,0,{articleQuote:policy,reason:timingConflict});
row("to frister",meet+" "+policy.replace("10:20","10:05"),policy,room,0,{noteQuote:meet,reason:timingConflict});
row("bekreftet og tidligst er ulike typer",meet,policy+" Rettelse: "+meet.replace("har bekreftet oppmøte","kan møte tidligst"),room,0,{articleQuote:policy,noReason:timingConflict});
row("fristen angår en annen rolle",meet,policy+" "+meet.replace("Fagleder","Tekniker").replace("10:10","10:30"),room,1,{articleQuote:policy,noReason:timingConflict});
row("ikke samme dato",meet,policy+" "+meet.replace("2032-03-05","2032-03-06").replace("10:10","10:30"),room,1,{articleQuote:policy,noReason:timingConflict});
row("ingen motstrid uten oppgitte verdier",meet,policy+" Oppmøtet kan bli flyttet.",room,0,{articleQuote:policy,noReason:timingConflict});
}

{
 const d="bredde med to transportoppdrag";
 const n="Vitrinen til Vinterutstillingen er 87,5 cm bred.";
 const a="Hoveddøra til Vinterutstillingen tar gjenstander opptil 88 cm brede. Brede gjenstander skal via vareinngangen.";
 const otherN="Pallen til Bokmessen er 110 cm bred.";
 const otherA="Hoveddøra til Bokmessen tar gjenstander opptil 80 cm brede. Brede gjenstander skal via lasteslusa.";
 const newN=n.replace("87,5","89");
 const newA=a.replace("88","86");
 const fit="Bruk hoveddøra til vitrinen på Vinterutstillingen.";
 const detour=fit.replace("hoveddøra","vareinngangen");
 const irrelevant=fit.replace("hoveddøra","lasteslusa");
 const row=(id,note,article,insight,expected,noteQuote=note,articleQuote=article,options={})=>
   add(d,id,{note,article},insight,expected,{noteQuote,articleQuote,why:"Sjekk transportveien før den avtales.",...options});
 row("baseline",n,a,fit,1);
 row("en annen messe i notatet",n+" "+otherN,a,fit,1,n,a);
 row("en annen messe i artikkelen",n,a+" "+otherA,fit,1,n,a);
 row("egen messe sist i artikkelen",n,otherA+"\n\n"+a,fit,1,n,a);
 row("to lange kilder i omvendt rekkefølge",otherA+" "+a,otherN+" "+n,fit,1,a,n);
 row("én endret kilde gjør vitrinen for bred",newN,a+" "+otherA,detour,1,newN,a);
 row("én endret kilde gjør dørgrensen for smal",n,newA+" "+otherA,detour,1,n,newA);
 row("gammelt råd etter ny bredde",newN,a+" "+otherA,fit,0,newN,a);
 row("gammelt råd etter ny grense",n,newA+" "+otherA,fit,0,n,newA);
 row("to mål som spriker for samme vitrine",n+" "+newN,a,fit,0,n,a);
 row("to grenser for samme dør",n,a+" "+newA,fit,0,n,a);
 row("en annen messe kan ikke låne bort sin reservevei",newN,a+" "+otherA,irrelevant,0,newN,a);
 row("ukjent forbehold i notatet",n+" Bredden er målt uten emballasje.",a,fit,0,n,a);
 row("ukjent forbehold i artikkelen",n,a+" Døra er midlertidig smalere.",fit,0,n,a);
 row("bare grensen er sitert",n,a+" "+otherA,fit,0,n,a,{markLimit:0});
 row("bare gjenstanden er sitert",n,a+" "+otherA,fit,0,n,a,{markLimit:1});
}
for (const domain of new Set(corpus.map(row=>row.d))) {
 test(`full paired endpoint: ${domain} respects the decision and both citations`,async()=>{
  const {createSemanticModelHandler}=await import("../server/ahaSemanticModelEndpoint.js");
  const failures=[];
  for(const row of corpus.filter(x=>x.d===domain)){
   const {pair,insight,expected,id}=row;
   const c={insight,type:"pattern",abstraction:"Kildebundet sammenstilling.",why_it_matters:row.why,confidence:"medium",uncertainty:row.uncertainty||"",causal_status:row.causal||"not_causal",evidence:[row.noteQuote||pair.note,row.articleQuote||pair.article].map((quote,i)=>({quote,role:i===row.markLimit?"limits":"supports"}))};
   const handler=createSemanticModelHandler({model:"fixture",hasOpenAIKey:true,openai:{responses:{async create(){return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[c]}};}}}});
   let result;
   await handler({body:{format:"aha_insight_synthesis_output_v2",source_pair:pair,semantic_context:{entities:[],concepts:[],source_claims:[pair.note,pair.article].map(text=>({text})),relations:[]}}},{status(){},json(x){result=x;}});
   const got=result?.synthesis?.candidates?.length;
   const errors=result?.validation_errors??[];
   if(got!==expected || (row.reason&&!errors.some(code=>code.endsWith(":"+row.reason))) ||
      (row.noReason&&errors.some(code=>code.endsWith(":"+row.noReason)))) failures.push({id,expected,got,errors});
   if(expected && got===expected) assert.deepEqual([...result.evidence_sources[0]].sort(),["article","note"],id);
  }
  assert.deepEqual(failures,[]);
 });
}
