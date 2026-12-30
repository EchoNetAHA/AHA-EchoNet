const {test,expect}=require("@playwright/test");
test("Språkbibliotek: navigasjon, alfabet, originalformer og kildekort",async({page})=>{
 await page.goto("/search.html");await page.locator('a[href="sprakbibliotek.html"]').click();
 await expect(page.locator("#sp-status")).toContainText("2672");
 await expect(page.locator("#sp-results button")).toHaveCount(14);
 await page.locator("#sp-next").click();await expect(page.locator("#sp-page")).toContainText("Side 2");
 await page.locator("#sp-alphabet").getByRole("button",{name:"Ø",exact:true}).click();
 await expect(page.locator("#sp-alphabet").getByRole("button",{name:"Ø",exact:true})).toHaveAttribute("aria-pressed","true");
 await page.locator("#sp-alphabet").getByRole("button",{name:"Alle",exact:true}).click();
 await page.locator("#sp-query").fill("a capella");await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("a cappella");
 await expect(page.locator("#sp-detail a[href='https://ordbokene.no/bm/104']")).toBeVisible();
 await page.locator("#sp-query").fill("kaldvølne");await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail")).toContainText("Usikker ordform");
 await page.locator("#sp-review").selectOption("kildekontrollert");await expect(page.locator("#sp-count")).toHaveText("0 treff");
 await page.locator("#sp-review").selectOption("");await page.locator("#sp-query").fill("der ligger hunden begravet");await page.locator("#sp-results button[data-entry-id='sp-00125']").click();
 await page.locator("#sp-detail a[href^='klisjebibliotek.html?entry=']").click();await expect(page.locator("#kl-detail h2")).toHaveText("Der ligger hunden begravet");
});
test("Språkbibliotek: registerfeil vises og søk forblir av",async({page})=>{
 await page.route("**/knowledge/sprakbibliotek/intake.nb.json",r=>r.abort());await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("kunne ikke lastes");await expect(page.locator("#sp-query")).toBeDisabled();
});

test("Språkbibliotek: fagområde, ordklasse og etymologi",async({page})=>{await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");await page.locator("#sp-domain").selectOption("språk_og_litteratur");await page.locator("#sp-wordclass").selectOption("adverb");await page.locator("#sp-query").fill("malapropos");await page.locator("#sp-results button").first().click();await expect(page.locator("#sp-detail")).toContainText("Etymologi");await expect(page.locator("#sp-detail")).toContainText("kildekontrollert");});

test("Språkbibliotek: samlingene fra OneNote-inndelingen",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2672");
 await page.locator("#sp-collection").selectOption("farger");await page.locator("#sp-query").fill("korngul");
 await page.locator("#sp-results button").first().click();await expect(page.locator("#sp-detail h2")).toHaveText("korngul");
 await expect(page.locator("#sp-detail")).toContainText("Fargenyanser og fargematerialer");
 await page.locator("#sp-collection").selectOption("arkitektur");await expect(page.locator("#sp-count")).toHaveText("0 treff");
 await page.locator("#sp-query").fill("strebebue");await page.locator("#sp-results button").first().click();await expect(page.locator("#sp-detail")).toContainText("Kildekontrollert");
});

test("Språkbibliotek: betydningsnyanser og kryssnavigasjon",async({page})=>{
 await page.goto("/sprakbibliotek.html");
 await page.locator("#sp-query").fill("sjarlatan");await page.locator("#sp-results button[data-entry-id='sp-00824']").click();
 await expect(page.locator("#sp-detail")).toContainText("Bedrag, skinnkompetanse og dumdristighet");
 await expect(page.locator("#sp-detail")).toContainText("Ubesindighet er ikke det samme som svindel");
 await page.locator("#sp-detail button[data-related-id='sp-00285']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("fusentast");
 await expect(page.locator("#sp-query")).toHaveValue("fusentast");
 await expect(page.locator("#sp-detail")).toContainText("Kontrast (valgt ord)");
});

test("Språkbibliotek: følelsesnyanser, eksempel og originalform",async({page})=>{
 await page.goto("/sprakbibliotek.html");
 await page.locator("#sp-query").fill("molefunken");await page.locator("#sp-results button[data-entry-id='sp-00630']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("molefonken");
 await expect(page.locator("#sp-detail")).toContainText("Tristhet, motløshet og nedstemthet");
 await expect(page.locator("#sp-detail")).toContainText("Eksempel: Hun så molefonken ut etter kampen.");
 await page.locator("#sp-detail button[data-related-id='sp-00258']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("forstemmende");
 await expect(page.locator("#sp-detail")).toContainText("Årsaken til følelsen");
});

test("Språkbibliotek: glede, ros og normalisert oppslagsform",async({page})=>{
 await page.goto("/sprakbibliotek.html");
 await page.locator("#sp-query").fill("makeløst");await page.locator("#sp-results button[data-entry-id='sp-00601']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("makeløs");
 await expect(page.locator("#sp-detail")).toContainText("Ros, storhet og beundring");
 await page.locator("#sp-detail button[data-related-id='sp-00253']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("formidabel");
 await expect(page.locator("#sp-detail")).toContainText("ikke nødvendigvis god kvalitet");
 await page.locator("#sp-query").fill("henrykt");await page.locator("#sp-results button[data-entry-id='sp-00379']").click();
 await expect(page.locator("#sp-detail")).toContainText("Glede, fryd og begeistring");
 await expect(page.locator("#sp-detail")).toContainText("Hun var henrykt over å få se havet igjen.");
});

test("Språkbibliotek: litterære begreper og betydningsforskjeller",async({page})=>{
 await page.goto("/sprakbibliotek.html");
 await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("aforisme");await page.locator("#sp-results button[data-entry-id='sp-00009']").click();
 await expect(page.locator("#sp-detail")).toContainText("Korte litterære former og fyndord");
 await page.locator("#sp-detail button[data-related-id='sp-00187']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("epigram");
 await expect(page.locator("#sp-detail")).toContainText("Diktformen og den fyndige avslutningen");
 await page.locator("#sp-query").fill("polemikk");await page.locator("#sp-results button[data-entry-id='sp-00737']").click();
 const rhetorical=page.locator("#sp-detail [data-meaning-group-id='ordstrid']");
 const argument=page.locator("#sp-detail [data-meaning-group-id='argumentets_holdbarhet']");
 await expect(rhetorical).toBeVisible();await expect(argument).toBeVisible();
 await expect(page.locator("#sp-detail button[data-related-id='sp-00122']")).toHaveCount(2);
 await rhetorical.locator("button[data-related-id='sp-00122']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("demagogi");
 await expect(rhetorical).toContainText("Måten man mobiliserer støtte på");
 await rhetorical.locator("button[data-related-id='sp-00737']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("polemikk");
 await argument.locator("button[data-related-id='sp-00122']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("demagogi");
 await expect(argument).toContainText("Måten en søker tilslutning på");
});

test("Språkbibliotek: filosofiske begreper og kryssnavigasjon",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ontologi");await page.locator("#sp-results button[data-entry-id='sp-00688']").click();
 await expect(page.locator("#sp-detail")).toContainText("Væren, eksistens og filosofiske grunnbegreper");
 await page.locator("#sp-detail button[data-related-id='sp-00689']").click();await expect(page.locator("#sp-detail h2")).toHaveText("ontologisk");
 await page.locator("#sp-query").fill("sofisme");await page.locator("#sp-results button[data-entry-id='sp-00882']").click();
 await page.locator("#sp-detail button[data-related-id='sp-00737']").click();await expect(page.locator("#sp-detail h2")).toHaveText("polemikk");
 await expect(page.locator("#sp-detail")).toContainText("Skinngrunn, ordstrid og påvirkning");
});

test("Språkbibliotek: karakteristikker og brukstoner",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("lathans");await page.locator("#sp-results button[data-entry-id='sp-00569']").click();
 await expect(page.locator("#sp-detail")).toContainText("Latskap og somling");
 await page.locator("#sp-detail button[data-related-id='sp-00887']").click();await expect(page.locator("#sp-detail h2")).toHaveText("somlepave");
 await expect(page.locator("#sp-detail")).toContainText("Tidsbruk snarere enn arbeidsvilje");
 await page.locator("#sp-query").fill("kjeltring");await page.locator("#sp-results button[data-entry-id='sp-00488']").click();
 await page.locator("#sp-detail button[data-related-id='sp-00589']").click();await expect(page.locator("#sp-detail h2")).toHaveText("lurifaks");
 await expect(page.locator("#sp-detail")).toContainText("uten nødvendig moralsk fordømmelse");
});

test("Språkbibliotek: karakterroller, kilder og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ringrev");await page.locator("#sp-results button[data-entry-id='sp-00781']").click();
 await expect(page.locator("#sp-detail")).toContainText("Erfaring, skinnkompetanse og klossethet");
 await expect(page.locator("#sp-detail a[href='https://ordbokene.no/bm/48633']").first()).toBeVisible();
 await page.locator("#sp-detail button[data-related-id='sp-00135']").click();await expect(page.locator("#sp-detail h2")).toHaveText("dilettant");
 await page.locator("#sp-query").fill("rabagast");await page.locator("#sp-results button[data-entry-id='sp-00762']").click();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");await expect(page.locator("#sp-detail")).toContainText("Sardou");
});

test("Språkbibliotek: sjeldne ord og homonymkilder",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("fillefrans");await page.locator("#sp-results button[data-entry-id='sp-00218']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/fillefrans_2']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
 await page.locator("#sp-detail button[data-related-id='sp-00852']").click();await expect(page.locator("#sp-detail h2")).toHaveText("slabbedask");
 await expect(page.locator("#sp-detail")).toContainText("slapdash");
});

test("Språkbibliotek: litterære adjektiver og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("betuttet");await page.locator("#sp-results button[data-entry-id='sp-00075']").click();
 await expect(page.locator("#sp-detail")).toContainText("Forvirring, rådvillhet og forlegenhet");
 await expect(page.locator("#sp-detail")).toContainText("middelnedertysk");
 await page.locator("#sp-detail button[data-related-id='sp-00722']").click();await expect(page.locator("#sp-detail h2")).toHaveText("perpleks");
 await expect(page.locator("#sp-detail")).toContainText("perplexus");
});

test("Språkbibliotek: handlinger og bevegelser",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("spankulere");await page.locator("#sp-results button[data-entry-id='sp-00890']").click();
 await expect(page.locator("#sp-detail")).toContainText("Bevegelse og kroppslig uttrykk");
 await page.locator("#sp-detail button[data-related-id='sp-00103']").click();await expect(page.locator("#sp-detail h2")).toHaveText("buksere");
 await page.locator("#sp-query").fill("forstille seg");await page.locator("#sp-results button[data-entry-id='sp-00260']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/forstille']").first()).toBeVisible();
});

test("Språkbibliotek: stemninger, farger og landskap",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("elegisk");await page.locator("#sp-results button[data-entry-id='sp-00177']").click();
 await expect(page.locator("#sp-detail")).toContainText("Vemod, lykkerus og lettelse");
 await page.locator("#sp-detail button[data-related-id='sp-01130']").click();await expect(page.locator("#sp-detail h2")).toHaveText("lise");
 await page.locator("#sp-query").fill("smul");await page.locator("#sp-results button[data-entry-id='sp-01139']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/smul']").first()).toBeVisible();
});

test("Språkbibliotek: tanker, erkjennelse og fagkilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("klokkertro");await page.locator("#sp-results button[data-entry-id='sp-00501']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='overbevisning_v15']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00508']").click();await expect(page.locator("#sp-detail h2")).toHaveText("kognitiv dissonans");
 await expect(page.locator("#sp-detail a[href='https://snl.no/kognitiv_dissonans']")).toBeVisible();
});

test("Språkbibliotek: menneskelige relasjoner og omgangsformer",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("beleven");await page.locator("#sp-results button[data-entry-id='sp-00064']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='vennlig_omgang_v16']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00463']").click();await expect(page.locator("#sp-detail h2")).toHaveText("jovial");
 await expect(page.locator("#sp-detail")).toContainText("Jupiter");
 await group.locator("button[data-related-id='sp-00328']").click();await expect(page.locator("#sp-detail h2")).toHaveText("godlynt");
});

test("Språkbibliotek: samfunnsvisjoner og kontrast",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("utopi");await page.locator("#sp-results button[data-entry-id='sp-01046']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='samfunnsbilder_v17']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00156']").click();await expect(page.locator("#sp-detail h2")).toHaveText("dystopi");
 await expect(group).toContainText("Kontrast (valgt ord)");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/Dystopien']").first()).toBeVisible();
});

test("Språkbibliotek: reliefftyper og kunsthistoriske kilder",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("relieff");await page.locator("#sp-results button[data-entry-id='sp-00776']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='skulptur_v18']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00055']").click();await expect(page.locator("#sp-detail h2")).toHaveText("basrelieff");
 await group.locator("button[data-related-id='sp-00371']").click();await expect(page.locator("#sp-detail h2")).toHaveText("hautrelieff");
 await expect(page.locator("#sp-detail")).toContainText("høyt relieff");
 await page.locator("#sp-query").fill("trompe");await page.locator("#sp-results button[data-entry-id='sp-00991']").click();
 await expect(page.locator("#sp-detail a[href*='snl.no/trompe-l']")).toHaveCount(2);
});

test("Språkbibliotek: takdeler og arkitektonisk homonym",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("gavl");await page.locator("#sp-results button[data-entry-id='sp-00307']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='tak_og_byggemateriale_v19']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00647']").click();await expect(page.locator("#sp-detail h2")).toHaveText("møne");
 await expect(page.locator("#sp-detail a[href='https://ordbokene.no/bm/39841']").first()).toBeVisible();
 await page.locator("#sp-query").fill("sjalusi");await page.locator("#sp-results button[data-entry-id='sp-00822']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/sjalusi_2']").first()).toBeVisible();
});

test("Språkbibliotek: naturbegreper, himmelpunkter og homonymer",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("senit");await page.locator("#sp-results button[data-entry-id='sp-00807']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='utsyn_og_himmel_v20']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00649']").click();await expect(page.locator("#sp-detail h2")).toHaveText("nadir");await expect(group).toContainText("Kontrast (valgt ord)");
 await group.locator("button[data-related-id='sp-00210']").click();await expect(page.locator("#sp-detail a[href='https://snl.no/fatamorgana']").first()).toBeVisible();
});

test("Språkbibliotek: låneord, ordklasse og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ad notam");await page.locator("#sp-results button[data-entry-id='sp-00004']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='samtale_og_sitat_v21']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00979']").click();await expect(page.locator("#sp-detail h2")).toHaveText("touché");await expect(page.locator("#sp-detail")).toContainText("fekting");
 await group.locator("button[data-related-id='sp-01163']").click();await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/apropos_1']").first()).toBeVisible();
});

test("Språkbibliotek: historisk handel og kildehomonym",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("kolonial");await page.locator("#sp-results button[data-entry-id='sp-00513']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='historisk_handel_v22']");await expect(group).toBeVisible();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kolonial_1']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-00610']").click();await expect(page.locator("#sp-detail h2")).toHaveText("manufakturforretning");
 await group.locator("button[data-related-id='sp-00306']").click();await expect(page.locator("#sp-detail h2")).toHaveText("gasje");
});


test("Språkbibliotek: litterære ord og poetiske nyanser",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("elyseisk");await page.locator("#sp-results button[data-entry-id='sp-00179']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='myte_og_undring_v23']");await expect(group).toBeVisible();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/elyseisk']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-00684']").click();await expect(page.locator("#sp-detail h2")).toHaveText("omen");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/omen']").first()).toBeVisible();
});


test("Språkbibliotek: milepæl 500 og betydningsnyanser",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("lemfeldig");await page.locator("#sp-results button[data-entry-id='sp-00574']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='arbeidsmaater_v24']");await expect(group).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("skånsom");await expect(page.locator("#sp-detail")).toContainText("skjødesløs");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/lemfeldig']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-00665']").click();await expect(page.locator("#sp-detail h2")).toHaveText("nitid");
});


test("Språkbibliotek: protest og homonymkilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("å kny");await page.locator("#sp-results button[data-entry-id='sp-01111']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='protest_og_tale_v25']");await expect(group).toBeVisible();await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kny_1']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-01116']").click();await expect(page.locator("#sp-detail h2")).toHaveText("å mukke");
});


test("Språkbibliotek: skalk og historiske personbetegnelser",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("skalk");await page.locator("#sp-results button[data-entry-id='sp-00831']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='skoyere_v26']");await expect(group).toBeVisible();await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/skalk_1']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-00526']").click();await expect(page.locator("#sp-detail h2")).toHaveText("krabat");
});


test("Språkbibliotek: besyv og talemåten",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("besyv");await page.locator("#sp-results button[data-entry-id='sp-00074']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='kortspill_og_fellesskap_v27']");await expect(group).toBeVisible();await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/besyv']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-00320']").click();await expect(page.locator("#sp-detail h2")).toHaveText("gi sitt besyv med");
});


test("Språkbibliotek: folkelige uttrykk og fransk låneuttrykk",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("pø om pø");await page.locator("#sp-results button[data-entry-id='sp-00753']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='tempo_og_omfang_v28']");await expect(group).toBeVisible();await expect(page.locator("#sp-detail")).toContainText("peu à peu");
 await group.locator("button[data-related-id='sp-00867']").click();await expect(page.locator("#sp-detail h2")).toHaveText("smått om senn");
});


test("Språkbibliotek: historiske telleenheter",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("dusin");await page.locator("#sp-results button[data-entry-id='sp-00154']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='handel_og_telling_v29']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00871']").click();await expect(page.locator("#sp-detail h2")).toHaveText("snes");await expect(page.locator("#sp-detail")).toContainText("Tjue");
});


test("Språkbibliotek: beskrivende adjektiver og nyanser",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("loslitt");await page.locator("#sp-results button[data-entry-id='sp-01138']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='slitasje_og_ytre_v30']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00826']").click();await expect(page.locator("#sp-detail h2")).toHaveText("sjaskete");
});


test("Språkbibliotek: filosofiske fagbegreper med SNL-kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("animal laborans");await page.locator("#sp-results button[data-entry-id='sp-00031']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='filosofi_og_menneske_v31']");await expect(group).toBeVisible();await expect(page.locator("#sp-detail a[href='https://snl.no/Hannah_Arendt']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-00401']").click();await expect(page.locator("#sp-detail h2")).toHaveText("homo faber");
});


test("Språkbibliotek: kliniske begreper med kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("somnolent");await page.locator("#sp-results button[data-entry-id='sp-01154']").click();
 const group=page.locator("#sp-detail [data-meaning-group-id='bevissthet_og_reaksjon_v32']");await expect(group).toBeVisible();await expect(page.locator("#sp-detail a[href='https://sml.snl.no/bevissthetsforstyrrelse']").first()).toBeVisible();
 await group.locator("button[data-related-id='sp-01156']").click();await expect(page.locator("#sp-detail h2")).toHaveText("stuporøs");
});


test("Språkbibliotek: litterære talemåter og historiske opphav",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("rette baker for smed");await page.locator("#sp-results button[data-entry-id='sp-00780']").click();
 await expect(page.locator("#sp-detail")).toContainText("Wessel");
 const group=page.locator("#sp-detail [data-meaning-group-id='kritikk_og_oppgjor_v33']");await expect(group).toBeVisible();
 await group.locator("button[data-related-id='sp-00540']").click();await expect(page.locator("#sp-detail h2")).toHaveText("krype til korset");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kors']").first()).toBeVisible();
});


test("Språkbibliotek: milepæl 750 og virakens ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("virak");await page.locator("#sp-results button[data-entry-id='sp-01077']").click();
 await expect(page.locator("#sp-detail")).toContainText("røkelse");await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/virak']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='sosial_dynamikk_v34']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00857']").click();await expect(page.locator("#sp-detail h2")).toHaveText("slendrian");
});


test("Språkbibliotek: jobspost og økenavn med kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("jobspost");await page.locator("#sp-results button[data-entry-id='sp-00461']").click();
 await expect(page.locator("#sp-detail")).toContainText("Det gamle testamentet");await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/jobspost']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='sprak_og_samfunn_v35']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-01097']").click();await expect(page.locator("#sp-detail h2")).toHaveText("økenavn");
});


test("Språkbibliotek: milepæl 800 og tyske låneord",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("miskmask");await page.locator("#sp-results button[data-entry-id='sp-00626']").click();
 await expect(page.locator("#sp-detail")).toContainText("Mischmasch");await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/miskmask']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='tyske_laan_v36']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00308']").click();await expect(page.locator("#sp-detail h2")).toHaveText("gefundenes fressen");
});


test("Språkbibliotek: eldre verb og norrønt opphav",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("styve");await page.locator("#sp-results button[data-entry-id='sp-00918']").click();
 await expect(page.locator("#sp-detail")).toContainText("stýfa");await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/styve']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='materiale_og_endring_v37']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-01076']").click();await expect(page.locator("#sp-detail h2")).toHaveText("vingestekke");
});


test("Språkbibliotek: historiske munnhell og dansk opphav",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ugler i mosen");await page.locator("#sp-results button[data-entry-id='sp-01028']").click();
 await expect(page.locator("#sp-detail")).toContainText("ulve i mosen");await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/ugler']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='skepsis_og_bedrag_v38']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00493']").click();await expect(page.locator("#sp-detail h2")).toHaveText("kjøpe katta i sekken");
});


test("Språkbibliotek: folkelige ord og usikkert opphav",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("jubalong");await page.locator("#sp-results button[data-entry-id='sp-00464']").click();
 await expect(page.locator("#sp-detail")).toContainText("opphavet er ikke sikkert");await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/jubalong']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='fest_og_begeistring_v39']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00914']").click();await expect(page.locator("#sp-detail h2")).toHaveText("storartet");
});


test("Språkbibliotek: milepæl 900 og historiske referanser",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("gå over rubicon");await page.locator("#sp-results button[data-entry-id='sp-00350']").click();
 await expect(page.locator("#sp-detail a[href='https://snl.no/Rubicon']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='historiske_referanser_v40']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00970']").click();await expect(page.locator("#sp-detail h2")).toHaveText("tigerstaden");
});


test("Språkbibliotek: V41 delpakke med gem og kilder",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("gem");await page.locator("#sp-results button[data-entry-id='sp-00310']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/gem']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='sinnelag_dommekraft_v41']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00682']").click();await expect(page.locator("#sp-detail h2")).toHaveText("olm");
});


test("Språkbibliotek: milepæl 925 og Bokmålsordboka",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("snurt");await page.locator("#sp-results button[data-entry-id='sp-00875']").click();
 await expect(page.locator("#sp-detail a[href='https://ordbokene.no/nno/bm/snurt']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='personbeskrivelser_v41']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00220']").click();await expect(page.locator("#sp-detail h2")).toHaveText("fjetret");
});


test("Språkbibliotek: V42 og oppløpen",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("oppløpen");await page.locator("#sp-results button[data-entry-id='sp-00691']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/oppl%C3%B8pen']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='kropp_og_karakter_v42']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-01032']").click();await expect(page.locator("#sp-detail h2")).toHaveText("ulenkelig");
});


test("Språkbibliotek: 950 og historiske faste vendinger",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("over en lav sko");await page.locator("#sp-results button[data-entry-id='sp-00696']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/sko_1']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='sosial_opptreden_v42']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-01007']").click();await expect(page.locator("#sp-detail h2")).toHaveText("tørr bak ørene");
});


test("Språkbibliotek: V43 i utrengsmål og usikkert uttrykksopphav",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("i utrengsmål");await page.locator("#sp-results button[data-entry-id='sp-00430']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/utrengsm%C3%A5l']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='handling_og_tilbakeholdenhet_v43']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00560']").click();await expect(page.locator("#sp-detail h2")).toHaveText("la humla suse");
});


test("Språkbibliotek: 975 og supperådets dokumenterte opphav",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("supperåd");await page.locator("#sp-results button[data-entry-id='sp-00932']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/supper%C3%A5d']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='stagnasjon_og_kritikk_v43']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-00347']").click();await expect(page.locator("#sp-detail h2")).toHaveText("gå i frø");
});


test("Språkbibliotek: V44 folketro og kilde til mare",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("mare");await page.locator("#sp-results button[data-entry-id='sp-00611']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/mare_2']").first()).toBeVisible();
 const group=page.locator("#sp-detail [data-meaning-group-id='folketro_vesener_v44']");await expect(group).toBeVisible();await group.locator("button[data-related-id='sp-01053']").click();await expect(page.locator("#sp-detail h2")).toHaveText("vardøgger");
});


test("Språkbibliotek: V66 ilddrake og originalform",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ilddrake");await page.locator("#sp-results button[data-entry-id='sp-00437']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("ilddrake");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/ilddrage']").first()).toBeVisible();
});


test("Språkbibliotek: V67 knott i ost",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("knott i ost");await page.locator("#sp-results button[data-entry-id='sp-00507']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("knott i ost");
 await expect(page.locator("#sp-detail a[href='https://klassekampen.no/artikkel/2004-06-26/for-a-si-det-sann']").first()).toBeVisible();
});


test("Språkbibliotek: V68 ølgubbe med kildeforbehold",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ølgubbe");await page.locator("#sp-results button[data-entry-id='sp-01098']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("ølgubbe");
 await expect(page.locator("#sp-detail a[href='https://abcdocz.com/doc/2806846/last-ned-ordlista----verdal-historielag']").first()).toBeVisible();
});


test("Språkbibliotek: V69 litterært bilde med kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("giacometti-tynn");await page.locator("#sp-results button[data-entry-id='sp-01123']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("giacometti-tynn");
 await expect(page.locator("#sp-detail a[href='https://snl.no/Alberto_Giacometti']").first()).toBeVisible();
});


test("Språkbibliotek: V70 sigrumpa og direkte bruksbelegg",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("sigrumpa");await page.locator("#sp-results button[data-entry-id='sp-00817']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("sigrumpa");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/sidrumpet']").first()).toBeVisible();
});


test("Språkbibliotek: V71 stivsinnet blindhet med kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("stivsinnet blindhet");await page.locator("#sp-results button[data-entry-id='sp-01122']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("stivsinnet blindhet");
 await expect(page.locator("#sp-detail a[href='https://obamawhitehouse.archives.gov/the-press-office/remarks-president-obama-g-20-press-conference-toronto-canada']").first()).toBeVisible();
});


test("Språkbibliotek: V72 kromoforbi med faglig kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("kromoforbi");await page.locator("#sp-results button[data-entry-id='sp-01153']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("kromoforbi");
 await expect(page.locator("#sp-detail a[href='https://khio.no/en/events/703']").first()).toBeVisible();
});


test("Språkbibliotek: V73 kontekstavgrenset tiltaleform",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("gamle kalosj");await page.locator("#sp-results button[data-entry-id='sp-00303']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("gamle kalosj");
 await expect(page.locator("#sp-detail a[href='https://www.yumpu.com/no/document/view/17905240/kulturelle-fotspor-2011-biografier-oscar-lms/12']").first()).toBeVisible();
});


test("Språkbibliotek: V74 kontekstbelegg og nærform",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("få på pungen");await page.locator("#sp-results button[data-entry-id='sp-00295']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("få på pungen");
 await page.locator("#sp-query").fill("sitter som skudd i ost");await page.locator("#sp-results button[data-entry-id='sp-00819']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/skudd']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Usikker ordform");
});


test("Språkbibliotek: V75 dokumenterte normalformer med usikre notatformer",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("malisè");await page.locator("#sp-results button[data-entry-id='sp-00605']").click();
 await expect(page.locator("#sp-detail")).toContainText("Usikker ordform");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/malise']").first()).toBeVisible();
 await page.locator("#sp-query").fill("der ligger huneren begravet");await page.locator("#sp-results button[data-entry-id='sp-00126']").click();
 await expect(page.locator("#sp-detail")).toContainText("Usikker ordform");
 await expect(page.locator("#sp-detail a[href='https://ordbokene.no/bm/109290']").first()).toBeVisible();
});


test("Språkbibliotek: V76 fri ordkombinasjon med kildebegrensning",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("hasidisk mundur");await page.locator("#sp-results button[data-entry-id='sp-00370']").click();
 await expect(page.locator("#sp-detail")).toContainText("Usikker ordform");
 await expect(page.locator("#sp-detail a[href='https://ordbokene.no/bm/39476']").first()).toBeVisible();
});


test("Språkbibliotek: autovogn med dokumentert ordform og avgrenset synonymbelegg (V111)",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("autovogn");await page.locator("#sp-results button[data-entry-id='sp-00043']").click();
 await expect(page.locator("#sp-detail")).toContainText("Kildekontrollert");
 await expect(page.locator("#sp-detail")).not.toContainText("Usikker ordform");
 await expect(page.locator("#sp-detail")).toContainText("ikke historisk bruk, alder, normering");
 await expect(page.locator("#sp-detail a[href='https://kryssord.no/kryssordbok/bil']").first()).toBeVisible();
 await expect(page.locator("#sp-detail a[href='https://www.diskusjon.no/topic/1065439-gamle-ord-ord-uttrykk/']").first()).toBeVisible();
});

test("Språkbibliotek: V117 ordskatt med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("hugnad");await page.locator("#sp-results button[data-entry-id='sp-01175']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("hugnad");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/hugnad']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V118 fjåg med ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("fjåg");await page.locator("#sp-results button[data-entry-id='sp-01196']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("fjåg");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/fj%C3%A5g']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V119 avglans med ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("avglans");await page.locator("#sp-results button[data-entry-id='sp-01217']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("avglans");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/avglans']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V120 blåne med to ordklasser og kilder",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("blåne");await page.locator("#sp-results button[data-entry-id='sp-01232']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("blåne");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/bl%C3%A5ne_1']").first()).toBeVisible();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/bl%C3%A5ne_2']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V121 sjeleve med litterært belegg",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("sjeleve");await page.locator("#sp-results button[data-entry-id='sp-01249']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("sjeleve");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/sjeleve']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
 await expect(page.locator("#sp-detail")).toContainText("Fru Inger til Østråt");
});

test("Språkbibliotek: V122 havgule med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("havgule");await page.locator("#sp-results button[data-entry-id='sp-01265']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("havgule");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/havgule']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("hafgula");
});

test("Språkbibliotek: V123 ordhag med litterært belegg og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ordhag");await page.locator("#sp-results button[data-entry-id='sp-01277']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("ordhag");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/ordhag']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("orðhagr");
 await expect(page.locator("#sp-detail")).toContainText("Den dyre muld");
});

test("Språkbibliotek: V124 lon med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("lon");await page.locator("#sp-results button[data-entry-id='sp-01311']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("lon");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/lon']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("lón");
});

test("Språkbibliotek: V125 ljom med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ljom");await page.locator("#sp-results button[data-entry-id='sp-01322']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("ljom");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/ljom']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("hljómr");
});

test("Språkbibliotek: V126 vennesæl med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("vennesæl");await page.locator("#sp-results button[data-entry-id='sp-01356']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("vennesæl");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/vennes%C3%A6l']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("vinsæll");
});

test("Språkbibliotek: V127 samdrektig med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("samdrektig");await page.locator("#sp-results button[data-entry-id='sp-01369']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("samdrektig");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/samdrektig']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("drektig");
});

test("Språkbibliotek: V128 vadmel med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("vadmel");await page.locator("#sp-results button[data-entry-id='sp-01390']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("vadmel");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/vadmel']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("vaðmál");
});

test("Språkbibliotek: V129 andøve med kilde og usikker ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("andøve");await page.locator("#sp-results button[data-entry-id='sp-01403']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("andøve");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/and%C3%B8ve']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("usikker");
});

 test("Språkbibliotek: V130 orv med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("orv");await page.locator("#sp-results button[data-entry-id='sp-01428']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("orv");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/orv']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("orf");
 });

test("Språkbibliotek: V131 blidvoren med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("blidvoren");await page.locator("#sp-results button[data-entry-id='sp-01454']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("blidvoren");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/blidvoren']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("-voren");
});

test("Språkbibliotek: V132 æve med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("æve");await page.locator("#sp-results button[data-entry-id='sp-01482']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("æve");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/%C3%A6ve']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("æfi");
});

test("Språkbibliotek: V133 tvisyn med variant og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("tvesyn");await page.locator("#sp-results button[data-entry-id='sp-01515']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("tvisyn");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/tvisyn']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Ferdaminne");
});

test("Språkbibliotek: V134 plire med kilde og usikker etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("plire");await page.locator("#sp-results button[data-entry-id='sp-01528']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("plire");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/plire']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("muligens");
});

test("Språkbibliotek: V135 knatt med kilde og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("knatt");await page.locator("#sp-results button[data-entry-id='sp-01550']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("knatt");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/knatt']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("knattr");
});

test("Språkbibliotek: V136 kornmo med kilde og usikker ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("kornmo");await page.locator("#sp-results button[data-entry-id='sp-01574']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("kornmo");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kornmo']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("trolig");
});

test("Språkbibliotek: V137 gadd med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("gadd");await page.locator("#sp-results button[data-entry-id='sp-01598']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("gadd");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/gadd_1']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V138 rugde med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("rugde");await page.locator("#sp-results button[data-entry-id='sp-01625']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("rugde");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/rugde']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V139 skrei med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("skrei");await page.locator("#sp-results button[data-entry-id='sp-01647']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("skrei");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/skrei_1']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V140 goro med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("goro");await page.locator("#sp-results button[data-entry-id='sp-01678']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("goro");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/goro']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V141 kyse med kilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("kyse");await page.locator("#sp-results button[data-entry-id='sp-01709']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("kyse");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kyse_1']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V142 spesidaler med historisk variant og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("speciedaler");await page.locator("#sp-results button[data-entry-id='sp-01745']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("spesidaler");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/spesidaler']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("in specie");
});

test("Språkbibliotek: V143 lagrett med variant og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("lagrette");await page.locator("#sp-results button[data-entry-id='sp-01766']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("lagrett");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/lagrett']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("lǫgrétta");
});

test("Språkbibliotek: V144 jotun med variant og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("jutul");await page.locator("#sp-results button[data-entry-id='sp-01794']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("jotun");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/jotun']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("jǫtunn");
});

test("Språkbibliotek: V145 fornaldarsaga med variant og ordhistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("fornaldersaga");await page.locator("#sp-results button[data-entry-id='sp-01857']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("fornaldarsaga");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/fornaldarsaga']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("oldtidsfortelling");
});


test("Språkbibliotek: V146 folkemusikk med homonymkilde og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("musikk_og_dans");
 await page.locator("#sp-query").fill("halling");await page.locator("#sp-results button[data-entry-id='sp-01862']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("halling");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/halling_1']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Hallingdal");
});


test("Språkbibliotek: V147 radesyke med historisk variant og kildeforbehold",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("medisin");
 await page.locator("#sp-query").fill("ratesyke");await page.locator("#sp-results button[data-entry-id='sp-01894']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("radesyke");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/radesyke']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("trolig");
});


test("Språkbibliotek: V148 beitskie med variant og byggeskikk",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("arkitektur_og_håndverk");
 await page.locator("#sp-query").fill("beitski");await page.locator("#sp-results button[data-entry-id='sp-01942']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("beitskie");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/beitskie']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});


test("Språkbibliotek: V149 kløvsal med variant og historisk transport",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("historie_og_samfunn");
 await page.locator("#sp-query").fill("kløvsadel");await page.locator("#sp-results button[data-entry-id='sp-01986']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("kløvsal");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kl%C3%B8vsal']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});


test("Språkbibliotek: V150 malm med korrekt homonymkilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("historie_og_samfunn");
 await page.locator("#sp-query").fill("malm");await page.locator("#sp-results button[data-entry-id='sp-02014']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("malm");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/malm_2']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("malmr");
});


test("Språkbibliotek: V151 breviarium med variant og kirkehistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("historie_og_samfunn");
 await page.locator("#sp-query").fill("breviar");await page.locator("#sp-results button[data-entry-id='sp-02059']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("breviarium");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/breviarium']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("brevis");
});


test("Språkbibliotek: V152 leidang og forsvarshistorie",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("militaer");
 await page.locator("#sp-query").fill("leidang");await page.locator("#sp-results button[data-entry-id='sp-02089']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("leidang");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/leidang']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("leiðangr");
});


test("Språkbibliotek: V153 kogge med historisk variant",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("historie_og_samfunn");
 await page.locator("#sp-query").fill("kogg");await page.locator("#sp-results button[data-entry-id='sp-02165']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("kogge");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kogge']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("kuggr");
});


test("Språkbibliotek: V154 jukse med fiskerivariant",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-domain").selectOption("historie_og_samfunn");
 await page.locator("#sp-query").fill("juksa");await page.locator("#sp-results button[data-entry-id='sp-02180']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("jukse");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/jukse_3']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("djupsagn");
});


test("Språkbibliotek: V155 tømmerfløting med variant og kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("tømmerfløting");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02222");
 await page.locator("#sp-results button[data-entry-id='sp-02222']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("tømmerfløtning");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/t%C3%B8mmerfl%C3%B8tning']").first()).toBeVisible();
});


test("Språkbibliotek: V156 kornband med variant og kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("kornband");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02272");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("kornbånd");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/kornb%C3%A5nd']").first()).toBeVisible();
});


test("Språkbibliotek: V157 tjukkmelk med variant og kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("tjukkmelk");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02297");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("tykkmelk");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/tjukkmelk']").first()).toBeVisible();
});


test("Språkbibliotek: V158 spekefjøl med variant og kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("spekefjøl");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02301");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("spikkefjel");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/spikkefjel']").first()).toBeVisible();
});


test("Språkbibliotek: V159 mungått med variant og kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("mungått");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02329");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("mungåt");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/mung%C3%A5t']").first()).toBeVisible();
});


test("Språkbibliotek: V160 ildsten med variant og kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("ildsten");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02363");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("ildstein");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/ildstein']").first()).toBeVisible();
});


test("Språkbibliotek: V161 fustasje med etymologi og kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("fustasje");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02389");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("fustasje");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/fustasje']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("fustis");
});


test("Språkbibliotek: V162 neverkont med kilde",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("neverkont");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02397");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("neverkont");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/neverkont']").first()).toBeVisible();
});


test("Språkbibliotek: V163 binnsåle med fagvariant og etymologi",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("bindsåle");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02439");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("binnsåle");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/binns%C3%A5le']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Binnsohle");
});


test("Språkbibliotek: V164 begitting som variant av begitning",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("begitting");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02458");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("begitning");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/begitning']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("begitte");
});


test("Språkbibliotek: V165 beinglass som variant av benglass",async({page})=>{
 await page.goto("/sprakbibliotek.html");await expect(page.locator("#sp-status")).toContainText("2548 kildekontrollerte");
 await page.locator("#sp-query").fill("beinglass");
 await expect(page.locator("#sp-results button").first()).toHaveAttribute("data-entry-id","sp-02477");
 await page.locator("#sp-results button").first().click();
 await expect(page.locator("#sp-detail h2")).toHaveText("benglass");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/benglass']").first()).toBeVisible();
});

test("Språkbibliotek: V166-samlinger skiller kandidater fra kildekontrollerte oppslag",async({page})=>{
 await page.goto("/sprakbibliotek.html");
 await page.locator("#sp-collection").selectOption("psykisk_helse_sprak");
 await page.locator("#sp-query").fill("mentalpasient");
 await page.locator("#sp-results button[data-entry-id='sp-02549']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("mentalpasient");
 await page.locator("#sp-review").selectOption("kildekontrollert");
 await expect(page.locator("#sp-count")).toHaveText("0 treff");
 await page.locator("#sp-review").selectOption("");
 await page.locator("#sp-query").fill("sinnssyk");
 await page.locator("#sp-results button[data-entry-id='sp-02529']").click();
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/sinnssyk']").first()).toBeVisible();
 await page.locator("#sp-collection").selectOption("sensitive_ord");
 await expect(page.locator("#sp-results button[data-entry-id='sp-02529']")).toBeVisible();
});

test("Språkbibliotek: V167 viser kilde og historisk bruksforbehold",async({page})=>{
 await page.goto("/sprakbibliotek.html");await page.locator("#sp-collection").selectOption("psykisk_helse_sprak");await page.locator("#sp-query").fill("dårekiste");
 await page.locator("#sp-results button[data-entry-id='sp-02594']").click();
 await expect(page.locator("#sp-detail")).toContainText("Foreldet");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/d%C3%A5rekiste']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("Etymologi");
});

test("Språkbibliotek: V168 uttrykk med dokumentert bruk",async({page})=>{
 await page.goto("/sprakbibliotek.html");await page.locator("#sp-collection").selectOption("psykisk_helse_sprak");await page.locator("#sp-query").fill("gå fra konseptene");
 await page.locator("#sp-results button[data-entry-id='sp-02586']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("gå fra konseptene");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/konsept']").first()).toBeVisible();
 await expect(page.locator("#sp-detail")).toContainText("selvbeherskelsen");
});

test("Språkbibliotek: V169 skiller medisinsk og annen språkbruk",async({page})=>{
 await page.goto("/sprakbibliotek.html");await page.locator("#sp-collection").selectOption("psykisk_helse_sprak");await page.locator("#sp-query").fill("bipolar");
 await page.locator("#sp-results button[data-entry-id='sp-02603']").click();
 await expect(page.locator("#sp-detail h2")).toHaveText("bipolar");
 await expect(page.locator("#sp-detail")).toContainText("to poler");
 await expect(page.locator("#sp-detail a[href='https://naob.no/ordbok/bipolar']").first()).toBeVisible();
});
