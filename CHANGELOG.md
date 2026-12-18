# Changelog

Most fixes below were **found on one shop** (COS in this round) but are written as **general rules that run on every shop**, not as a shop list. That is the design: a fix is only worth keeping if it also makes sense on other shops.

How far each change was checked: the reading rules are covered by the unit tests (`test-classify.js`). The behaviour in the browser was checked on the shop where the problem showed up. It was **not** re-run on all shops after each change, so a change that helps one shop could in principle affect another. Please report anything odd (popup → "Something wrong? Copy report").

## 1.38

- "Without plastic" is understood in every language ("플라스틱 빼고", "ohne Kunstfaser", "sans polyester" ...). Garments with plastic mixed in are then left out completely.
- When a percentage is asked for ("100% wool") and nothing reaches it, garments that contain the material but less of it are shown in their own group instead of nothing.
- The search understands connecting words and endings ("울이나 캐시미어", "300유로까지", "or", "oder", "ou") and percentages ("100% 울", "80% or more", "reine Wolle", "순면"). Several materials or colours can be named at once; any of them will do.
- Much larger word list in all ten languages: informal and regional garment names (뽀글이, 잠바, chamarra, polerón, giubbotto, blouson, マウンテンパーカー, 冲锋衣 ...), colour shades (olive, burgundy, charcoal, oatmeal ...), common misspellings, and words glued together ("kaffeebraune", "캐시미어터틀넥").
- Shop colour names for these shades (olive, wine, mint ...) now count as the matching basic colour.
- Keys typed in the panel (Space, arrows) no longer get swallowed by the shop page.
- The popup is shorter: the search box is at the top and the settings (mode, switch this website off, problem report) are folded under a gear.
- After an update, a small red dot on the gear points to a short "what is new" note. It is worked out on the device from the installed version; nothing is requested from the internet.
- The search sentence stays in a box in the panel, so it can be changed and searched again without closing the panel.
- The search sentence is now also understood in French, Spanish, Italian, Dutch, Portuguese, Japanese and Chinese (garments, materials, colours, women/men, price limit).
- "Find for me" now also works on Zalando (English version, en.zalando.de). It uses Zalando's own material filters.
- A search typed on another website now waits until the shop page has finished loading before it asks the shop for anything.
- Small typing mistakes and look-alike words are understood ("카시미어", "Kaschmier", "pulover"). The panel says how it read them. Turtlenecks are understood as a knit with a turtleneck.
- New garments: puffer/padded jackets, parkas, hoodies and sweatshirts, fleece, vests, shorts (with many informal words in all languages, e.g. 패딩, 맨투맨, 바람막이, joggers, bomber, doudoune), and new materials alpaca and mohair.
- When a word is not understood, the popup and the panel say which word, offer close words as buttons ("did you mean ...", one click searches again) and name the garments that can be searched.
- When the outside of a garment is natural but its lining has plastic, the card now says so.

## 1.35

- On Uniqlo, a search with a colour reads the shop's own colour filter, so long lists (more than 36 items) are no longer cut off. When a list is still cut off, the panel says how to see more.

## 1.34

- "Find for me" now also works on Zara (German shop).
- Fixed: when a shop answered with a "show that you are not a robot" page, the material labels mistook it for a product without materials. They asked again, opened the page in hidden frames and remembered the shop as a slow one. They now stop for 10 minutes at once.
- Fixed: on Zara, a coat whose outer fabric is listed further down the page could be judged by its lining alone, and so be labelled natural although the outside was not.
- A search opens products that call themselves "100 %" first, and no longer lists garments with only a few percent of the material you asked for.
- A page that does not arrive within 15 seconds is given up instead of holding up a search.
- A second search for the same kind of clothing within half an hour does not load the shop's lists again.

## 1.33

- "Find for me" now also works on Uniqlo (German shop). Uniqlo shows only the first part of long lists, and the panel says so when that happens.

## 1.32

- Searching without naming a shop while you are on a shop that "Find for me" does not support yet (Uniqlo, Zara...) now asks first, instead of opening COS.

## 1.31

- **Find for me** now works on COS and ARKET. Name the shop in the sentence ("Arket에서 검정 울 코트") or search from the shop you are on.
- It understands colours (black, beige, camel, navy...) and details (belt, double-breasted, hood, shawl collar, oversized, long, short), in Korean, English and German.
- It opens far fewer pages: price, colour and stock are read from the category page, each garment is opened once, what was read is remembered for a week, and one press opens at most 16 garments ("Look further" opens the next ones). The material labels wait while a search is running.
- Results appear while the search is still going.
- Fixed: COS redesigned its product lists and the material labels did not appear there at all.

## 1.30

- New: **Find for me** (first version, COS only). Type a sentence in the popup, for example "wool coat under 300" or "200유로 이하 울 코트", and the extension looks through COS and lists what fits, what is a bit over your price, and what has plastic mixed in. No AI, nothing leaves the browser.
- Fixed: COS changed how it stores materials, so 100% wool items were marked unreadable and hidden.
- Fixed: the "Hide nothing, labels only" choice was forgotten on every new page or reload.

## 1.29: faster
Measured on a live shop list (36 products): reading one product takes about 0.15 to 0.45 seconds, so the waiting came from *when* products were read, not from the reading itself. Changes, for every shop:
- **Reads ahead.** When everything near the screen is done, the products further down are read quietly (3 at a time, up to 12 screens ahead, with low network priority). Before, they were only read after you scrolled there, so each scroll showed empty tiles first. On the measured list all 36 products were ready after about 5 seconds without scrolling; before, 9 were ready and 27 waited for a scroll.
- **Keeps reading while you scroll** (every 0.1 s), instead of starting when the scrolling stops.
- **Shows results sooner:** results appear after 0.08 s instead of 0.2 s, and the fade-in is shorter.
- **No double download:** on shops whose product names do not say "clothing", the first 8 products were downloaded twice. The first reading is now kept.
- **"Not readable" is remembered for 6 hours,** so those products are not read again on every visit. Good results are still remembered for 14 days.
- **Less work on busy pages:** a page that changes in many small steps is looked at no more than once per 0.12 s.
- A tab in the background now gets its labels too, instead of waiting until it is shown.

Not measured: shops that build their product pages with scripts (read through a hidden frame) are still slow, because each product has to load fully. Reading ahead means a few more requests to a shop than before; if a shop refuses, the extension pauses as before.

## 1.28: only the lining is listed
- When a page lists only the lining ("Futter: 100% Wolle") and names the outside in words ("Material: Leder"), the label now shows the outside, and the lining goes into the info card. Before, the lining was shown as if it were the whole item (leather gloves labelled "100% Wolle"). Found on Intrend, applies to every shop.
- When the page does not say what the outside is made of, the item is now "not readable" instead of getting the lining's label. If the outside is named as plastic, it is counted as plastic.

## 1.27: category links that look like product links, and a popup made for phones
- Links to a category (for example a big picture on a home page that leads to "T-shirts") were sometimes treated as one product, because the address starts with "/t". The category page lists many products, so its first material was shown as if it belonged to the picture. The "/t" rule now only counts as a product address when it is a real "/t/" folder. Found on Uniqlo, applies to every shop.
- The popup now fills the screen on phones and tablets (Firefox for Android): larger text, a larger on/off button and menu, and tap targets of at least 48 px. On desktop it looks the same as before.

## 1.26 and 1.25: choose what happens to items that are not natural
- New **"Hide nothing, labels only"** mode: every item is read and gets a label, nothing is hidden. Natural items get the green label, plastic-based ones a "✖ Contains …" label, unreadable ones a grey "?" label. Works the same on every shop.
- The two checkboxes in the popup became **one choice with three options**: hide plastic and unclear items (default) / hide only plastic items / hide nothing, labels only. Old settings carry over.

## 1.24: featured products shown as a big picture
- A big picture of one product that stands alone at the top of a list (not inside the repeating grid) now gets a label too. Only used once the page is clearly a product list, so lookbook pages stay untouched.

## 1.23: materials of other products on the page
- The "you may also like" data on a page is no longer read as this product's materials. A product without its own material list is now correctly "not readable", instead of borrowing a neighbour's materials.

## 1.22: product pages opened from a list
- In shops that change the page without reloading it, the product page still held the data of the list. That page is now downloaded again and read on its own, so the label belongs to the product you are looking at.

## 1.21: materials stored as data instead of text
- Some shops keep the composition as data (a material name with a percentage and a "shell"/"lining" type) instead of text like "100% cashmere". These are now read like a normal composition list, including which part is the lining. Fixes cashmere coats that showed only their lining ("TENCEL").

## 1.20: private windows
- In private windows nothing is stored (no cache, no shop notes). Everything still works while the tab is open.

## 1.18 to 1.19 (not itemised)
- Fixes for shops that put an empty link on top of the picture, and sheepskin / shearling counted as natural. Details were not kept per version.

## 1.17 and earlier
- First public version: material reading in 10 languages, labels, certification card, per-shop off switch, keep-space mode for shops whose list moves, pause when a shop restricts access.
