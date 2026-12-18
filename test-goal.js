// Tests for the "find me ..." feature: node test-goal.js
const { sffParseGoal, sffPickCategories, sffNameFits, sffJudgeFind, sffColourFits, sffDetailFits, sffListItems, sffPartsFromText, sffUniqloItems, sffUniqloParts, sffZaraCategories, sffZaraItems, sffZaraProduct, sffZalandoCategories, sffZalandoItems, sffZalandoParts, sffLiningNote, sffEditDistance, sffHelp, sffReplaceWord } = require("./goal.js");
const fs = require("fs");
let failures = 0;
const chk = (name, cond) => { console.log((cond ? "PASS " : "FAIL ") + name); if (!cond) failures++; };

// ---- what people type ----
const says = (text, type, material, max, gender = null) => {
  const g = sffParseGoal(text);
  chk(text + "  ->  " + JSON.stringify(g), g.type === type && g.material === material && g.max === max && g.gender === gender);
};
says("Cos에서 200유로 이하 울소재 코트 찾아줘", "coat", "wool", 200);
says("200유로 이하 울 코트 찾아줘", "coat", "wool", 200);
says("울코트 300유로까지", "coat", "wool", 300);
says("여자 캐시미어 니트 150유로 이하", "knit", "cashmere", 150, "women");
says("남성 린넨 셔츠", "shirt", "linen", null, "men");
says("면 티셔츠 40유로 이하", "tshirt", "cotton", 40);
says("청바지", "jeans", null, null);
says("wool coat under 250 euros", "coat", "wool", 250);
says("women's silk dress max €180", "dress", "silk", 180, "women");
says("Wollmantel bis 300 €", "coat", "wool", 300);
says("Herren Kaschmir Pullover unter 200", "knit", "cashmere", 200, "men");
says("울 가디건 1.200유로 이하", "cardigan", "wool", 1200);
says("200유로 이하 울소재 찾아줘", null, "wool", 200);
says("겨울 코트 200유로 이하", "coat", null, 200);
says("겨울 울 코트", "coat", "wool", null);
says("Baumwolle T-Shirt unter 30", "tshirt", "cotton", 30);
says("Schurwolle Pullover", "knit", "wool", null);
chk("a word we don't know is reported", sffParseGoal("미니멀한 울 코트").unused.includes("미니멀한"));
chk("filler words are not reported", sffParseGoal("Cos에서 200유로 이하 울소재 코트 찾아줘").unused.length === 0);

// ---- which menu links to read (links as they are on cos.com/de-de) ----
const links = ["/de-de/women/coats-and-jackets", "/de-de/women/coats-and-jackets/wool-coats", "/de-de/women/knitwear", "/de-de/women/trousers",
  "/de-de/men/coats-and-jackets", "/de-de/men/coats-and-jackets/wool-coats", "/de-de/women/t-shirts", "/de-de/women/shirts", "/de-de/women/bags", "/en-gb/women/coats-and-jackets"];
const cats = (t) => sffPickCategories(links, sffParseGoal(t), "de-de").join(" ");
chk("coats, both", cats("코트") === "/de-de/women/coats-and-jackets /de-de/men/coats-and-jackets");
chk("wool coats keep the wool entries", cats("울 코트") === "/de-de/women/coats-and-jackets /de-de/women/coats-and-jackets/wool-coats /de-de/men/coats-and-jackets /de-de/men/coats-and-jackets/wool-coats");
chk("coats, men only", cats("남자 코트") === "/de-de/men/coats-and-jackets");
chk("shirts are not t-shirts", cats("셔츠") === "/de-de/women/shirts");

// ---- product names as COS writes them ----
const fits = (t, name, yes) => chk((yes ? "" : "not ") + t + ": " + name, sffNameFits(name, sffParseGoal(t)) === yes);
fits("코트", "WOLLMANTEL MIT FISCHGRÄTENMUSTER UND GÜRTEL", true);
fits("코트", "GEPOLSTERTER DAUNENMANTEL MIT KRAGEN IN FELLOPTIK", true);
fits("코트", "LANGER STEPPMANTEL MIT CORDKRAGEN", true);
fits("코트", "DOPPELSEITIGE JACKE AUS WOLLE", false);
fits("자켓", "DOPPELSEITIGE JACKE AUS WOLLE", true);
fits("코트", "ABGERUNDETE JACKE AUS WOLL-MIX IM TRENCHCOAT-STIL", false);
fits("자켓", "STRICKJACKE AUS WOLLE", false);
fits("니트", "PULLOVER AUS KASCHMIR", true);

// ---- judging, with compositions as found on cos.com ----
const part = (type, ...f) => ({ type, fibres: f.map(([pct, name]) => ({ pct, name })) });
const lining = part("Futter", [100, "Viskose"]);
const goal = sffParseGoal("울 코트 300유로 이하"), cheap = sffParseGoal("울 코트 200유로 이하");
const P = (price, verdict, ...parts) => ({ price, verdict, parts: parts[0] ? parts : null });
chk("100% wool, 299", sffJudgeFind(P(299, "ok", part("Obermaterial", [100, "Wolle"])), goal) === "match");
chk("60 wool 40 lyocell, 279", sffJudgeFind(P(279, "ok", part("Obermaterial", [60, "Wolle"], [40, "Lyocell"])), goal) === "match");
chk("95 wool 5 polyamide is mixed", sffJudgeFind(P(299, "bad", part("Obermaterial", [95, "Wolle"], [5, "Polyamid"]), lining), goal) === "mixed");
chk("100% wool, 299, limit 200 is over", sffJudgeFind(P(299, "ok", part("Obermaterial", [100, "Wolle"])), cheap) === "over");
chk("far over is no", sffJudgeFind(P(1450, "ok", part("Obermaterial", [100, "Wolle"])), cheap) === "no");
chk("mixed and too expensive is no", sffJudgeFind(P(299, "bad", part("Obermaterial", [95, "Wolle"], [5, "Polyamid"])), cheap) === "no");
chk("cotton coat is not wool", sffJudgeFind(P(150, "ok", part("Obermaterial", [100, "Baumwolle"])), goal) === "no");
chk("wool only in the lining is not a wool coat", sffJudgeFind(P(150, "ok", part("Obermaterial", [100, "Baumwolle"]), part("Futter", [100, "Wolle"])), goal) === "no");
chk("Baumwolle counts as cotton", sffJudgeFind(P(30, "ok", part("Obermaterial", [100, "Baumwolle"])), sffParseGoal("면 티셔츠 40유로 이하")) === "match");
chk("unknown materials never match", sffJudgeFind(P(150, "unknown", null), goal) === "no");
chk("no price known + a limit is not a match", sffJudgeFind(P(null, "ok", part("Obermaterial", [100, "Wolle"])), goal) !== "match");

// ---- colours and details, typed ----
const cd = (text, colour, details, unused = []) => {
  const g = sffParseGoal(text);
  chk(text + "  ->  " + JSON.stringify(g), g.colour === colour && g.details.slice().sort().join() === details.slice().sort().join() && g.unused.join() === unused.join());
};
cd("카멜색 울 코트", "camel", []);
cd("검정 롱코트 300유로 이하", "black", ["long"]);
cd("벨트 있는 베이지 울 코트", "beige", ["belt"]);
cd("더블 버튼 네이비 코트", "navy", ["double"]);
cd("갈색 오버핏 코트", "brown", ["oversized"]);
cd("숄카라 회색 코트", "grey", ["shawl"]);
cd("black wool coat with a belt", "black", ["belt"]);
cd("double-breasted navy coat", "navy", ["double"]);
cd("schwarzer Wollmantel mit Gürtel", "black", ["belt"]);
cd("langer brauner Mantel", "brown", ["long"]);
cd("Mantel mit Schalkragen", null, ["shawl"]);
cd("미니멀한 검정 코트", "black", [], ["미니멀한"]);
chk("shop: cos", sffParseGoal("Cos에서 울 코트").shop === "cos");
chk("shop: arket", sffParseGoal("아르켓에서 울 코트").shop === "arket" && sffParseGoal("wool coat at Arket").shop === "arket");
chk("shop: none", sffParseGoal("울 코트").shop === null);

// ---- colours, as COS, Arket and Uniqlo write them ----
const col = (text, id, yes) => chk((yes ? "" : "not ") + id + ": " + text, sffColourFits(text, id) === yes);
col("SCHWARZ/FISCHGRÄTMUSTER", "black", true); col("BLACK / HERRINGBONE", "black", true);
col("NAVYBLAU", "navy", true); col("NAVYBLAU", "blue", true); col("DUNKELBLAU", "navy", false);
col("DUNKELBRAUN", "brown", true); col("BRAUN MELIERT", "brown", true); col("HELLES BEIGE", "beige", true);
col("ANTHRAZIT", "grey", true); col("Graubraun", "brown", true); col("Graubraun", "grey", true);
col("GRÜN", "green", true); col("HELLGRAU", "grey", true); col("CAMEL", "camel", true); col("BEIGE", "camel", false);
col("SCHWARZ", "brown", false); col("LEOPARDENMUSTER", "red", false); col("DUNKELROT", "red", true);

// ---- details, as COS writes them ----
const det = (p, id, yes) => chk((yes ? "" : "not ") + id + ": " + JSON.stringify(p), sffDetailFits(p, id) === yes);
det({ name: "WOLLMANTEL MIT FISCHGRÄTENMUSTER UND GÜRTEL" }, "belt", true);
det({ name: "MANTEL AUS WOLLE", text: "Seitentaschen und einen abnehmbaren Gürtel, mit dem" }, "belt", true);
det({ name: "MANTEL AUS WOLLE", text: "Gerader Schnitt ohne Gürtel" }, "belt", false);
det({ name: "MANTEL", text: '{"style":["Wickelschnitt","Doppelreihig"],"length":"Lang"}' }, "double", true);
det({ name: "MANTEL", text: '{"style":["Wickelschnitt"],"length":"Lang"}' }, "long", true);
det({ name: "KURZMANTEL AUS DOUBLEFACE-WOLLE" }, "short", true);
det({ name: "MANTEL", text: "Langärmeliger Mantel, lang geschnittene Ärmel" }, "long", false);
det({ name: "OVERSIZED-MANTEL AUS DOUBLEFACE-WOLLE" }, "oversized", true);

// ---- reading a category page ----
const cosList = 'x"filters":[],"items":[{"categories":["a"],"lowestPrice":"€239,20","name":"WOLLMANTEL MIT GÜRTEL","price":"€299,00","priceAsNumber":299,"sku":"1366512001","totalStock":1,"uri":"belted-coat-black-1366512001","variantName":"BLACK / HERRINGBONE","variantSwatches":[{"name":"SCHWARZ/FISCHGRÄTMUSTER"},{"name":"BEIGE/FISCHGRÄTENMUSTER"}]},{"categories":["a"],"name":"MANTEL B","priceAsNumber":279,"sku":"1360253002","totalStock":0,"uri":"coat-b-1360253002","variantName":"DARK BROWN","variantSwatches":[]}],"rest":1';
const ci = sffListItems(cosList);
chk("COS list: two products", ci.length === 2);
chk("COS list: the price is 299, not the 30-day low of 239", ci[0].price === 299);
chk("COS list: other colours known", ci[0].otherColours.join() === "SCHWARZ/FISCHGRÄTMUSTER,BEIGE/FISCHGRÄTENMUSTER" && ci[0].moreColours);
chk("COS list: sold out", ci[0].available && !ci[1].available);
const arketList = '"products":[{"available":true,"lowestPrice":[{"price":"€ 249.00","priceAsNumber":249}],"name":"Mantel aus Wollmischung mit Gürtel","price":"€ 299.00","priceAsNumber":299,"relatedProductsCount":1,"sku":"1361572002","uri":"wool-blend-belted-coat-mole-1361572002","var_swatches":[{"hex":"#5e4b41"},{"hex":"#171716"}],"variantName":"Beige"}]';
const ai = sffListItems(arketList);
chk("Arket list: read, price 299", ai.length === 1 && ai[0].price === 299 && ai[0].colour === "Beige" && ai[0].moreColours);
chk("a page without product data", sffListItems('<html>"items":[{"label":"Home"}]</html>').length === 0);

// ---- Arket's material line ----
const ap = sffPartsFromText("Obermaterial: Wolle 75%, Polyamid 25% / Futter: Viskose 100%");
chk("Arket material: two parts", ap && ap.length === 2 && ap[0].type === "Obermaterial" && ap[1].type === "Futter");
chk("Arket material: fibres", ap && JSON.stringify(ap[0].fibres) === '[{"name":"Wolle","pct":75},{"name":"Polyamid","pct":25}]');
chk("Arket material: percent first", JSON.stringify(sffPartsFromText("100% Baumwolle")) === '[{"type":"","fibres":[{"name":"Baumwolle","pct":100}]}]');
chk("Arket material: none", sffPartsFromText("Weich und warm") === null);

// ---- judging with colour and details ----
{
  const g = sffParseGoal("벨트 있는 검정 울 코트 300유로 이하");
  const base = { name: "MANTEL AUS WOLLE MIT GÜRTEL", colour: "SCHWARZ", price: 279, verdict: "ok", parts: [part("Obermaterial", [100, "Wolle"])] };
  chk("black belted wool coat fits", sffJudgeFind(base, g) === "match");
  chk("same coat in brown does not", sffJudgeFind({ ...base, colour: "BRAUN" }, g) === "no");
  chk("same coat without a belt does not", sffJudgeFind({ ...base, name: "MANTEL AUS WOLLE" }, g) === "no");
}

// ---- every setting the extension reads back must be in the list it loads (the "labels only" bug) ----
const src = fs.readFileSync(__dirname + "/content.js", "utf8");
const loaded = src.match(/storage\.local\.get\(\[CACHE_KEY([^\]]*)\]/)[1];
for (const key of new Set([...src.matchAll(/(?<![\w.])d\.(\w+)/g)].map((m) => m[1]))) {
  if (["enabled", "hideUnverified", "labelOnly", "offHosts", "forceHosts", "sffPaused", "sffDeepHosts2"].includes(key)) chk("setting is loaded on a new page: " + key, loaded.includes('"' + key + '"'));
}

// Uniqlo
chk("Uniqlo named in Korean", sffParseGoal("유니클로 검정 울 코트").shop === "uniqlo" && sffParseGoal("유니클로 검정 울 코트").unused.length === 0);
chk("Uniqlo named in German", sffParseGoal("Wollmantel bei Uniqlo").shop === "uniqlo");
{
  const s = "Oberstoff: 33% Wolle, 30% Polyester - Recycelte Fasern, 20% Nylon, 17% Polyester/ Ärmel Futter: 100% Polyester/ Taschenfutterstoff: Aussenseite: 100% Polyester/ Taschenfutterstoff: Innenseite: 33% Wolle, 30% Polyester - Recycelte Fasern, 20% Nylon, 17% Polyester";
  const p = sffUniqloParts(s);
  chk("Uniqlo material: four parts", p && p.length === 4);
  chk("Uniqlo material: the outer fabric ends before the lining", p[0].type === "Oberstoff" && p[0].fibres.map((f) => f.pct).join() === "33,30,20,17");
  chk("Uniqlo material: a part name with a colon in it", /futter/i.test(p[2].type) && p[2].fibres[0].pct === 100);
  chk("a 33% wool coat is not a wool coat, whatever its pockets are made of", sffJudgeFind({ price: 109.9, verdict: "bad", parts: p }, sffParseGoal("울 코트")) === "low");
  chk("and over the price limit it is not shown at all", sffJudgeFind({ price: 109.9, verdict: "bad", parts: p }, sffParseGoal("울 코트 100유로 이하")) === "no");
  chk("Uniqlo material: one plain line", JSON.stringify(sffUniqloParts("100% Wolle")) === '[{"type":"","fibres":[{"name":"Wolle","pct":100}]}]');
  chk("Uniqlo material: none", sffUniqloParts("Weich und warm") === null);
}
{
  const c = (code, name, f) => ({ displayCode: code, name, filterCode: f });
  const item = (o) => '"k":{"product":' + JSON.stringify(Object.assign({ colors: [c("39", "DUNKELBRAUN", "BROWN"), c("09", "SCHWARZ", "BLACK")], images: { main: { "09": { image: "https://img/09.jpg" } } }, name: "Wollmix Mantel (lang)", prices: { guest: { base: { value: 129.9 }, promo: null } }, productId: "E487423-000", priceGroup: "00", storeStockOnly: false }, o)) + "}";
  const l = sffUniqloItems("{" + item({}) + "}");
  chk("Uniqlo list: one entry per colour", l.length === 2 && l[1].sku === "E487423-000-00-09");
  chk("Uniqlo list: colour, picture and address of that colour", sffColourFits(l[1].colour, "black") && !sffColourFits(l[0].colour, "black") && l[1].image === "https://img/09.jpg" && l[1].path === "/de/de/products/E487423-000/00?colorDisplayCode=09");
  chk("Uniqlo list: brown", sffColourFits(l[0].colour, "brown"));
  chk("Uniqlo list: sale price wins", sffUniqloItems(item({ prices: { guest: { base: { value: 49.9 }, promo: { value: 34.9 } } } }))[0].price === 34.9);
  chk("Uniqlo list: store-only is not available", sffUniqloItems(item({ storeStockOnly: true }))[0].available === false);
}

chk("5% wool is not worth showing for a wool coat", sffJudgeFind({ price: 119, verdict: "bad", parts: [{ type: "", fibres: [{ pct: 52, name: "polyester" }, { pct: 43, name: "baumwolle" }, { pct: 5, name: "wolle" }] }] }, sffParseGoal("울 코트")) === "no");
// Zara
chk("Zara named in Korean", sffParseGoal("자라 검정 울 코트").shop === "zara" && sffParseGoal("자라에서 검정 울 코트").unused.length === 0);
chk("Zara named in German", sffParseGoal("Wollmantel bei Zara").shop === "zara");
{
  const menu = ["damen-jacken-maentel-l1184", "damen-maentel-wolle-l1840", "damen-maentel-schwarz-l1837", "damen-jacken-l1114", "damen-strickwaren-l1152", "damen-strickwaren-cardigans-l1156",
    "herren-jacken-maentel-l715", "herren-jacken-maentel-maentel-l719", "herren-jacken-maentel-trenchcoats-l728", "herren-jacken-l640", "herren-strickwaren-l681", "kinder-maedchen-jacken-maentel-l394"].map((s) => "https://www.zara.com/de/de/" + s + ".html?v1=1");
  const z = (t) => sffZaraCategories(menu, sffParseGoal(t)).map((p) => p.replace(/\/de\/de\/|-l\d+\.html/g, "")).join(" ");
  chk("Zara menu: wool coats", z("울 코트") === "damen-maentel-wolle herren-jacken-maentel-maentel");
  chk("Zara menu: coats", z("코트") === "damen-jacken-maentel herren-jacken-maentel-maentel");
  chk("Zara menu: women's jackets", z("여성 자켓") === "damen-jacken");
  chk("Zara menu: knitwear", z("니트") === "damen-strickwaren herren-strickwaren");
}
{
  const col = (id, pid, name, price, a = "in_stock") => ({ id, productId: pid, name, price, availability: a, xmedia: [{ url: "https://img/x.jpg?w={width}" }] });
  const list = 'x"productGroups":' + JSON.stringify([{ elements: [{ commercialComponents: [{ type: "Product", name: "MANTEL MIT WOLLE", price: 11900, seo: { keyword: "mantel-mit-wolle", seoProductId: "02745319" },
    detail: { colors: [col("800", 621, "Schwarz", 11900), col("706", 622, "Kamel", 5397), col("742", 623, "Grau", 7995, "out_of_stock")] } }] }, { commercialComponents: [{ type: "Bundle" }] }] }]);
  const l = sffZaraItems(list);
  chk("Zara list: one entry per colour", l.length === 3 && l.every((i) => i.group === "02745319"));
  chk("Zara list: cents become euros, per colour", l[0].price === 119 && l[1].price === 53.97);
  chk("Zara list: address of that colour", l[1].path === "/de/de/mantel-mit-wolle-p02745319.html?v1=622");
  chk("Zara list: sold out", l[0].available && !l[2].available);
  chk("Zara list: picture size filled in", l[0].image === "https://img/x.jpg?w=352");
  const page = '<script type="application/ld+json">' + JSON.stringify({ "@type": "ProductGroup", description: "Mantel aus Wolle. Bindegürtel.", additionalProperty: [{ propertyID: "Composition", name: "AUSSEN", value: "52% wolle, 43% polyester, 5% andere fasern" }, { propertyID: "Composition", name: "FUTTER", value: "100% viskose" }], hasVariant: [{ sku: "622-706-1", offers: { price: "53.97" } }] }) + "</script>";
  const p = sffZaraProduct(page, "/de/de/x-p02745319.html?v1=622");
  chk("Zara product: outer fabric and lining", p && p.parts.length === 2 && p.parts[0].type === "AUSSEN" && p.parts[0].fibres[0].pct === 52 && p.parts[1].type === "FUTTER");
  chk("Zara product: price of that colour", p.price === 53.97);
  chk("Zara product: 52% wool with polyester is mixed", sffJudgeFind({ price: 119, verdict: "bad", parts: p.parts }, sffParseGoal("울 코트")) === "mixed");
  chk("Zara product: the belt is in the description", sffDetailFits({ name: "MANTEL", text: p.text }, "belt"));
  chk("Zara product: a page without the block", sffZaraProduct("<html></html>", "/x") === null);
}

// Zalando
chk("Zalando named", sffParseGoal("잘란도에서 울 코트").shop === "zalando" && sffParseGoal("zalando wollmantel").shop === "zalando");
{
  const links = ["/womens-clothing-jackets-coats/", "/womens-clothing-wool-coats/", "/mens-clothing-coats/", "/womens-clothing-jackets/", "/mens-clothing-jackets/", "/womens-clothing-pullovers-and-cardigans/", "/womens-clothing-jackets-coats/abercrombie-and-fitch/", "/kids-clothing-coats/"];
  const z = (t) => sffZalandoCategories(links, sffParseGoal(t)).join(" ");
  chk("Zalando menu: wool coats", z("울 코트") === "/womens-clothing-wool-coats/ /mens-clothing-coats/");
  chk("Zalando menu: women's coats", z("여성 코트") === "/womens-clothing-jackets-coats/");
  chk("Zalando menu: knitwear, men have no entry", z("니트") === "/womens-clothing-pullovers-and-cardigans/");
  chk("Zalando menu: a German-language menu is not guessed at", sffZalandoCategories(["/damen-bekleidung-maentel/"], sffParseGoal("코트")).length === 0);
}
{
  const rec = (sku, o) => '"product":' + JSON.stringify(Object.assign({ id: "ern:product::" + sku, sku, name: "Classic Wool coat - Classic coat - black", navigationTargetGroup: "WOMEN", silhouette: "COAT", brand: { name: "& OTHER STORIES" }, condition: null,
    displayPrice: { trackingCurrentAmount: 249, displayMode: "BLACK_PRICE" }, mediumDefaultMedia: { uri: "https://img/x.jpg" } }, o));
  const hrefs = ["https://en.zalando.de/and-other-stories-classic-wool-coat-black-a1n21u006-q11.html", "/pepe-jeans-mikaela-steel-blue-pe121u0d9-k11.html", "/second-hand-coat-black-sh121u000-q11.html"];
  const page = "{" + rec("A1N21U006-Q11", {}) + "," + rec("PE121U0D9-K11", { name: "MIKAELA SET - Short coat - steel blue", brand: { name: "Pepe Jeans" }, displayPrice: { trackingCurrentAmount: 123.43, displayMode: "TWO_PRICES" } }) + "," + rec("SH121U000-Q11", { condition: { kind: "PRE_OWNED" } }) + "," + rec("NOLINK0000-Q11", {}) + "}";
  const l = sffZalandoItems(page, hrefs);
  chk("Zalando list: two usable articles (not pre-owned, with an address)", l.length === 2);
  chk("Zalando list: brand in the title, colour from the name's end", l[0].title === "& OTHER STORIES – Classic Wool coat" && l[0].colour === "black" && l[1].colour === "steel blue");
  chk("Zalando list: price is the number, address from the page's links", l[0].price === 249 && l[1].price === 123.43 && l[0].path === "/and-other-stories-classic-wool-coat-black-a1n21u006-q11.html");
  chk("Zalando list: a model called only ADULT is shown by what it is", sffZalandoItems("{" + rec("MA121U2CP-Q11", { name: "ADULT - Classic coat - black", brand: { name: "Mango" } }) + "}", ["/mango-adult-classic-coat-black-ma121u2cp-q11.html"])[0].title === "Mango – Classic coat");
  chk("Zalando list: the colour variants of one model are one group", l[0].group === "A1N21U006");
  chk("Zalando list: a coat by name", sffNameFits(l[0].name, sffParseGoal("코트")) && sffColourFits(l[1].colour, "blue"));
  const attrs = '{"__typename":"ProductAttributeKeyValue","key":"Outer fabric material","value":"100% wool"},{"__typename":"ProductAttributeKeyValue","key":"Lining","value":"55% polyester, 45% viscose"},{"__typename":"ProductAttributeKeyValue","key":"Care instructions","value":"Do not wash"}';
  const p = sffZalandoParts(attrs);
  chk("Zalando material: outer fabric and lining", p && p.length === 2 && p[0].fibres[0].pct === 100 && p[1].type === "Lining" && p[1].fibres.length === 2);
  chk("Zalando material: in German", sffZalandoParts('"key":"Obermaterial","value":"100% Wolle"},{"key":"Futter","value":"100% Viskose"').length === 2);
  chk("Zalando: 100% wool with a polyester lining: the outside is fine, the note says why it is not natural", sffLiningNote(p) === "Lining: 55% polyester, 45% viscose");
  chk("Zalando: the note does not appear when the outside has plastic too", sffLiningNote([{ type: "Outer", fibres: [{ name: "polyester", pct: 100 }] }, { type: "Lining", fibres: [{ name: "polyester", pct: 100 }] }]) === "");
  chk("Zalando: no note without plastic in the lining", sffLiningNote([{ type: "Outer", fibres: [{ name: "wool", pct: 100 }] }, { type: "Lining", fibres: [{ name: "viscose", pct: 100 }] }]) === "");
}

// the sentence in other languages
{
  const cases = [
    ["manteau en laine noir pour femme moins de 300 €", "coat", "wool", "black", "women", 300],
    ["abrigo de lana negro para mujer hasta 300 euros", "coat", "wool", "black", "women", 300],
    ["cappotto di lana nero da donna fino a 300 €", "coat", "wool", "black", "women", 300],
    ["zwarte wollen jas voor dames onder 300 euro", "coat", "wool", "black", "women", 300],
    ["casaco de lã preto para mulher até 300 €", "coat", "wool", "black", "women", 300],
    ["黒のウールコートを探して 300ユーロ以下", "coat", "wool", "black", null, 300],
    ["黑色羊毛大衣 300欧元以下", "coat", "wool", "black", null, 300],
    ["pull en cachemire gris homme", "knit", "cashmere", "grey", "men", null],
    ["vestido de seda azul marino", "dress", "silk", "navy", null, null],
    ["katoenen trui heren", "knit", "cotton", null, "men", null],
  ];
  for (const [text, type, material, colour, gender, max] of cases) {
    const g = sffParseGoal(text);
    chk("understood: " + text, g.type === type && g.material === material && g.colour === colour && g.gender === gender && g.max === max && g.unused.length === 0);
  }
}

// turtleneck
{
  const g = sffParseGoal("50유로 미만 캐시미어 터틀넥");
  chk("turtleneck: a cashmere knit with the neck as a detail", g.type === "knit" && g.material === "cashmere" && g.max === 50 && g.details.includes("turtle") && g.unused.length === 0);
  chk("turtleneck in German and English", sffParseGoal("Rollkragenpullover aus Kaschmir").details.includes("turtle") && sffParseGoal("black turtleneck").type === "knit");
  chk("turtleneck: found by the name in the shop", sffDetailFits({ name: "Rollkragenpullover aus Kaschmir", text: "" }, "turtle") && !sffDetailFits({ name: "Pullover mit V-Ausschnitt", text: "" }, "turtle"));
}

// typing mistakes and look-alike words
{
  const ok = (text, type, material, colour, nGuessed) => {
    const g = sffParseGoal(text);
    chk("typo understood: " + text, g.type === type && g.material === material && g.colour === colour && g.unused.length === 0 && (nGuessed == null || g.guessed.length === nGuessed));
  };
  ok("카시미어 터틀넥 50유로 미만", "knit", "cashmere", null);
  ok("검정 울 코드", "coat", "wool", "black", 1);
  ok("cashmer pulover", "knit", "cashmere", null);
  ok("Kaschmier Rolkragenpullover schwarz", "knit", "cashmere", "black");
  ok("점퍼 회색", "jacket", null, "grey", 0);
  ok("풀오버 캐시미어", "knit", "cashmere", null, 0);
  const lined = sffParseGoal("black coat lined"), cool = sffParseGoal("black coat cool");
  chk("a real word that only looks like a material is not guessed (lined, cool)", lined.material === null && lined.unused.includes("lined") && cool.material === null && cool.unused.includes("cool"));
  chk("two equally close meanings are not guessed (blak)", sffParseGoal("blak wool coat").colour === null);
  chk("the edit distance counts a swapped pair as one mistake", sffEditDistance("mantle", "mantel") === 1);
}

// new garments, and help for words nobody knows
{
  const t = (text) => { const g = sffParseGoal(text); return [g.type, g.material, g.colour].join("/"); };
  chk("parka", t("검정 파카") === "parka//black");
  chk("padded coat in several languages", ["롱패딩", "daunenjacke", "down jacket", "doudoune", "piumino"].every((w) => sffParseGoal(w).type === "puffer"));
  chk("hoodie, sweatshirt and the Korean/Japanese/French words for it", ["후디", "맨투맨", "sweatshirt", "パーカー", "sweat à capuche", "kapuzenpullover"].every((w) => sffParseGoal(w).type === "hoodie"));
  chk("fleece, vest and shorts", sffParseGoal("후리스").type === "fleece" && sffParseGoal("조끼").type === "vest" && sffParseGoal("daunenweste").type === "vest" && sffParseGoal("shorts leinen").type === "shorts");
  chk("alpaca is a material, not a parka (알파카 contains 파카)", t("알파카 니트") === "knit/alpaca/");
  chk("informal words: bomber, 바람막이, joggers", sffParseGoal("bomber").type === "jacket" && sffParseGoal("바람막이").type === "jacket" && sffParseGoal("joggers").type === "trousers");
  const help = sffHelp("blak wool");
  chk("help names the unknown word", help.length === 1 && help[0].from === "blak" && help[0].words.includes("black"));
  chk("a misspelt garment is now simply understood", sffParseGoal("코우트 검정").type === "coat" && sffHelp("코우트 검정").length === 0);
  chk("help is quiet about words that carry no wish", sffHelp("검정 울 코트 찾아줘").length === 0);
  chk("replacing the word", sffReplaceWord("Blak wool coat", "blak", "black") === "black wool coat");
}


// ---- connectors, percentages, several materials/colours, wider vocabulary ----
{
  const g = sffParseGoal("100% 울이나 캐시미어 코트");
  chk("'100% 울이나 캐시미어': nothing left unknown", g.unused.length === 0);
  chk("'울이나 캐시미어' gives both materials", g.materials.join() === "wool,cashmere" && g.minPct === 100 && g.type === "coat");
  chk("'100%,' '이나' alone are not unknown words", sffParseGoal("100%, 이나").unused.length === 0);
  chk("80% or more", sffParseGoal("울 80% 이상 코트").minPct === 80);
  chk("pure word means 100%", sffParseGoal("reine Wolle Mantel").minPct === 100 && sffParseGoal("순면 티셔츠").minPct === 100);
  chk("several colours", sffParseGoal("검정이나 회색 울 코트").colours.join() === "black,grey");
  chk("German 'oder' between colours", sffParseGoal("Wollmantel schwarz oder grau").colours.join() === "black,grey");
  chk("Korean polite request words ignored", sffParseGoal("울 코트를 찾아주세요 좀 따뜻한 걸로").unused.length === 0);
  chk("knitted cardigan is a cardigan", sffParseGoal("mustard knitted cardigan").type === "cardigan");
  chk("giubbotto piumino is a puffer", sffParseGoal("giubbotto piumino blu navy donna").type === "puffer");
  chk("Dutch filler 'van'", sffParseGoal("truien van merinowol heren").unused.length === 0);
  chk("compound colour 'kaffeebraune'", sffParseGoal("kaffeebraune lederjacke").colours.join() === "brown");
  chk("compound '캐시미어터틀넥'", sffParseGoal("캐시미어터틀넥").materials[0] === "cashmere" && sffParseGoal("캐시미어터틀넥").details.includes("turtle"));
  chk("mountain parka (ja) is a jacket", sffParseGoal("マウンテンパーカー 黒 メンズ").type === "jacket");
  chk("burgundy is red, wine is red", sffParseGoal("burgundy cardigan").colours[0] === "red" && sffParseGoal("와인색 가디건").colours[0] === "red");
  chk("chamarra is a jacket, polerón a hoodie", sffParseGoal("chamarra de lana").type === "jacket" && sffParseGoal("polerón negro").type === "hoodie");
  const wool = (pct, lining) => ({ verdict: "ok", price: 100, colour: "black", parts: [{ type: "Outer", fibres: [{ name: "Wool", pct }, { name: "Polyamide", pct: 100 - pct }] }] });
  const need = sffParseGoal("100% wool coat");
  chk("100% asks for all wool", sffJudgeFind(wool(100), need) !== "no" && sffJudgeFind(wool(80), need) === "low" && sffJudgeFind(wool(10), need) === "no");
  const either = sffParseGoal("wool or cashmere coat");
  const mixed = { verdict: "ok", price: 100, colour: "black", parts: [{ type: "Outer", fibres: [{ name: "Wool", pct: 30 }, { name: "Cashmere", pct: 30 }, { name: "Polyamide", pct: 40 }] }] };
  chk("wool plus cashmere count together", sffJudgeFind(mixed, either) !== "no" && sffJudgeFind(mixed, sffParseGoal("wool coat")) === "low");
}

// ---- "without plastic" ----
for (const s of ["여성옷 가디건 플라스틱 섞인 거 빼고 추천", "without plastics cardigan women", "plastic-free cardigan", "Strickjacke ohne Kunstfaser", "manteau sans polyester", "cárdigan sin plástico", "プラスチックなし カーディガン", "不含塑料 开衫", "폴리에스터 없는 가디건"])
  chk("no plastic understood: " + s, sffParseGoal(s).noPlastic === true && sffParseGoal(s).unused.length === 0);
chk("'cardigan with wool' is not no-plastic", sffParseGoal("cardigan with wool").noPlastic === false);
{
  const g = sffParseGoal("wool cardigan without plastic");
  const p = { verdict: "bad", price: 50, colour: "", parts: [{ type: "Outer", fibres: [{ name: "Wool", pct: 70 }, { name: "Polyamide", pct: 30 }] }] };
  chk("plastic mixed in is left out when asked", sffJudgeFind(p, g) === "no" && sffJudgeFind(p, sffParseGoal("wool cardigan")) === "mixed");
}
console.log("\n" + failures + " failures");
process.exit(failures ? 1 : 0);
