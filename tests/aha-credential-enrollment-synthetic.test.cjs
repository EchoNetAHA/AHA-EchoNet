// Synthetic policy rehearsal. No authentication, JWT parsing, real accounts or cryptographic enrollment.
const assert=require("node:assert/strict");
let passed=0;
function check(name,fn){fn();passed++;console.log("PASS "+name);}
function rehearsal(){
  const identityRows=new Map(), commitments=new Set();
  const sessions=new Map([["session-a",{account:"account-a",active:true}],["session-b",{account:"account-b",active:true}],["session-c",{account:"account-c",active:true}]]);
  const allowed=new Set(["account-a","account-b","account-c"]);
  let frozen=false, batch=null;
  // Represents claims already verified by a future trusted server; never accept a client assertion.
  function eligible(claims){
    if(!claims||claims.role!=="authenticated"||claims.is_anonymous!==false||
       !allowed.has(claims.sub)||claims.exp<=100||!Number.isSafeInteger(claims.exp))return false;
    const s=sessions.get(claims.session_id);
    return !!s&&s.active&&s.account===claims.sub;
  }
  function enroll(claims,request){
    if(!eligible(claims)||!request||Object.keys(request).sort().join(",")!=="commitment"||
       !["commitment-a","commitment-b","commitment-c","commitment-d"].includes(request.commitment))return "denied";
    const previous=identityRows.get(claims.sub);
    if(previous)return previous===request.commitment?"already_registered":"replacement_denied";
    if(frozen)return "window_frozen";
    if(commitments.has(request.commitment))return "duplicate_commitment";
    identityRows.set(claims.sub,request.commitment);commitments.add(request.commitment);return "registered";
  }
  return {
    enroll, revokeSession:id=>{const s=sessions.get(id);if(s)s.active=false;},
    freeze(){if(!frozen){batch=Object.freeze([...commitments].sort());frozen=true;}return batch;},
    // In reality a separately reviewed batch distribution service would publish a common root.
    batch:()=>batch
  };
}
const r=rehearsal();
const a={sub:"account-a",role:"authenticated",is_anonymous:false,session_id:"session-a",exp:200};
const b={...a,sub:"account-b",session_id:"session-b"}, c={...a,sub:"account-c",session_id:"session-c"};
const req=commitment=>({commitment});
check("no identity no enrollment",()=>assert.equal(r.enroll(null,req("commitment-a")),"denied"));
check("temporary anonymous account denied",()=>assert.equal(r.enroll({...a,is_anonymous:true},req("commitment-a")),"denied"));
check("missing anonymous claim denied",()=>assert.equal(r.enroll({...a,is_anonymous:undefined},req("commitment-a")),"denied"));
check("expired or malformed session claims denied",()=>{
 for(const exp of [100,99,undefined,"200"])assert.equal(r.enroll({...a,exp},req("commitment-a")),"denied");
});
check("session belonging to different account denied",()=>assert.equal(r.enroll({...a,session_id:"session-b"},req("commitment-a")),"denied"));
check("unknown or unauthorized account denied",()=>assert.equal(r.enroll({...a,sub:"other"},req("commitment-a")),"denied"));
check("extra fields including proposal or secret denied",()=>{
 for(const field of ["proposal","secret","account","vote","email"])
  assert.equal(r.enroll(a,{commitment:"commitment-a",[field]:"synthetic"}),"denied");
});
check("eligible account registers one commitment",()=>assert.equal(r.enroll(a,req("commitment-a")),"registered"));
check("exact retry is idempotent",()=>assert.equal(r.enroll(a,req("commitment-a")),"already_registered"));
check("replacement credential denied within fixed epoch",()=>assert.equal(r.enroll(a,req("commitment-d")),"replacement_denied"));
check("same commitment cannot enroll on a second account",()=>assert.equal(r.enroll(b,req("commitment-a")),"duplicate_commitment"));
check("second eligible account registers independently",()=>assert.equal(r.enroll(b,req("commitment-b")),"registered"));
check("batch contains commitments only and is frozen",()=>{
 const batch=r.freeze();assert.deepEqual(batch,["commitment-a","commitment-b"]);assert(Object.isFrozen(batch));
});
check("late enrollment cannot change frozen batch",()=>{
 assert.equal(r.enroll(c,req("commitment-c")),"window_frozen");
 assert.deepEqual(r.batch(),["commitment-a","commitment-b"]);
});
check("revoked session denies retry and replacement",()=>{
 r.revokeSession("session-a");
 assert.equal(r.enroll(a,req("commitment-a")),"denied");
 assert.equal(r.enroll(a,req("commitment-d")),"denied");
});
check("revocation does not silently change common batch",()=>assert.deepEqual(r.freeze(),["commitment-a","commitment-b"]));
assert.equal(passed,16);
console.log("Synthetic enrollment policy: 16/16 checks passed; no actual auth or membership proof tested.");
