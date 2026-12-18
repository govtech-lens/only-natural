// "Find me a camel wool coat with a belt, under 300 euros": turns one sentence into conditions, reads a shop's
// product data, and judges products against the conditions.
// No network and no page access in here, so all of it can be tested with test-goal.js. No AI: plain word lists.

// say = what a person may type (Korean, English, German)
// slug = the shop's category addresses that can contain it;  name = what the product is called in the shop
const SFF_GOAL_TYPES = [
  // menuAs = the shop menus to look in when the shop has no entry of its own; the product name decides what is shown
  { id: "vest",     say: /조끼|베스트|(?<![\p{L}])(?:vests?|waistcoats?|\p{L}*westen?|chalecos?|panciotto)(?![\p{L}])|ベスト|背心|马甲/iu, menuAs: ["jacket", "knit"], slug: /vests?|waistcoats?|westen?/i, name: /weste|(?<![\p{L}])(?:vest|waistcoat|gilet)(?![\p{L}])|chaleco|panciotto/iu },
  { id: "puffer",   say: /패딩|푸퍼|puffer|puffa|daunen\p{L}*|steppjacken?|steppm[aä]ntel|doudounes?|plum[ií]feros?|pium(?:ino|ini)|donsjassen?|donsjack|ダウン\p{L}*|羽绒服?|棉服|羽絨/iu, menuAs: ["jacket", "coat"], slug: /puffer|padded|down/i, name: /daunen|steppjacke|steppmantel|puffer|(?<![\p{L}])down|padded|quilted|wattiert|gesteppt|doudoune|piumino|plum[ií]fero|ダウン|donsjas|dons/iu },
  { id: "parka",    say: /(?<![가-힣])파카|(?<![가-힣])파커|(?<![\p{L}])parkas?(?![\p{L}])|派克|モッズコート/iu, menuAs: ["coat", "jacket"], slug: /parka/i, name: /parka|anorak/iu },
  { id: "hoodie",   say: /후디|후드\s*티|후드\s*집업|맨투맨|스웻\s*셔츠|스웨트\s*셔츠|hoodies?|hoody|sweat-?shirts?|(?<![\p{L}])sweat(?![\p{L}])|kapuzen(?:pullover|pulli|sweat\p{L}*|shirt)|(?<!マウンテン)(?<!アノラック)パーカー|スウェット|トレーナー|卫衣|连帽衫|帽衫/iu, menuAs: ["knit"], slug: /hoodie|sweat/i, name: /hoodie|hoody|sweatshirt|kapuzen(?:pullover|pulli|sweat)|sweat(?!pant|hose)|capuche|capucha/iu },
  { id: "fleece",   say: /후리스|플리스|fleeces?|fleecejacken?|polaire|forro\s*polar|フリース|抓绒/iu, menuAs: ["jacket"], slug: /fleece/i, name: /fleece|teddy|plüsch|polaire/iu },
  { id: "shorts",   say: /반바지|숏\s*팬츠|하프\s*팬츠|(?<![\p{L}])(?:shorts|bermudas?|pantaloncini|korte\s*broeken?)(?![\p{L}])|ショートパンツ|ハーフパンツ|短裤/iu, menuAs: ["trousers"], slug: /shorts/i, name: /shorts|bermuda|kurze hose|pantaloncini/iu },
  { id: "cardigan", say: /가디건|카디건|cardigans?|strickjacken?|カーディガン|开衫|(?<![\p{L}])gilet(?![\p{L}])/iu, slug: /cardigan|knitwear/i, name: /cardigan|strickjacke/iu },
  { id: "coat",     say: /코트|coats?|m[aä]ntel|(?<![\p{L}])(?:manteau\p{L}*|abrigos?|cappott\p{L}*|jas|casacos?|sobretudos?)(?![\p{L}])|コート|大衣|外套|트렌치|오버코트|더플|(?<![\p{L}])(?:trench|peacoat|duffle|duffel|overcoat|chesterfield|mac)(?![\p{L}])/iu, slug: /coats/i, name: /mantel|mäntel|(?<![\p{L}])(?:trench)?coat/iu },
  { id: "jacket",   say: /자켓|재킷|jackets?|jacken?|블레이저|blazers?|(?<![\p{L}])(?:vestes?|chaquetas?|giacc[ae]|jasjes?|jaquetas?|blouson\p{L}*)(?![\p{L}])|ジャケット|ブレザー|夹克|西装外套|점퍼|바람막이|야상|블루종|라이더|bomber\p{L}*|windbreaker|windjacken?|anoraks?|harrington|ブルゾン|ウィンドブレーカー|マウンテンパーカー|アノラックパーカー/iu, slug: /jackets|blazers?/i, name: /(?<!strick)jacke|jacket|blazer|sakko|bomber|anorak|windbreaker|blouson|harrington/iu },
  { id: "knit",     say: /니트|스웨터|풀오버|knit\p{L}*|sweaters?|jumpers?|pullover|strick|(?<![\p{L}])(?:tricot\p{L}*|pull|pulls|jers[eé]is?|su[eé]teres?|maglion[ei]|maglia|trui(?:en)?|gebreid\p{L}*|malhas?|camisolas?)(?![\p{L}])|ニット|セーター|针织衫?|毛衣|编织/iu, slug: /knitwear|jumpers?|sweaters?/i, name: /pullover|strick(?!jacke)|jumper|sweater|knit/iu },
  { id: "tshirt",   say: /티셔츠|반팔|t-?shirts?|(?<![\p{L}])(?:camisetas?|magliett[ae]|tee-?shirts?)(?![\p{L}])|tシャツ|t恤/iu, slug: /t-shirts/i, name: /t-?shirt/iu },
  { id: "shirt",    say: /셔츠|블라우스|shirts?|blouses?|hemd\p{L}*|blusen?|(?<![\p{L}])(?:chemises?|camisas?|camici[ae]|overhemden?|blusas?|bloes|bloezen)(?![\p{L}])|ブラウス|シャツ|衬衫|衬衣/iu, slug: /^shirts/i, name: /(?<!t-)(?<!sweat)shirt|hemd|bluse|blouse/iu },
  { id: "trousers", say: /sweat-?pants|jogg?ers?|jogging\p{L}*|chinos?|cargo\p{L}*|조거|카고|트레이닝|바지|팬츠|슬랙스|trousers?|pants|hosen?|(?<![\p{L}])(?:pantalon\p{L}*|pantaloni|broeken?|broek|cal[cç]as?)(?![\p{L}])|ズボン|パンツ|裤子|长裤/iu, slug: /trousers/i, name: /hose|trousers|pants|chino/iu },
  { id: "jeans",    say: /청바지|jeans|denim|(?<![\p{L}])(?:vaqueros|jean|calças de ganga)(?![\p{L}])|ジーンズ|ジーパン|牛仔裤/iu, slug: /jeans/i, name: /jeans|denim/iu },
  { id: "dress",    say: /원피스|드레스|dress(?:es)?|kleid(?:er)?|(?<![\p{L}])(?:robes?|vestidos?|vestit[io]|jurk|jurken)(?![\p{L}])|ワンピース|ドレス|连衣裙/iu, slug: /dresses/i, name: /kleid|dress/iu },
  { id: "skirt",    say: /치마|스커트|skirts?|rock|röcke|(?<![\p{L}])(?:jupes?|faldas?|gonn[ae]|rok|rokken|saias?)(?![\p{L}])|スカート|半身裙|裙子/iu, slug: /skirts/i, name: /rock|skirt/iu },
  { id: "scarf",    say: /목도리|스카프|머플러|scarf|scarves|schals?|(?<![\p{L}])(?:[eé]charpes?|bufandas?|sciarp[ae]|sjaals?|cachecol|cachecóis)(?![\p{L}])|マフラー|スカーフ|围巾/iu, slug: /scarves/i, name: /schal(?!kragen)|scarf/iu },
];

// say = what a person may type;  fibre = how the fibre is called in a material list;  slug = a shop menu entry just for it
const SFF_GOAL_MATERIALS = [
  { id: "alpaca",   say: /알파카|alpacas?|alpaka\p{L}*|alpaga|アルパカ|羊驼/iu, fibre: /alpaca|alpaka|alpaga/iu },
  { id: "mohair",   say: /모헤어|mohair\p{L}*|モヘア|马海毛/iu, fibre: /mohair/iu },
  { id: "cashmere", say: /캐시미어|cashmere|kaschmir|(?<![\p{L}])(?:cachemire|cachemira|kasjmier)(?![\p{L}])|カシミヤ|カシミア|羊绒|开司米/iu, fibre: /cashmere|kaschmir/iu, slug: /cashmere/i },
  { id: "wool",     say: /(?:^|\s|순)울|양모|모직|wool\p{L}*|(?<!baum)woll\p{L}*|schurwolle|merino|메리노|(?<![\p{L}])(?:laine|lana|wol|lã)(?![\p{L}])|ウール|羊毛|毛呢/iu, fibre: /wool|(?<!baum)wolle|merino/iu, slug: /wool/i },
  { id: "cotton",   say: /코튼|순면|면|cotton|baumwoll\p{L}*|(?<![\p{L}])(?:coton|algod[oó]n|algod[aã]o|cotone|katoen\p{L}*)(?![\p{L}])|コットン|綿|纯棉|棉/iu, fibre: /cotton|baumwolle/iu },
  { id: "linen",    say: /린넨|리넨|linen|leinen|(?<![\p{L}])(?:lin|lino|linho|linnen)(?![\p{L}])|リネン|亚麻|麻/iu, fibre: /linen|leinen|flachs/iu, slug: /linen/i },
  { id: "silk",     say: /실크|비단|silk|seiden?|(?<![\p{L}])(?:soie|seda|seta|zijde)(?![\p{L}])|シルク|絹|丝绸|真丝/iu, fibre: /silk|seide/iu, slug: /silk/i },
  { id: "leather",  say: /가죽|레더|leather|leder|(?<![\p{L}])(?:cuir|cuero|pelle|couro|leer)(?![\p{L}])|レザー|皮革|革/iu, fibre: /leather|leder/iu, slug: /leather/i },
];

// say = what a person may type;  is = how shops name the colour (German and English)
const SFF_GOAL_COLOURS = [
  { id: "black",  say: /검정색?|검은색?|까만색?|블랙|(?<![\p{L}])(?:black|schwarz\p{L}*)|(?<![\p{L}])(?:noire?s?|negr[oa]s?|ner[oaie]|zwarte?|pret[oa]s?)(?![\p{L}])|黒|黑色?|ブラック/iu, is: /schwarz|black/iu },
  { id: "white",  say: /흰색?|하얀색?|화이트|아이보리|크림색?|(?<![\p{L}])(?:white|ivory|cream|weiß\p{L}*|weiss\p{L}*)|(?<![\p{L}])(?:blanche?s?|blanc[oa]s?|bianc[oa]|witte?|branc[oa]s?)(?![\p{L}])|白色?|ホワイト/iu, is: /weiß|weiss|white|creme|cream|ecru|ivory|elfenbein/iu },
  { id: "grey",   say: /회색|그레이|(?<![\p{L}])(?:gr[ae]y|grau\p{L}*)|(?<![\p{L}])(?:gris(?:e|es)?|grigi[oa]|grijze?|cinz[ae]nt[oa]|cinza)(?![\p{L}])|灰色?|グレー/iu, is: /grau|gr[ae]y|anthrazit|charcoal|carbon/iu },
  { id: "beige",  say: /베이지색?|(?<![\p{L}])beige\p{L}*|(?<![\p{L}])(?:bege)(?![\p{L}])|ベージュ|米色/iu, is: /beige|sand|stone|taupe|hafer|oat/iu },
  { id: "camel",  say: /카멜색?|캐멀색?|(?<![\p{L}])(?:camel|kamel\p{L}*)|(?<![\p{L}])(?:chameau|cammello)(?![\p{L}])|キャメル|驼色|駝色/iu, is: /camel|kamel|cognac/iu },
  { id: "brown",  say: /갈색|밤색|브라운|(?<![\p{L}])(?:brown|braun\p{L}*)|(?<![\p{L}])(?:marr[oó]n|marrone|bruin|castanho)(?![\p{L}])|茶色|ブラウン|棕色|咖啡色/iu, is: /braun|brown|mole|mokka|mocha|chocolate|schoko/iu },
  { id: "navy",   say: /네이비|남색|곤색|(?<![\p{L}])(?:navy|marine\p{L}*)|(?<![\p{L}])(?:bleu|azul|blu|blauw)\s+(?:marine?|marino|marinho|navy|scuro|donker)(?![\p{L}])|(?<![\p{L}])(?:marino|marinho)(?![\p{L}])|ネイビー|紺色?|藏青色?|海军蓝/iu, is: /navy|marine/iu },
  { id: "blue",   say: /파란색?|파랑색?|블루|하늘색|(?<![\p{L}])(?:blue|blau\p{L}*)|(?<![\p{L}])(?:bleue?s?|azul(?:es)?|blu|blauw)(?![\p{L}])|青色?|蓝色?|ブルー/iu, is: /blau|blue|navy|marine|indigo/iu },
  { id: "green",  say: /초록색?|녹색|그린|카키색?|(?<![\p{L}])(?:green|khaki|grün\p{L}*)|(?<![\p{L}])(?:vert[es]?|verde|groene?)(?![\p{L}])|緑|绿色?|グリーン/iu, is: /grün|green|khaki|oliv/iu },
  { id: "red",    say: /빨간색?|빨강색?|레드|버건디|와인색|(?<![\p{L}])(?:red|burgundy|rot(?:e[rsn]?)?(?![\p{L}]))|(?<![\p{L}])(?:rouge|rojo|rosso|rode?|vermelho)(?![\p{L}])|赤|红色?|レッド/iu, is: /(?<![\p{L}])(?:dunkel|hell)?rot|(?<![\p{L}])red|burgund|bordeaux/iu },
  { id: "pink",   say: /분홍색?|핑크|(?<![\p{L}])(?:pink|rosa)|(?<![\p{L}])(?:rose|rosado|roze)(?![\p{L}])|ピンク|粉色?|粉红色?/iu, is: /rosa|pink|rosé/iu },
  { id: "purple", say: /보라색?|퍼플|(?<![\p{L}])(?:purple|lila|violett\p{L}*)|(?<![\p{L}])(?:violet|morado|viola|paarse?|roxo)(?![\p{L}])|紫色?|パープル/iu, is: /lila|violett|purple|aubergine|flieder/iu },
  { id: "yellow", say: /노란색?|노랑색?|옐로우?|(?<![\p{L}])(?:yellow|gelb\p{L}*)|(?<![\p{L}])(?:jaune|amarillo|giallo|gele?|amarelo)(?![\p{L}])|黄色?|イエロー/iu, is: /gelb|yellow/iu },
  { id: "orange", say: /주황색?|오렌지색?|(?<![\p{L}])orange\p{L}*|(?<![\p{L}])(?:naranja|arancione|oranje|laranja)(?![\p{L}])|橙色?|オレンジ/iu, is: /orange/iu },
];

// the shades above are also how shops name colours: a shop's "Olive" or "Wine red" has to count as green or red
for (const [id, more] of Object.entries({
  green: "mint|minze|menthe|sage|salbei|sauge|teal|petrol|emerald|smaragd|moss|moos|forest|tanne|flasche|bottle|army|pistach|lime|kaki",
  grey: "silver|silber|slate|schiefer|graphit|graphite|ash|asche|melange|meliert|gris|grigio|plata|argent|grijs|cinza",
  blue: "cobalt|kobalt|azur|sky|himmel|royal|denim|jeans|petrol|bleu|azul|azzurro|blauw|indigo|turquoise|türkis",
  red: "wine|wein|cherry|kirsch|scarlet|crimson|maroon|brick|ziegel|tomato|raspberry|himbeer|rouge|rojo|rosso|rood|vermelho|bordeaux",
  pink: "blush|fuchsia|magenta|salmon|lachs|rose|roze|rosado|rosé",
  purple: "lavender|lavendel|lilac|plum|pflaume|mauve|violet|morado|viola|paars|roxo|aubergine|flieder",
  yellow: "mustard|senf|lemon|zitrone|gold|moutarde|jaune|amarillo|giallo|geel|amarelo",
  orange: "rust|rost|terracotta|terrakotta|apricot|aprikose|peach|pfirsich|copper|kupfer|naranja|arancione|oranje|laranja",
  brown: "coffee|kaffee|espresso|chestnut|kastanie|walnut|nuss|hazel|cocoa|mahogany|marron|marrone|bruin|brun|marrom",
  beige: "oatmeal|nude|champagne|biscuit|greige|sable|arena|sabbia|zand|areia|mushroom",
  white: "offwhite|off-white|snow|schnee|milk|milch|pearl|perle|blanc|blanco|bianco|wit(?![\\p{L}])|branco|panna|avorio",
  black: "onyx|noir|negro|nero|zwart|preto",
  navy: "midnight|nacht|marino|marinho",
})) {
  const c = SFF_GOAL_COLOURS.find((x) => x.id === id);
  c.is = new RegExp(c.is.source + "|" + more, "iu");
}

// details of the garment. say = what a person may type;  is = how the shop says it;  nameOnly = too vague to look for in the description
const SFF_GOAL_DETAILS = [
  { id: "double",    say: /더블\s*(?:버튼|브레스티드|브레스트)?|double[-\s]breasted|doppelreih\p{L}*|zweireih\p{L}*/iu, is: /doppelreih|double[-\s]breasted|zweireih/iu },
  { id: "belt",      say: /벨트(?:\s*있는)?|허리끈|허리띠|with\s+(?:a\s+)?belt|belted|belt|mit\s+gürtel|gürtel/iu, is: /(?<!ohne\s)gürtel|belt/iu },
  { id: "hood",      say: /후드(?:\s*있는)?|모자\s*달린|hood(?:ed)?|kapuze\p{L}*/iu, is: /(?<!ohne\s)kapuze|hood/iu },
  { id: "shawl",     say: /숄\s*(?:칼라|카라)|shawl\s+collar|schalkragen/iu, is: /schalkragen|shawl[-\s]collar/iu },
  { id: "turtle",    say: /터틀\s*넥|목\s*폴라|롤\s*넥|turtle\s*necks?|roll\s*necks?|polo\s*necks?|rollkragen\p{L}*|col\s+roul[eé]|cuello\s+alto|collo\s+alto|coltrui|gola\s+alta|タートルネック|高领/iu, is: /rollkragen|turtle|roll[\s-]?neck|polo[\s-]?neck|col[\s-]roul/iu },
  { id: "oversized", say: /오버\s*사이즈|오버\s*핏|루즈\s*핏|oversized?/iu, is: /oversize/iu },
  { id: "long",      say: /롱|긴|기장\s*긴|(?<![\p{L}])(?:long|lang\p{L}*)(?![\p{L}])/iu, is: /(?<![\p{L}])(?:lang(?:e[rsn]?)?|long|maxi\p{L}*)(?![\p{L}])/iu, nameOnly: true },
  { id: "short",     say: /숏|쇼트|짧은|(?<![\p{L}])(?:short|cropped|kurz\p{L}*)(?![\p{L}])/iu, is: /kurz(?!arm)|(?<![\p{L}])(?:short|cropped)(?![\p{L}])/iu, nameOnly: true },
];

const SFF_GOAL_GENDERS = [
  { id: "women", say: /여자|여성\p{L}*|여성용|women\p{L}*|woman|ladies|damen|frauen|(?<![\p{L}])(?:femme\p{L}*|mujer\p{L}*|donn[ae]|dames|vrouwen|mulher\p{L}*)(?![\p{L}])|レディース|婦人|女士|女款|女装|女性/iu },
  { id: "men",   say: /남자|남성\p{L}*|남성용|(?<!wo)men\p{L}*|herren|männer|(?<![\p{L}])(?:hommes?|hombres?|uomo|uomini|heren|mannen|homens?)(?![\p{L}])|メンズ|紳士|男士|男款|男装|男性/iu },
];
// The shops "Find for me" can search. say = how a person names it in a sentence. Used by the popup and by finder.js.
const SFF_GOAL_SHOPS = [
  { id: "cos",    name: "COS",    host: /(^|\.)cos\.com$/,    home: "https://www.cos.com/de-de/",    say: /(?<![\p{L}])cos(?![a-z])|코스/iu },
  { id: "arket",  name: "ARKET",  host: /(^|\.)arket\.com$/,  home: "https://www.arket.com/de-de/",  say: /(?<![\p{L}])arket(?![a-z])|아르켓|아켓/iu },
  { id: "uniqlo", name: "UNIQLO", host: /(^|\.)uniqlo\.com$/, home: "https://www.uniqlo.com/de/de/", say: /(?<![\p{L}])uniqlo(?![a-z])|유니클로/iu },
  { id: "zara",   name: "ZARA",   host: /(^|\.)zara\.com$/,   home: "https://www.zara.com/de/de/",   say: /(?<![\p{L}])zara(?![a-z])|자라/iu },
  { id: "zalando", name: "ZALANDO", host: /(^|\.)zalando\.de$/, home: "https://en.zalando.de/",       say: /(?<![\p{L}])zalando(?![a-z])|잘란도|잘란도/iu },
];

// words that carry no condition: "찾아줘", "소재", "please find me a ..."
// Korean endings that stick to a word ("울이나", "코트를", "300유로까지") and Korean words that carry no wish
const SFF_KO_ENDING = /(?:이나|이랑|이든지|이든|이거나|거나|이고|이며|에서는|에서|으로는|으로|까지|부터|보다|처럼|하고|랑|과|와|나|든|도|만|은|는|이|가|을|를|의|에|로|고|며)$/u;
const SFF_KO_FUNCTION = /^(?:빼고|제외|제외하고|말고|없는|없이|섞인|거|건|것|또는|혹은|아니면|그리고|및|걸로|걸|거로|걸루|것으로|그냥|조금|약간|너무|매우|아주|꽤|정말|진짜|제일|가장|많이|주로|보통|사려고|사고|사고싶어|살|구매|구입|원해|원해요|싶어|싶어요|싶은|하는|할|한|해줘|해주세요|주세요|줘|줘요|알려줘|알려주세요|골라줘|골라주세요|비교해줘|이상|이하|미만|초과|넘는|내외|정도|쯤|내|이내|혼방|혼용|함량|퍼센트|프로|원단|소재의|스타일|느낌|계열|종류|류|제품|상품|아이템|브랜드|사이즈|남는|좋은|예쁜|이쁜|괜찮은|따뜻한|얇은|두꺼운|가벼운|부드러운|깔끔한|고급|저렴한|싼|비싼|신상|세일|데일리|캐주얼|심플|베이직|클래식)$/u;
const SFF_GOAL_FILLER = /^(?:or|oder|ou|o|of|ofwel|of|u|und|et|y|e|and|with|without|ohne|sans|sin|senza|zonder|sem|avec|con|com|met|mit|i|ich|je|yo|io|ik|eu|want|need|looking|search|searching|like|wish|would|can|could|show|find|get|buy|any|some|all|best|good|nice|cheap|new|only|just|please|pls|bitte|s'il|vous|plait|favor|favore|alsjeblieft|obrigado|will|möchte|suche|suchen|brauche|zeig|zeige|gerne|gern|veux|voudrais|cherche|cherchez|montre|quiero|busco|necesito|muéstrame|voglio|vorrei|cerco|mostrami|wil|zoek|toon|quero|procuro|preciso|mostre|günstig|billig|schön|neu|nur|auch|etwa|ungefähr|pas|cher|joli|nouveau|barato|bonito|nuevo|economico|bello|nuovo|goedkoop|mooi|nieuw|bom|bonita|novo|um|uma|de|du|des|la|le|les|un|une|el|los|las|una|lo|gli|di|per|para|por|een|voor|om|em|do|da|dos|das|en|à|a|dans|sur|pour|von|für|im|in|am|an|auf|aus|bei|zu|zum|zur|der|die|das|den|dem|des|ein|eine|einen|einem|einer|the|an|me|my|mir|mich|find|finde|at|on|from|for|in|to|is|are|be|made|material|materiale|matière|materia|materiaal|colou?r|couleur|color|farbe|kleur|cor|stoff|tissu|tela|stof|tecido|겨울에?|찾아줘|찾아|찾아봐|찾아주세요|보여줘|추천해줘|추천|소재|재질|짜리|에서|좀|옷|하나|거|것|색|색깔|컬러|있는|달린|기장|핏|으로|로|된|인|만든|van|het|naar|dan|ook|nog|maar|graag|alstublieft|zoeken|del|al|favor|da|dei|delle|della|nel|sul|ed|che|vorrei|nicht|nach|noch|doch|wie|was|ich|und|des|aux|au|du|sur|dans|sous|plus|moins|très|trop|tout|toute|tous|une|mon|ma|mes|mi|mis|muy|más|menos|todo|uns|bem|mais|menos|muito|winter|sommer|summer|autumn|fall|spring|herbst|frühling|여름|봄|가을|hiver|été|invierno|verano|invernale|estate|zomer|verão|inverno|pour|tipo|tipos|typ|type|kind|style|stil|stijl|estilo)$/iu;

// ---------- typos and look-alike words ----------
// Words the exact rules above did not know are compared with this word list (all 10 languages), allowing small typing mistakes.
// No AI and nothing leaves the device. Hangul is compared letter by letter (ㅐ/ㅔ, ㅌ/ㄷ ...), not syllable by syllable.
const SFF_VOCAB = {
  type: {
    coat: "coat coats overcoat trench trenchcoat peacoat duffle duffel chesterfield regenmantel wintermantel 오버코트 트렌치 더플코트  mantel mäntel wollmantel manteau manteaux abrigo abrigos cappotto cappotti jas jassen casaco sobretudo 코트 롱코트 트렌치코트 대의 外套 大衣 コート",
    jacket: "jacket jackets bomber bomberjacke windbreaker windjacke anorak harrington blouson jeansjacke lederjacke 바람막이 야상 블루종 라이더 ブルゾン blazer jacke jacken sakko veste vestes chaqueta chaquetas giacca giacche jasje jaqueta casaquinho 자켓 재킷 점퍼 블레이저 ジャケット 夹克",
    knit: "knit knitwear knitted gebreide pullie strickpulli 폴라티 니트웨어 sweater sweaters jumper jumpers pullover pulli strickpullover strick tricot pull jersey suéter maglione maglia trui malha camisola 니트 스웨터 풀오버 ニット セーター 毛衣",
    cardigan: "cardigan cardigans strickjacke gilet 가디건 카디건 カーディガン 开衫",
    tshirt: "tshirt t-shirt tshirts tee shirt camiseta maglietta 티셔츠 반팔 t恤",
    shirt: "shirt shirts blouse blouses hemd bluse blusen chemise camisa camicia overhemd blusa 셔츠 블라우스 シャツ ブラウス 衬衫",
    trousers: "trousers jogger joggers sweatpants jogginghose chino chinos cargo slacks 조거 카고 트레이닝 pants hose hosen pantalon pantalones pantaloni broek calças calcas chino 바지 팬츠 슬랙스 ズボン パンツ 裤子",
    jeans: "jeans denim vaqueros 청바지 ジーンズ 牛仔裤",
    dress: "dress dresses gown frock sundress minikleid maxikleid kleid kleider robe vestido vestito jurk 원피스 드레스 ワンピース 连衣裙",
    skirt: "skirt skirts miniskirt minirock midirock maxirock rock röcke jupe falda gonna rok saia 치마 스커트 スカート 裙子",
    scarf: "scarf scarves stole schal schals tuch halstuch foulard écharpe bufanda sciarpa sjaal cachecol 목도리 스카프 머플러 스톨 マフラー 围巾 围脖",
    puffer: "puffer puffa pufferjacket pufferjacke daunenjacke daunenmantel steppjacke steppmantel doudoune plumifero piumino donsjas donsjack pufferjas 패딩 롱패딩 숏패딩 푸퍼 ダウン ダウンジャケット 羽绒服 棉服",
    parka: "parka parkas anorak 파카 파커 派克",
    hoodie: "hoodie hoodies hoody sweatshirt sweat kapuzenpullover kapuzensweat sweatjacke capuche capucha cappuccio capuchon 후디 후드티 후드집업 맨투맨 스웨트셔츠 パーカー スウェット トレーナー 卫衣 连帽衫 帽衫",
    fleece: "fleece fleecejacke teddy teddyfleece polaire 후리스 플리스 フリース 抓绒",
    vest: "vest waistcoat weste westen daunenweste chaleco panciotto 조끼 베스트 ベスト 背心 马甲",
    shorts: "shorts bermuda bermudas pantaloncini 반바지 숏팬츠 하프팬츠 ショートパンツ ハーフパンツ 短裤",
  },
  material: {
    wool: "wool woll wolle woolen woollen wollen lambswool lammwolle merino schurwolle laine lana wol lã 울 양모 메리노 모직 ウール 羊毛",
    alpaca: "alpaca alpaka alpaga 알파카 アルパカ 羊驼",
    mohair: "mohair 모헤어 モヘア 马海毛",
    cashmere: "cashmere kaschmir cachemire cachemira kasjmier 캐시미어 カシミヤ 羊绒",
    cotton: "cotton baumwolle coton algodón algodão cotone katoen 코튼 순면 コットン 棉",
    linen: "linen leinen lino linho linnen 린넨 리넨 リネン 亚麻",
    silk: "silk seide soie seda seta zijde 실크 シルク 丝绸 真丝",
    leather: "leather leder cuir cuero pelle couro 가죽 레더 レザー 皮革",
  },
  colour: {
    black: "black schwarz noir negro nero zwart preto 검정 검은색 블랙 黒 黑色 ブラック",
    white: "white weiß weiss blanc blanco bianco wit branco ivory cream 흰색 하얀색 화이트 아이보리 白色",
    grey: "grey gray grau gris grigio grijs cinza 회색 그레이 灰色 グレー",
    beige: "beige bege 베이지 ベージュ",
    camel: "camel kamel chameau cammello 카멜 캐멀 キャメル",
    brown: "brown braun marron marrón marrone bruin castanho 갈색 브라운 茶色 ブラウン",
    navy: "navy marine marino marinho 네이비 남색 ネイビー",
    blue: "blue blau bleu azul blu blauw 파란색 파랑 블루 青色 ブルー",
    green: "green grün gruen vert verde groen khaki 초록 초록색 그린 카키 緑 绿色",
    red: "red rot rouge rojo rosso rood vermelho 빨간색 빨강 레드 赤 红色",
    pink: "pink rosa rose roze 분홍 핑크 ピンク 粉色",
    purple: "purple lila violett violet morado viola paars roxo 보라 보라색 퍼플 紫色",
    yellow: "yellow gelb jaune amarillo giallo geel amarelo 노랑 노란색 옐로우 黄色",
    orange: "orange naranja arancione oranje laranja 주황 주황색 오렌지 橙色",
  },
  gender: {
    women: "women womens woman lady ladies womans wmns 숙녀 여성용 women damen frauen femme femmes mujer mujeres donna donne dames vrouwen mulher 여성 여자 レディース 女士",
    men: "men mens gent gents guys 남성용 신사 herren männer homme hommes hombre hombres uomo uomini heren mannen homem 남성 남자 メンズ 男士",
  },
  detail: {
    turtle: "turtleneck rollneck rollkragen rollkragenpullover coltrui 터틀넥 목폴라 タートルネック 高领",
    hood: "hood hooded kapuze capuche capucha cappuccio capuchon 후드 フード",
    belt: "belt belted gürtel ceinture cinturón cintura riem 벨트",
    double: "doppelreihig zweireihig 더블",
    oversized: "oversized oversize 오버사이즈",
    long: "long lang longue largo lungo lange 롱 긴",
    short: "short cropped kurz court corto 숏 짧은",
  },
};
// more words, written by people searching for clothes in each language: informal names, regional words, spellings, typing mistakes, shades of colour
const SFF_VOCAB_MORE = {
  type: {
  coat: "overcoat topcoat trenchcoat longcoat peacoat reefer duffle duffel chesterfield wrapcoat teddycoat wintercoat raincoat macintosh swingcoat wintermantel wollmantel kurzmantel langmantel kaschmirmantel regenmantel übergangsmantel teddymantel wickelmantel mäntel manteaux imperméable pardessus caban paletot gabardina trinchera tapado sobretodo gabán soprabito impermeabile loden montgomery wintermantel regenjas capote gabardine 코오트 하프코트 숏코트 울코트 캐시미어코트 발마칸 발마칸코트 맥시코트 트렌치코트 더플코트 체스터코트 체스터필드 오버사이즈코트 케이프 로브코트 싱글코트 더블코트 ロングコート ステンカラーコート チェスターコート トレンチコート ダッフルコート ピーコート ノーカラーコート 风衣 长款大衣 呢大衣 羊毛大衣 毛呢大衣 双面呢",
  jacket: "bomberjacket varsity varsityjacket denimjacket jeanjacket leatherjacket biker motojacket windbreaker shacket overshirt coachjacket fieldjacket trucker suitjacket jaket jacet jackit jakcet blaser blazzer bomberjacke lederjacke jeansjacke windjacke regenjacke übergangsjacke sakko collegejacke outdoorjacke winterjacke trachtenjacke veston perfecto vareuse k-way cazadora cazadoras americana chamarra campera casaca saco giubbotto giubbino giubbotti chiodo jasje colbert zomerjas windjack jaqueta jaquetas blusão blusao casaquinho 자켓 쟈켓 자케 점퍼 잠바 점바 윈드브레이커 야전 야상점퍼 블루존 라이더자켓 항공점퍼 항공자켓 봄버 봄버자켓 청자켓 데님자켓 가죽자켓 레더자켓 트러커자켓 워크자켓 코치자켓 아우터 ジャケット ジャンパー ジャンバー ライダース Gジャン デニムジャケット レザージャケット ミリタリージャケット マウンテンパーカー ウインドブレーカー ナイロンジャケット アウター 夹克 西装 西服 西装外套 皮衣 皮夹克 牛仔外套 牛仔夹克 飞行员夹克 棒球服 冲锋衣 工装外套 外衣 皮外套",
  knit: "knits knitted woolly pullovers pullis knitwear cableknit fisherman aran crewneck roundneck sweter sweeter swetter pulover strickpullover strickpulli strickware feinstrick grobstrick strickwaren pull-over lainage chandail jerséis sueter pulóver punto polerón maglioni maglieria truien breigoed gebreid camisolas malha tricô pulôver 니트웨어 니트류 쉐터 스웻 풀 케이블니트 꽈배기니트 라운드니트 브이넥니트 라운드넥 セーター ニットセーター プルオーバー 編み物 毛衣 针织衫 针织 针织毛衣 线衫 毛针织 羊毛衫 圆领毛衣 套头毛衣",
  cardigan: "cardi cardis cardigen cardegan cardigon bolero knitjacket strickjacken cárdigan rebeca rebecas cardigan golfino vestje cardigã 가디간 가디건류 カーデ ボレロ 针织开衫 羊毛开衫 毛衣外套",
  tshirt: "tee tees tshirts shortsleeve longsleeve poloshirt polo tanktop singlet henley raglan croptop langarmshirt kurzarmshirt muskelshirt débardeur maillot camiseta camisetas playera remera franela maglietta magliette canotta shirtje hemdje regata 티 반팔티 긴팔티 긴팔 라운드티 카라티 피케 폴로 폴로셔츠 나시 민소매 크롭티 ティーシャツ カットソー ポロシャツ タンクトップ ロンT T恤 短袖 长袖 t恤衫 吊带",
  shirt: "blouses buttondown oxford flannelshirt tunic hemden oberhemd businesshemd freizeithemd flanellhemd leinenhemd tunika chemises chemisier tunique camisas blusas camicie camicetta overhemden bloes 와이셔츠 남방 남방셔츠 셔츠블라우스 체크셔츠 린넨셔츠 ワイシャツ 長袖シャツ チュニック 衬衣 女衬衫 男衬衫 雪纺衫",
  trousers: "trouser trousrs trosers tracksuit leggings leggins culottes palazzo widelegs straightleg stoffhose anzughose cargohose chinohose bundfaltenhose pantalons jogging legging treillis pantalón mallas pantalone broeken joggingbroek pantalona 슬랙 치노 면바지 정장바지 와이드팬츠 와이드 슬림핏 조거팬츠 카고바지 카고팬츠 트레이닝복 트레이닝팬츠 츄리닝 츄리닝바지 레깅스 부츠컷 일자바지 통바지 배기 배기팬츠 スラックス チノパン カーゴパンツ ジョガーパンツ スウェットパンツ ワイドパンツ レギンス 西裤 休闲裤 运动裤 工装裤 阔腿裤 直筒裤 卫裤 打底裤",
  jeans: "jean denims bluejeans skinny skinnyjeans momjeans bootcut flares jeanshose tejanos spijkerbroek 진 데님팬츠 스키니 스키니진 와이드데님 ジーパン デニムパンツ Gパン 牛仔 牛仔长裤 丹宁",
  dress: "gown frock sundress minidress midi maxidress shirtdress slipdress minikleid maxikleid midikleid sommerkleid abendkleid cocktailkleid wickelkleid strickkleid vestidos vestit abito abiti 롱원피스 미니원피스 미디원피스 셔츠원피스 니트원피스 ワンピ 连衣裙 连身裙 长裙",
  skirt: "miniskirt midiskirt maxiskirt skort rocke minirock midirock maxirock faltenrock bleistiftrock wickelrock jeansrock minijupe minifalda minigonna rokken minirok minissaia 플리츠스커트 롱스커트 미니스커트 ミニスカート ロングスカート プリーツスカート 半身裙 短裙 百褶裙 包臀裙",
  scarf: "muffler shawl wrap snood neckwarmer halstuch tuch loop rundschal wollschal foulard cache-col cheche pañuelo fular chal stola omslagdoek xale lenço 숄 넥워머 ストール ショール 披肩 围脖 丝巾",
  puffer: "pufferjacket downjacket downcoat skijacket insulated skijacke anorak-de-ski plumas giubbotto-imbottito winterjas casaco-acolchoado 경량패딩 패딩점퍼 오리털 구스 구스다운 덕다운 다운 다운점퍼 다운자켓 ライトダウン ウルトラライトダウン 中綿 轻薄羽绒服 羽绒外套 棉衣 棉袄 面包服",
  parka: "parkas 야상파카 후드파카 モッズパーカ 派克服 派克大衣",
  hoodie: "hoddie hoodi hoddy hoodys hooded ziphoodie sweatshirts crewneck sweatjacke kapuzenpulli kapuzensweatshirt hoodies sweatshirtjacke sweat-capuche polerón canguro felpa felpe capuchontrui moletom moletons agasalho 후드티셔츠 후드 집업 맨투 스웻 스웻셔츠 기모맨투맨 기모후드 크루넥 フーディー フーディ スウェットシャツ ジップパーカー 连帽卫衣 套头卫衣 拉链卫衣 圆领卫衣",
  fleece: "sherpa shearling borg polarfleece fleecepullover teddyjacke plüschjacke polaire forro-polar pile 후리스자켓 후리스집업 뽀글이 뽀글이자켓 양털 양털자켓 フリースジャケット ボア ボアジャケット ボアフリース 抓绒衣 摇粒绒 摇粒绒外套 羊羔绒",
  vest: "bodywarmer sleeveless strickweste anzugweste outdoorweste fleeceweste lederweste chalecos smanicato gilè mouwloos colete coletes 패딩조끼 패딩베스트 니트조끼 니트베스트 가죽조끼 ダウンベスト ニットベスト ジレ ノースリーブ 羽绒马甲 针织马甲 坎肩",
  shorts: "hotpants radlerhose jeansshorts sweatshorts pantacourt pantalones-cortos pantaloni-corti korte-broek calção calções 쇼츠 핫팬츠 숏츠 5부 데님반바지 카고반바지 ショーツ 短パン バミューダ 热裤 五分裤 运动短裤"
 },
  material: {
  wool: "woolen woollen woolblend lambswool merinowool shetland boucle melton wollmix wollmischung merinowolle lammwolle wollstoff walkwolle loden laines mérinos lana-merino lane wollen merinowol scheerwol lamswol lãs 울혼방 양모 순모 모직 메리노울 램스울 램울 트위드 부클 ウール混 メリノウール ラムウール ツイード 羊毛混纺 毛料 毛呢 纯羊毛 美利奴 美利奴羊毛 羔羊毛 粗花呢",
  cashmere: "cashmir kashmir kasmir cashmeer cashmire cashemere cashmer caschmere pashmina kaschmirwolle kaschmirmischung cachemire-pure casimira caxemira kasjmieren 캐쉬미어 카시미어 캐시미르 캐시미어혼방 カシミア カシミヤ混 山羊绒 开司米 羊绒衫 纯羊绒",
  cotton: "organiccotton pima supima bio-baumwolle baumwollmischung baumwollstoff coton-bio algodon cotone katoenen biologisch-katoen algodao 순면 코튼 면소재 면혼방 오가닉코튼 피마 木綿 オーガニックコットン 纯棉 全棉 棉质 有机棉 棉布 精梳棉 长绒棉",
  linen: "flax leinenstoff leinenmischung lin lino linnen vlas linho 린네르 마소재 亜麻 麻料 苎麻 棉麻",
  silk: "mulberry seidenmischung maulbeerseide seda zijden 비단 실크혼방 絹 丝绸 真丝 桑蚕丝 蚕丝",
  leather: "suede nubuck lambskin sheepskin echtleder lammleder rindsleder veloursleder wildleder glattleder cuir-véritable agneau daim piel cuero-genuino ante serraje pelle-vera camoscio nappa echt-leer suède couro camurça 천연가죽 소가죽 양가죽 스웨이드 革 本革 牛革 羊革 スエード 真皮 牛皮 羊皮 绵羊皮 麂皮",
  alpaca: "babyalpaca llama alpaka alpaga 베이비알파카 アルパカ 羊驼毛 羊驼绒",
  mohair: "kidmohair 모어 莫海尔"
 },
  colour: {
  black: "onyx tiefschwarz noir negro nero zwart preto preta 검정색 검은색 까만색 먹색 흑색 黒色 ブラック 黑 黑色 纯黑 墨黑",
  white: "offwhite off-white ivory cream creme snow natural ecru milk pearl alabaster weis elfenbein natur naturweiß schneeweiß blanche écru ivoire crème blanca crema marfil bianca avorio panna witte ivoor branca marfim 하양 오프화이트 백색 白 ホワイト アイボリー クリーム オフホワイト 生成り 乳白 奶白 米白 象牙白 奶油色",
  grey: "charcoal anthracite silver slate graphite ash heather melange marl grautöne anthrazit silber graphit meliert schiefer grise argent chiné plata antracita jaspeado grigia argento grijze antraciet zilver gemêleerd cinzento prata mesclado 차콜 멜란지 은색 실버 진회색 연회색 灰色 チャコール シルバー 杢 ヘザー 灰 深灰 浅灰 银色 炭灰 麻灰",
  beige: "sand stone taupe oat oatmeal nude biscuit champagne fawn mushroom greige haferflocken champagner sable arena crudo sabbia zand areia 오트밀 샌드 누드 ヌード オートミール サンド 米色 杏色 奶茶色 燕麦色 裸色",
  camel: "camelhair cognac caramel kamelhaar karamell chameau camello cammello kameel camelo caramelo 캐멀 카라멜 キャメル 驼色 骆驼色 焦糖色",
  brown: "chocolate coffee espresso mocha chestnut walnut hazel cocoa mahogany dunkelbraun hellbraun schoko schokolade kaffee mokka kastanie nuss brun chocolat café noisette marrón castaño marrone cioccolato caffè moro bruin donkerbruin chocolade koffie marrom castanho 초콜릿 모카 커피 다크브라운 チョコレート モカ ダークブラウン 棕色 咖啡色 褐色 巧克力色",
  navy: "navyblue midnight marineblau dunkelblau nachtblau bleu-marine bleu-nuit azul-marino azul-oscuro blu-navy blu-notte marineblauw donkerblauw azul-marinho azul-escuro 진청 다크블루 곤색 紺 紺色 ダークブルー 藏青 藏蓝 海军蓝 深蓝 靛蓝",
  blue: "lightblue skyblue cobalt royal azure indigo petrol babyblue hellblau himmelblau kobalt royalblau petrolblau jeansblau eisblau bleue bleu-ciel bleu-roi azur turquoise celeste azul-claro azul-rey turquesa azzurro turchese lichtblauw hemelsblauw kobaltblauw azul-claro azul-celeste azul-royal 하늘색 스카이블루 코발트 인디고 연청 중청 青色 水色 スカイブルー コバルトブルー 蓝 蓝色 天蓝 宝蓝 浅蓝 湖蓝",
  green: "olive moss mint sage forest bottle emerald lime teal pistachio army dunkelgrün hellgrün oliv olivgrün moos minze salbei tannengrün flaschengrün smaragd kaki menthe sauge émeraude caqui oliva menta salvia esmeralda smeraldo olijfgroen saliegroen 녹색 올리브 민트 세이지 에메랄드 다크그린 緑色 カーキ オリーブ ミント セージ 绿 军绿 墨绿 橄榄绿 薄荷绿 豆绿",
  red: "burgundy bordeaux wine claret cherry scarlet crimson maroon brick tomato raspberry dunkelrot weinrot kirschrot ziegelrot rouge cerise brique burdeos granate vino cereza vinaccia ciliegia wijnrood bordô vinho cereja 적색 체리 와인 赤色 バーガンディ ワインレッド ボルドー 红 酒红 枣红 暗红",
  pink: "blush fuchsia magenta salmon altrosa lachs rose-poudré saumon rosado fucsia salmón salmone roze roos zalm rosé fúcsia salmão 연핑크 베이비핑크 로즈 桃色 ローズ フューシャ サーモンピンク 粉 粉色 粉红 玫红 桃红",
  purple: "lilac lavender plum mauve aubergine eggplant grape orchid amethyst flieder lavendel pflaume mauve lilas lavande prune violeta lavanda ciruela berenjena lilla prugna melanzana pruim lilás ameixa berinjela 라벤더 라일락 바이올렛 紫 ラベンダー ライラック バイオレット 紫色 薰衣草紫 葡萄紫",
  yellow: "mustard lemon gold golden sunflower butter banana canary senf senfgelb zitrone goldgelb moutarde citron doré mostaza limón dorado senape limone oro mosterd mosterdgeel citroen goud mostarda limão dourado 머스타드 레몬 黄 黄色 イエロー マスタード レモン 姜黄 鹅黄 柠檬黄 明黄",
  orange: "rust terracotta apricot peach tangerine copper rost terrakotta aprikose pfirsich kupfer brûlé abricot pêche cuivre terracota albaricoque melocotón cobre arancione albicocca pesca rame oranje abrikoos perzik koper damasco pêssego 테라코타 살구 피치 橙 橙色 テラコッタ アプリコット 桔色 橘色 杏橙"
 },
  gender: {
  women: "woman lady girl female wmns dame frau weiblich damenmode damenbekleidung dame fille féminin señora dama chica femenino signora femminile vrouw senhora feminino 여성복 여자옷 숙녀 숙녀복 우먼 우먼즈 레이디스 女性 婦人 ウィメンズ 女 女装 女士 女款 女生",
  men: "man gents gent guys male herr mann herrenmode herrenbekleidung monsieur masculin caballero masculino signore maschile man mannen senhor masculino 남성복 남자옷 맨 맨즈 신사 紳士 男 男装 男士 男款 男生"
 },
  detail: {
  turtle: "turtle-neck roll-neck polo-neck stehkragen col-roulé col-montant cuello-alto cuello-vuelto cuello-cisne collo-alto dolcevita rolkraag gola-alta gola-rulê 폴라 폴라티 하이넥 ハイネック 高圆领 半高领",
  hood: "mit-kapuze capuz 모자달린 フード付き 连帽 带帽",
  belt: "mit-gürtel cinturón cinto 허리끈 ベルト付き 腰带 系带",
  double: "croisé cruzado doppiopetto dubbelrijig traspassado 더블버튼 ダブル ダブルブレスト 双排扣",
  oversized: "oversize boxy überweit überdimensional ample amplio ampio ruim largo 오버핏 루즈핏 박시 ビッグシルエット オーバーサイズ 宽松",
  long: "longue largo lungo comprido 기장긴 ロング 长款 长",
  short: "court corto corto kort curto 짧은 ショート 短款 短"
 }
};
for (const [kind, ids] of Object.entries(SFF_VOCAB_MORE)) for (const [id, words] of Object.entries(ids)) SFF_VOCAB[kind][id] = (SFF_VOCAB[kind][id] || "") + " " + words;
// words that mean two things: kept only where a person most likely means it
for (const [where, word] of [["type.coat", "loden"], ["type.parka", "anorak"], ["type.knit", "crewneck"], ["type.hoodie", "crewneck"], ["type.knit", "polerón"], ["type.knit", "스웻"], ["type.knit", "폴라티"],
  ["type.tshirt", "shirt"], ["type.hoodie", "capuche"], ["type.hoodie", "capucha"], ["type.hoodie", "cappuccio"], ["type.hoodie", "capuchon"], ["type.hoodie", "hooded"], ["type.hoodie", "후드"], ["detail.oversized", "largo"]]) {
  const [kind, id] = where.split(".");
  SFF_VOCAB[kind][id] = SFF_VOCAB[kind][id].split(/\s+/).filter((w) => w !== word).join(" ");
}
const sffNoMarks = (w) => /[\u1100-\u11ff\uac00-\ud7af]/.test(w) ? w : w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
// Hangul syllables -> their letters, so that one wrong letter is one mistake
function sffJamo(w) {
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ", JONG = " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
  let s = "";
  for (const ch of w) {
    const c = ch.codePointAt(0) - 0xac00;
    if (c < 0 || c > 11171) { s += ch; continue; }
    s += CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28].trim();
  }
  return s;
}
// number of single-letter mistakes between two words (a missing, extra, wrong or swapped letter)
function sffEditDistance(a, b) {
  const d = [];
  for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// a word made of two words of the list ("kaffeebraun", "캐시미어터틀넥"): both parts must be known exactly
function sffSplitCompound(word) {
  const w = String(word).toLowerCase();
  if (w.length < 6) return null;
  for (let i = 3; i <= w.length - 3; i++) {
    const left = sffNearWord(w.slice(0, i)), right = sffNearWord(w.slice(i));
    if (left && right && left.distance === 0 && right.distance === 0) return [left, right];
  }
  return null;
}
let sffVocabList = null;
function sffVocabulary() {
  if (sffVocabList) return sffVocabList;
  sffVocabList = [];
  for (const [kind, ids] of Object.entries(SFF_VOCAB)) for (const [id, words] of Object.entries(ids)) {
    for (const w of words.split(/\s+/)) sffVocabList.push({ kind, id, word: w, key: sffJamo(sffNoMarks(w.toLowerCase())) });
  }
  return sffVocabList;
}
// the one word of the list that this word means (or null): a synonym, or the word with a typing mistake
function sffNearWord(word) {
  const key = sffJamo(sffNoMarks(String(word).toLowerCase()));
  const kana = /[\u3040-\u30ff\u4e00-\u9fff]/.test(key);
  const hangul = /[\u3131-\u318e]/.test(key);      // short real words are close to each other (lined/linen), so Latin words need 6 letters to count as a typo
  const allowed = kana ? 0 : hangul ? (key.length >= 4 ? 1 : 0) : key.length >= 9 ? 2 : key.length >= 6 ? 1 : 0;
  let best = null, bestD = 99, tie = false;
  for (const v of sffVocabulary()) {
    if (Math.abs(v.key.length - key.length) > allowed) continue;
    const d = sffEditDistance(key, v.key);
    if (d > allowed) continue;
    if (d < bestD) { best = v; bestD = d; tie = false; }
    else if (d === bestD && (v.kind !== best.kind || v.id !== best.id)) tie = true;
  }
  return best && !tie ? { kind: best.kind, id: best.id, distance: bestD } : null;
}

// up to 3 words of the list that are close to a word we did not understand, written in the same script (to offer as "did you mean ...")
function sffSuggest(word, limit = 3) {
  const key = sffJamo(sffNoMarks(String(word).toLowerCase()));
  if (key.length < 2) return [];
  const hangul = /[\u3131-\u318e]/.test(key);
  const max = Math.min(3, Math.max(1, Math.floor(key.length / 3)));
  const best = new Map();
  for (const v of sffVocabulary()) {
    if (/[\u3131-\u318e]/.test(v.key) !== hangul || v.kind === "gender" && key.length < 3) continue;
    if (Math.abs(v.key.length - key.length) > max && !(key.length >= 3 && v.key.startsWith(key))) continue;
    const d = key.length >= 3 && v.key.startsWith(key) ? 1 : sffEditDistance(key, v.key);
    if (d > max) continue;
    const id = v.kind + ":" + v.id, cur = best.get(id);
    if (!cur || d < cur.d || (d === cur.d && v.word.length < cur.word.length)) best.set(id, { d, word: v.word, kind: v.kind, id: v.id });
  }
  return [...best.values()].sort((a, b) => a.d - b.d || a.word.length - b.word.length).slice(0, limit);
}
// the example garments the popup names when it does not know what is wanted (in the order a person thinks of them)
const SFF_KINDS_SHOWN = ["coat", "jacket", "puffer", "parka", "knit", "cardigan", "hoodie", "fleece", "vest", "shirt", "tshirt", "trousers", "jeans", "shorts", "dress", "skirt", "scarf"];

// What to tell a person whose sentence was not understood: the words nothing knew, and what each could have meant.
function sffHelp(text) {
  const goal = sffParseGoal(text);
  const out = [];
  for (const w of String(text || "").split(/[\s,.!?·/]+/).filter(Boolean)) {
    if (w.length < 2 || /\d/.test(w)) continue;
    const g = sffParseGoal(w);
    if (g.material || g.colour || g.gender || g.shop || g.max != null || g.type) continue;
    if (!g.unused.length && !g.details.length) continue;                 // a word that carries no wish ("찾아줘", "please")
    const sug = sffSuggest(w.toLowerCase().replace(/(?:에서|으로|이랑|하고|로|을|를|은|는|이|가|의)$/u, ""));
    const order = goal.type ? sug : sug.filter((s) => s.kind === "type").concat(sug.filter((s) => s.kind !== "type"));
    out.push({ from: w, words: [...new Set(order.map((s) => s.word))].slice(0, 3) });
  }
  return out;
}
function sffReplaceWord(text, from, to) {
  const i = String(text).toLowerCase().indexOf(String(from).toLowerCase());
  return i < 0 ? text : text.slice(0, i) + to + text.slice(i + from.length);
}

// the more specific garment wins when a sentence names two ("knitted cardigan", "fleece jacket"); lower = more specific
const SFF_TYPE_RANK = ["vest", "shorts", "cardigan", "hoodie", "fleece", "parka", "puffer", "jeans", "tshirt"];
const sffTypeRank = (id) => { const i = SFF_TYPE_RANK.indexOf(id); return i < 0 ? 100 : i; };

function sffParseGoal(input) {
  let rest = " " + String(input || "").normalize("NFC").toLowerCase() + " ";
  const goal = { max: null, type: null, material: null, materials: [], gender: null, colour: null, details: [], shop: null, unused: [] };

  // the price limit: "200유로 이하", "under 200", "bis 200 €", "max 200", "€200"
  const num = "(\\d{1,3}(?:[.,]\\d{3})+|\\d+)";
  const cur = "(?:유로|euros?|euro|eur|€|ユーロ|欧元|欧)";
  const prices = [
    new RegExp("(?:under|below|less than|up to|max\\.?|bis(?: zu)?|unter|höchstens|moins de|jusqu'à|menos de|hasta|máximo|meno di|fino a|sotto|onder|tot|até|menos de|abaixo de|máx\\.?)\\s*" + cur + "?\\s*" + num + "\\s*" + cur + "?", "iu"),
    new RegExp(cur + "?\\s*" + num + "\\s*" + cur + "?\\s*(?:이하|미만|아래|안쪽|안으로|까지|밑으로|밑|내로|이내|or less|以下|以内|まで|未満|或以下|以内的)", "iu"),
    new RegExp(num + "\\s*" + cur, "iu"),
    new RegExp(cur + "\\s*" + num, "iu"),
  ];
  // "without plastic", "플라스틱 섞인 거 빼고", "ohne Kunstfaser", "sans synthétique" ...: nothing artificial in it
  const PLASTIC = "(?:plastics?|plastik|plástico|plastique|plastica|plastic|kunststof(?:fen)?|kunstfasern?|kunstvezels?|synthetics?|synthetisch(?:e[nrsm]?)?|synthétiques?|sintétic[oa]s?|sintetic[oa]|synthetic|polyesters?|polyamide?|acryl|acrylic|nylon|fibras?\\s+sintéticas?|플라스틱|합성\\s*섬유|합성|화학\\s*섬유|폴리에스터|폴리에스테르|プラスチック|化学繊維|合成繊維|ポリエステル|塑料|化纤|合成纤维|涤纶)";
  const NOT = "(?:without|no|free\\s+of|-?free|ohne|kein(?:e[nrsm]?)?|frei\\s+von|sans|sin|senza|zonder|geen|sem|não|nenhum[a]?|non|ni)";
  const noPlastic = [
    new RegExp("(?<![\\p{L}])" + NOT + "\\s+(?:any\\s+)?(?:\\p{L}+\\s+)?" + PLASTIC + "(?![\\p{L}])", "iu"),
    new RegExp(PLASTIC + "[\\s-]*(?:free|frei|libre|gratis|vrij|livre)(?![\\p{L}])", "iu"),
    new RegExp(PLASTIC + "(?:\\s*(?:이|가|은|는|을|를|도)?\\s*)?(?:섞인|들어간|들어있는|포함된|든|함유된)?\\s*(?:것|거|건|옷)?\\s*(?:은|는|을|를)?\\s*(?:없는|없이|없음|안\\s*섞인|안\\s*들어간|빼고|제외|말고|아닌|불포함|미포함|무첨가|제로)", "iu"),
    new RegExp(PLASTIC + "(?:が)?(?:入って)?(?:ない|なし|抜き|不使用|無し|を使っていない)", "iu"),
    new RegExp("(?:不含|无|不要|没有|不带|除去|不掺)\\s*" + PLASTIC, "iu"),
  ];
  goal.noPlastic = false;
  for (const re of noPlastic) { const m = re.exec(rest); if (m) { goal.noPlastic = true; rest = rest.slice(0, m.index) + " " + rest.slice(m.index + m[0].length); } }
  // "100% 울", "wool 80% or more", "reine Wolle", "순면": how much of the material it has to be
  goal.minPct = null;
  const pct = /(\d{1,3})\s*(?:%|％|퍼센트|프로|percent|prozent|pour\s*cent|por\s*ciento|per\s*cento|procent|por\s*cento|パーセント|百分之?)\s*(?:이상|넘는|초과|or\s+more|plus|mindestens|o\s+más|ou\s+plus|o\s+più|of\s+meer|ou\s+mais|以上)?/iu.exec(rest);
  if (pct && +pct[1] >= 20 && +pct[1] <= 100) { goal.minPct = +pct[1]; rest = rest.slice(0, pct.index) + " " + rest.slice(pct.index + pct[0].length); }
  const atLeast = /(?:at\s+least|mindestens|min\.?|minimum|최소|至少)\s*(\d{1,3})\s*%?/iu.exec(rest);
  if (atLeast && goal.minPct == null && +atLeast[1] >= 20 && +atLeast[1] <= 100) { goal.minPct = +atLeast[1]; rest = rest.slice(0, atLeast.index) + " " + rest.slice(atLeast.index + atLeast[0].length); }
  if (goal.minPct == null && /(?<![\p{L}])(?:pure|puro|pura|pur|puur|rein(?:e[rsnm]?)?|vrai[es]?|100\s*%)(?![\p{L}])|순(?=면|모|울|캐시미어|실크|린넨|가죽)|純|纯/iu.test(rest)) goal.minPct = 100;
  rest = rest.replace(/(?<![\p{L}])(?:pure|puro|pura|pur|puur|rein(?:e[rsnm]?)?)(?![\p{L}])/giu, " ");
  for (const re of prices) {
    const m = re.exec(rest);
    if (!m) continue;
    goal.max = parseInt(m[1].replace(/[.,]/g, ""), 10);
    rest = rest.slice(0, m.index) + " " + rest.slice(m.index + m[0].length);
    break;
  }

  for (const s of SFF_GOAL_SHOPS) {
    if (s.say.test(rest)) { goal.shop = goal.shop || s.id; rest = rest.replace(new RegExp(s.say.source, "giu"), " "); }
  }
  for (const [id, phrase] of [
    ["puffer", /(?:down|padded|quilted|puffer)\s+(?:jackets?|coats?)|veste\s+matelass[eé]e|chaquetas?\s+acolchad[ao]s?|giacca\s+imbottita|gewatteerde\s+jas|casaco\s+acolchoado/iu],
    ["hoodie", /sweat(?:-shirt)?\s+[àa]\s+capuche|sudaderas?\s+con\s+capucha|felpa\s+con\s+cappuccio|moletom\s+com\s+capuz|hooded\s+sweat\p{L}*|capuchontrui/iu],
  ]) {
    const m = phrase.exec(rest);
    if (m) { if (!goal.type) goal.type = id; rest = rest.slice(0, m.index) + " " + rest.slice(m.index + m[0].length); }
  }
  const shawl = SFF_GOAL_DETAILS.find((d) => d.id === "shawl");
  if (shawl.say.test(rest)) { goal.details.push("shawl"); rest = rest.replace(shawl.say, " "); }
  // each word is read on its own; Korean and German words are often glued together ("울코트", "Wollmantel").
  // Garment, material and gender come out first, so that "롱코트" leaves "롱" behind for the details.
  rest = " " + rest.split(/[\s,.!?·/]+/).filter(Boolean).map((word) => {
    let left = word;
    const take = (list, key) => {
      for (const item of list) {
        if (item.id === "cotton" && /면/.test(left) && !/^(?:순?면)(?:소재|으로|100)?/.test(left) && !/코튼/.test(left)) continue;   // "면" is also a common syllable
        const m = item.say.exec(left);
        if (!m) continue;
        if (key === "type") { if (goal.type == null || sffTypeRank(item.id) < sffTypeRank(goal.type)) goal.type = item.id; }
        else if (goal[key] == null) goal[key] = item.id;
        if (key === "material" && !goal.materials.includes(item.id)) goal.materials.push(item.id);
        left = left.slice(0, m.index) + " " + left.slice(m.index + m[0].length);
        return;
      }
    };
    take(SFF_GOAL_GENDERS, "gender");
    if (/청바지/.test(left)) take(SFF_GOAL_TYPES.filter((t) => t.id === "jeans"), "type");
    else take(SFF_GOAL_TYPES, "type");
    take(SFF_GOAL_MATERIALS, "material");
    return left;
  }).join(" ") + " ";
  for (const d of SFF_GOAL_DETAILS) {
    const m = d.say.exec(rest);
    if (!m || goal.details.includes(d.id)) continue;
    goal.details.push(d.id);
    rest = rest.slice(0, m.index) + " " + rest.slice(m.index + m[0].length);
  }
  if (!goal.type && goal.details.includes("turtle")) goal.type = "knit";      // a turtleneck is a knit
  goal.colours = [];
  for (let round = 0; round < 3; round++) {
    let first = null;
    for (const c of SFF_GOAL_COLOURS) {
      if (goal.colours.includes(c.id)) continue;
      const m = c.say.exec(rest);
      if (m && (!first || m.index < first.m.index)) first = { c, m };
    }
    if (!first) break;
    goal.colours.push(first.c.id);
    rest = rest.slice(0, first.m.index) + " " + rest.slice(first.m.index + first.m[0].length);
  }
  goal.colour = goal.colours[0] || null;
  for (const word of rest.split(/[\s,.!?·/'’()\[\]"“”‘’、。！？「」]+/).filter(Boolean)) {
    if (/^[のをがでにはもとやか的请請探してくださいほ欲買买想要款色お願い找有吗嗎吧呢啊和或还還一件条條个個我]+$/u.test(word)) continue;
    if (/^[\d.,]+%?$|^[%％+\-–—~&]+$/u.test(word)) continue;                // numbers, signs
    let bare = word;
    for (let i = 0; i < 3; i++) { const cut = bare.replace(SFF_KO_ENDING, ""); if (cut === bare) break; bare = cut; if (!bare) break; }
    if (!bare || SFF_GOAL_FILLER.test(word) || SFF_GOAL_FILLER.test(bare) || SFF_KO_FUNCTION.test(word) || SFF_KO_FUNCTION.test(bare)) continue;
    if (word.length > 1) goal.unused.push(word);
  }
  // words nothing above knew: synonyms and typing mistakes ("카시미어", "Kaschmier", "casimir")
  goal.guessed = [];
  // true when the word was understood and used
  const apply = (hit, word) => {
    if (hit.kind === "detail") { if (!goal.details.includes(hit.id)) goal.details.push(hit.id); }
    else if (hit.kind === "material") { if (!goal.materials.includes(hit.id)) goal.materials.push(hit.id); if (goal.material == null) goal.material = hit.id; }
    else if (hit.kind === "colour") { if (!goal.colours.includes(hit.id)) goal.colours.push(hit.id); if (goal.colour == null) goal.colour = hit.id; }
    else if (hit.kind === "type") { if (goal.type == null || sffTypeRank(hit.id) < sffTypeRank(goal.type)) goal.type = hit.id; }      // a second garment word is taken in, not complained about
    else if (goal[hit.kind] == null) goal[hit.kind] = hit.id;
    else if (goal[hit.kind] !== hit.id) return false;      // it names something else than what was already understood
    if (hit.distance > 0) goal.guessed.push({ from: word, id: hit.id });
    return true;
  };
  goal.unused = goal.unused.filter((word) => {
    const bare = word.replace(SFF_KO_ENDING, "");
    let hit = sffNearWord(bare) || (bare !== word ? sffNearWord(word) : null);
    if (hit) return !apply(hit, word);
    // German adjective endings ("schwarze", "braune") and compounds ("kaffeebraune", "캐시미어터틀넥")
    const stem = bare.replace(/(?:en|er|es|em|e)$/u, "");
    if (stem.length >= 5 && stem !== bare && (hit = sffNearWord(stem))) return !apply(hit, word);
    const parts = sffSplitCompound(bare) || (stem !== bare ? sffSplitCompound(stem) : null);
    if (parts) { for (const p of parts) apply(p, word); return false; }
    return true;
  });
  if (!goal.type && goal.details.includes("turtle")) goal.type = "knit";
  return goal;
}

// Which of the shop's own menu links to look through. links = addresses found in the shop's menu.
function sffPickCategories(links, goal, locale) {
  const type = SFF_GOAL_TYPES.find((t) => t.id === goal.type);
  let out = [];
  const find = (slug) => {
    const found = [];
    for (const href of links) {
      let path;
      try { path = new URL(href, "https://shop.invalid").pathname; } catch (e) { continue; }
      const parts = path.split("/").filter(Boolean);
      if (parts[0] !== locale || !["women", "men"].includes(parts[1]) || parts.length < 3 || parts.length > 5 || parts.includes("product")) continue;
      if (goal.gender && parts[1] !== goal.gender) continue;
      if (!parts.slice(2).some((p) => slug.test(p))) continue;
      if (!found.includes(path)) found.push(path);
    }
    return found;
  };
  out = find(type.slug);
  if (!out.length) for (const parent of type.menuAs || []) for (const p of find(SFF_GOAL_TYPES.find((t) => t.id === parent).slug)) if (!out.includes(p)) out.push(p);
  // a menu entry inside another one that was picked brings nothing new (".../coats-jackets/blazers/"), except a material's own entry
  const clean = (p) => p.replace(/\/+$/, "");
  const own = (p) => sffMaterialsOf(goal).some((m) => m.slug && m.slug.test(clean(p).split("/").pop()));
  return out.filter((p) => own(p) || !out.some((q) => q !== p && clean(p).startsWith(clean(q) + "/"))).slice(0, 8);
}

function sffNameFits(name, goal) {
  const type = SFF_GOAL_TYPES.find((t) => t.id === goal.type);
  const n = String(name || "").normalize("NFC");
  if (type.id === "coat" && /jacke|jacket|blazer/iu.test(n) && !/mantel/iu.test(n)) return false;   // "Jacke im Trenchcoat-Stil" is a jacket
  return type.name.test(n);
}

// id = one colour, or a list of colours of which any will do
function sffColourFits(colourText, id) {
  const text = String(colourText || "").normalize("NFC");
  return [].concat(id).some((one) => { const c = SFF_GOAL_COLOURS.find((x) => x.id === one); return c && c.is.test(text); });
}

// p = { name, text } where text is the shop's description and detail fields
function sffDetailFits(p, id) {
  const d = SFF_GOAL_DETAILS.find((x) => x.id === id);
  if (d.is.test(p.name || "")) return true;
  if (d.nameOnly) {
    const len = (/"length"\s*:\s*"([^"]+)"/.exec(p.text || "") || [])[1];
    return !!len && d.is.test(len);
  }
  return d.is.test(p.text || "");
}

// ---------- reading what a shop's pages say ----------

function sffJsonArrayAt(text, open) {
  let depth = 0, inText = false;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (inText) { if (c === "\\") i++; else if (c === '"') inText = false; }
    else if (c === '"') inText = true;
    else if (c === "[") depth++;
    else if (c === "]" && --depth === 0) { try { return JSON.parse(text.slice(open, i + 1)); } catch (e) { return null; } }
  }
  return null;
}

// The products of a category page, from the data the page carries for its own grid (COS: "items", Arket: "products").
// One entry per listed colour: { sku, uri, name, price, colour, otherColours, moreColours, available }
function sffListItems(html) {
  const out = [], seen = new Set();
  const re = /"(?:items|products)":\[\{/g;
  let m;
  while ((m = re.exec(html))) {
    const list = sffJsonArrayAt(html, m.index + m[0].length - 2);
    if (!list) continue;
    for (const x of list) {
      if (!x || !x.sku || !x.uri || !x.name || typeof x.priceAsNumber !== "number" || seen.has(x.sku)) continue;
      seen.add(x.sku);
      out.push({
        sku: String(x.sku), uri: String(x.uri), name: String(x.name),
        price: x.priceAsNumber,      // by name: the same entry also carries "lowest price of the last 30 days", which is not the price
        colour: String(x.variantName || x.var_colour_details_desc || ""),
        otherColours: (x.variantSwatches || []).map((s) => String(s.name || "")),
        moreColours: (x.variantSwatches || x.var_swatches || []).length > 1 || x.relatedProductsCount > 0,
        available: x.available !== false && x.totalStock !== 0,
      });
    }
  }
  return out;
}

// "Obermaterial: Wolle 75%, Polyamid 25% / Futter: Viskose 100%"  ->  [{ type, fibres: [{ name, pct }] }]   (schema.org "material")
function sffPartsFromText(s) {
  const parts = [];
  for (const chunk of String(s || "").split(/\s+\/\s+|;/)) {
    const c = chunk.indexOf(":");
    const fibres = [];
    for (const piece of (c >= 0 ? chunk.slice(c + 1) : chunk).split(/,\s+/)) {
      const m = /^\s*(?:(\d{1,3}(?:[.,]\d+)?)\s*%\s*(.+?)|(.+?)\s+(\d{1,3}(?:[.,]\d+)?)\s*%)\s*$/.exec(piece);
      if (m) fibres.push({ name: (m[2] || m[3]).trim(), pct: parseFloat((m[1] || m[4]).replace(",", ".")) });
    }
    if (fibres.length) parts.push({ type: c >= 0 ? chunk.slice(0, c).trim() : "", fibres });
  }
  return parts.length ? parts : null;
}

// ---------- Uniqlo (German shop) ----------

function sffJsonObjectAt(text, open) {
  let depth = 0, inText = false;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (inText) { if (c === "\\") i++; else if (c === '"') inText = false; }
    else if (c === '"') inText = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) { try { return JSON.parse(text.slice(open, i + 1)); } catch (e) { return null; } }
  }
  return null;
}

// The products of a Uniqlo category page, one entry per colour, in the same shape as sffListItems (plus path and image).
function sffUniqloItems(html) {
  const out = [], seen = new Set();
  const re = /"product":\{"colors":\[/g;
  let m;
  while ((m = re.exec(html))) {
    const x = sffJsonObjectAt(html, m.index + 10);
    if (!x || !x.name || !/^E\d{6}-\d{3}$/.test(x.productId || "") || !/^\d{2}$/.test(x.priceGroup || "")) continue;
    const g = (x.prices || {}).guest || {};
    const price = (g.promo || g.base || {}).value;      // the sale price when there is one; "lowest price of 30 days" is elsewhere
    if (typeof price !== "number") continue;
    const id = x.productId + "-" + x.priceGroup, main = (x.images || {}).main || {};
    for (const c of x.colors || []) {
      const code = String(c.displayCode || ""), sku = id + "-" + code;
      if (!/^\d+$/.test(code) || seen.has(sku)) continue;
      seen.add(sku);
      out.push({
        sku, cacheId: id, uri: id, name: String(x.name), price,
        colour: (c.name || "") + " " + (c.filterCode || ""),
        otherColours: [], moreColours: false, available: !x.storeStockOnly,
        path: "/de/de/products/" + x.productId + "/" + x.priceGroup + "?colorDisplayCode=" + code,
        image: (main[code] || {}).image || "",
      });
    }
  }
  return out;
}

// "Oberstoff: 33% Wolle, 30% Polyester/ Ärmel Futter: 100% Polyester/ Taschenfutterstoff: Aussenseite: 100% Polyester"
// Uniqlo puts no space before the slash between two parts, and a part's name can contain a colon of its own.
function sffUniqloParts(s) {
  const parts = [];
  for (const chunk of String(s || "").split(/\s*(?:\/(?=[^/%]*:)|;)\s*/)) {
    const c = chunk.lastIndexOf(":");
    const p = sffPartsFromText(chunk.slice(c + 1));
    if (p) parts.push({ type: c >= 0 ? chunk.slice(0, c).trim() : "", fibres: p[0].fibres });
  }
  return parts.length ? parts : null;
}

// ---------- Zara (German shop) ----------

// the menu rules of a garment, then those of the garments it is a kind of (a parka is looked for among the coats and jackets)
function sffMenuRules(table, typeId) {
  const type = SFF_GOAL_TYPES.find((t) => t.id === typeId) || {};
  return (table[typeId] || []).concat(...(type.menuAs || []).map((p) => table[p] || []));
}

// Which of Zara's menu entries to read. Zara's addresses are German words: "/de/de/damen-maentel-wolle-l1840.html".
// For each kind of clothing: the entries to try, best first. {w} = only for this material.
const SFF_ZARA_MENU = {
  coat: [{ w: "wool", re: /maentel-wolle-l/ }, { re: /jacken-maentel-maentel-l/ }, { re: /jacken-maentel-l/ }],
  jacket: [{ re: /^(?:damen|herren)-jacken-l/ }],
  knit: [{ w: "cashmere", re: /kaschmir-l/ }, { re: /^(?:damen|herren)-strickwaren-l/ }],
  cardigan: [{ re: /strickwaren-cardigans-l/ }],
  tshirt: [{ re: /^(?:damen|herren)-t-shirts-l/ }, { re: /t-shirts-l/ }],
  shirt: [{ re: /^(?:damen|herren)-(?:hemden|blusen|hemden-blusen)-l/ }, { re: /hemden-l|blusen-l/ }],
  trousers: [{ re: /^(?:damen|herren)-hosen-l/ }, { re: /hosen-l/ }],
  jeans: [{ re: /^(?:damen|herren)-jeans-l/ }, { re: /jeans-l/ }],
  dress: [{ re: /^damen-kleider-l/ }, { re: /kleider-l/ }],
  skirt: [{ re: /^damen-roecke-l/ }, { re: /roecke-l/ }],
  scarf: [{ re: /schals-l/ }],
  hoodie: [{ re: /sweatshirts-l/ }],
  shorts: [{ re: /bermudas-l|shorts-l/ }],
  vest: [{ re: /westen-l/ }],
  puffer: [{ re: /daunen|gesteppt|puffer/ }],
  parka: [{ re: /parkas-l/ }],
};

function sffZaraCategories(links, goal) {
  const out = [];
  const slugs = [...new Set((links || []).map((h) => (/\/de\/de\/((?:damen|herren)-[a-z0-9-]*-l\d+\.html)/.exec(h) || [])[1]).filter(Boolean))];
  for (const [gender, word] of [["women", "damen-"], ["men", "herren-"]]) {
    if (goal.gender && goal.gender !== gender) continue;
    const mine = slugs.filter((s) => s.startsWith(word));
    for (const rule of sffMenuRules(SFF_ZARA_MENU, goal.type)) {
      if (rule.w && rule.w !== goal.material) continue;
      const hit = mine.filter((s) => rule.re.test(s)).sort((a, b) => a.length - b.length)[0];
      if (hit) { out.push("/de/de/" + hit); break; }
    }
  }
  return out;
}

// The products of a Zara category page, one entry per colour. Zara gives prices in cents.
function sffZaraItems(html) {
  const out = [], seen = new Set();
  const re = /"productGroups":\s*\[/g;
  let m;
  while ((m = re.exec(html))) {
    for (const group of sffJsonArrayAt(html, m.index + m[0].length - 1) || []) {
      for (const el of group.elements || []) for (const x of el.commercialComponents || []) {
        const seo = x.seo || {};
        if (x.type !== "Product" || !x.name || !/^\d{8}$/.test(seo.seoProductId || "") || !/^[a-z0-9-]+$/.test(seo.keyword || "")) continue;
        for (const c of (x.detail || {}).colors || []) {
          const cents = typeof c.price === "number" ? c.price : x.price;
          const sku = seo.seoProductId + "-" + c.id;
          if (typeof cents !== "number" || !/^\d+$/.test(String(c.productId)) || seen.has(sku)) continue;
          seen.add(sku);
          const media = (c.xmedia || [])[0] || {};
          out.push({
            sku, cacheId: sku, group: seo.seoProductId, uri: seo.keyword, name: String(x.name), price: cents / 100,
            colour: String(c.name || ""), otherColours: [], moreColours: false,
            available: /^(?:in_stock|low_on_stock)$/.test(c.availability || x.availability || "in_stock"),
            path: "/de/de/" + seo.keyword + "-p" + seo.seoProductId + ".html?v1=" + c.productId,
            image: String(media.url || "").replace("{width}", "352"),
          });
        }
      }
    }
  }
  return out;
}

// What a Zara product page says about itself (its schema.org block), for the colour in the address.
function sffZaraProduct(html, path) {
  const id = (/[?&]v1=(\d+)/.exec(path) || [])[1];
  for (const s of String(html || "").matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let j;
    try { j = JSON.parse(s[1]); } catch (e) { continue; }
    if (!j || j["@type"] !== "ProductGroup") continue;
    const all = j.hasVariant || [];
    const v = all.find((x) => id && String(x.sku || "").startsWith(id + "-")) || {};
    const props = [].concat(v.additionalProperty || j.additionalProperty || []).filter((p) => p && p.propertyID === "Composition");
    const parts = [];
    for (const p of props) for (const q of sffPartsFromText(p.value) || []) parts.push({ type: q.type || String(p.name || ""), fibres: q.fibres });
    return { parts: parts.length ? parts : null, text: String(j.description || "").slice(0, 1500), price: parseFloat((v.offers || {}).price) };
  }
  return null;
}

// ---------- Zalando (English version of the German shop) ----------
// Many brands in one shop. Its lists carry name, brand, price and picture; the shop has filters for materials by itself.

// the shop's own material filters: "pure_x" = made of that alone, "x" = contains it
const SFF_ZALANDO_MATERIAL = { wool: ["pure_wool", "wool"], cashmere: ["pure_cashmere", "cashmere"], cotton: ["pure_cotton", "cotton"], linen: ["pure_linen", "linen"], silk: ["pure_silk", "silk"], leather: ["leather"] };
const SFF_ZALANDO_MENU = {
  coat: [{ w: "wool", re: /^wool-coats$/ }, { re: /^(?:jackets-coats|coats)$/ }],
  jacket: [{ re: /^jackets$/ }],
  knit: [{ re: /^(?:pullovers-and-cardigans|jumpers-and-cardigans|jumpers|pullovers|knitwear)$/ }],
  cardigan: [{ re: /^(?:cardigans|pullovers-and-cardigans)$/ }],
  tshirt: [{ re: /^t-shirts?$/ }, { re: /^tops$/ }],
  shirt: [{ re: /^(?:shirts|blouses-tunics)$/ }],
  trousers: [{ re: /^trousers$/ }], jeans: [{ re: /^jeans$/ }], dress: [{ re: /^dresses$/ }], skirt: [{ re: /^skirts$/ }],
};

function sffZalandoCategories(links, goal) {
  const paths = new Set();
  for (const h of links || []) { try { paths.add(new URL(h, "https://shop.invalid").pathname); } catch (e) { /* not an address */ } }
  const out = [];
  for (const [gender, word] of [["women", "womens"], ["men", "mens"]]) {
    if (goal.gender && goal.gender !== gender) continue;
    for (const rule of sffMenuRules(SFF_ZALANDO_MENU, goal.type)) {
      if (rule.w && rule.w !== goal.material) continue;
      const hit = [...paths].find((p) => { const m = new RegExp("^/" + word + "-clothing-([a-z-]+)/$").exec(p); return m && rule.re.test(m[1]); });
      if (hit) { out.push(hit); break; }
    }
  }
  return out;
}

// The products of a Zalando list page. hrefs = the page's own links (the product address is found there by its number).
function sffZalandoItems(html, hrefs) {
  const out = [], seen = new Set();
  const byNumber = new Map();
  for (const h of hrefs || []) { const m = /-([a-z0-9]{9}-[a-z0-9]{3})\.html/i.exec(h || ""); if (m && !byNumber.has(m[1].toUpperCase())) byNumber.set(m[1].toUpperCase(), h); }
  const re = /"product":\{"id":"ern:product::([A-Z0-9]{9}-[A-Z0-9]{3})"/g;
  let m;
  while ((m = re.exec(html))) {
    if (seen.has(m[1])) continue;
    const o = sffJsonObjectAt(html, m.index + 10);
    if (!o || o.sku !== m[1] || !o.name) continue;
    const price = (o.displayPrice || {}).trackingCurrentAmount, href = byNumber.get(o.sku);
    if (typeof price !== "number" || !href) continue;
    if (o.condition && o.condition.kind && o.condition.kind !== "NEW") continue;      // not a new article (pre-owned)
    seen.add(o.sku);
    const bits = String(o.name).split(/\s+-\s+/), brand = String((o.brand || {}).name || "");
    let path; try { path = new URL(href, "https://shop.invalid").pathname; } catch (e) { continue; }
    out.push({
      sku: o.sku, cacheId: o.sku, group: o.sku.slice(0, 9), uri: o.sku, name: String(o.name),
      title: (brand ? brand + " – " : "") + (/^[A-Za-z0-9]{1,8}$/.test(bits[0]) && bits.length > 2 ? bits[1] : bits[0]),
      price, colour: bits.length > 1 ? bits[bits.length - 1] : "",   // a model called only "ADULT" is shown by its next name part
      otherColours: [], moreColours: false, available: true, path, gender: o.navigationTargetGroup, kind: o.silhouette,
      image: String(((o.mediumDefaultMedia || {}).uri) || ""),
    });
  }
  return out;
}

// "Outer fabric material: 100% wool", "Lining: 55% polyester, 45% viscose" (the shop's own key/value list; in German "Obermaterial", "Futter")
function sffZalandoParts(html) {
  const parts = [], seen = new Set();
  for (const m of String(html || "").matchAll(/"key":"([^"]{2,60})","value":"([^"]*\d\s?%[^"]*)"/g)) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    const p = sffPartsFromText(m[2]);
    if (!p) continue;
    const key = /lining|futter|doublure/i.test(m[1]) ? "Lining" : /fill|padding|füllung|wattierung/i.test(m[1]) ? "Filling" : m[1];
    parts.push({ type: key, fibres: p[0].fibres });
  }
  return parts.length ? parts : null;
}

// A garment whose outside is fine but whose lining has plastic: the card says so, since the label would otherwise look wrong.
const SFF_PLASTIC = /polyester|polyamid|nylon|acryl|elast|polyurethan|spandex|lycra/i;
function sffLiningNote(parts) {
  if (!parts) return "";
  const main = parts.find((x) => !/futter|lining|füllung|filling|padding|wattierung/i.test(x.type));
  const lining = parts.find((x) => /futter|lining/i.test(x.type));
  if (!main || !lining || main.fibres.some((f) => SFF_PLASTIC.test(f.name)) || !lining.fibres.some((f) => SFF_PLASTIC.test(f.name))) return "";
  return lining.type + ": " + lining.fibres.map((f) => f.pct + "% " + f.name).join(", ");
}

// ---------- judging ----------

// Where one product belongs. p = { name, text, colour, price, verdict, parts, reason }
//   "match"  everything fits      "over"  fits, but up to half again over the price limit
//   "mixed"  the price and the material fit, but plastic is mixed in      "no"  does not fit
//   "low"    the price fits and the material is in it, but it is less than half of it
// the materials a person asked for (one, or several: "wool or cashmere")
function sffMaterialsOf(goal) {
  const ids = goal.materials && goal.materials.length ? goal.materials : goal.material ? [goal.material] : [];
  return ids.map((id) => SFF_GOAL_MATERIALS.find((m) => m.id === id)).filter(Boolean);
}

function sffJudgeFind(p, goal) {
  if (goal.colour && !sffColourFits(p.colour, goal.colours && goal.colours.length ? goal.colours : goal.colour)) return "no";
  if ((goal.details || []).some((id) => !sffDetailFits(p, id))) return "no";
  const mats = sffMaterialsOf(goal);
  if (mats.length) {
    let has = false;
    const need = goal.minPct || 50;        // "100% 울" asks for more than the usual half
    if (p.parts) {
      const main = p.parts.find((x) => !/futter|lining|füllung|filling|padding|wattierung/i.test(x.type));
      const pct = main ? main.fibres.filter((f) => mats.some((m) => m.fibre.test(f.name))).reduce((s, f) => s + f.pct, 0) : 0;
      has = pct >= need;
      if (pct > 0 && pct < 20 && !has) return "no";      // a few percent do not make it that kind of garment
      if (pct > 0 && !has && (p.verdict === "ok" || (p.verdict === "bad" && !goal.noPlastic)) && (goal.max == null || (p.price != null && p.price <= goal.max))) return "low";
    } else has = need <= 50 && p.verdict === "ok" && mats.some((m) => m.fibre.test(p.reason || ""));
    if (!has) return "no";
  }
  const mat = mats[0];
  if (p.verdict !== "ok" && p.verdict !== "bad") return "no";
  const inBudget = goal.max == null || (p.price != null && p.price <= goal.max);
  if (p.verdict === "bad") return mat && p.parts && inBudget && !goal.noPlastic ? "mixed" : "no";
  if (inBudget) return "match";
  return p.price != null && p.price <= goal.max * 1.5 ? "over" : "no";
}

if (typeof module !== "undefined") module.exports = { sffParseGoal, sffPickCategories, sffNameFits, sffColourFits, sffDetailFits, sffListItems, sffPartsFromText, sffUniqloItems, sffUniqloParts, sffZaraCategories, sffZaraItems, sffZaraProduct, sffNearWord, sffEditDistance, sffMaterialsOf, sffSuggest, sffHelp, sffReplaceWord, SFF_KINDS_SHOWN, sffZalandoCategories, sffZalandoItems, sffZalandoParts, sffLiningNote, sffJudgeFind };
