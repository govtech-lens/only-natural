const btn = document.getElementById("toggle");
const label = document.getElementById("label");
const hint = document.getElementById("hint");
const mode = document.getElementById("mode");
const siteRow = document.getElementById("siteRow");
const site = document.getElementById("site");
const siteNote = document.getElementById("siteNote");

// the popup speaks the language of the browser
document.documentElement.lang = sffLang();
document.getElementById("title").textContent = sffT("title");
// one choice instead of two boxes: what happens to items that are not natural (or cannot be read)
//   hide   = hide plastic items and unreadable ones (default)   plastic = hide plastic items only   labels = hide nothing, only add labels
[["hide", "modeHide"], ["plastic", "modePlastic"], ["labels", "modeLabels"]].forEach(([v, k]) => {
  const o = document.createElement("option");
  o.value = v; o.textContent = sffT(k);
  mode.appendChild(o);
});

// the settings are folded away; a red dot on the gear says "something new" after an update (all on this device, nothing is asked from the internet)
const POP_TEXT = {
  ko: { settings: "설정", newTitle: "새로워진 점" },
  de: { settings: "Einstellungen", newTitle: "Neu" },
  en: { settings: "Settings", newTitle: "What's new" },
};
const WHATS_NEW = {
  "1.38": {
    ko: [
      "“플라스틱 빼고”, “without plastic”처럼 말해도 알아들어요",
      "100% 울, 울이나 캐시미어, 검정이나 회색 같은 말도 알아들어요",
      "첫 화면에서 바로 옷을 찾아요. 예) 검정 울 코트 300유로 이하",
      "찾은 뒤에 문장을 고쳐서 다시 찾을 수 있어요. 창을 닫지 않아도 돼요",
      "이제 잘란도에서도 찾아줘요",
      "프랑스어, 일본어 등 다른 언어로 써도, 오타가 조금 있어도 알아들어요",
      "패딩, 파카, 후디, 후리스, 조끼, 반바지도 찾아요. 못 알아들은 말은 알려주고 비슷한 말을 골라볼 수 있어요",
      "겉감은 천연인데 안감에 플라스틱이 있으면 카드에 알려줘요",
      "켜기·끄기 말고 다른 설정은 ⚙ 안에 모아 뒀어요",
    ],
    de: [
      "„Ohne Kunstfaser“ und „without plastic“ werden verstanden",
      "Auch „100 % Wolle“, „Wolle oder Kaschmir“ und „schwarz oder grau“ werden verstanden",
      "Such direkt auf dem Startbildschirm, z. B. schwarzer Wollmantel bis 300 €",
      "Satz nach der Suche ändern und neu suchen, ohne das Fenster zu schließen",
      "Jetzt auch bei Zalando",
      "Du kannst auch auf Französisch, Japanisch u. a. schreiben, kleine Tippfehler sind okay",
      "Auch Daunenjacken, Parkas, Hoodies, Fleece, Westen und Shorts. Unbekannte Wörter nennt dir die Suche und schlägt ähnliche vor",
      "Außen Naturfaser, innen Kunststoff? Die Karte sagt es dir",
      "Alle weiteren Einstellungen findest du unter ⚙",
    ],
    en: [
      "“Without plastic” and “plastic-free” are understood in every language",
      "Also understood: “100% wool”, “wool or cashmere”, “black or grey”",
      "Search right from the first screen, e.g. black wool coat under 300",
      "Change your sentence and search again, no need to close the panel",
      "Now searches Zalando too",
      "Type in French, Japanese and other languages, small typos are fine",
      "Also puffers, parkas, hoodies, fleece, vests and shorts. If a word isn't understood, you see which one and can pick a close word",
      "Natural outside but plastic lining? The card tells you",
      "All other settings are tucked under the gear",
    ],
  },
};
const popT = POP_TEXT[sffLang()] || POP_TEXT.en;
const gear = document.getElementById("gear"), settings = document.getElementById("settings"), newDot = document.getElementById("newDot");
gear.setAttribute("aria-label", popT.settings);
gear.title = popT.settings;
const version = chrome.runtime.getManifest().version;
const news = WHATS_NEW[version];
let seenNow = false;
function markSeen() { if (!seenNow) { seenNow = true; newDot.hidden = true; chrome.storage.local.set({ sffSeenVersion: version }); } }
chrome.storage.local.get(["sffSeenVersion", "enabled"], (d) => {
  if (d.sffSeenVersion === version) { seenNow = true; return; }
  // never seen a version here: a fresh install has nothing stored yet, an update does
  const update = d.sffSeenVersion !== undefined || d.enabled !== undefined;
  if (news && update) newDot.hidden = false; else markSeen();
});
gear.addEventListener("click", () => {
  settings.hidden = !settings.hidden;
  if (!settings.hidden && news && !document.getElementById("whatsNew").dataset.shown && (!seenNow || !newDot.hidden)) {
    const box = document.getElementById("whatsNew");
    document.getElementById("newTitle").textContent = popT.newTitle + " · " + version;
    const list = document.getElementById("newList");
    for (const line of news[sffLang()] || news.en) { const li = document.createElement("li"); li.textContent = line; list.appendChild(li); }
    box.hidden = false; box.dataset.shown = "1";
    markSeen();
  }
});

let isOn = false;
function show(on) {
  isOn = on;
  label.textContent = on ? sffT("on") : sffT("off");
  btn.className = on ? "on" : "";
  hint.textContent = on && mode.value === "labels" ? sffT("hintLabels") : "";      // the drop-down already says the rest
}

chrome.storage.local.get(["enabled", "hideUnverified", "labelOnly"], (d) => {
  mode.value = d.labelOnly === true ? "labels" : d.hideUnverified === false ? "plastic" : "hide";
  show(!!d.enabled);
});
mode.addEventListener("change", () => {
  // "labels" keeps the old "hide unreadable" choice untouched; the other two set it
  if (mode.value === "labels") chrome.storage.local.set({ labelOnly: true });
  else chrome.storage.local.set({ labelOnly: false, hideUnverified: mode.value === "hide" });
  show(isOn);
});

btn.addEventListener("click", () => {
  chrome.storage.local.get("enabled", (d) => {
    const next = !d.enabled;
    chrome.storage.local.set({ enabled: next }, () => show(next));
  });
});

// "Use on this website": shown only on a shopping list. It is ticked when the extension works on this
// page, and the user can switch a website off, or switch it on when we took it for a non-clothing page.
let status = null;
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs && tabs[0];
  if (!tab || tab.id == null) return;
  chrome.tabs.sendMessage(tab.id, { type: "sff-status" }, (res) => {
    if (chrome.runtime.lastError || !res) return;        // a page where the extension does not run
    status = res;
    if (!["clothing", "other", "off"].includes(status.kind)) return;   // not a shopping list: nothing to switch
    siteRow.style.display = "flex";
    document.getElementById("siteLabel").textContent = " " + sffT("siteUse", { host: status.host });
    site.checked = status.kind === "clothing" || (status.kind === "other" && status.forced);
    siteNote.textContent = status.kind === "other" && !status.forced ? sffT("siteOther") : "";
  });
});

site.addEventListener("change", () => {
  chrome.storage.local.get(["offHosts", "forceHosts"], (d) => {
    const off = d.offHosts || {}, force = d.forceHosts || {};
    if (site.checked) {
      delete off[status.host];
      if (status.kind === "other") force[status.host] = true;      // we took it for non-clothing, the user says it is not
    } else {
      off[status.host] = true;
      delete force[status.host];
    }
    chrome.storage.local.set({ offHosts: off, forceHosts: force });
    siteNote.textContent = "";
  });
});

// "Something wrong?": hands over counts and shapes of the current page (no page text, no query part of the address)
const reportBtn = document.getElementById("report");
const reportNote = document.getElementById("reportNote");
reportBtn.textContent = sffT("report");
reportBtn.addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || tab.id == null) { reportNote.textContent = sffT("reportNone"); return; }
    chrome.tabs.sendMessage(tab.id, { type: "sff-report" }, (res) => {
      if (chrome.runtime.lastError || !res) { reportNote.textContent = sffT("reportNone"); return; }
      navigator.clipboard.writeText(JSON.stringify(res)).then(
        () => { reportNote.textContent = sffT("reportCopied"); },
        () => { reportNote.textContent = JSON.stringify(res); });          // no clipboard: show the text so it can be copied by hand
    });
  });
});

// "Find me ...": the sentence goes to the COS tab, which does the looking (this popup closes as soon as you click away)
const FIND_TEXT = {
  ko: { place: "Arket에서 검정 울 코트", go: "찾기", need: "어떤 옷인지 적어주세요. 예) 검정 울 코트 300유로 이하", unknown: "‘{x}’는 아직 모르는 말이에요.", didYou: "혹시 이 말인가요?", kinds: "찾을 수 있는 옷: 코트, 재킷, 패딩, 파카, 니트, 가디건, 후디, 후리스, 조끼, 셔츠, 티셔츠, 바지, 청바지, 반바지, 원피스, 치마, 목도리", reload: "쇼핑몰 페이지를 새로고침한 뒤 다시 눌러주세요.", private: "시크릿 창에서는 찾을 쇼핑몰을 먼저 연 뒤 눌러주세요.", other: "{host}에서는 아직 못 찾아요. 다른 곳에서 찾아볼까요?" },
  de: { place: "schwarzer Wollmantel bei Arket", go: "Finden", need: "Was suchst du? z. B. schwarzer Wollmantel bis 300 €", unknown: "„{x}“ kenne ich noch nicht.", didYou: "Meinst du vielleicht:", kinds: "Ich suche: Mantel, Jacke, Daunenjacke, Parka, Strick, Strickjacke, Hoodie, Fleece, Weste, Hemd, T-Shirt, Hose, Jeans, Shorts, Kleid, Rock, Schal", reload: "Bitte die Shop-Seite neu laden und nochmal drücken.", private: "Im privaten Fenster bitte zuerst den Shop öffnen.", other: "Bei {host} kann ich noch nicht suchen. Woanders suchen?" },
  en: { place: "black wool coat at Arket", go: "Find", need: "What are you looking for? e.g. black wool coat under 300", unknown: "I don't know “{x}” yet.", didYou: "Did you mean:", kinds: "I can look for: coat, jacket, puffer, parka, knitwear, cardigan, hoodie, fleece, vest, shirt, T-shirt, trousers, jeans, shorts, dress, skirt, scarf", reload: "Please reload the shop page and press again.", private: "In a private window, open the shop first.", other: "I can't search {host} yet. Search somewhere else?" },
};
const findT = FIND_TEXT[sffLang()] || FIND_TEXT.en;
const FIND_SHOPS = Object.fromEntries(SFF_GOAL_SHOPS.map((s) => [s.id, s]));   // the list itself is in goal.js
const findText = document.getElementById("findText");
const findNote = document.getElementById("findNote");
const findAsk = document.getElementById("findAsk");
function openShop(shop, text) {
  chrome.storage.local.set({ sffFind: { text, shop, t: Date.now() } }, () => {
    chrome.tabs.create({ url: FIND_SHOPS[shop].home });
    window.close();
  });
}
// no shop was named: if you are standing in a shop we cannot search, it is that shop you probably meant, so ask before opening another
function askIfOtherShop(tab, text, go) {
  chrome.tabs.sendMessage(tab.id, { type: "sff-status" }, (res) => {
    if (chrome.runtime.lastError || !res || !res.shop) return go();
    findNote.textContent = sffFill(findT.other, { host: res.host.replace(/^www\./, "") });
    for (const id of Object.keys(FIND_SHOPS)) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = FIND_SHOPS[id].name;
      b.onclick = () => openShop(id, text);
      findAsk.appendChild(b);
    }
  });
}
findText.placeholder = findT.place;
findText.setAttribute("aria-label", findT.place);
document.getElementById("findGo").textContent = findT.go;
document.getElementById("findForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = findText.value.trim();
  findNote.textContent = "";
  findAsk.textContent = "";
  const goal = sffParseGoal(text);
  if (!text || !goal.type) {
    // say which word was not understood, offer what it may have meant (one click searches again), and name what can be searched
    const help = text ? sffHelp(text) : [];
    const lines = help.slice(0, 2).map((h) => sffFill(findT.unknown, { x: h.from }));
    const asking = help.find((h) => h.words.length);
    if (asking) lines.push(findT.didYou);
    lines.push(findT.need, findT.kinds);
    findNote.textContent = lines.join("\n");
    if (asking) for (const word of asking.words) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = word;
      b.onclick = () => { findText.value = sffReplaceWord(text, asking.from, word); document.getElementById("findForm").requestSubmit(); };
      findAsk.appendChild(b);
    }
    return;
  }
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    let here = null;
    try { const host = new URL(tab.url).hostname; here = Object.keys(FIND_SHOPS).find((id) => FIND_SHOPS[id].host.test(host)) || null; } catch (err) { /* no address: not a shop tab */ }
    const shop = goal.shop || here || "cos";      // the shop named in the sentence, else the one you are on, else COS
    if (shop === here) {
      chrome.tabs.sendMessage(tab.id, { type: "sff-find", text }, (res) => {
        if (chrome.runtime.lastError || !res) findNote.textContent = findT.reload;
        else window.close();
      });
    } else if (chrome.extension.inIncognitoContext || (tab && tab.incognito)) {
      findNote.textContent = findT.private;
    } else {
      if (goal.shop || !tab || tab.id == null) openShop(shop, text);
      else askIfOtherShop(tab, text, () => openShop(shop, text));
    }
  });
});
