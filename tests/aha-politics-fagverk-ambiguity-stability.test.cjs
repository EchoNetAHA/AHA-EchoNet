const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const terms = ['valg', 'hjemmel', 'analyseenhet'];
const root = fs.mkdtempSync(path.join(os.tmpdir(),'aha-politics-ambiguity-'));
const corpusPath = path.join(root, 'corpus.json');
const auditPath = path.join(root,'audit.json');
const outputPath = path.join(root,'policy.json');
const entries = ['first','second','third'].map(chapter_id => ({
  subject_id:'politikk', chapter_id, title:chapter_id,
  title_terms:[],concept_terms:[],support_terms:terms
}));
const corpus = {source_ref:'a'.repeat(40),source_repo:'demo',subject_filter:'politikk',content_sha256:'b'.repeat(64),entries};
const audit = {source_ref:corpus.source_ref,subject_filter:['politikk'],gate:{passed:true,errors:[]},coverage:{registered:3,materialized:3}};
fs.writeFileSync(corpusPath,JSON.stringify(corpus));
try {
  for (const risk of ['high','medium','low','absent']) {
    const n = {high:3,medium:2,low:2,absent:0}[risk];
    const term_collisions = risk === 'absent' ? [] : terms.map(term => ({
      term,risk,chapter_count:n,chapters:entries.slice(0,n).map(e=>({chapter_id:e.chapter_id,groups:['support_terms']}))
    }));
    fs.writeFileSync(auditPath, JSON.stringify({...audit,term_collisions}));
    execFileSync(process.execPath,['scripts/build-politics-fagverk-term-policy.mjs','--corpus',corpusPath,'--audit',auditPath,'--output',outputPath],{stdio:'pipe'});
    const policy=JSON.parse(fs.readFileSync(outputPath,'utf8'));
    for (const term of terms) {
      if (risk==='absent') {
        assert.ok(policy.global_non_scoring_terms.includes(term),term);
        assert.ok(policy.chapters.every(c=>!c.unique_evidence_terms.includes(term)),term);
      } else {
        const rule=policy.terms.find(x=>x.term===term);
        assert.equal(rule.action,'non_scoring',term + ' ' + risk);
        assert.equal(rule.multiplier,0,term);
      }
    }
    assert.equal(policy.runtime_activation_allowed,false);
    assert.equal(policy.approval_required,true);
  }
  console.log('Previously reviewed ambiguous terms stay non-scoring under all four collision states.');
} finally { fs.rmSync(root,{recursive:true,force:true}); }
