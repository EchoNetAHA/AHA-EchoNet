const isText = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 4000;
const isId = v => typeof v === 'string' && /^[a-z][a-z0-9-]{0,79}$/.test(v);
const check = (ok, message) => { if (!ok) throw Error(message); };
function unique(items) { return new Set(items.map(x => x.id)).size === items.length; }
export function validateCurriculum(data) {
  check(data?.schema === 'aha.journalistlinje.v1', 'Ukjent fagregister');
  for (const key of ['fields','caseTypes','templates','lessons','genres','methods','rhythms']) check(Array.isArray(data[key]) && data[key].length > 0, 'Fagregisteret mangler ' + key);
  for (const key of ['fields','caseTypes','templates']) check(unique(data[key]) && data[key].every(x => isId(x.id) && isText(x.title)), 'Ugyldige fag-ID-er');
  for (const f of data.fields) check(['topics','question','sources','followUp'].every(k => isText(f[k])), 'Ufullstendig saksfelt');
  for (const t of data.caseTypes) check(data.templates.some(x => x.id === t.template) && isText(t.question), 'Sakstype mangler mal');
  for (const l of data.lessons) check(['title','text','task'].every(k => isText(l[k])), 'Ufullstendig undervisning');
  for (const t of data.templates) validateNodes(t.nodes);
  const subIds = new Set();
  for (const field of data.fields) {
    if (field.subfields === undefined) continue;
    check(Array.isArray(field.subfields), 'Ugyldige underfelt');
    for (const s of field.subfields) {
      check(s && isId(s.id) && !subIds.has(s.id) && ['title','question','sources','followUp'].every(k => isText(s[k])), 'Ugyldig eller duplisert underfelt');
      subIds.add(s.id);
      check(Array.isArray(s.caseTypeIds) && s.caseTypeIds.length > 0 && new Set(s.caseTypeIds).size === s.caseTypeIds.length && s.caseTypeIds.every(id => data.caseTypes.some(t => t.id === id)), 'Underfelt har ukjent sakstype');
    }
  }
  return data;
}
export function graphLayout(nodes) {
  const byId = new Map(nodes.map(n => [n.id, n])), depths = new Map(), visiting = new Set();
  function depth(n) {
    if (depths.has(n.id)) return depths.get(n.id);
    check(!visiting.has(n.id), 'Koblingen lager en sirkel i sakstreet'); visiting.add(n.id);
    const ps = n.parents.map(p => { check(byId.has(p) && p !== n.id, 'Ukjent eller ugyldig forgjenger'); return depth(byId.get(p)); });
    const d = ps.length ? Math.max(...ps) + 1 : 0; depths.set(n.id, d); visiting.delete(n.id); return d;
  }
  nodes.forEach(depth);
  return {nodes: nodes.map(n => ({...n, depth: depths.get(n.id)})), edges: nodes.flatMap(n => n.parents.map(from => ({from, to: n.id})))};
}
export function validateNodes(nodes) {
  check(Array.isArray(nodes) && nodes.length <= 100 && unique(nodes), 'Sakstreet har ugyldige eller for mange noder');
  for (const n of nodes) check(n && isId(n.id) && isText(n.title) && isText(n.contribution) && n.status === 'planlagt' && ['forste','oppfolging'].includes(n.role) && Array.isArray(n.parents) && new Set(n.parents).size === n.parents.length && n.parents.every(isId), 'Ugyldig artikkelplan');
  graphLayout(nodes); return nodes;
}
export function createPlan(data, {fieldIds, caseTypeId, genre, rhythm, title, subfieldIds = []}) {
  const type = data.caseTypes.find(t => t.id === caseTypeId); check(type, 'Velg en sakstype');
  const template = data.templates.find(t => t.id === type.template);
  const plan = {schema:'aha.journalistlinje.case-plan.v1', title, fieldIds:[...fieldIds], subfieldIds:[...subfieldIds], caseTypeId, genre, rhythm,
    followUp:{action:'',owner:'',date:'',stop:''}, nodes:structuredClone(rhythm === 'Enkeltsak' ? template.nodes.slice(0,1) : template.nodes)};
  return validatePlan(plan, data);
}
export function validatePlan(plan, data) {
  check(plan?.schema === 'aha.journalistlinje.case-plan.v1' && isText(plan.title), 'Ugyldig saksplan');
  check(Array.isArray(plan.fieldIds) && plan.fieldIds.length > 0 && new Set(plan.fieldIds).size === plan.fieldIds.length && plan.fieldIds.every(id => data.fields.some(f => f.id === id)), 'Velg kjente saksfelt');
  check(data.caseTypes.some(t => t.id === plan.caseTypeId) && data.genres.includes(plan.genre) && data.rhythms.includes(plan.rhythm), 'Ukjent sakstype, sjanger eller forløp');
  check(plan.followUp && ['action','owner','date','stop'].every(k => typeof plan.followUp[k] === 'string' && plan.followUp[k].length <= 4000), 'Ugyldig oppfølgingsplan');
  const date = plan.followUp.date;
  check(!date || /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date, 'Ugyldig kontrolldato');
  if (plan.subfieldIds !== undefined) {
    check(Array.isArray(plan.subfieldIds) && new Set(plan.subfieldIds).size === plan.subfieldIds.length && plan.subfieldIds.every(id => data.fields.some(f => plan.fieldIds.includes(f.id) && f.subfields?.some(s => s.id === id && s.caseTypeIds.includes(plan.caseTypeId)))), 'Underfelt passer ikke med saksfelt eller sakstype');
  }
  validateNodes(plan.nodes); return plan;
}
export function addNode(plan, node, data) {
  const next = structuredClone(plan); next.nodes.push(structuredClone(node)); return validatePlan(next, data);
}
export function replaceNode(plan, node, data) {
  check(plan.nodes.some(n => n.id === node.id), 'Artiklen finnes ikke');
  const next = structuredClone(plan); next.nodes = next.nodes.map(n => n.id === node.id ? structuredClone(node) : n); return validatePlan(next, data);
}
export function removeNode(plan, id, data) {
  check(plan.nodes.some(n => n.id === id), 'Artiklen finnes ikke');
  check(!plan.nodes.some(n => n.parents.includes(id)), 'Fjern koblingene til senere artikler først');
  const next = structuredClone(plan); next.nodes = next.nodes.filter(n => n.id !== id); return validatePlan(next, data);
}
export function filterFields(data, query = '') {
  const q = query.trim().toLocaleLowerCase('nb-NO');
  return data.fields.filter(f => [f.title,f.topics,f.question,...(f.subfields || []).flatMap(s => [s.title,s.question])].join(' ').toLocaleLowerCase('nb-NO').includes(q));
}
