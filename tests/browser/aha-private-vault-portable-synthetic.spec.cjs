const { test, expect } = require("@playwright/test");

// This experiment tests portable encrypted synthetic envelopes in two
// isolated browser contexts. It is NOT the runtime vault or an account
// recovery protocol. The runner transports an ephemeral test secret
// separately from the ciphertext; no real credentials or votes are used.
test("Synthetic vault backup recovers in a fresh browser context without shared storage", async ({ browser, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const a = await browser.newContext();
  const b = await browser.newContext();
  const requests = [];
  for (const context of [a,b]) context.on("request", r => requests.push({ url:r.url(), method:r.method() }));
  try {
    const sender = await a.newPage();
    const receiver = await b.newPage();
    await sender.goto(new URL("/private-vault-preview.html", origin).href);
    await receiver.goto(new URL("/private-vault-preview.html", origin).href);
    const snapshot = page => page.evaluate(() => ({
      local: {...localStorage}, session: {...sessionStorage}, cookies: document.cookie
    }));
    const initialA = await snapshot(sender), initialB = await snapshot(receiver);
    const transfer = await sender.evaluate(async () => {
      const {subtle} = crypto;
      const random = n => crypto.getRandomValues(new Uint8Array(n));
      const params = (iv, purpose) => ({
        name:"AES-GCM", iv, tagLength:128,
        additionalData:new TextEncoder().encode("aha-portable-synthetic-v1:" + purpose)
      });
      const dataKey = await subtle.generateKey({name:"AES-GCM", length:256}, true, ["encrypt","decrypt"]);
      const raw = random(32);
      try {
        const recovery = await subtle.importKey("raw",raw,"AES-GCM",false,["wrapKey"]);
        const contentIV = random(12), wrapIV = random(12);
        const data = await subtle.encrypt(params(contentIV,"content"),dataKey,new TextEncoder().encode("SYNTHETIC-FIXTURE-A"));
        const wrapped = await subtle.wrapKey("raw",dataKey,recovery,params(wrapIV,"wrap"));
        return {
          envelope:{format:"aha-portable-synthetic-v1",version:1,
            contentIV:[...contentIV],wrapIV:[...wrapIV],
            data:[...new Uint8Array(data)],wrapped:[...new Uint8Array(wrapped)]},
          recoverySecret:[...raw]
        };
      } finally { raw.fill(0); }
    });
    const envelope = JSON.parse(JSON.stringify(transfer.envelope));
    expect(Object.keys(envelope).sort()).toEqual(["contentIV","data","format","version","wrapIV","wrapped"]);
    expect(JSON.stringify(envelope)).not.toContain("SYNTHETIC-FIXTURE-A");
    expect(JSON.stringify(envelope)).not.toContain(JSON.stringify(transfer.recoverySecret));
    expect(await snapshot(sender)).toEqual(initialA);
    await a.close(); // no live sender, browser key, page state or storage shared

    async function attempt(copy, secret) {
      return receiver.evaluate(async ({copy,secret}) => {
        const {subtle}=crypto;
        const bytes=(x,len)=> {
          if(!Array.isArray(x)||x.length!==len||x.some(n=>!Number.isInteger(n)||n<0||n>255)) throw Error("invalid");
          return Uint8Array.from(x);
        };
        let raw;
        try {
          if (!secret || copy.format!=="aha-portable-synthetic-v1" || copy.version!==1 ||
              Object.keys(copy).sort().join(",")!=="contentIV,data,format,version,wrapIV,wrapped") throw Error("invalid");
          raw=bytes(secret,32);
          const params=(iv,purpose)=>({name:"AES-GCM",iv,tagLength:128,
            additionalData:new TextEncoder().encode("aha-portable-synthetic-v1:"+purpose)});
          const recovery=await subtle.importKey("raw",raw,"AES-GCM",false,["unwrapKey"]);
          const key=await subtle.unwrapKey("raw",bytes(copy.wrapped,48),recovery,
            params(bytes(copy.wrapIV,12),"wrap"),"AES-GCM",false,["decrypt"]);
          const content=bytes(copy.data,35); // fixed ASCII fixture + 16-byte authentication tag
          const decoded=new Uint8Array(await subtle.decrypt(params(bytes(copy.contentIV,12),"content"),key,content));
          try {
            const matches=new TextDecoder().decode(decoded)==="SYNTHETIC-FIXTURE-A";
            let nonExportable=false;
            try { await subtle.exportKey("raw",key); } catch { nonExportable=true; }
            return {opened:matches,nonExportable};
          } finally { decoded.fill(0); }
        } catch { return {opened:false,nonExportable:false}; }
        finally { if(raw)raw.fill(0); }
      },{copy,secret});
    }
    expect(await attempt(envelope,null)).toEqual({opened:false,nonExportable:false});
    const wrong=transfer.recoverySecret.slice();wrong[0]^=1;
    expect((await attempt(envelope,wrong)).opened).toBe(false);
    const tampered=JSON.parse(JSON.stringify(envelope));tampered.data[0]^=1;
    expect((await attempt(tampered,transfer.recoverySecret)).opened).toBe(false);
    expect((await attempt({...envelope,version:2},transfer.recoverySecret)).opened).toBe(false);
    expect(await attempt(envelope,transfer.recoverySecret)).toEqual({opened:true,nonExportable:true});
    expect(await snapshot(receiver)).toEqual(initialB);
    transfer.recoverySecret.fill(0);wrong.fill(0);
    for (const request of requests) {
      const url=new URL(request.url);
      expect(url.origin).toBe(origin);
      expect(request.method).toBe("GET");
      expect(["/private-vault-preview.html","/js/ahaPrivateVaultPreview.js","/favicon.ico"]).toContain(url.pathname);
    }
  } finally { await a.close(); await b.close(); }
});
