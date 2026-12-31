import {validateCurriculum,validatePlan,createPlan,graphLayout,addNode,replaceNode,removeNode,filterFields} from './ahaJournalistlinje.mjs';
const $ = id => document.getElementById(id);
function el(tag, text, parent) { const n = document.createElement(tag); if(text !== undefined)n.textContent = text; if(parent)parent.append(n); return n; }
function options(select, rows, selected=[]) { select.replaceChildren(); rows.forEach(row => {const o=el('option',row.title,select);o.value=row.id;o.selected=selected.includes(row.id);}); }
function input(form, name, title, value='', textarea=false) {
  const label=el('label',title,form), n=el(textarea?'textarea':'input',undefined,label); n.name=name;n.value=value;n.maxLength=4000;return n;
}
function drawTree(nodes, parent) {
  if(!nodes.length){el('p','Treet er tomt. Legg til den første artikkelen nedenfor.',parent);return;}
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  const make=(tag,attrs,p)=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));p.append(n);return n;};
  const g=graphLayout(nodes),groups=new Map(),positions=new Map();
  for(const n of [...g.nodes].sort((a,b)=>a.depth-b.depth)){if(!groups.has(n.depth))groups.set(n.depth,[]);groups.get(n.depth).push(n);}
  let row=0;
  for(const group of groups.values()){
    group.forEach((n,i)=>positions.set(n.id,{x:15+i%3*210,y:20+(row+Math.floor(i/3))*145}));
    row+=Math.ceil(group.length/3);
  }
  svg.setAttribute('viewBox',`0 0 650 ${row*145+10}`);svg.setAttribute('role','group');
  svg.setAttribute('aria-label','Planlagt sakstre. Velg en artikkel for å redigere. Samme innhold står i listen under.');
  for(const e of g.edges){const p=positions.get(e.from),q=positions.get(e.to),x=p.x+95,y=p.y+98,ex=q.x+95,ey=q.y-5;make('path',{d:`M${x},${y} C${x},${y+20} ${ex},${ey-20} ${ex},${ey}`},svg);make('polygon',{points:`${ex-4},${ey-5} ${ex+4},${ey-5} ${ex},${ey}`},svg);}
  for(const n of g.nodes){const p=positions.get(n.id),a=make('a',{href:'#node-'+n.id,'aria-label':n.title},svg);
    make('rect',{x:p.x,y:p.y,width:190,height:98,rx:8},a);make('title',{},a).textContent=n.title;
    const lines=[];let line='';
    for(const word of n.title.split(/\s+/)){if(line&&(line+' '+word).length>22){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);
    lines.slice(0,3).forEach((line,i)=>{make('text',{x:p.x+10,y:p.y+23+i*19},a).textContent=line.slice(0,23)+(i===2&&lines.length>3?'…':'');});
    make('text',{x:p.x+10,y:p.y+85},a).textContent='Planlagt · '+n.id;
  }
  const wrap=el('div',undefined,parent);wrap.className='tree-scroll';wrap.append(svg);
}
async function boot(){
  const response=await fetch(new URL('../knowledge/journalistlinje.json',import.meta.url));if(!response.ok)throw Error('Fagkartet kunne ikke hentes');
  const data=validateCurriculum(await response.json());let plan=null, activeSubfield=null;
  const storageKey='aha.journalistlinje.case-plan.v1';
  const message=t=>{$('plan-message').textContent=t;};
  const attempt=fn=>{try{fn();}catch(e){message(e.message||'Handlingen kunne ikke gjennomføres');}};
  $('load-status').textContent=`${data.fields.length} saksfelt · ${data.caseTypes.length} sakstyper · ${data.templates.length} sakstremaler · ${data.lessons.length} undervisningstrinn. ${data.scope}`;
  for(const lesson of data.lessons){const d=el('details',undefined,$('lessons'));el('summary',lesson.title,d);el('p',lesson.text,d);el('p','Oppgave: '+lesson.task,d);}
  function fields(){const rows=filterFields(data,$('field-query').value);$('fields').replaceChildren();$('field-count').textContent=rows.length+' av '+data.fields.length+' saksfelt';
    for(const f of rows){const a=el('article',undefined,$('fields'));a.className='card';el('h3',f.title,a);el('p',f.topics,a);el('p','Undersøk: '+f.question,a);el('p','Kildegrunnlag: '+f.sources,a);el('p','Oppfølging: '+f.followUp,a);
      if(f.subfields?.length){const d=el('details',undefined,a);el('summary','Underfelt ('+f.subfields.length+')',d);
        for(const s of f.subfields){el('h4',s.title,d);el('p',s.question,d);el('p','Kildegrunnlag: '+s.sources,d);el('p','Oppfølging: '+s.followUp,d);
          el('p','Aktuell sakstype: '+s.caseTypeIds.map(id=>data.caseTypes.find(t=>t.id===id).title).join(' · '),d);
          const b=el('button','Planlegg sak: '+s.title,d);b.type='button';b.addEventListener('click',()=>{
            activeSubfield=s.id;for(const o of $('plan-field').options)o.selected=o.value===f.id;
            $('plan-type').value=s.caseTypeIds[0];$('plan-title').value=s.title;
            $('plan-form').scrollIntoView({block:'start'});$('plan-title').focus();message('Valgt underfelt: '+s.title+'. Velg forløp og lag treet fra malen.');
          });
        }
      }
    }}
  $('field-query').addEventListener('input',fields);fields();
  for(const type of data.caseTypes){const a=el('article',undefined,$('types'));a.className='card';el('h3',type.title,a);el('p',type.question,a);el('p','Sakstremal: '+data.templates.find(t=>t.id===type.template).title,a);}
  for(const [title,key] of [['Sjangre','genres'],['Metoder','methods'],['Forløp','rhythms']]){el('h3',title,$('dimensions'));el('p',data[key].join(' · '),$('dimensions'));}
  options($('plan-field'),data.fields,[data.fields[0].id]);options($('plan-type'),data.caseTypes);
  options($('plan-genre'),data.genres.map(g=>({id:g,title:g})));options($('plan-rhythm'),data.rhythms.map(g=>({id:g,title:g})),['Løpende sak']);
  $('plan-field').addEventListener('change',()=>{activeSubfield=null;});$('plan-type').addEventListener('change',()=>{activeSubfield=null;});
  $('plan-fields').disabled=false;$('restore-plan').disabled=false;$('import-plan').disabled=false;
  function syncForm(){if(!plan)return;activeSubfield=plan.subfieldIds?.[0]||null;$('plan-title').value=plan.title;for(const o of $('plan-field').options)o.selected=plan.fieldIds.includes(o.value);$('plan-type').value=plan.caseTypeId;$('plan-genre').value=plan.genre;$('plan-rhythm').value=plan.rhythm;}
  function parents(form,node,all){
    const label=el('label','Bygger på (velg ingen, én eller flere)',form),select=el('select',undefined,label);select.multiple=true;select.name='parents';
    options(select,all.filter(n=>n.id!==node.id),node.parents);return select;
  }
  function nodeForm(node,isNew=false){
    const form=el('form'),box=el('fieldset',undefined,form);el('legend',isNew?'Legg til artikkel':'Rediger artikkel',box);
    const title=input(box,'title','Artikkelens arbeidstittel',node.title);title.required=true;
    const contribution=input(box,'contribution','Hva skal artikkelen tilføre?',node.contribution,true);contribution.required=true;
    const select=parents(box,node,plan.nodes);
    const submit=el('button',isNew?'Legg til oppfølging':'Oppdater artikkelen',box);submit.type='submit';
    form.addEventListener('submit',e=>{e.preventDefault();attempt(()=>{
      const next={...node,title:title.value.trim(),contribution:contribution.value.trim(),parents:[...select.selectedOptions].map(o=>o.value)};
      plan=isNew?addNode(plan,next,data):replaceNode(plan,next,data);renderPlan();message('Sakstreet er oppdatert. Endringen er ikke lagret før du velger lagring eller eksport.');
    });});return form;
  }
  function renderPlan(){
    const root=$('plan-output');root.replaceChildren();$('plan-actions').hidden=!plan;if(!plan)return;
    el('h3',plan.title,root);el('p',plan.fieldIds.map(id=>data.fields.find(f=>f.id===id).title).join(' / ')+' · '+data.caseTypes.find(t=>t.id===plan.caseTypeId).title+' · '+plan.rhythm,root);
    el('p','Første artikkels sjanger: '+plan.genre,root);
    if(plan.subfieldIds?.length)el('p','Underfelt: '+plan.subfieldIds.map(id=>data.fields.flatMap(f=>f.subfields||[]).find(s=>s.id===id).title).join(' / '),root);
    drawTree(plan.nodes,root);el('h3','Artikkelplaner',root);
    for(const node of plan.nodes){const box=el('article',undefined,root);box.className='node-editor';box.id='node-'+node.id;
      el('h4',node.title,box);el('p','Planlagt · '+node.id,box).className='meta';el('p',node.contribution,box);
      const p=el('p','Bygger på: ',box);if(!node.parents.length)p.append('Selvstendig inngang');
      node.parents.forEach((id,i)=>{if(i)p.append(' · ');const a=el('a',plan.nodes.find(n=>n.id===id).title,p);a.href='#node-'+id;});
      const d=el('details',undefined,box);el('summary','Rediger bidrag og koblinger',d);d.append(nodeForm(node));
      const remove=el('button','Fjern artikkelen',d);remove.type='button';remove.disabled=plan.nodes.some(n=>n.parents.includes(node.id));
      remove.addEventListener('click',()=>attempt(()=>{plan=removeNode(plan,node.id,data);renderPlan();message('Artikkelplanen er fjernet.');}));
      if(remove.disabled)el('p','Fjern koblingene fra senere artikler før du fjerner denne.',d);
    }
    let num=1;while(plan.nodes.some(n=>n.id==='a'+num))num++;
    root.append(nodeForm({id:'a'+num,title:'',contribution:'',parents:[],status:'planlagt',role:plan.nodes.length?'oppfolging':'forste'},true));
    const form=el('form',undefined,root);el('h3','Neste oppfølging',form);
    const action=input(form,'action','Hva skal undersøkes neste gang?',plan.followUp.action,true);
    const owner=input(form,'owner','Ansvarlig rolle eller redaksjon',plan.followUp.owner);
    const date=input(form,'date','Kontrolldato (valgfritt)',plan.followUp.date);date.type='date';
    const stop=input(form,'stop','Når kan saken avsluttes?',plan.followUp.stop,true);
    el('button','Oppdater oppfølgingsplanen',form).type='submit';
    form.addEventListener('submit',e=>{e.preventDefault();attempt(()=>{const next=structuredClone(plan);next.followUp={action:action.value,owner:owner.value,date:date.value,stop:stop.value};plan=validatePlan(next,data);message('Oppfølgingsplanen er oppdatert. Velg lagring eller eksport for å beholde den.');});});
  }
  $('plan-form').addEventListener('submit',e=>{e.preventDefault();attempt(()=>{
    plan=createPlan(data,{fieldIds:[...$('plan-field').selectedOptions].map(o=>o.value),caseTypeId:$('plan-type').value,genre:$('plan-genre').value,rhythm:$('plan-rhythm').value,title:$('plan-title').value.trim(),subfieldIds:activeSubfield?[activeSubfield]:[]});
    renderPlan();message('Et nytt planlagt sakstre er opprettet fra malen. Tilpass hver artikkels tittel og bidrag.');
  });});
  $('save-plan').addEventListener('click',()=>attempt(()=>{validatePlan(plan,data);localStorage.setItem(storageKey,JSON.stringify(plan));message('Saksplanen er lagret i denne nettleseren.');}));
  $('restore-plan').addEventListener('click',()=>attempt(()=>{const raw=localStorage.getItem(storageKey);if(!raw)throw Error('Ingen plan er lagret i denne nettleseren');plan=validatePlan(JSON.parse(raw),data);syncForm();renderPlan();message('Den lagrede saksplanen er hentet.');}));
  $('export-plan').addEventListener('click',()=>attempt(()=>{validatePlan(plan,data);const blob=new Blob([JSON.stringify(plan,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='journalistlinje-saksplan.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Saksplanen er eksportert. Dette publiserer ingen artikler.');}));
  $('import-plan').addEventListener('change',async()=>{const file=$('import-plan').files[0];if(!file)return;
    try{if(file.size>1_000_000)throw Error('Filen er for stor');const next=validatePlan(JSON.parse(await file.text()),data);plan=next;syncForm();renderPlan();message('Saksplanen er åpnet.');}catch(e){message(e.message||'Filen kunne ikke åpnes');}finally{$('import-plan').value='';}
  });
}
boot().catch(()=>{$('load-status').textContent='Journalistlinjens fagkart kunne ikke lastes. Studieplanen kan leses via lenken nederst på siden.';});
