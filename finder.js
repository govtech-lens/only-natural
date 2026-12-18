// "Find me a black wool coat under 300 euros" - looks through the shop for you and shows what fits in a panel.
// It runs in the shop's own tab (the shops are listed in goal.js) and reads the same pages a visitor would open.
//
// Shops refuse visitors who open a great many pages in a short time, so the point is to open few:
//   - price, colour and stock are already in the category page's data: whatever fails there is never opened
//   - the colours of one garment are one garment: it is opened once
//   - reading a product page stops as soon as its material list has arrived
//   - what was read is remembered for a week
//   - one press opens a limited number of products; "look further" opens the next ones
// When a shop says no anyway, the search stops and shows what it has. It does not try to get round that.

(function () {
  // How each shop is read. Name and address of the shops are in goal.js; a shop without list/read uses the common way.
  const WAYS = {
    cos: { menus: (locale, genders) => genders.map((g) => "/" + locale + "/" + g) },
    arket: { menus: (locale) => ["/" + locale + "/"] },
    uniqlo: { list: uniqloList, read: uniqloRead },
    zara: { list: zaraList, read: zaraRead, gap: 900, reads: 12 },
    zalando: { list: zalandoList, read: zalandoRead, gap: 1000, reads: 10 },
  };
  const known = SFF_GOAL_SHOPS.find((s) => s.host.test(location.hostname));
  if (!known || !WAYS[known.id]) return;
  const shop = { ...known, ...WAYS[known.id] };

  const MAX_PAGES = 6;        // list pages read per category
  const READS = shop.reads || 16;   // product pages opened per press
  const AT_ONCE = 2;
  const GAP_MS = shop.gap || 500;   // pause between two requests of the same worker
  const TIMEOUT_MS = 15000;   // a page that has not arrived by then is given up
  const LIST_KEY = "sffFindLists", LIST_MINUTES = 30, LIST_MAX = 12;
  const HANDOFF_KEY = "sffFind";
  const CACHE_KEY = "sffFindCache", CACHE_DAYS = 7, CACHE_MAX = 400, CACHE_VER = 2;

  const TEXT = {
    ko: {
      lists: "{shop} 둘러보는 중…", reading: "소재 확인 중… {done}/{total}",
      match: "딱 맞아요", mixed: "소재는 울 같은데 플라스틱이 섞였어요", mixedAny: "가격은 맞는데 플라스틱이 섞였어요", over: "조건은 맞는데 조금 비싸요", noPlastic: "플라스틱 없이", low: "들어 있긴 한데 원하신 비율에는 못 미쳐요",
      none: "조건에 다 맞는 옷은 {shop}에 없어요", noneYet: "지금까지 본 것 중에는 다 맞는 옷이 없어요", nothing: "비슷한 옷도 찾지 못했어요",
      capped: "{shop}는 목록의 앞부분만 볼 수 있어서 못 본 옷이 있을 수 있어요. 색이나 소재를 같이 적으면 더 많이 볼 수 있어요",
      needType: "어떤 옷인지 적어주세요. 예) 검정 울 코트 300유로 이하", noCats: "{shop}에서 이 종류의 메뉴를 찾지 못했어요",
      blocked: "{shop}에서 잠시 접속을 막았어요. 10분쯤 뒤에 다시 해주세요", partial: "{shop}에서 중간에 접속을 막아서, 그때까지 찾은 것만 보여드려요", error: "찾는 중에 문제가 생겼어요. 다시 해주세요",
      unused: "이 말은 아직 못 알아들어요: {x}", didYou: "혹시 이 말인가요?", kinds: "찾을 수 있는 옷: 코트, 재킷, 패딩, 파카, 니트, 가디건, 후디, 후리스, 조끼, 셔츠, 티셔츠, 바지, 청바지, 반바지, 원피스, 치마, 목도리", guessed: "‘{from}’는 ‘{to}’로 읽었어요", checked: "{n}벌 확인했어요", failed: "{n}벌은 읽지 못했어요",
      edit: "예) 검정 울 코트 300유로 이하", go: "다시 찾기",
      more: "더 찾아보기 ({n}벌 남음)", close: "닫기", upTo: "{x}유로 이하", soldOut: "품절",
      women: "여성", men: "남성",
      coat: "코트", puffer: "패딩", parka: "파카", hoodie: "후디", fleece: "후리스", vest: "조끼", shorts: "반바지", alpaca: "알파카", mohair: "모헤어", jacket: "재킷", knit: "니트", cardigan: "가디건", tshirt: "티셔츠", shirt: "셔츠", trousers: "바지", jeans: "청바지", dress: "원피스", skirt: "치마", scarf: "목도리",
      wool: "울", cashmere: "캐시미어", cotton: "면", linen: "린넨", silk: "실크", leather: "가죽",
      black: "검정", white: "흰색", grey: "회색", beige: "베이지", camel: "카멜", brown: "갈색", navy: "네이비", blue: "파랑", green: "초록", red: "빨강", pink: "분홍", purple: "보라", yellow: "노랑", orange: "주황",
      double: "더블 버튼", turtle: "터틀넥", belt: "벨트", hood: "후드", shawl: "숄 칼라", oversized: "오버사이즈", long: "롱", short: "숏",
    },
    de: {
      lists: "{shop} wird durchsucht…", reading: "Materialien werden geprüft… {done}/{total}",
      match: "Passt", mixed: "Preis passt, aber mit Kunstfaser", mixedAny: "Preis passt, aber mit Kunstfaser", over: "Passt, aber etwas teurer", noPlastic: "ohne Kunstfaser", low: "Drin, aber weniger als gewünscht",
      none: "Bei {shop} passt nichts auf alles", noneYet: "Bisher passt nichts auf alles", nothing: "Auch nichts Ähnliches gefunden",
      capped: "Bei {shop} ist nur der Anfang der Liste lesbar, es kann mehr geben. Mit Farbe oder Material findest du mehr",
      needType: "Was suchst du? z. B. schwarzer Wollmantel bis 300 €", noCats: "Bei {shop} keine Kategorie dafür gefunden",
      blocked: "{shop} blockiert gerade. Bitte in etwa 10 Minuten erneut versuchen", partial: "{shop} hat zwischendurch blockiert. Hier ist, was bis dahin gefunden wurde", error: "Etwas ist schiefgelaufen. Bitte erneut versuchen",
      unused: "Das verstehe ich noch nicht: {x}", didYou: "Meinst du vielleicht:", kinds: "Ich suche: Mantel, Jacke, Daunenjacke, Parka, Strick, Strickjacke, Hoodie, Fleece, Weste, Hemd, T-Shirt, Hose, Jeans, Shorts, Kleid, Rock, Schal", guessed: "„{from}“ habe ich als „{to}“ gelesen", checked: "{n} Teile geprüft", failed: "{n} konnten nicht gelesen werden",
      edit: "z. B. schwarzer Wollmantel bis 300 €", go: "Suchen",
      more: "Weitersuchen ({n} übrig)", close: "Schließen", upTo: "bis {x} €", soldOut: "ausverkauft",
      women: "Damen", men: "Herren",
      coat: "Mantel", puffer: "Daunenjacke", parka: "Parka", hoodie: "Hoodie", fleece: "Fleece", vest: "Weste", shorts: "Shorts", alpaca: "Alpaka", mohair: "Mohair", jacket: "Jacke", knit: "Strick", cardigan: "Strickjacke", tshirt: "T-Shirt", shirt: "Hemd / Bluse", trousers: "Hose", jeans: "Jeans", dress: "Kleid", skirt: "Rock", scarf: "Schal",
      wool: "Wolle", cashmere: "Kaschmir", cotton: "Baumwolle", linen: "Leinen", silk: "Seide", leather: "Leder",
      black: "schwarz", white: "weiß", grey: "grau", beige: "beige", camel: "camel", brown: "braun", navy: "navy", blue: "blau", green: "grün", red: "rot", pink: "rosa", purple: "lila", yellow: "gelb", orange: "orange",
      double: "zweireihig", turtle: "Rollkragen", belt: "Gürtel", hood: "Kapuze", shawl: "Schalkragen", oversized: "oversized", long: "lang", short: "kurz",
    },
    en: {
      lists: "Looking through {shop}…", reading: "Checking materials… {done}/{total}",
      match: "These fit", mixed: "Right price, but with plastic mixed in", mixedAny: "Right price, but with plastic mixed in", over: "Fits, but a bit over your price", noPlastic: "no plastic", low: "It is in there, but less than you asked for",
      none: "Nothing at {shop} fits everything", noneYet: "Nothing fits everything so far", nothing: "Nothing close either",
      capped: "Only the first part of {shop}'s list can be read, so there may be more. Adding a colour or material shows more",
      needType: "What are you looking for? e.g. black wool coat under 300", noCats: "{shop} has no menu entry for this",
      blocked: "{shop} is refusing requests for a moment. Try again in about 10 minutes", partial: "{shop} stopped answering halfway. This is what was found until then", error: "Something went wrong. Please try again",
      unused: "I don't understand this yet: {x}", didYou: "Did you mean:", kinds: "I can look for: coat, jacket, puffer, parka, knitwear, cardigan, hoodie, fleece, vest, shirt, T-shirt, trousers, jeans, shorts, dress, skirt, scarf", guessed: "Read “{from}” as “{to}”", checked: "{n} items checked", failed: "{n} could not be read",
      edit: "e.g. black wool coat up to 300 €", go: "Search",
      more: "Look further ({n} left)", close: "Close", upTo: "up to {x} €", soldOut: "sold out",
      women: "women", men: "men",
      coat: "coat", puffer: "puffer jacket", parka: "parka", hoodie: "hoodie", fleece: "fleece", vest: "vest", shorts: "shorts", alpaca: "alpaca", mohair: "mohair", jacket: "jacket", knit: "knitwear", cardigan: "cardigan", tshirt: "T-shirt", shirt: "shirt", trousers: "trousers", jeans: "jeans", dress: "dress", skirt: "skirt", scarf: "scarf",
      wool: "wool", cashmere: "cashmere", cotton: "cotton", linen: "linen", silk: "silk", leather: "leather",
      black: "black", white: "white", grey: "grey", beige: "beige", camel: "camel", brown: "brown", navy: "navy", blue: "blue", green: "green", red: "red", pink: "pink", purple: "purple", yellow: "yellow", orange: "orange",
      double: "double-breasted", turtle: "turtleneck", belt: "belt", hood: "hood", shawl: "shawl collar", oversized: "oversized", long: "long", short: "short",
    },
  };
  const t = (key, vars) => sffFill((TEXT[sffLang()] || TEXT.en)[key], { shop: shop.name, ...vars });

  let run = null;   // the search that is going on
  let ui = null;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function finish(me) {
    if (run === me) globalThis.sffFinding = false;
  }

  let lastText = "";
  function panel() {
    if (ui) ui.host.remove();
    const host = el("div");
    host.id = "sff-finder";
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;top:0;right:0;";
    const root = host.attachShadow({ mode: "open" });
    // Shops listen for keys on the whole page (space and arrows scroll or move a gallery, and are cancelled there). To the page our box looks like
    // a plain <div>, so those keys would never reach the text field. Keys typed in the panel stay in the panel.
    for (const type of ["keydown", "keyup", "keypress"]) host.addEventListener(type, (e) => e.stopPropagation());
    const style = el("style");
    style.textContent = `
      .p { position: fixed; top: 12px; right: 12px; bottom: 12px; width: min(360px, calc(100vw - 24px)); box-sizing: border-box; overflow-y: auto;
           background: #f5edd8; color: #1e4838; border: 1.5px solid #1e4838; border-radius: 16px; padding: 16px;
           font: 14px/1.4 "Trebuchet MS", "Segoe UI", Arial, sans-serif; box-shadow: 0 8px 30px rgba(0,0,0,.18); }
      .top { display: flex; justify-content: space-between; align-items: center; }
      .brand { font: 700 13px Georgia, serif; letter-spacing: .16em; text-transform: uppercase; }
      .x { border: 0; background: none; color: inherit; font-size: 26px; line-height: 1; cursor: pointer; padding: 4px 8px; }
      .ask { display: flex; gap: 6px; margin-top: 10px; }
      .ask input { flex: 1; min-width: 0; box-sizing: border-box; border: 1.5px solid #1e4838; border-radius: 40px; padding: 8px 12px; background: #fffaf0; color: inherit; font: 13px "Trebuchet MS", "Segoe UI", Arial, sans-serif; }
      .ask button { border: 0; border-radius: 40px; padding: 8px 14px; cursor: pointer; background: #1e4838; color: #f5edd8; font: 600 13px "Trebuchet MS", "Segoe UI", Arial, sans-serif; }
      .sug { border: 1.5px solid #1e4838; background: none; color: inherit; border-radius: 20px; padding: 3px 10px; margin: 2px 4px 2px 0; font: 600 12.5px "Trebuchet MS", "Segoe UI", Arial, sans-serif; cursor: pointer; }
      .sug:hover { background: #e8dcc0; }
      .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0; }
      .chip { background: #1e4838; color: #f5edd8; border-radius: 20px; padding: 4px 10px; font-size: 12.5px; }
      .status { margin: 10px 0; color: #4a6b5a; }
      .small { margin: 6px 0; font-size: 12.5px; color: #8a6a00; }
      h3 { font-size: 14px; margin: 20px 0 8px; }
      a.item { display: flex; gap: 12px; align-items: center; text-decoration: none; color: inherit; background: #fffaf0;
               border: 1px solid #e8dcc0; border-radius: 12px; padding: 8px; margin-top: 8px; }
      a.item:hover { border-color: #1e4838; }
      a.item img { width: 66px; height: 88px; object-fit: cover; border-radius: 8px; background: #e8dcc0; flex: none; }
      .name { font-size: 12.5px; font-weight: 600; }
      .price { margin-top: 3px; font-weight: 700; }
      .mat { margin-top: 3px; font-size: 12px; color: #4a6b5a; }
      .more { display: block; width: 100%; margin-top: 14px; padding: 11px; border-radius: 40px; cursor: pointer; border: 1.5px solid #1e4838;
              background: #1e4838; color: #f5edd8; font: 600 13.5px "Trebuchet MS", "Segoe UI", Arial, sans-serif; }
    `;
    const box = el("div", "p");
    const top = el("div", "top");
    const x = el("button", "x", "×");
    x.setAttribute("aria-label", t("close"));
    x.onclick = () => { if (run) { run.stop.abort(); finish(run); } run = null; host.remove(); ui = null; };
    top.append(el("span", "brand", "Only Natural"), x);
    const chips = el("div", "chips"), status = el("div", "status"), notes = el("div"), results = el("div"), foot = el("div");
    // the sentence can be changed and searched again without closing the panel
    const ask = el("form", "ask"), input = el("input"), go = el("button", null, t("go"));
    input.type = "text"; input.value = lastText; input.placeholder = t("edit"); input.setAttribute("aria-label", t("edit"));
    go.type = "submit";
    ask.onsubmit = (ev) => { ev.preventDefault(); const text = input.value.trim(); if (text) search(text); };
    ask.append(input, go);
    box.append(top, ask, chips, status, notes, results, foot);
    root.append(style, box);
    document.documentElement.appendChild(host);
    ui = { host, chips, status, notes, results, foot };
  }

  function card(p) {
    const a = el("a", "item");
    a.href = p.href; a.target = "_blank"; a.rel = "noopener";
    if (p.image) { const img = el("img"); img.src = p.image; img.alt = ""; a.appendChild(img); }
    const info = el("div");
    info.appendChild(el("div", "name", p.title));
    let price = p.price == null ? "" : p.price.toLocaleString(sffLang()) + " €";
    if (p.soldOut) price += " · " + t("soldOut");
    info.appendChild(el("div", "price", price));
    if (p.material) info.appendChild(el("div", "mat", p.material));
    a.appendChild(info);
    return a;
  }

  class Blocked extends Error {}

  // the shop said "no more": the normal material labels stop asking it too, for the same 10 minutes
  function restShop() {
    if (typeof pauseShop === "function") pauseShop();      // on this page at once, not only after the next page load
    try {
      if (chrome.extension.inIncognitoContext) return;
      chrome.storage.local.get("sffPaused", (d) => {
        const p = d.sffPaused || {};
        p[location.host] = Date.now() + 10 * 60 * 1000;
        chrome.storage.local.set({ sffPaused: p });
      });
    } catch (e) { /* only a courtesy to the shop */ }
  }
  const stored = (key) => new Promise((r) => { try { chrome.storage.local.get(key, (d) => r((d || {})[key] || {})); } catch (e) { r({}); } });

  // Opens a page and reads it until enough() says so (or to the end). Every request of the search goes through here.
  async function readUntil(path, me, enough) {
    me.requests++;
    if (ui) ui.host.dataset.requests = me.requests;
    const ctl = new AbortController();
    let late = false;
    const stop = () => ctl.abort();
    const timer = setTimeout(() => { late = true; ctl.abort(); }, TIMEOUT_MS);
    me.stop.signal.addEventListener("abort", stop);
    try {
      if (me.stop.signal.aborted) ctl.abort();
      const res = await fetch(path, { credentials: "include", signal: ctl.signal });
      if ([403, 429, 503].includes(res.status)) { restShop(); throw new Blocked(); }
      if (!res.ok) throw new Error("HTTP " + res.status);
      if (!enough) { const all = await res.text(); if (isBotCheck(all)) { restShop(); throw new Blocked(); } return all; }
      const reader = res.body.getReader(), decoder = new TextDecoder();
      let html = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) { if (isBotCheck(html)) { restShop(); throw new Blocked(); } return html; }
        html += decoder.decode(value, { stream: true });
        if (enough(html)) { reader.cancel(); return html; }
      }
    } catch (e) {
      if (late) throw new Error("timeout");
      throw e;
    } finally {
      clearTimeout(timer);
      me.stop.signal.removeEventListener("abort", stop);
    }
  }
  const page = (path, me) => readUntil(path, me, null);
  const pause = () => new Promise((r) => setTimeout(r, GAP_MS));
  const hrefsIn = (html) => [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));

  function partsIn(html) {
    const s = structuredComposition(html);
    if (s) return s;
    const m = /"material"\s*:\s*"((?:[^"\\]|\\.)*%(?:[^"\\]|\\.)*)"/.exec(html);
    if (!m) return null;
    try { return sffPartsFromText(JSON.parse('"' + m[1] + '"')); } catch (e) { return null; }
  }

  // reads a product page only as far as its material list
  async function readPage(path, me) {
    let parts = null;
    const html = await readUntil(path, me, (h) => /"materialComposition"\s*:\s*\[\s*\{|"material"\s*:\s*"[^"]*%[^"]*"/.test(h) && !!(parts = partsIn(h)));
    if (!parts) parts = partsIn(html);
    const meta = (prop) => {
      const tag = (html.match(new RegExp('<meta[^>]*property="' + prop + '"[^>]*>')) || html.match(new RegExp('<meta[^>]*content="[^"]*"[^>]*property="' + prop + '"[^>]*>')) || [""])[0];
      const c = /content="([^"]*)"/.exec(tag);
      return c ? c[1].replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"') : "";
    };
    const variants = [];
    for (const s of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
      try {
        const j = JSON.parse(s[1]);
        for (const v of j.hasVariant || []) {
          const o = [].concat(v.offers || [])[0] || {};
          if (v.url && v.color) variants.push({ path: new URL(v.url, location.origin).pathname, colour: String(v.color), price: parseFloat(o.price), soldOut: /OutOfStock/i.test(o.availability || "") });
        }
      } catch (e) { /* not the block we want */ }
    }
    const title = meta("og:title");
    const own = variants.find((v) => v.path.replace(/\/+$/, "") === path.replace(/\/+$/, ""));
    const bits = title.split(/\s+[-–|]\s+/);
    const described = [...html.matchAll(/"description"\s*:\s*"((?:[^"\\]|\\.){30,900})"/g)].slice(0, 2).map((m) => m[1]);
    const clothing = (html.match(/"clothing"\s*:\s*\{[^{}]*\}/) || [""])[0];
    let verdict, reason = "";
    if (parts) { const r = classifyText(parts.map((p) => "Composition " + p.type + ": " + p.fibres.map((f) => f.pct + "% " + f.name).join(", ") + " .").join(" ")); verdict = r.verdict; reason = r.reason; }
    else { const r = classifyPage(html); verdict = r.verdict; reason = r.reason; }
    return {
      parts, verdict, reason, variants,
      title: title.replace(/\s*\|[^|]*$/, "").replace(/\s+–\s+ARKET.*$/i, ""),
      colour: own ? own.colour : (bits.length >= 2 ? bits[1] : ""),
      image: meta("og:image"),
      price: parseFloat(meta("product:price:amount")),
      text: described.concat(clothing).join(" "),
    };
  }

  // ---- Uniqlo ----
  const UNIQLO_MENU = { coat: /^outerwear/, jacket: /^outerwear/, knit: /jumper|sweater|knit/, cardigan: /jumper|sweater|knit/,
                        hoodie: /sweat|^tops/, shorts: /^bottoms/, vest: /^outerwear|^tops/, fleece: /fleece|^outerwear/, puffer: /^outerwear/, parka: /^outerwear/, tshirt: /^tops|t-shirt/, shirt: /^tops|^shirts/, trousers: /^bottoms/, jeans: /^bottoms/, dress: /dress|^tops/, skirt: /skirt|^bottoms/, scarf: /accessor/ };
  const UNIQLO_SUB = { coat: /coat|down/, jacket: /jacket|blouson|parka|down/, puffer: /down|jacket|parka/, parka: /parka|jacket|coat/ };
  // the shop's own colour filter (the codes are the ones its filter menu uses; each name is the shop's label for the group)
  const UNIQLO_COLOURS = { white: "COL00,COL01", grey: "COL02,COL03,COL04,COL05,COL06,COL07,COL08", black: "COL09", pink: "COL10,COL11,COL12", red: "COL15,COL16,COL18,COL19",
                           beige: "COL30,COL31,COL32", camel: "COL30,COL31,COL32,COL33,COL34,COL35,COL36,COL37,COL38,COL39", brown: "COL33,COL34,COL35,COL36,COL37,COL38,COL39",
                           yellow: "COL42", green: "COL55,COL56,COL57,COL58,COL59", blue: "COL60,COL61,COL62,COL63,COL67,COL68,COL69", navy: "COL60,COL61,COL62,COL63,COL67,COL68,COL69", purple: "COL71" };
  const UNIQLO_TAG = { "coat wool": "tagFabric=wool-coats", "knit cashmere": "tagFabric=cashmere", "cardigan cashmere": "tagFabric=cashmere" };

  async function uniqloList(goal, me) {
    const found = new Map();
    let cats = 0;
    const colour = [...new Set((goal.colours || [goal.colour]).flatMap((c) => (UNIQLO_COLOURS[c] || "").split(",")).filter(Boolean))].join(",");
    const withColour = (path, tag) => {
      const q = [tag, colour && "colorCodes=" + colour].filter(Boolean).join("&");
      return q ? path + "?" + q : path;
    };
    const read = async (path) => {
      const html = await page(path, me);
      const items = sffUniqloItems(html);
      for (const i of items) if (!found.has(i.sku)) found.set(i.sku, i);
      const total = +(/Ergebnisse[^0-9]{0,40}(\d+)/.exec(html) || [])[1];
      if (total > new Set(items.map((i) => i.cacheId)).size) me.capped = true;
      await pause();
      return { html, n: items.length };
    };
    for (const g of goal.gender ? [goal.gender] : ["women", "men"]) {
      const dept = "/de/de/" + g;
      const menu = await page(dept, me);
      const classes = [...new Set(menu.match(new RegExp(dept + '/[a-z0-9-]+(?=["/?])', "g")) || [])]
        .filter((p) => UNIQLO_MENU[goal.type].test(p.split("/").pop())).slice(0, 2);
      for (const cat of classes) {
        cats++;
        // the shop's own filter for exactly this material is a much shorter list
        const tag = (goal.materials || []).length > 1 ? null : UNIQLO_TAG[goal.type + " " + goal.material];
        if (tag && (await read(withColour(cat, tag))).n) continue;
        const first = await read(withColour(cat));
        const subs = [...new Set(first.html.match(new RegExp(cat + '/[a-z0-9-]+(?=["?])', "g")) || [])]
          .filter((p) => !UNIQLO_SUB[goal.type] || UNIQLO_SUB[goal.type].test(p.split("/").pop())).slice(0, 4);
        for (const p of subs) await read(withColour(p));
      }
    }
    return cats ? found : null;
  }

  function judged(parts) {
    if (!parts) return { verdict: "unknown", reason: "" };
    const r = classifyText(parts.map((p) => "Composition " + p.type + ": " + p.fibres.map((f) => f.pct + "% " + f.name).join(", ") + " .").join(" "));
    return { verdict: r.verdict, reason: r.reason };
  }

  // the material list sits in the first tenth of a Uniqlo product page; the description is right above it
  async function uniqloRead(path, me) {
    const re = /Einzelheiten zum Material<\/div>\s*<p[^>]*>([\s\S]*?)<\/p>/;
    const html = await readUntil(path, me, (h) => re.test(h));
    const m = re.exec(html);
    const plain = (s) => s.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    const parts = m ? sffUniqloParts(plain(m[1])) : null;
    const text = m ? plain(html.slice(Math.max(0, m.index - 8000), m.index)).slice(-1500) : "";
    return { parts, ...judged(parts), variants: [], title: "", colour: "", image: "", price: NaN, text };
  }

  // ---- Zara ----
  async function zaraList(goal, me) {
    // the menu is already in the page you are on; only if it is not, the home page is fetched
    let links = [...document.querySelectorAll('a[href*="-l"]')].map((a) => a.href);
    let cats = sffZaraCategories(links, goal);
    if (cats.length < (goal.gender ? 1 : 2)) cats = sffZaraCategories(hrefsIn(await page("/de/de/", me)), goal);
    if (!cats.length) return null;
    const found = new Map();
    for (const cat of cats) {
      const items = sffZaraItems(await page(cat, me));
      for (const i of items) if (!found.has(i.sku)) found.set(i.sku, i);
      if (new Set(items.map((i) => i.group)).size >= 40) me.capped = true;   // Zara gives no total, and a full page may not be all
      await pause();
    }
    return found;
  }

  // ---- Zalando ----
  async function zalandoList(goal, me) {
    // the menu is read from the links of the page you are on; only if it is not there, the clothing page is fetched
    let cats = sffZalandoCategories([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")), goal);
    if (cats.length < (goal.gender ? 1 : 2)) cats = sffZalandoCategories(hrefsIn(await page("/clothing/", me)), goal);
    if (!cats.length) return null;
    const filters = [...new Set(sffMaterialsOf(goal).flatMap((m) => SFF_ZALANDO_MATERIAL[m.id] || []))].map((m) => "?upper_material=" + m);
    const found = new Map();
    let total = 0;
    for (const cat of cats) {
      for (const q of filters.length ? filters : ["", "?p=2"]) {
        let html;
        try { html = await page(cat + q, me); }
        catch (e) { if (e instanceof Blocked || e.name === "AbortError") throw e; continue; }   // a filter this category does not have: the next one
        const items = sffZalandoItems(html, hrefsIn(html));
        total += Math.max(0, ...[...html.matchAll(/"totalCount":(\d+)/g)].map((m) => +m[1]));
        for (const i of items) if (!found.has(i.sku)) found.set(i.sku, { ...i, boost: /pure_/.test(q) ? 2 : 0 });   // "made of that alone" is the best match
        await pause();
      }
    }
    if (total > found.size) me.capped = true;
    return found;
  }

  async function zalandoRead(path, me) {
    let parts = null;
    await readUntil(path, me, (h) => {
      const m = /"key":"[^"]{2,60}","value":"[^"]*\d\s?%/.exec(h);
      if (!m || h.length < m.index + 1500) return false;       // the lining is listed right after the outer fabric
      return !!(parts = sffZalandoParts(h));
    });
    return { parts, ...judged(parts), variants: [], title: "", colour: "", image: "", price: NaN, text: "" };
  }

  async function zaraRead(path, me) {
    let p = null, parts = null;
    await readUntil(path, me, (h) => {
      if (!p && /"@type"\s*:\s*"ProductGroup"/.test(h)) p = sffZaraProduct(h, path);
      if (!p) return false;
      // usually that is all; when a part of the material list is left empty there, the full list is further down
      if (p.parts && !compositionHasGap(h)) { parts = p.parts; return true; }
      return /"detailedComposition"/.test(h) && !!(parts = structuredComposition(h));
    });
    return { parts, ...judged(parts), variants: [], title: "", colour: "", image: "", price: p ? p.price : NaN, text: p ? p.text : "" };
  }

  async function product(path, sku, me) {
    const key = shop.id + ":" + sku;
    const hit = me.cache[key];
    if (hit && hit.ver === CACHE_VER && Date.now() - hit.t < CACHE_DAYS * 864e5) return hit.d;
    const d = await (shop.read || readPage)(path, me);
    if (d.verdict !== "unknown") { me.cache[key] = { ver: CACHE_VER, t: Date.now(), d }; me.dirty = true; }
    await pause();
    return d;
  }

  // What the category pages said, for half an hour: a second search for the same kind of thing starts at once.
  const listKey = (goal) => [shop.id, goal.type, (goal.materials || []).join("+"), goal.gender || "", shop.id === "uniqlo" ? (goal.colours || []).join("+") : ""].join("|");   // Uniqlo's list depends on the colour too
  async function rememberedList(goal, me) {
    const hit = (await stored(LIST_KEY))[listKey(goal)];
    if (!hit || Date.now() - hit.t > LIST_MINUTES * 6e4) return null;
    me.capped = hit.capped;
    return new Map(hit.items.map((i) => [i.sku, i]));
  }
  async function rememberList(goal, found, me) {
    try {
      if (!found.size || chrome.extension.inIncognitoContext) return;
      const all = await stored(LIST_KEY);
      all[listKey(goal)] = { t: Date.now(), capped: !!me.capped, items: [...found.values()] };
      const keep = Object.entries(all).filter(([, e]) => Date.now() - e.t < LIST_MINUTES * 6e4).sort((a, b) => b[1].t - a[1].t).slice(0, LIST_MAX);
      chrome.storage.local.set({ [LIST_KEY]: Object.fromEntries(keep) });
    } catch (e) { /* only makes the next search faster */ }
  }

  function saveCache(me) {
    if (!me.dirty) return;
    me.dirty = false;
    try {
      if (chrome.extension.inIncognitoContext) return;
      const entries = Object.entries(me.cache).sort((a, b) => b[1].t - a[1].t).slice(0, CACHE_MAX);
      chrome.storage.local.set({ [CACHE_KEY]: Object.fromEntries(entries) });
    } catch (e) { /* only makes the next search faster */ }
  }

  const skuIn = (path) => (/(\d{10})\/?$/.exec(path) || [])[1] || path;

  // everything that can be known without opening a product: which garments are worth opening, and at which colour
  function candidates(found, goal) {
    const groups = new Map();
    for (const item of found.values()) {
      if (!item.available || !sffNameFits(item.name, goal)) continue;
      if (goal.max != null && item.price > goal.max * 1.5) continue;
      const id = item.group || item.sku.slice(0, 7);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(item);
    }
    const mats = sffMaterialsOf(goal), mat = mats[0];
    const out = [];
    for (const items of groups.values()) {
      let pick = items[0];
      if (goal.colour) {
        pick = items.find((i) => sffColourFits(i.colour + " " + i.uri.replace(/-/g, " "), goal.colours));
        if (!pick) {
          // not listed in that colour itself: only worth opening if the garment also comes in it (or the shop does not say)
          const first = items[0];
          if (!first.otherColours.some((c) => sffColourFits(c, goal.colours)) && !(first.moreColours && !first.otherColours.length)) continue;
          pick = first;
        }
      }
      let rank = 0;
      if (goal.max != null && pick.price > goal.max) rank += 4;
      if (mat && /100\s*%|(?:^|\s)rein(?:e[rmns]?)?\s|schurwoll/i.test(pick.name)) rank -= 1;
      rank -= pick.boost || 0;      // the shop's own filter said it is made of that material alone      // "MANTEL AUS 100 % WOLLE" must not wait behind the cheap blends
      if (mat && !mats.some((m) => m.fibre.test(pick.name + " " + pick.uri)) && !(mat.id === "wool" && /woll/i.test(pick.name))) rank += 2;
      if (goal.details.length && !goal.details.some((id) => sffDetailFits({ name: pick.name }, id))) rank += 1;
      out.push({ item: pick, rank });
    }
    return out.sort((a, b) => a.rank - b.rank || a.item.price - b.item.price).map((x) => x.item);
  }

  async function check(item, me) {
    let path = item.path, d = await product(path, item.cacheId || item.sku, me);
    let price = item.price, soldOut = false;
    if (me.goal.colour && !sffColourFits(d.colour + " " + item.colour, me.goal.colours)) {
      const v = d.variants.find((x) => !x.soldOut && sffColourFits(x.colour, me.goal.colours));
      if (!v) return null;
      path = v.path;
      d = await product(path, skuIn(path), me);      // the material can differ between colours, so that colour is read itself
      if (isFinite(v.price)) price = v.price;
      item = { ...item, colour: v.colour };
    } else if (isFinite(d.price) && skuIn(path) !== item.sku) price = d.price;
    const main = d.parts && (d.parts.find((x) => !/futter|lining|füllung|filling|padding|wattierung/i.test(x.type)) || d.parts[0]);
    return {
      href: location.origin + path, name: item.name, title: d.title || item.title || item.name, text: d.text,
      colour: d.colour + " " + item.colour, price, soldOut, image: d.image || item.image, verdict: d.verdict, reason: d.reason, parts: d.parts,
      material: (main ? main.fibres.map((f) => f.pct + "% " + f.name).join(", ") : (d.verdict === "unknown" ? "" : d.reason)) + (d.verdict === "bad" && sffLiningNote(d.parts) ? " · " + sffLiningNote(d.parts) : ""),
    };
  }

  function render(me, working) {
    if (run !== me || !ui) return;
    ui.results.textContent = "";
    ui.foot.textContent = "";
    const byPrice = (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9);
    [["match", 30], ["over", 8], ["mixed", 8], ["low", 5]].forEach(([key, show]) => {
      const list = me.groups[key].slice().sort(byPrice);
      if (!list.length) return;
      ui.results.appendChild(el("h3", "", t(key === "mixed" ? "mixedAny" : key) + " (" + list.length + ")"));
      list.slice(0, show).forEach((p) => ui.results.appendChild(card(p)));
    });
    if (working) { ui.status.textContent = t("reading", { done: me.batchDone, total: me.batchSize }); return; }
    const left = me.todo.length - me.next;
    const g = me.groups;
    ui.status.textContent = g.match.length ? "" : me.blocked || left ? t("noneYet") : g.mixed.length || g.over.length || g.low.length ? t("none") : t("nothing");
    ui.foot.appendChild(el("div", "status", t("checked", { n: me.done }) + (me.failed ? " · " + t("failed", { n: me.failed }) : "")));
    if (left && !me.blocked) {
      const b = el("button", "more", t("more", { n: left }));
      b.onclick = () => batch(me);
      ui.foot.appendChild(b);
    }
  }

  async function batch(me) {
    globalThis.sffFinding = true;      // the material labels wait while we read, so the shop gets one stream of requests
    const end = Math.min(me.todo.length, me.next + READS);
    me.batchSize = end - me.next; me.batchDone = 0;
    render(me, true);
    const worker = async () => {
      while (me.next < end && !me.blocked && !me.stop.signal.aborted) {
        const item = me.todo[me.next++];
        try {
          const p = await check(item, me);
          if (p) {
            if (p.verdict === "unknown") me.failed++;
            me.groups[sffJudgeFind(p, me.goal)].push(p);
          }
        } catch (e) {
          if (e.name === "AbortError") return;
          if (e instanceof Blocked) { me.blocked = true; return; }
          me.failed++;
        }
        me.done++; me.batchDone++;
        render(me, true);      // every find appears at once, not at the end
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    saveCache(me);
    finish(me);
    if (run !== me || !ui) return;
    if (me.blocked) ui.notes.appendChild(el("div", "small", t(me.done ? "partial" : "blocked")));
    render(me, false);
    ui.host.dataset.done = "1";
  }

  // The common way (COS, ARKET): the shop's menu says where this kind of clothing lives, and the category pages carry their products as data.
  async function commonList(goal, me) {
    const first = location.pathname.split("/")[1];
    const locale = /^[a-z]{2}-[a-z]{2}$/.test(first) ? first : "de-de";
    const links = [];
    for (const menu of shop.menus(locale, goal.gender ? [goal.gender] : ["women", "men"])) links.push(...hrefsIn(await page(menu, me)));
    let cats = sffPickCategories(links, goal, locale);
    if (!cats.length) return null;
    // a menu entry for exactly this material ("wool-coats", "coats-jackets/wool") is a much shorter way
    const slug = sffMaterialsOf(goal).length === 1 ? sffMaterialsOf(goal)[0].slug : null;      // the shop's own entry only helps when one material is meant
    const last = (p) => p.replace(/\/+$/, "").split("/").pop();
    const firstPages = new Map();
    if (slug) {
      let direct = cats.filter((c) => slug.test(last(c)));
      if (!direct.length) {
        // some shops only show that entry on the category page itself
        for (const cat of cats.slice(0, 2)) {
          const html = await page(cat, me);
          firstPages.set(cat, html);
          for (const h of hrefsIn(html)) {
            let p; try { p = new URL(h, location.origin).pathname; } catch (e) { continue; }
            if (p.startsWith(cat) && p !== cat && slug.test(last(p)) && !p.includes("/product/") && !direct.includes(p)) direct.push(p);
          }
        }
      }
      // the short way replaces the long one only for the department that has it (women's "wool" says nothing about men's coats)
      const dept = (p) => p.split("/")[2];
      const covered = new Set(direct.map(dept));
      cats = direct.concat(cats.filter((c) => !covered.has(dept(c))));
    }
    const found = new Map();
    for (let attempt = 0; attempt < 2 && !found.size; attempt++) {
      if (attempt) { firstPages.clear(); await new Promise((r) => setTimeout(r, 2000)); }   // a shop can serve empty lists on a very first visit: look once more
      for (const cat of cats) {
        const inCat = new Set();
        for (let n = 1; n <= MAX_PAGES; n++) {
          const html = n === 1 && firstPages.has(cat) ? firstPages.get(cat) : await page(cat + (n > 1 ? "?page=" + n : ""), me);
          const fresh = sffListItems(html).filter((i) => !inCat.has(i.sku));
          if (!fresh.length) break;
          const hrefs = hrefsIn(html);
          for (const i of fresh) {
            inCat.add(i.sku);
            const href = hrefs.find((h) => h.includes("/product/") && h.includes(i.uri));
            i.path = href ? new URL(href, location.origin).pathname : "/" + locale + "/product/" + i.uri;
            if (!found.has(i.sku)) found.set(i.sku, i);
          }
          if (fresh.length < 20) break;      // a short page is the last one
          await pause();
        }
      }
    }
    return found;
  }

  async function search(text) {
    if (run) run.stop.abort();
    lastText = text;
    const goal = sffParseGoal(text);
    const me = run = { goal, stop: new AbortController(), requests: 0, cache: {}, dirty: false, blocked: false,
                       todo: [], next: 0, done: 0, failed: 0, groups: { match: [], mixed: [], over: [], low: [], no: [] } };
    panel();
    [goal.gender, ...(goal.colours || []), ...(goal.materials || []), goal.type, ...goal.details].filter(Boolean).forEach((id) => ui.chips.appendChild(el("span", "chip", t(id))));
    if (goal.noPlastic) ui.chips.appendChild(el("span", "chip", t("noPlastic")));
    if (goal.minPct) ui.chips.appendChild(el("span", "chip", goal.minPct + "%" + (goal.minPct < 100 ? "+" : "")));
    if (goal.max != null) ui.chips.appendChild(el("span", "chip", t("upTo", { x: goal.max })));
    for (const g of goal.guessed || []) ui.notes.appendChild(el("div", "small", t("guessed", { from: g.from, to: t(g.id) })));
    if (goal.unused.length) ui.notes.appendChild(el("div", "small", t("unused", { x: goal.unused.join(", ") })));
    // what the unknown word may have meant: one click searches again with that word
    const asking = goal.unused.length ? sffHelp(text).find((h) => h.words.length) : null;
    if (asking) {
      const row = el("div", "small", t("didYou") + " ");
      for (const word of asking.words) { const b = el("button", "sug", word); b.type = "button"; b.onclick = () => search(sffReplaceWord(text, asking.from, word)); row.appendChild(b); }
      ui.notes.appendChild(row);
    }
    const end = (key) => { ui.status.textContent = t(key); ui.host.dataset.done = "1"; finish(me); };
    if (!goal.type) { ui.notes.appendChild(el("div", "small", t("kinds"))); return end("needType"); }
    if (((await stored("sffPaused"))[location.host] || 0) > Date.now()) return end("blocked");
    me.cache = await stored(CACHE_KEY);
    ui.status.textContent = t("lists");
    globalThis.sffFinding = true;

    try {
      let found = await rememberedList(goal, me);
      if (!found) {
        found = await (shop.list || commonList)(goal, me);
        if (!found) return end("noCats");
        rememberList(goal, found, me);
      }
      if (me.capped) ui.notes.appendChild(el("div", "small", t("capped")));

      // 3. open what is left, a batch at a time
      me.todo = candidates(found, goal);
      await batch(me);
    } catch (e) {
      if (e.name === "AbortError") return;
      me.stop.abort();
      finish(me);
      if (run === me && ui) end(e instanceof Blocked ? "blocked" : "error");
    }
  }

  chrome.runtime.onMessage.addListener((msg, sender, respond) => {
    if (msg && msg.type === "sff-find") { respond({ ok: true }); search(String(msg.text || "")); }
  });
  // The shop tab has just been opened for this search: let the page finish loading first, as a visitor would, before we ask it for anything.
  function afterLoad(go) {
    const later = () => setTimeout(go, 3000);
    if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
  }
  // the search was typed on another website: the popup opened the shop and left the sentence here
  chrome.storage.local.get(HANDOFF_KEY, (d) => {
    const job = d[HANDOFF_KEY];
    if (!job || (job.shop || "cos") !== shop.id) return;
    chrome.storage.local.remove(HANDOFF_KEY);
    if (Date.now() - job.t < 60000) afterLoad(() => search(String(job.text || "")));
  });
})();
