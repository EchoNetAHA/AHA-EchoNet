const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {createHash} = require('node:crypto');
const {runInNewContext} = require('node:vm');

const code = readFileSync(new URL('../js/ahaKildeverkstedRoomPreview.js', `file://${__filename}`), 'utf8');
// Exercise the exact room evaluator shipped in the local browser prototype.
const anchor = 'const roles=["note","article"];';
assert.ok(code.includes(anchor));
const context = {testDigest:digest};
runInNewContext(code.replace(anchor,
  'globalThis.evaluate = makeRoomCheck(globalThis.testDigest); return;\n' + anchor), context);
const {evaluate} = context;
function digest(s){return createHash('sha256').update(s).digest('hex');}
const note = 'Til Møte 2026-12-08 trengs 18 sitteplasser i sal A.';
const article = 'Til Møte 2026-12-08 har sal A 20 sitteplasser.';
const fewer = 'Sal A har 15 sitteplasser til Møte 8. desember 2026.';
const lessDemand = 'Det trengs sytten sitteplasser i sal A til Møte 8. desember 2026.';
function evaluatePair(noteText=note, articleText=article, noteQuote=note, articleQuote=article){
  return evaluate({note:noteText, article:articleText}, {
    note:{quote:noteQuote,digest:digest(noteText),verdict:'no_effect'},
    article:{quote:articleQuote,digest:digest(articleText),verdict:'no_effect'},
  });
}
for(const [name, n, a] of [
  ['later conflicting capacity',note,`${article}\n\n${fewer}`],
  ['earlier conflicting capacity',note,`${fewer}\n\n${article}`],
  ['written numbers and alternative date spelling',note,`${article}\n\n${fewer.replace('15','femten')}`],
  ['conflicting demand',`${note}\n\n${lessDemand}`,article],
  ['room label case does not hide conflict',note,`${article}\n\n${fewer.replace('Sal A','Sal a')}`],
]) test(name,()=>assert.equal(evaluatePair(n,a).reason,'conflicting_source_numbers'));

for(const [name,n,a,expected] of [
  ['18 out of 20 fits',note,article,true],
  ['18 out of 15 does not fit',note,fewer,false],
  ['same amount phrased differently',note,`${article}\n\n${fewer.replace('15','tjue')}`,true],
  ['a separate room is not a conflict',note,`${article}\n\n${fewer.replace('Sal A','Sal B')}`,true],
  ['a separate date is not a conflict',note,`${article}\n\n${fewer.replace('8. desember','9. desember')}`,true],
  ['a separate event is not a conflict',note,`${article}\n\n${fewer.replace('Møte','Seminar')}`,true],
  ['an unrelated paragraph is not a conflict',note,`${article}\n\nDet serveres kaffe.`,true],
]) test(name,()=>assert.equal(evaluatePair(n,a,note,a===fewer?fewer:article).fits,expected));

for (const [role, cue] of [
  ['article','Rettelse: Sal A har bare 15 plasser.'],
  ['article','Vi gjør klart til møtet. Oppdatert: Kapasiteten er 15.'],
  ['article','KORRIGERING:\nDet riktige tallet er 15.'],
  ['article','Kapasiteten er nedjustert til femten.'],
  ['article','Det er 15, ikke 20, sitteplasser.'],
  ['note','Presisering: 18 sitteplasser gjelder bare ledsagerne.'],
  ['note','Det riktige tallet er 21.'],
]) test(`forsiktig stopp ved tekstsignal i ${role}: ${cue}`, () => {
  const result = role === 'note'
    ? evaluatePair(`${note}\n\n${cue}`, article)
    : evaluatePair(note, `${article}\n\n${cue}`);
  assert.equal(result.reason, 'possible_source_correction');
  assert.equal(result.unresolved[0], role);
  const source = role === 'note' ? note+'\n\n'+cue : article+'\n\n'+cue;
  assert.ok(result.cue && source.includes(result.cue), 'vis et ordrett utdrag fra kilden');
});

for (const ordinary of [
  'Rettelse: Arrangøren heter Kari, ikke Siri.',
  'Oppdatert: Dørene åpner klokken 15.',
  'Presisering: Programmet varer 20 minutter.',
  'Vi åpnet 15, ikke 20, minutter før start.',
  'Rommet omtales i oppdatert program.',
]) test(`uvedkommende rettelse stopper ikke: ${ordinary}`, () =>
  assert.equal(evaluatePair(note, `${article}\n\n${ordinary}`).fits, true));

for (const correction of [
  'Rettelse: 8. desember 2026 har sal A bare 15 plasser.',
  'Rettelse: 8.  desember 2026 har sal A bare 15 plasser.',
  'Rettelse: 2026-12-08 har sal A bare 15 plasser.',
  'Rettelse: Sal B har bare 15 plasser. Dette gjelder også sal A.',
  'Rettelse: Sal B erstatter sal A og har bare 15 plasser.',
  'Rettelse: Sal B har bare 15 plasser for begge rom.',
  'Rettelse: Det er 15 plasser 8. desember.',
]) test(`behold stopp ved mulig relevant rettelse: ${correction}`, () => {
  const result = evaluatePair(note, `${article}\n\n${correction}`);
  assert.equal(result.reason, 'possible_source_correction');
  assert.ok(result.cue.includes('15 plasser'));
});

for (const correction of [
  'Rettelse: Sal B har bare 15 plasser.',
  'Rettelse: 9. desember 2026 har sal A bare 15 plasser.',
  'Rettelse: 2026-12-09 har sal A bare 15 plasser.',
  'Rettelse: Sal A har bare 15 plasser 9. desember 2026.',
  'Rettelse: Sal B har 15 sitteplasser til Møte 8. desember 2026.',
]) test(`en entydig, annen dato eller sal stanser ikke: ${correction}`, () => {
  const result = evaluatePair(note, `${article}\n\n${correction}`);
  assert.equal(result.fits, true);
  assert.equal(result.available, 20);
});
