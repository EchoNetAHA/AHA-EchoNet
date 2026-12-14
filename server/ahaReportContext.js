// Classify the event described by an entire sentence. A document being
// distributed says nothing about how the underlying observations were sampled.
// Require an unqualified publication event, including any time and channel.
const document = "(?:rapporten|notatet|vedlegget|referatet|presentasjonen|sakslisten|dokumentet|tabellen|oversikten)";
const event = "(?:publisert|lagt ut|sendt ut|distribuert|delt|offentliggjort|gjort tilgjengelig)";
const actor = "(?:kommunen|sekretariatet|administrasjonen|redaksjonen|møtelederen)";
const action = "(?:publiserte|la ut|sendte ut|distribuerte|delte|offentliggjorde)";
const channel = "(?:på (?:nett|nettsiden|kommunens nettsider|intranettet|papir)|som (?:pdf|vedlegg)|digitalt|via e-post|i (?:papirformat|digitalt format|møteportalen))";
const time = "(?:før møtet|etter møtet|samme dag|dagen etter|uken etter|på (?:mandag|tirsdag|onsdag|torsdag|fredag)|i (?:forkant|etterkant) av møtet)";
const passive = document+" ble "+event;
const active = actor+" "+action+" "+document;
const normal = "(?:"+passive+"|"+active+")(?: "+channel+")?(?: "+time+")?";
const inverted = time+" (?:ble "+document+" "+event+"|"+action+" "+actor+" "+document+")(?: "+channel+")?";
const distribution = new RegExp("^(?:"+normal+"|"+inverted+")$","u");

export function isReportContext(sentence) {
  return distribution.test(sentence.toLowerCase().replace(/\.$/u,""));
}
