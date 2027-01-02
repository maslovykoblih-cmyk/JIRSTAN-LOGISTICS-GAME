// ============================================================
// VYVÁŽENÍ HRY
// Všechny sazby, ceny a lhůty na jednom místě. Hra z nich počítá a stejná čísla vypisuje hráči.
// ============================================================

// --- Banka ---
const OVERDRAFT_RATE = 0.005;          // kontokorent za den
const SAVINGS_RATE = 0.0015;           // spořicí účet za den
const SAVINGS_CFO_BONUS = 0.0001;      // Simona (CFO) přidá za každou svou úroveň
const SAVINGS_MAX_RATE = 0.004;        // strop: spoření nese vždycky míň, než stojí kontokorent
const TERM_DEPOSITS = [                // celý výnos za dobu vkladu, vždy pod cenou kontokorentu
    { days: 3, rate: 1.006 },
    { days: 7, rate: 1.0175 },
    { days: 14, rate: 1.042 }
];
// --- Půjčky (js/loans.js) ---
const OVERDRAFT_SHARE = 0.20;          // kontokorent sahá do pětiny vlastní hodnoty firmy
const LOAN_DAYS = [10, 30, 60];        // na jak dlouho banka půjčí na auto. Za 60 dní splátku utáhne i tahač z toho, co sám vydělá.
const LOAN_MIN = 10000;                // menší úvěr se nezakládá
const LOAN_DOWN = 0.40;                // kolik z ceny nového auta se platí hned při koupi na splátky, zbytek banka vždycky dostane z prodeje auta
const LOAN_GRACE = 3;                  // kolikrát po sobě musí splátka neprojít, než banka auto prodá
const LOAN_LATE_FEE = 0.02;            // poplatek z neprošlé splátky
const LOAN_LATE_TRUST = 5;             // o kolik včasných splátek neprošlá splátka zhorší pověst v bance
const LOAN_RESCUE_DAYS = 30, LOAN_RESCUE_REP = 10; // poslední auto banka nechá, zbytek rozloží znovu a firma ztratí kus reputace
// Důvěra banky: platí nejvyšší stupeň, na který stačí reputace i počet včasných splátek. rate = úrok za den, share = díl vlastní hodnoty firmy, do kterého banka půjčí
const BANK_TRUST = [
    { n: 'Firma pod dohledem', rep: 0, good: 0, rate: 0.0048, share: 0.35 },
    { n: 'Nová firma', rep: 60, good: 0, rate: 0.0045, share: 0.5 },
    { n: 'Spolehlivá firma', rep: 90, good: 10, rate: 0.0042, share: 0.5 },
    { n: 'Prověřená firma', rep: 110, good: 30, rate: 0.0038, share: 0.6 },
    { n: 'Nejlepší firma', rep: 140, good: 60, rate: 0.0035, share: 0.7 }
];
const SHARK_SUMS = [200000, 1000000, 2000000], SHARK_FEE = 0.10, SHARK_RATE = 0.02, SHARK_DAYS = 5, SHARK_REP = 10; // lichvář: přirážka hned, úrok za den, lhůta, ztráta reputace při nesplacení
const AUDIT_RATE = 0.004, AUDIT_LEVEL_RATE = 0.0005, AUDIT_CAP = 40000; // podíl z vlastní hotovosti, strop za úroveň

// --- Vstup na burzu ---
const IPO_MIN_VALUE = 50000000;        // od jaké hodnoty firmy burza otevře
const IPO_SOLD = 60;                   // kolik procent firmy koupí investoři
const IPO_FEE = 0.03;                  // poplatek z vybraných peněz
const BUYBACK_PREMIUM = 0.05;          // přirážka při zpětném odkupu

// --- Reputace: roste za doručení, klesá jen za chybu ---
const REP_GAIN = { truck: 0.5, ship: 1.5, plane: 1 };
const REP_LATE = 2, REP_DIRTY = 1, LATE_PAY_CUT = 0.10, REP_CONTRACT_FAIL = 5;
const SABOTAGE_DAYS = 3, SABOTAGE_FACTOR = 2; // antikampaň konkurence: stížnosti bolí dvakrát víc a body za doručení nepřibývají
const CAMPAIGN_NAMES = { paper: 'Místní noviny', radio: 'Kampaň v rádiu', social: 'Sociální sítě', tv: 'Televize', esport: 'Sponzor esportu', viral: 'Virální kampaň', crisis: 'Krizový management' };
const CAMPAIGNS = {
    paper:  { n: 'LOKÁLNÍ TISK',     cost: 15000,   rep: 2,  days: 3, daily: 0.5 },
    radio:  { n: 'RÁDIO KAMPAŇ',     cost: 45000,   rep: 5,  days: 5, daily: 1 },
    social: { n: 'SOCIÁLNÍ SÍTĚ',    cost: 100000,  rep: 12, run: 4 },
    tv:     { n: 'TV KAMPAŇ',        cost: 180000,  rep: 12, days: 7, daily: 2 },
    esport: { n: 'SPONZOR ESPORTU',  cost: 400000,  rep: 40, run: 7 },
    viral:  { n: 'VIRÁLNÍ KAMPAŇ',   cost: 750000,  rep: 70, run: 3 },
    crisis: { n: 'KRIZOVÝ MANAGEMENT', cost: 250000 }
};
const BILLBOARD_REP = 0.5;             // starší hry: běžící billboard přidává denně

// --- Burza zakázek ---
const OFFER_NEAREST = { van: 3, solo: 2, semi: 1 };   // z kolika náhodných měst se vybere to nejbližší: malá auta jezdí blíž
const OFFER_FREE = { van: 0.70, solo: 0.45, semi: 0.35 }; // jaká část zakázek nepotřebuje licenci
const OFFER_CITY = 0.15, CITY_PAY = 1.10;             // zvláštní zakázka města: jak často a o kolik platí líp
const OFFER_SERIES = 0.12, SERIES_RIDES = 3, SERIES_BONUS = 0.50; // stejná cesta víckrát za sebou, za poslední jízdu je navíc část odměny

// --- Roční období (season.js) ---
const SEASON_DAYS = 7;                                // kolik dní trvá jedno období
const SEASON_SHARE = 0.35, SEASON_PAY = 1.15;         // jaká část zakázek bez licence je sezónních a o kolik platí líp

// --- Začátek hry: než firma doveze prvních pár zakázek, má na burze něco navíc ---
const START_DELIVERIES = 20, START_OFFERS = 8, START_PAY = 1.50, START_KM = 450; // do kolika doručení, kolik zakázek, kolikrát líp platí a jak jsou nejdál
const START_NEAR = [[3, 100], [10, 200]];             // do kolika doručení jsou zakázky do začátku jen kousek od základny (km), ať je první jízda za pár minut doma
function getStartKm() { const n = START_NEAR.find(x => getDeliveries() < x[0]); return n ? n[1] : START_KM; }
const START_STOCK = defaultState.warehouse.stock;     // první zboží, které už leží ve skladu nové firmy

// --- Co se vyplatí vézt ---
const RIDE_EXTRA_KM = 40, DISPATCH_QUEUE = 3; // nakládka a vykládka v přepočtu na cestu; kolik jízd dopředu dispečer autu naplánuje
// Kolik zakázka vydělá za stejně dlouhou práci. Nejvyšší částku mívají nejdelší cesty, ale auto je kvůli nim pryč i několik dní.
function getRideRate(o) { return numOr(o.pay, 0) / (numOr(o.dist, 500) + RIDE_EXTRA_KM); }
// Za kolik hodin asi auto dojede všechno, co má naplánované. Řidič devět hodin jede a devět spí.
function getBusyHours(v) {
    if (v.type === 'ship' || v.type === 'plane') return 0;
    const d = state.drivers.find(x => String(x.id) === String(v.driverId)), km = [v.job, ...(v.queue || [])].reduce((s, j, i) => s + (j ? numOr(j.dist, 500) * (i ? 1 : 1 - numOr(v.progress, 0) / 100) : 0), 0);
    const drive = km / (BASE_KMH.truck * numOr(v.spd, 1) * (d ? getTruckStats(v, d).speed : 1)), tired = d ? (1 - numOr(d.energy, 100) / 100) * 9 : 0;
    return drive + Math.floor((drive + tired) / 9) * getSleepHours(9, v);
}
const getBusyText = v => { const h = getBusyHours(v); return h < 1 ? 'do hodiny' : h < 24 ? `asi za ${Math.round(h)} h` : `asi za ${daysText(Math.round(h / 24))}`; };

// --- Lhůta zakázky: dvojnásobek čisté jízdy a k tomu rezerva na spánek a nakládku ---
const DEADLINE_FACTOR = 2, DEADLINE_RESERVE = 12;

// --- Události na cestě (road.js) ---
const ROAD_CHANCE = 0.1, ROAD_GAP = 14, ROAD_SURE = 30;     // řidič zavolá zhruba jednou za den: šance za hodinu, kolik hodin je po hovoru klid a po kolika hodinách se někdo ozve určitě
const ROAD_FROM = 2;                                         // první hovor přijde až po tolika doručených zakázkách
const RANDOM_CHANCE = 0.08;                                  // šance za hodinu na drobnost, o které se nerozhoduje
const WEEK_KEEP = 8, WEEK_THANKS = 5;                        // kolik týdenních přehledů se pamatuje a o kolik poděkování zvedne náladu řidiče týdne
const ROAD_PAST = 10;                                        // kolik posledních událostí se neopakuje
const ROAD_WAIT = 60;                                        // kolik minut auto počká na radu, pak si řidič poradí sám
const ROAD_SIZE = { van: 0.35, solo: 0.65, semi: 1 };        // malé auto = menší výdaje i odměny
const ROAD_DETOUR_KM = 40, ROAD_PAY_CUT = 0.05;              // objížďka a sleva zákazníkovi za zpoždění
const ROAD_COST = { fine: 3000, bigFine: 12000, service: 8000, limp: 3000, suitcase: 50000, wanted: 20000, taxi: 500, bribe: 20000, agent: 6000, parcel: 4000 }; // pro tahač
const ROAD_COST_MORE = { snack: 1000, wedding: 2000, gate: 3000, wood: 2500, fair: 1500, swap: 7000, show: 4000, photo: 3000 }; // další události, také pro tahač

// --- Servis, nafta a obsluha podle velikosti stroje ---
const SERVICE_COND = 300, SERVICE_WEAR = 200;                // za 1 % stavu a za 1 % opotřebení
const SERVICE_SIZE = { van: 0.3, solo: 0.55, semi: 0.8 };    // lodě a letadla podle ceny stroje
const FUEL_USE = { van: 9, solo: 18, semi: 28 };             // litrů na 100 km
const FUEL_TANK = { van: 80, solo: 200, semi: 400 };         // nádrž vozu v litrech
const OVERSEAS_RANGE = { ship: 6000, plane: 6000 };          // dojezd na jednu nádrž v km
const HANDLING_HOURS = { ship: 12, plane: 10 };              // vykládka a příprava před další zakázkou
const COO_REPAIR = 0.005, COO_REPAIR_MAX = 0.40;             // Jirka Silák (COO): sleva na ruční opravy za úroveň
const MECHANIC_LEVEL_FX = -0.01, MECHANIC_LEVEL_MAX = 15;    // mechanik zlevní opravy za každou další úroveň
const STAFF_XP_DAILY = 20;                                   // zkušenosti účetní a mechanika za den práce

// --- Denní provoz ---
const UPKEEP_BASE = 1500, UPKEEP_TRUCK = 0, UPKEEP_OVERSEAS = 0.0015; // lodě a letadla: podíl z ceny stroje. Auto samo nic nestojí, místo toho se platí řidiči podle odvezeného (mzdy.js).

// --- Mzdy a Simona (mzdy.js, návrh podklady/mechaniky/penize.md) ---
const WAGE = { base: 0.04, level: 0.002, max: 0.07 };        // podíl z odvezeného: úroveň 1 má 4 %, každá další přidá 0,2 %, nejvýš 7 %
const WAGE_AGENCY = 0.20, WAGE_ROUND = 100;                  // dokud firma nemá účetní, počítá výplaty cizí kancelář a chce pětinu navíc
const WAGE_MODES = {
    skromne: { n: 'Skromné', k: 0.8, mood: -3, floor: 60, say: 'O pětinu míň. Nálada týmu bude pomalu klesat, ale nejvýš na 60 %.' },
    bezne: { n: 'Běžné', k: 1, mood: 0, say: 'Podle úrovně řidiče a odvedené práce.' },
    stedre: { n: 'Štědré', k: 1.3, mood: 8, xp: 0.10, say: 'O 30 % víc. Tým má lepší náladu a o 10 % rychleji se učí.' }
};
const OFFICE_WAGE = { dispatcher: 5800, mechanic: 10500, accountant: 6000, matous: 4000 }; // týdenní plat kanceláře a skladníka
const SIMONA = { hire: 30000, from: 4, trial: 7 };           // nástup, od kolika řidičů za volantem přijde na pohovor, kolik dní je na zkoušku zdarma
const BOOK_DAYS = 7, BOOK_READY = 4;                         // kniha auta: kolik dní se pamatuje a od kolika dní se dá hodnotit
const CEO_FULL = 30, CEO_SAVE_MAX = 0.30;                    // ředitel: do které úrovně rostou odměny a o kolik nejvýš potom zlevní nábor a školení

// --- Autobusy ---
const BUS_REPAIR_RATE = 0.0005;        // 1 % stavu stojí tuhle část ceny autobusu
const BUS_FUEL_LITRES = 250;           // nádrž autobusu

// --- Fixace nafty ---
const HEDGE_PRICE = 20000, HEDGE_DAYS = 14;

// --- Firemní smlouvy: příplatek k běžným odměnám za jízdy ---
const CONTRACT_SHARE = 0.60;           // příplatek za jednu zásilku = podíl z běžné odměny za stejnou trasu
const CONTRACT_DAYS = 1.5, CONTRACT_KM = 400; // na každou jízdu je aspoň tolik dní, u dalekých cest den na tolik kilometrů. Jedno auto to tak stihne.
const CONTRACT_VIP = 0.005, CONTRACT_VIP_MAX = 1; // VIP smlouva: +0,5 % za bod reputace, nejvýš dvojnásobek
const CONTRACT_STAGE = { 1: 1, 2: 1.3, 3: 1.7 };  // každá další fáze výrobního řetězce platí líp
const B2B_BONUS = 1.25;

// --- Vedlejší podniky (návratnost zhruba 50 až 80 dní) ---
const GAS_COST = { level: 750000, diner: 1800000, shop: 500000, bistro: 1200000 };
const GAS_INCOME = { diner: 35000, bistro: 25000, shop: 0.20 };
const CARWASH_COST = { level: 50000, wax: 25000, staff: 2000000, publicAccess: 1500000, recycle: 600000 };
const CARWASH_INCOME = 25000;
const AUTO_WASH_BELOW = 45;            // myčkový tým umyje vůz dřív, než za špínu začne platit pokuta
const TOWER_DAILY = { 2: 10000, 8: 200000 }; // denní akce pater věže
const TOWER_BUILD_MINUTES = 50; // jak dlouho jeřáb staví jedno patro (herní čas)

// --- Budovy na základně ---
const hqBuildMinutes = level => Math.min(60, 20 + level * 10); // jak dlouho se staví daná úroveň (herní čas)
const DEPOT_BULK = 0.02;    // o kolik za úroveň nádrže je levnější nafta, kterou do ní cisterna přiveze
const RELAX_MORALE = 2;     // o kolik bodů za úroveň relax zóny zvedne noc náladu řidičů
const LOGISTICS_HANDLING = 0.06; // o kolik za úroveň centra kratší je vykládka lodí a příprava letadel
// Od které úrovně budova potřebuje jinou: [úroveň, budova nebo 'warehouse' (velkosklad), její úroveň, proč]
const HQ_NEEDS = {
    garage: [[6, 'workshop', 2, 'O tolik aut se malý autoservis nepostará.'], [11, 'workshop', 4, 'O tolik aut se malý autoservis nepostará.']],
    logistics_center: [[3, 'warehouse', 2, 'Zboží z třídicího pásu musí být kam uložit.'], [5, 'warehouse', 3, 'Zboží z třídicího pásu musí být kam uložit.']],
    port_hub: [[2, 'logistics_center', 1, 'Kontejnery z lodí musí mít kdo roztřídit.'], [4, 'logistics_center', 3, 'Kontejnery z lodí musí mít kdo roztřídit.']],
    airport_hangar: [[2, 'logistics_center', 2, 'Letecké zásilky musí mít kdo rychle roztřídit.'], [4, 'logistics_center', 4, 'Letecké zásilky musí mít kdo rychle roztřídit.']],
    bus_terminal: [[2, 'workshop', 2, 'Autobusy opravuje tvůj autoservis.'], [4, 'workshop', 4, 'Autobusy opravuje tvůj autoservis.']]
};
function getHqNeed(id, level) { // co k dané úrovni chybí, nebo null
    const n = (HQ_NEEDS[id] || []).find(([from, b, l]) => level >= from && (b === 'warehouse' ? numOr(state.warehouse && state.warehouse.level, 1) : numOr(state.hq[b], 0)) < l);
    return n ? { id: n[1], level: n[2], why: n[3] } : null;
}
function getHandlingHours(type) { return Math.round(HANDLING_HOURS[type] * (1 - LOGISTICS_HANDLING * numOr(state.hq.logistics_center, 0)) * 10) / 10; }
const JOINT_VENTURE_COST = 15000000, JOINT_VENTURE_DAILY = 150000, JOINT_VENTURE_REP = 60; // společný podnik s firmou Apex Monolith: cena, denní výnos a potřebná reputace

// --- Čerpací stanice: každá úroveň sítě je jedna stanice ve vybraném městě ---
const STATION_MAX = 5;
const STATION_TANK = 10000;            // litrů v nádrži jedné stanice
const STATION_SALES = 2000;            // litrů denně natankují cizí auta v průměrném městě
const STATION_TRAFFIC = { big: 1.2, small: 0.9 }; // město s letištěm nebo přístavem, ostatní města
const STATION_WHOLESALE = 0.20;        // o kolik je nafta ve velkoobchodě levnější
const STATION_RESERVE = 0.20;          // poslední díl nádrže zůstává pro vlastní auta
const STATION_REFILL = 0.50;           // pod touhle zásobou přijede cisterna sama
const STATION_CASH = 50000;            // tolik peněz automatické zásobování nechá na účtu

// --- Těžba, skládka a stavební zakázky ---
const QUARRY_MACHINES = ['bagr', 'drtic', 'tezebni'];
const QUARRY_CARGO = ['Stavební písek', 'Drcený štěrk'];
const QUARRY_PAY = 0.40;               // o kolik líp platí stavební zakázka z vlastní skládky
const QUARRY_OFFERS = 5;               // o tolik stavebních zakázek je na burze víc, když máš vlastní těžbu
const GRAVEL_PRICE = 150;              // výkupní cena za tunu
const GRAVEL_YARD = 500;               // tun na úroveň skladu
const GRAVEL_LOAD = { solo: 12, semi: 25 }; // tun na jednu jízdu

// --- Soupeři: podíly a převzetí ---
const RIVAL_CONTROL = 51;              // od kolika procent je firma tvoje
const RIVAL_FLOAT = 10;                // kolik procent jedné firmy je denně na prodej
const RIVAL_PREMIUM_MAX = 0.51;        // každé další procento je o procento dražší, nejvýš o tolik
const RIVAL_SPREAD = 0.05;             // o kolik levněji se podíl prodává
const RIVAL_USED = 0.90;               // auta soupeře proti ceně nových
const RIVAL_ROUTE_DAYS = 80;           // cena tras = tolik dní jejich zisku
const RIVAL_DIVIDEND = 0.50;           // jakou část zisku firma vyplácí, dokud není tvoje
const RIVAL_GROWTH = 0.003, RIVAL_MAX = 2; // soupeři denně rostou, nejvýš na dvojnásobek
const RIVAL_DEBT_DAYS = 30;            // za kolik dní se splatí převzatý dluh
const RIVAL_JOB_HOURS = 3, RIVAL_JOB_KEEP = 12; // jak často někdo sebere zakázku a kolik jich na burze vždy zůstane
const SABOTAGE_MIN = 1000000, SABOTAGE_SHARE = 0.05, SABOTAGE_HIT = 0.10; // cena sabotáže a o kolik soupeře oslabí
const RAID_CHANCE = 0.10, RAID_STEP = 3; // denní šance, že soupeř začne skupovat tebe, a procent za den
const RAID_CASH = 0.25, RAID_FLEET = 0.25, RAID_PAUSE = 30, RAID_PREMIUM = 0.20;

// --- Stroje a krypto farma ---
const MACHINE_REPEAT = 0.85;           // každý další stejný stroj vydělá jen tuhle část předchozího (méně práce v okolí)
const MACHINE_SELL = 0.5;              // za kolik z ceny se stroj prodá
const FARM_COINS = 1200;               // tolik mincí denně vytěží první server
const FARM_CROWD = 30;                 // o kolik serverů víc už snižuje výtěžek na polovinu na server
const FARM_POWER = 15000;              // elektřina na jeden zapnutý server a den
const COIN_RETURN = 0.03;              // jak rychle se JirstanCoin vrací ke své obvyklé ceně

// --- Pobočka v Americe ---
const BRANCH_COST = 60000000, BRANCH_MAX_LEVEL = 5;   // cena × úroveň
const BRANCH_TRUCKS = 5;               // míst pro auta v Americe na úroveň
const BRANCH_OVERSEAS = 1;             // každá úroveň přidá i místo pro jednu loď a jedno letadlo
const BRANCH_OFFERS = 6;               // amerických zakázek na burze na úroveň
const BRANCH_PAY = 2.30;               // americká sazba proti evropské na stejně dlouhé trase
const BRANCH_UPKEEP = 60000;           // denní provoz na úroveň
const BRANCH_SHIPPING = 150000, BRANCH_SHIPPING_DAYS = 3; // převoz auta přes oceán
const BRANCH_HOME = 'New York';

// --- Komodity ---
const COMMODITY_BASE = { food: 200, parts: 500, electronics: 1000, fresh_food: 300, zahrada: 250, napoje: 150, skola: 200, hracky: 400 };
const SEASON_GOODS = { zahrada: 'spring', napoje: 'summer', skola: 'autumn', hracky: 'winter' }, SEASON_UP = 0.15; // sezónní zboží a o kolik ho města ve svém období chtějí víc. Doma je cena pořád stejná.
const COMMODITY_VOL = { food: 0.05, parts: 0.05, electronics: 0.08, fresh_food: 0.06, zahrada: 0.05, napoje: 0.05, skola: 0.04, hracky: 0.05 }; // denní výkyv
const COMMODITY_RETURN = 0.12;         // jak rychle se cena vrací k průměru
const CITY_RETURN = 0.25;              // jak rychle město dorovná prodej nebo přebytek
const CITY_SPREAD = { food: 0.30, parts: 0.22, electronics: 0.16, fresh_food: 0.30, zahrada: 0.20, napoje: 0.24, skola: 0.22, hracky: 0.18 }; // o kolik jsou města nejvýš levnější nebo dražší než průměr
const SPREAD_NEAR = 0.30, SPREAD_KM = 700;  // plný rozdíl cen mají až města asi od 500 km
const LOAD_PIECES = { van: 30, solo: 80, semi: 200 }; // kusů zboží na jedno auto (větší auto stejného druhu uveze víc)
const GOODS_FREIGHT = 0.40;            // město k ceně zboží přidá dopravné: podíl z běžné odměny za stejnou cestu
const GOODS_RATE = { van: [1650, 13], solo: [4000, 26], semi: [5850, 33] }; // běžná odměna: základ a za kilometr
// --- Cena za přepravu a stálí zákazníci (freight.js, customers.js) ---
const RIDE_RATE = { ...GOODS_RATE, ship: [110000, 320], plane: [125000, 67.5] }; // střed sazeb na burze: základ a za kilometr
const FUEL_USUAL = 35.5;               // obvyklá cena nafty. Rozdíl proti ní za celou cestu doplatí zákazník, levná nafta cenu sníží.
const GOODS_PASS = 0.3, GOODS_PASS_MAX = 0.10; // když je zboží v cíli o 10 % dražší, zaplatí se za dovoz o 3 % víc, nejvýš o desetinu
const BACK_CHANCE = 0.6;               // jak často ve městě čeká náklad na cestu zpátky
const MOOD_START = 35, MOOD_FROM = [0, 20, 55, 85], MOOD_PAY = [0.5, 1, 1.1, 1.2]; // nálada 0 až 100: od kolika bodů platí který stupeň a kolikrát líp se jezdí
const MOOD_MOVE = { good: 8, clean: 3, late: -12, dirty: -6, peace: 30, deal: 6 }; // včas, k tomu čisté auto, pozdě, špinavé auto, usmíření, splněná smlouva
const CUSTOMER_SEASON = 0.15;          // o kolik líp zákazník platí v období, kdy má nejvíc práce
// --- Dražba tahačů (auction.js) ---
const AUCTION_STEP = 50000, AUCTION_LIMIT = [0.45, 0.76]; // nejmenší příhoz a kolik z ceny nového tahače jsou soupeři ochotní dát. Hráč pak kupuje v průměru asi za 70 %.
const CUSTOMER_STOCK = 0.4, CUSTOMER_GOODS = 0.7; // jak často chce zboží z našeho skladu a jaký díl přirážky měst za něj dá
const DEMAND_COUNT = 4, DEMAND_DAYS = [4, 7]; // kolik měst najednou něco shání (denně se ozve nejvýš jedno nové) a jak dlouho počkají
const DEMAND_LOADS = [0.6, 2];         // kolik toho chtějí: v nákladech tvého největšího auta
const DEMAND_PREMIUM = { food: 0.90, parts: 0.50, electronics: 0.30, fresh_food: 0.90, zahrada: 0.40, napoje: 0.50, skola: 0.45, hracky: 0.35 }; // o kolik nad průměr za to zaplatí
const CHIP_CRISIS = 2.5, FOOD_GLUT = 0.7;
const STORAGE_PENALTY = 0.20, STORAGE_PENALTY_DAYS = 3;

// Zápis čísel se připraví jednou a pak se jen používá, chystat ho při každém čísle je pomalé
const csFormat = (() => { const made = {}; return d => made[d] = made[d] || new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: d }); })();
function pct(value, digits = 2) {
    return csFormat(digits).format(Math.round(value * 100 * 1e6) / 1e6) + '\u00A0%';
}
// Číslo česky: 1 234 567,5. d = nejvyšší počet desetinných míst.
const cs = (n, d = 0) => csFormat(d).format(Number(n));
function kc(value) { return Math.floor(value).toLocaleString('cs-CZ') + '\u00A0Kč'; }
function daysText(n) { return n + (n === 1 ? ' den' : n > 0 && n < 5 ? ' dny' : ' dní'); }

// --- Banka ---
function getSavingsRate() {
    const a = state.staff && state.staff.accountant;
    const bonus = a && a.active ? (a.level || 1) * SAVINGS_CFO_BONUS : 0;
    return Math.min(SAVINGS_MAX_RATE, (SAVINGS_RATE + bonus) * getGlobalFx().interest);
}

function getTermRate(days) {
    return (TERM_DEPOSITS.find(t => t.days === Number(days)) || TERM_DEPOSITS[0]).rate;
}

// Skutečná hodnota firmy: majetek, hotovost, vklady a investice minus dluhy
function getNetWorth() {
    updateDebtSum();
    let w = getCompanyValue() - (state.debt || 0);
    (state.termDeposits || []).forEach(d => { w += d.initialAmount || 0; });
    Object.keys(state.investments || {}).forEach(id => {
        const m = state.market && state.market[id];
        if (m) w += (state.investments[id] || 0) * (m.price || 0);
    });
    return Math.max(0, Math.floor(w));
}
function getIpoCapital() { return Math.floor(getNetWorth() * IPO_SOLD / 100 * (1 - IPO_FEE)); }
function getBuybackPrice() { return Math.max(100000, Math.floor(getNetWorth() * 0.01 * (1 + BUYBACK_PREMIUM))); }

// --- Stroje ---
function getMachineSpec(v) {
    return [...CAR_DB, ...SHIP_DB, ...PLANE_DB, ...BUS_DB].find(x => x.model === v.model) || {};
}
// Nosnost proti nejmenšímu stroji ve své třídě. Tolikrát víc platí každá zakázka (u autobusu tržby linky).
function getMachineLoad(v) { return Number(getMachineSpec(v).load) || 1; }

function getServiceSize(v) {
    if (SERVICE_SIZE[v.type]) return SERVICE_SIZE[v.type];
    if (v.type === 'ship' || v.type === 'plane') return (getMachineSpec(v).price || v.price || 10000000) / 1000000 * 0.6;
    return 1;
}

function getTankLitres(v, type = v.type) {
    if (FUEL_TANK[v.type]) return FUEL_TANK[v.type] * (hasUpgrade(v, 'bigtank') ? getVehicleFx(v).tank : 1);
    return Math.round((getMachineSpec(v).fuelReq || 10) / 10 * (OVERSEAS_RANGE[type] || 1000));
}
// Kolik procent nádrže ubude za kilometr
function getFuelPercentPerKm(v, type) {
    if (type === 'truck') return (FUEL_USE[v.type] || FUEL_USE.semi) / getTankLitres(v);
    return 100 / OVERSEAS_RANGE[type];
}

// Dotankuje do plna z firemní nádrže, nebo za peníze. Vrací true, když se aspoň něco natankovalo.
function refuelVehicle(v, type = v.type) {
    const tank = getTankLitres(v, type), missing = (100 - numOr(v.fuel, 100)) / 100 * tank;
    if (missing <= 0) return false;
    const fromTank = Math.min(missing, Math.max(0, state.fuelTank || 0));
    const buy = missing - fromTank, unit = getFuelUnitPrice() * (FUEL_TANK[v.type] ? getVehicleFx(v).fuelPrice : 1); // velká nádrž tankuje, kde je levně
    if (state.money >= buy * unit) {
        state.fuelTank = (state.fuelTank || 0) - fromTank;
        if (buy > 0) addMoney(-Math.floor(buy * unit));
        addBook(v, 'f', missing * unit); v.fuel = 100;
    } else {
        const some = state.money > 1000 ? Math.min(buy, Math.floor(state.money / unit)) : 0;
        if (fromTank + some <= 0) return false;
        state.fuelTank = (state.fuelTank || 0) - fromTank;
        if (some > 0) addMoney(-Math.floor(some * unit));
        addBook(v, 'f', (fromTank + some) * unit);
        v.fuel = Math.min(100, numOr(v.fuel, 0) + (fromTank + some) / tank * 100);
    }
    if (fromTank > 0) updateFuelUI();
    return true;
}

function getDailyUpkeep() {
    let cost = UPKEEP_BASE + (state.vehicles || []).length * UPKEEP_TRUCK;
    [...(state.ships || []), ...(state.planes || [])].forEach(v => { cost += (getMachineSpec(v).price || v.price || 10000000) * UPKEEP_OVERSEAS; });
    cost += getBranchLevel() * BRANCH_UPKEEP; cost += getDepotRent(); // nájem překladišť
    return Math.floor(cost * getGlobalFx().dailyCost);
}

// --- Lhůty zakázek ---
const BASE_KMH = { truck: 80, ship: 35, plane: 650 };

function getJobLimitHours(dist, type, spd = 1) {
    const kmh = type === 'truck' ? BASE_KMH.truck : BASE_KMH[type] * (Number(spd) || 1);
    return Math.ceil((Number(dist) || 500) / kmh * DEADLINE_FACTOR + DEADLINE_RESERVE);
}
// Lhůta běží od chvíle, kdy se stroj rozjede
function startJobClock(v, type, now) {
    if (!v.job || v.job.deadline || v.job.convoy) return; // konvoj lhůtu nemá
    if (type === 'truck') loadGravel(v);
    v.job.deadline = now + getJobLimitHours(v.job.dist, type, v.spd) * (v.job.slow || 1) * 60;
}
function isJobLate(job, now = getGameMinute()) { return !!(job && job.deadline && now > job.deadline); }

function renderDeadline(v) {
    if (!v.job || !v.job.deadline || v.awaitingUnload) return '';
    const left = v.job.deadline - getGameMinute(), note = getRoadNote(v) ? `<span class="road-note">${getRoadNote(v)}</span>` : '';
    if (left < 0) return note + `<span class="job-deadline late">⏱️ Po termínu: −${pct(LATE_PAY_CUT)} odměny, −${REP_LATE} reputace</span>`;
    return note + `<span class="job-deadline">⏱️ Doručit do ${left < 60 ? 'hodiny' : Math.floor(left / 60) + ' h'}</span>`;
}

// --- Reputace ---
// Čím lepší jméno firma má, tím pomaleji ho další doručení zvedá
function getDeliveryRep(type) {
    return (REP_GAIN[type] || 1) * Math.max(0.2, 1 - numOr(state.reputation, 100) / 250);
}
function getCampaignRep() {
    const run = state.marketingCampaigns || {};
    let rep = Object.keys(CAMPAIGNS).reduce((sum, k) => sum + (CAMPAIGNS[k].daily && run[k] > 0 ? CAMPAIGNS[k].daily : 0), 0);
    if (state.billboardUntil && state.billboardUntil > state.day) rep += BILLBOARD_REP;
    return rep;
}
// Oprávněná stížnost zákazníka. Vrací, o kolik bodů reputace klesla.
function complain(points, why) {
    const loss = points * (isPrSabotage() ? SABOTAGE_FACTOR : 1);
    addReputation(-loss, why);
    return loss;
}
function isPrSabotage() { return !!(state.jirstanPressure && state.jirstanPressure.eventType === 'pr_sabotage'); }

// Kolik stroj za zakázku opravdu dostane se všemi bonusy (u vlastního zboží cena ve městě)
function getExpectedPay(v, job = v.job) {
    if (!job) return 0;
    const type = v.type === 'ship' || v.type === 'plane' ? v.type : 'truck';
    if (job.isCustomCommodity) {
        const p = (state.cityPrices && state.cityPrices[job.dest]) || COMMODITY_BASE;
        return Math.floor((job.unitPrice || p[job.commodityType] || 0) * job.qty) + numOr(job.freight, 0);
    }
    const planned = canLoadGravel(v, job) ? { ...job, ownLoad: GRAVEL_LOAD[v.type] } : job;
    return Math.floor((job.pay || 0) * getJobPayMultiplier({ ...v, job: planned }, type));
}

// --- Smlouvy ---
function getRouteKm(from, to) {
    const a = CITIES[from] || CITIES['Jirstanov'], b = CITIES[to] || CITIES['Jirstanov'];
    const dLat = (b.lat - a.lat) * 111, dLng = (b.lng - a.lng) * 71;
    return Math.max(60, Math.floor(Math.sqrt(dLat * dLat + dLng * dLng) * 1.3));
}
// Smlouva počítá s největším autem, které firma má, do zámoří s kamionem. Odměny tak rostou spolu s flotilou.
function getFirmType() { return ['semi', 'solo', 'van'].find(t => state.vehicles.some(v => v.type === t && !isBranchVehicle(v))) || 'semi'; }
function getContractBase(from, to) {
    const type = (CITIES[to] || {}).isOverseas ? 'semi' : getFirmType();
    return Math.round(getRidePay(type, getRouteKm(from || 'Jirstanov', to)) * CONTRACT_SHARE / 100) * 100;
}
function getContractDays(count, from, to) { return Math.floor(count * Math.max(CONTRACT_DAYS, getRouteKm(from || 'Jirstanov', to) / CONTRACT_KM)) + 5; }
function getVipMultiplier() { return 1 + Math.min(CONTRACT_VIP_MAX, numOr(state.reputation, 100) * CONTRACT_VIP); }

// --- Benzínky ---
function getGasLevelCost(level) { return Math.floor(GAS_COST.level * (1 + level * 0.1)); }

// --- Stroje: další kus stejného druhu má v okolí míň práce ---
function getMachineKind(m) { return MACHINES_DB.find(x => x.id === m.typeId || x.id === m.id) || null; }
// Kolik denně vydělá n-tý stroj stejného druhu (n = 1 je první)
function getMachineIncome(kind, n) { return Math.round(kind.inc * Math.pow(MACHINE_REPEAT, n - 1)); }
// Denní výnos všech strojů a podílů, ve stejném pořadí jako state.machines
function getMachineIncomes(list = state.machines || []) {
    const seen = {};
    return list.map(m => {
        const kind = getMachineKind(m);
        if (!kind) return m.inc || 0;
        seen[kind.id] = (seen[kind.id] || 0) + 1;
        return kind.inc > 0 ? getMachineIncome(kind, seen[kind.id]) : 0;
    });
}

// --- Krypto farma: čím víc serverů, tím menší díl na každý. Elektřina se platí za každý zapnutý. ---
function isFarmServer(m) {
    const name = (m.n || '').toLowerCase();
    return m.typeId === 'server' || m.id === 'server' || name.includes('server') || name.includes('krypto') || m.incCrypto > 0;
}
function getFarmCount() { return (state.machines || []).filter(isFarmServer).length; }
function getCoinPrice() { return (state.market && state.market.crypto && state.market.crypto.price) || MARKET_DB.crypto.base; }
function getFarmCoins(n) { return n > 0 ? Math.floor(FARM_COINS * n / (1 + (n - 1) / FARM_CROWD)) : 0; }
function getFarmNet(n, price = getCoinPrice()) { return Math.round(getFarmCoins(n) * price - n * FARM_POWER); }
// Kolik serverů se dnes vyplatí mít zapnutých. Zbytek stojí a nic nestojí, takže farma nikdy netěží se ztrátou.
function getRunningServers(count = getFarmCount(), price = getCoinPrice()) {
    let n = 0;
    while (n < count && getFarmNet(n + 1, price) > getFarmNet(n, price)) n++;
    return n;
}
function getFarmProfit(count = getFarmCount(), price = getCoinPrice()) { return getFarmNet(getRunningServers(count, price), price); }

// --- Pobočka v Americe ---
function getBranchLevel() { return numOr(state.branches && state.branches.usa, 0); }
function getBranchCost(level = getBranchLevel()) { return BRANCH_COST * (level + 1); }
function getBranchCapacity() { return getBranchLevel() * BRANCH_TRUCKS; }
// Auto objednané k převozu se počítá tam, kam jede
const isUsaVehicle = v => (v.moveTo || v.base) === 'usa';
function isBranchVehicle(v) { return !!v.depot || isUsaVehicle(v); } // auto, které nemá domov v Jirstanově: v Americe nebo v překladišti (prekladiste.js)
function getBranchFleet() { return (state.vehicles || []).filter(isUsaVehicle); }
function getHomeFleetCount() { return (state.vehicles || []).filter(v => !isBranchVehicle(v)).length; }
function getHomeCity(v) { return v.base === 'usa' ? BRANCH_HOME : v.depot || 'Jirstanov'; }
// Odkud stroj jede. Cesta do města, kde už stojí, začíná doma, jinak by se na mapě vůbec nehnul.
function getTripStart(v, kind = 'truck') {
    const home = kind === 'ship' ? 'Hamburk' : kind === 'truck' ? getHomeCity(v) : 'Praha';
    return CITIES[v.loc] && !(v.job && v.job.dest === v.loc) ? v.loc : home;
}
function getOverseasCapacity(type) {
    return numOr(type === 'ship' ? state.hq.port_hub : state.hq.airport_hangar, 0) + getBranchLevel() * BRANCH_OVERSEAS + numOr(state.rivalDocks && state.rivalDocks[type], 0);
}

// --- Komodity ---
// Každé město má svou stálou cenovou hladinu odvozenou ze jména, takže je stejná v každé hře. Jirstanov je domácí průměr.
function getCityFactor(city, commodity) {
    if (city === 'Jirstanov') return 1;
    let h = 2166136261;
    for (const ch of city + '|' + commodity) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const spread = (CITY_SPREAD[commodity] || 0.20) * Math.min(1, SPREAD_NEAR + getRouteKm('Jirstanov', city) / SPREAD_KM); // za rohem stojí zboží skoro stejně
    return 1 - spread + ((h ^ (h >>> 13)) >>> 0) / 4294967296 * 2 * spread;
}

const getSeasonUp = (city, k) => city !== 'Jirstanov' && SEASON_GOODS[k] === getSeason().id ? 1 + SEASON_UP : 1;

function ensureCityPrices() {
    state.marketPrices = state.marketPrices || {};
    Object.keys(COMMODITY_BASE).forEach(k => { if (!(state.marketPrices[k] > 0)) state.marketPrices[k] = COMMODITY_BASE[k]; });
    state.cityPrices = state.cityPrices || {};
    Object.keys(CITIES).forEach(city => {
        const p = state.cityPrices[city] = state.cityPrices[city] || {};
        Object.keys(COMMODITY_BASE).forEach(k => { if (!(p[k] > 0)) p[k] = Math.round(state.marketPrices[k] * getCityFactor(city, k) * getSeasonUp(city, k)); });
    });
}

// Světová událost pohne cenou všude najednou, aby se nedalo nakoupit doma za včerejší cenu
function shiftCommodity(key, factor) {
    ensureCityPrices();
    state.marketPrices[key] = Math.max(10, Math.round(state.marketPrices[key] * factor));
    Object.values(state.cityPrices).forEach(p => { p[key] = Math.max(10, Math.round(p[key] * factor)); });
}

// Jeden den na trhu s komoditami
function moveCommodityPrices() {
    ensureCityPrices();
    Object.keys(COMMODITY_BASE).forEach(k => {
        const old = state.marketPrices[k];
        const noise = 1 + (Math.random() - 0.5) * 2 * COMMODITY_VOL[k];
        state.marketPrices[k] = Math.max(10, Math.round((old + (COMMODITY_BASE[k] - old) * COMMODITY_RETURN) * noise));
        state.marketHistory = state.marketHistory || {};
        const hist = state.marketHistory[k] = state.marketHistory[k] || [];
        hist.push(state.marketPrices[k]);
        if (hist.length > 30) hist.shift();
        Object.keys(CITIES).forEach(city => {
            const p = state.cityPrices[city], target = state.marketPrices[k] * getCityFactor(city, k) * getSeasonUp(city, k);
            p[k] = Math.max(10, Math.round((p[k] + (target - p[k]) * CITY_RETURN) * (1 + (Math.random() - 0.5) * 0.04)));
        });
    });
}

// --- Sklad ---
function getWarehouseCapacity() {
    const p = state.warehouse.penalty;
    return Math.floor(state.warehouse.capacity * (p && state.day <= p.endDay ? 1 - STORAGE_PENALTY : 1));
}

// Kolik kusů zboží auto uveze a kolik dostane za cestu
function getLoadPieces(v) { return Math.round((LOAD_PIECES[v.type] || LOAD_PIECES.semi) * getMachineLoad(v)); }
function getGoodsFreight(type, city, qty) {
    const [base, km] = GOODS_RATE[type] || GOODS_RATE.semi;
    return Math.round((base + km * getRouteKm('Jirstanov', city)) * GOODS_FREIGHT * qty / (LOAD_PIECES[type] || LOAD_PIECES.semi));
}

// --- Personál: účetní a mechanik se učí každý den, dispečer za doručené zakázky ---
const STAFF_RENEW = { dispatcher: 25000, mechanic: 45000, accountant: 60000 }; // dřívější prodloužení o 30 dní, dnes platí OFFICE_WAGE
function getStaffLevelXp(role) { return (state.staff[role].level || 1) * 100; }
function gainStaffXP(role, amount) {
    const st = state.staff && state.staff[role];
    if (!st || !st.active) return;
    st.xp = numOr(st.xp, 0) + amount;
    while (st.xp >= getStaffLevelXp(role)) {
        st.xp -= getStaffLevelXp(role);
        st.level = (st.level || 1) + 1;
        pushToTicker(`<b>PERSONÁL:</b> ${OFFICE_TEAM[role].n} má novou úroveň ${st.level}.`, 'success');
    }
}
function getMechanicLevelFx() {
    const m = state.staff && state.staff.mechanic;
    return m && m.active ? { service: Math.min(MECHANIC_LEVEL_MAX, (m.level || 1) - 1) * MECHANIC_LEVEL_FX } : {};
}

// --- Texty v bance, myčce a reklamní agentuře se skládají z čísel nahoře ---
function renderBalanceTexts() {
    const set = (id, text) => { const el = document.getElementById(id); if (el && el.dataset.text !== text) { el.dataset.text = text; el.innerText = text; } };
    set('savings-rate', pct(getSavingsRate()) + ' denně');
    TERM_DEPOSITS.forEach(t => set('term-opt-' + t.days, `${daysText(t.days)} (+${pct((t.rate - 1) * getGlobalFx().interest)})`));
    Object.keys(CAMPAIGNS).forEach(k => {
        const c = CAMPAIGNS[k];
        const what = k === 'crisis' ? 'reputace zpět na 100' : `+${c.rep} reputace` + (c.daily ? `, pak ${daysText(c.days)} +${c.daily.toLocaleString('cs-CZ')} denně` : '');
        set('camp-' + k, `${CAMPAIGN_NAMES[k] || c.n}\n${kc(c.cost)} · ${what}`);
    });
}
