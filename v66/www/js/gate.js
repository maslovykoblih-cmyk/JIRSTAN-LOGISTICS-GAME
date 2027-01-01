// ============================================================
// VRÁTNICE
// Klidná část hry: brána, vrátný, volání na vrátnici, návštěvy a vylepšení. Nic se tu nedá prohrát ani pokazit.
// Vylepšení stojí herní peníze a jsou jen pro radost, na výdělek nemají vliv. Uloženo ve state.gate.
// ============================================================

const GATE_UP_DB = [
    { id: 'flowers', n: 'Květiny', i: '🌷', c: 6000, d: 'Barevné záhony u brány.' },
    { id: 'flags', n: 'Vlajky', i: '🚩', c: 9000, d: 'Tři vlajky, které se vlní ve větru.' },
    { id: 'lights', n: 'Světýlka', i: '💡', c: 12000, d: 'Teplá světla přes celou bránu.' },
    { id: 'barrier', n: 'Závora', i: '🚧', c: 15000, d: 'Zvedá se spolu s bránou.' },
    { id: 'beacon', n: 'Maják', i: '🟠', c: 15000, d: 'Pomalu se otáčí, když se brána hýbe.' },
    { id: 'horn', n: 'Houkačka', i: '📯', c: 18000, d: 'Tlačítko Zatroubit. Auta při odjezdu troubí.' },
    { id: 'dog', n: 'Hlídací pes', i: '🐕', c: 20000, d: 'Vrtí ocasem. Po klepnutí štěkne.' },
    { id: 'camera', n: 'Kamera', i: '📹', c: 25000, d: 'Pět živých záběrů, fotky projíždějících aut a brána, která pozná naše vozy.' },
    { id: 'booth', n: 'Větší vrátnice', i: '🏠', c: 60000, d: 'Budka dostane druhé patro s výhledem.' }
];
const GATE_COLORS = [['Modrá', '#1c2f63'], ['Červená', '#c0392b'], ['Zelená', '#2f8f5b'], ['Oranžová', '#e07a1f'], ['Fialová', '#6a4bc4'], ['Černá', '#2a2d3a']];
const GATE_GUESTS = [
    { n: 'Kamion', i: '🚛', hi: ['Dobrý den, tady kamion s nákladem. Otevřete mi bránu, prosím.', 'Haló, tady kamion. Vezu nábytek. Můžu dovnitř?', 'Dobrý den, tady kamion. Jedu z daleka a mám pro vás zboží.'], v: { type: 'semi', model: 'Návštěva 7', trailer: 'PLACHTA' } },
    { n: 'Dodávka', i: '🚐', hi: ['Dobrý den, tady dodávka. Vezu balík. Můžu dovnitř?', 'Haló, tady dodávka. Dneska mám tři balíky a jeden dopis.', 'Dobrý den, tady dodávka. Otevřete mi, prosím.'], v: { type: 'van', model: 'Balík 3' } },
    { n: 'Autobus', i: '🚌', hi: ['Dobrý den, tady autobus. Vezu lidi na prohlídku firmy.', 'Haló, tady autobus. Všichni se těší, až uvidí věž.', 'Dobrý den, tady autobus. Mám plno, otevřete nám, prosím.'], v: { type: 'bus', model: 'Autobus', paint: 1 } },
    { n: 'Hasiči', i: '🚒', hi: ['Dobrý den, tady hasiči. Nehoří, jedeme jen na návštěvu.', 'Haló, tady hasiči. Jedeme zkontrolovat hydranty.', 'Dobrý den, tady hasiči. Auto máme čerstvě umyté.'], v: { type: 'solo', model: 'Hasiči', paint: 'fire' } },
    { n: 'Popeláři', i: '🗑️', hi: ['Dobrý den, tady popeláři. Jedeme pro popelnice.', 'Haló, tady popeláři. Dneska bereme papír.', 'Dobrý den, tady popeláři. Budeme hned hotovi.'], v: { type: 'solo', model: 'Popeláři', paint: 'bins' } },
    // Tihle jezdí jen ve svém období (season.js)
    { n: 'Zahradníci', i: '🪴', season: 'spring', hi: ['Dobrý den, tady zahradníci. Vezeme sazenice a hlínu.', 'Haló, tady zahradníci. Jdeme zasadit květiny.', 'Dobrý den, tady zahradníci. Máme plné auto tulipánů.'], v: { type: 'van', model: 'Zahradníci', paint: 'garden' } },
    { n: 'Zmrzlinář', i: '🍦', season: 'summer', hi: ['Dobrý den, tady zmrzlinář. Dneska mám jahodovou a vanilkovou.', 'Haló, tady zmrzlinář. Kdo si dá kopeček?', 'Dobrý den, tady zmrzlinář. Otevřete mi, ať to neroztaje.'], v: { type: 'van', model: 'Zmrzlinář', paint: 'ice' } },
    { n: 'Farmář', i: '🎃', season: 'autumn', hi: ['Dobrý den, tady farmář. Vezu dýně.', 'Haló, tady farmář. Letos se urodilo.', 'Dobrý den, tady farmář. Mám plnou korbu dýní.'], v: { type: 'solo', model: 'Farmář', paint: 'farm' } },
    { n: 'Sypač', i: '❄️', season: 'winter', hi: ['Dobrý den, tady sypač. Odhrnu vám sníh ze dvora.', 'Haló, tady sypač. Cesta k vám už je čistá.', 'Dobrý den, tady sypač. Vezu sůl a písek.'], v: { type: 'solo', model: 'Sypač', paint: 'plow' } }
];
const isGuestNow = x => !x.season || x.season === getSeason().id;
const GATE_ASKS = [
    { q: 'Dobrý den!', a: () => gateNext('hello', [`Dobrý den, tady vrátnice. U telefonu ${getGate().guard}.`, 'Dobrý den! To mám radost, že voláš.', () => getNightLevel() > 0.6 ? 'Dobrý večer! Na vrátnici je klid.' : 'Dobrý den, dobrý den! Jak se daří?', `Zdravím! ${getGate().guard} je na svém místě.`]) },
    { q: 'Otevřete bránu, prosím.', a: () => getGate().open ? gateNext('isOpen', ['Brána už je otevřená.', 'Podívej, už je dokořán.']) : (setGateOpen(true), gateNext('open', GATE_OPENING)) },
    { q: 'Zavřete bránu, prosím.', a: () => getGate().open ? (setGateOpen(false), gateNext('close', GATE_CLOSING)) : gateNext('isShut', ['Brána je zavřená.', 'Už je zavřená, nikdo nečeká.']) },
    { q: 'Co je nového?', a: () => gateNext('chat', GATE_CHAT) },
    { q: 'Kdo přijede?', a: () => { const v = (state.vehicles || []).filter(x => x.job && !x.isBroken && !isBranchVehicle(x)).sort((a, b) => numOr(b.progress, 0) - numOr(a.progress, 0))[0]; return v ? `Na cestě je ${v.model}. Má za sebou ${Math.floor(numOr(v.progress, 0))} procent cesty.` : 'Teď není na cestě nikdo. Můžeš někoho pozvat.'; } },
    { q: 'Kolik aut je doma?', a: () => { const n = getBaseYard().parked; return n === 0 ? 'Doma teď není žádné auto.' : n === 1 ? 'Doma stojí jedno auto.' : n < 5 ? `Doma stojí ${n} auta.` : `Doma stojí ${n} aut.`; } },
    { q: 'Jaké je počasí?', a: () => ({ rain: 'Prší. Mám zavřené okno.', storm: 'Je bouřka, ale v budce je teplo.', snow: 'Sněží. Všechno je krásně bílé.' }[state.weather] || (getNightLevel() > 0.6 ? 'Je jasná noc a svítí hvězdy.' : 'Je hezky, svítí sluníčko.')) },
    { q: 'Jaké je období?', a: () => getSeasonTalk() }
];

const GATE_OPENING = ['Jasně, otevírám bránu.', 'Otevírám. Za dvě vteřiny je dokořán.', 'Už to jede, otevírám!', 'Mačkám zelené tlačítko a otevírám.'];
const GATE_CLOSING = ['Dobře, zavírám bránu.', 'Zavírám. Pěkně pomalu.', 'Mačkám červené tlačítko a zavírám.', 'Jasně, bránu zase zavřu.'];
// Co vrátný vypráví, když mu někdo zavolá. Funkce, která nic nevrátí, se zrovna nehodí a přeskočí se.
const GATE_CHAT = [
    'Tady vrátnice. Co pro tebe můžu udělat?', () => `Haló, tady ${getGate().guard}. Rád tě slyším!`, 'Vrátnice, poslouchám!',
    'Zrovna si vařím čaj. Dáš si taky?', 'Umím poznat kamion jenom podle zvuku motoru.', 'Každé auto, které projede, si zapíšu do sešitu.', 'Brána se otevírá přesně dvě vteřiny. Měřil jsem to.',
    'Klíče visí na háčku a všechny jsou na svém místě.', 'Kamion s návěsem má dvanáct kol. Spočítal jsem je.', 'Auta od nás jedou přes most a potom do tunelu.', 'Když přijede kamion, nejdřív zavolá a já mu otevřu.', 'Nejradši mám, když řidiči zamávají.',
    'Před chvílí si na bránu sedl ptáček. Už zase odletěl.', 'Dneska jsem pod budkou zametl. Hned je tu hezky.', 'Hasiči mají nejčervenější auto ze všech.',
    'Nejdelší auto, co tu projelo, mělo skoro dvacet metrů.', 'Mám tu baterku, sešit a tři propisky. Víc nepotřebuju.', 'Autobus poznám podle toho, jak při brzdění zasyčí.', 'Když brána cvakne, vím, že je pořádně zavřená.', 'Naučil jsem se nazpaměť všechny značky aut u nás na dvoře.', 'Dneska jsem promazal panty. Brána jede potichu.', 'Řidič dodávky mi přivezl pohled od moře.', 'Vždycky se nejdřív podívám doleva, potom doprava.', 'Z budky je vidět jeřáb v přístavu. Ten zvedá těžké věci!', 'Hlásím, že je všechno v pořádku.', 'Mám rád, když auta stojí pěkně v řadě.', 'Zelené tlačítko otevírá a červené zavírá. Jednoduché!',
    () => state.hour >= 5 && state.hour < 9 && 'Dobré ráno! Brána je připravená na nový den.', () => state.hour >= 11 && state.hour < 13 && 'Je poledne. Mám chleba se sýrem a jablko.', () => state.hour >= 18 && state.hour < 21 && 'Je večer. Na dvoře se rozsvěcejí lampy.', () => (state.hour >= 21 || state.hour < 5) && 'Je noc a všude je ticho. Já hlídám.',
    () => ({ rain: 'Prší. Kapky mi ťukají na střechu budky.', storm: 'Venku je bouřka, ale v budce je teplo a sucho.', snow: 'Sněží! Cestu k bráně jsem už zametl.', fog: 'Je mlha, tak se dívám dvakrát.', sun: getNightLevel() < 0.3 && 'Svítí sluníčko, mám otevřené okno.' }[state.weather]),
    () => { const n = getBaseYard().parked; return n > 1 && `Na dvoře teď stojí ${n < 5 ? n + ' auta' : n + ' aut'}. Všechna mám zapsaná.`; }, () => { const n = roomOnRoad().length; return n ? `Na cestě ${n === 1 ? 'je jedno auto' : n < 5 ? `jsou ${n} auta` : `je ${n} aut`}. Čekám, až se vrátí.` : 'Nikdo teď není na cestě. Brána si odpočine.'; },
    () => { const v = (state.vehicles || []).find(x => x.isBroken); return v && `${v.model} má poruchu. Mechanici to spraví.`; }, () => `Dneska je ${state.day}. den naší firmy.`, () => { const n = (state.tower && state.tower.floors || []).length; return n > 0 && `Z okna vidím věž. Má už ${n + 1}. patro nad přízemím.`; }, () => state.tower && state.tower.underConstruction && 'Na věži se staví. Jeřáb se točí celý den.',
    () => (state.ships || []).length > 0 && 'Z budky je hezky vidět na lodě v přístavu.', () => (state.planes || []).length > 0 && 'Dneska jsem viděl letadlo. Bylo krásně bílé.',
    () => hasGateUp('flowers') ? 'Zaléval jsem květiny. Rostou jako z vody.' : 'Kdyby u budky rostly květiny, bylo by tu veselo. Klepni na Vylepšit.', () => hasGateUp('dog') ? 'Brok dostal piškot a vrtí ocasem.' : 'Moc by se mi líbil hlídací pes. Najdeš ho pod tlačítkem Vylepšit.', () => hasGateUp('flags') && 'Vlajky se dneska krásně vlní.', () => hasGateUp('lights') && 'Světýlka na bráně svítí všechna. Zkontroloval jsem je.', () => hasGateUp('barrier') && 'Závora se zvedá spolu s bránou. Ani neskřípe.',
    () => hasGateUp('beacon') && 'Maják se točí, jen když se brána hýbe.', () => hasGateUp('horn') && 'Houkačka funguje. Dělá pořádné tůůů!', () => hasGateUp('camera') && 'Na kameře vidím celou cestu až k mostu.', () => hasGateUp('booth') ? 'Z horního patra budky vidím až k myčce.' : 'Z většího patra bych viděl celý dvůr. Zkus tlačítko Vylepšit.',
    ...[0, 1, 2].map(i => () => SEASON_CORNER[getSeason().id][i])
];
// Další věta ze seznamu. Žádná se nezopakuje, dokud nezazní všechny ostatní, a první je vždy ta první.
function gateNext(key, list) {
    const said = gateLive.said[key] = gateLive.said[key] || [], all = list.map((x, i) => [i, typeof x === 'function' ? x() : x]).filter(x => x[1]); let rest = all.filter(([i]) => !said.includes(i));
    if (!rest.length) { rest = all.filter(([i]) => i !== said[said.length - 1]); said.length = 0; if (!rest.length) rest = all; }
    const [i, text] = said.length || gateLive.said[key + '!'] ? rest[Math.floor(Math.random() * rest.length)] : rest[0]; gateLive.said[key + '!'] = true; said.push(i); return text;
}

const GUARD_FACE = '<svg viewBox="0 0 60 70" aria-hidden="true"><rect x="12" y="44" width="36" height="30" rx="8" fill="#1c2f63"/><rect x="27" y="44" width="6" height="20" fill="#ffc21a"/><circle cx="30" cy="30" r="15" fill="#e8b58c"/><path d="M13 24q17-22 34 0z" fill="#1c2f63"/><rect x="11" y="22" width="38" height="5" rx="2" fill="#15171f"/><circle cx="30" cy="16" r="3" fill="#ffc21a"/><circle cx="25" cy="31" r="2" fill="#222"/><circle cx="35" cy="31" r="2" fill="#222"/><path d="M23 37q7 6 14 0" stroke="#6b4b34" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';

function getGate() {
    const g = state.gate = state.gate || {}, d = defaultState.gate;
    for (const k in d) if (g[k] === undefined || g[k] === null) g[k] = typeof d[k] === 'object' ? { ...d[k] } : d[k];
    if (!GATE_COLORS[g.color]) g.color = 0;
    return g;
}
const hasGateUp = id => !!getGate().up[id];
const isGateTab = () => !!document.getElementById('tab-gate') && document.getElementById('tab-gate').classList.contains('active');
// Hráč si může vybrat, že bránu autům otevírá sám. Platí jen na záložce Vrátnice, jinde by provoz stál.
const isGateMine = () => !getGate().auto && isGateTab();

function buyGateUp(id) {
    const u = GATE_UP_DB.find(x => x.id === id), g = getGate();
    if (!u || g.up[id]) return;
    if (state.money < u.c) return notify('VRÁTNICE', `Na tohle ještě chybí ${kc(u.c - state.money)}. Nic se neděje, počká to.`, 'info');
    addMoney(-u.c, 'asset'); g.up[id] = 1; saveGame();
    gateSound('bell'); gateSay('guard', { flowers: 'Ty květiny voní až sem. Děkuju!', flags: 'Vlajky vlají. To je paráda!', lights: 'To je krásně rozsvícené!', barrier: 'Závora funguje. Děkuju!', beacon: 'Maják se točí. Hned je bránu líp vidět.', horn: 'Houkačka je připravená. Zkus ji!', dog: 'Máme psa! Jmenuje se Brok.', camera: 'Kamery běží. Naše vozy teď poznám hned a otevřu jim sám.', coffee: 'To voní! Dám si malou s mlékem.', stop: 'Konečně se má kde čekat na autobus.', parking: 'Návštěvy už nemusí stát u brány. Děkuju!', fountain: 'Ta kašna hezky šumí. Budu ji slyšet až v budce.', scale: 'Váha je seřízená. Kdo přijede, toho zvážím.', booth: 'Mám nové patro! Odtud vidím celý dvůr.' }[id]);
    renderGatePanel(); renderGateShop(); refreshGateView();
}

// Obchod s vylepšením přímo v obraze: brána vedle něj zůstane vidět, takže je hned poznat, co přibylo
function showGateShop(on) { if (on && gateCams.open) showGateCams(false); gateLive.shop = on; renderGateShop(); updateGateHud(); if (base3d.view) base3d.view.wake(); }
function renderGateShop() {
    const el = base3d.box && base3d.box.querySelector('.gate-shop'), g = getGate(); if (!el) return; el.hidden = !gateLive.shop; if (el.hidden) { el.innerHTML = ''; return; }
    const top = el.querySelector('ul') ? el.querySelector('ul').scrollTop : 0, left = GATE_UP_DB.filter(u => !g.up[u.id]).length;
    el.innerHTML = `<header><div><b>Vylepšení brány</b><span>${left ? `Postaveno ${GATE_UP_DB.length - left} z ${GATE_UP_DB.length}` : 'Všechno je postavené. Paráda!'}</span></div><button type="button" data-shop="end" aria-label="Zavřít vylepšení">✕</button></header>
        <ul>${GATE_UP_DB.map(u => `<li${g.up[u.id] ? ' class="own"' : ''}><i aria-hidden="true">${u.i}</i><div><b>${u.n}</b><span>${u.d}</span></div>${g.up[u.id] ? '<em>Hotovo</em>' : `<button type="button" data-price="${u.c}" data-shop="${u.id}" aria-label="Koupit: ${u.n}, ${kc(u.c)}">${kc(u.c)}</button>`}</li>`).join('')}
        <li class="colors"><div><b>Barva brány</b></div>${GATE_COLORS.map(([n, c], i) => `<button type="button" class="gate-color" style="--c:${c}" aria-pressed="${g.color === i}" aria-label="${n}" title="${n}" data-color="${i}"></button>`).join('')}</li></ul>`;
    el.querySelector('ul').scrollTop = top; updateGatePrices();
}

function setGateOpen(open) {
    const g = getGate(); if (g.open === open) return;
    g.open = open; saveGame(); updateGateHud();
    if (isGateTab() && !gateIn3d() && base3d.box) renderFlatGate(base3d.box.querySelector('.b3-flat'));
}
function toggleGate() {
    const g = getGate(), open = !g.open;
    setGateOpen(open); gateSay('guard', open ? gateNext('open', GATE_OPENING) : gateLive.busy ? 'Zavřu, jakmile auto projede.' : gateNext('close', GATE_CLOSING));
}

// --- Povídání a zvuky ---

const gateLive = { talk: [], busy: false, waiting: false, spot: 'gate', timer: 0, wave: 0, bark: 0, flat: null, said: {}, shop: false, part: 'vratny' };

// who: guard = vrátný, me = hráč, jinak jméno auta
function gateSay(who, text, act) { // act = tlačítko přímo v bublině: { text, run }
    if (!isGateTab()) return;
    const name = who === 'guard' ? getGate().guard : who === 'me' ? 'Ty' : who;
    gateLive.talk = gateLive.talk.concat({ who: who === 'guard' || who === 'me' ? who : 'car', name, text, act }).slice(-3);
    if (who === 'guard') gateLive.wave = 2.6;
    renderGateTalk(); gateSpeak(who, text);
}

function gateSpeak(who, text) {
    if (!isBaseHeard() || !getSettings().voices || isMenuOpen() || document.hidden || who === 'me') return;
    speakCzech(text, who === 'guard' ? 0.8 : 1.15);
}
// Vrací false, když zařízení česky mluvit neumí
function speakCzech(text, pitch) {
    if (!window.speechSynthesis) return false;
    try {
        const all = speechSynthesis.getVoices(), voice = all.find(v => /^cs/i.test(v.lang)) || all.find(v => /^sk/i.test(v.lang));
        if (all.length && !voice) return false; // bez českého hlasu zůstane jen text
        if (speechSynthesis.pending) speechSynthesis.cancel(); // staré věty se nehromadí
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'cs-CZ'; if (voice) u.voice = voice;
        u.rate = 0.95; u.volume = Math.min(1, 0.85 * getVolume()); u.pitch = pitch; duckAir(u);
        speechSynthesis.speak(u); return true;
    } catch (e) { return false; /* zařízení mluvit neumí, text je vidět */ }
}

// Všechny zvuky jsou tiché a začínají pozvolna
function gateSound(kind) { if (isGateTab()) baseSound(kind); }
// Tiché zvuky základny. Vypínají se najednou reproduktorem v obraze, nebo každý zvlášť v nabídce Zvuky (sound.js).
function baseSound(kind) {
    if (!canBaseSound(kind)) return;
    if (SOUND_KIT[kind]) { playKit(SOUND_KIT[kind]); return; }
    const ctx = getAudioContext(); if (!ctx) return;
    const tone = (type, freq, from, len, vol, to = freq) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime + from;
        f.type = 'lowpass'; f.frequency.value = 1400; o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.linearRampToValueAtTime(to, t + len);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, len / 3)); g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + len);
        o.connect(f); f.connect(g); g.connect(getSoundOut(ctx)); o.start(t); o.stop(t + len + 0.05);
    };
    try {
        if (kind === 'bell') { tone('sine', 784, 0, 0.5, 0.07); tone('sine', 622, 0.35, 0.8, 0.07); }
        if (kind === 'horn') { tone('sawtooth', 185, 0, 0.9, 0.05); tone('sawtooth', 233, 0, 0.9, 0.04); }
        if (kind === 'beep') { tone('triangle', 392, 0, 0.45, 0.05); tone('triangle', 494, 0, 0.45, 0.035); }
        if (kind === 'ship') { tone('sawtooth', 92, 0, 1.5, 0.045, 90); tone('triangle', 138, 0, 1.5, 0.05, 136); }
        if (kind === 'plane') { tone('triangle', 105, 0, 3.2, 0.035, 190); tone('triangle', 212, 0.2, 3, 0.012, 380); }
        if (kind === 'motor') { tone('triangle', 82, 0, 2, 0.05, 96); tone('triangle', 164, 0, 2, 0.015, 190); }
        if (kind === 'bark') { tone('sawtooth', 300, 0, 0.16, 0.05, 190); tone('sawtooth', 300, 0.3, 0.16, 0.05, 180); }
    } catch (e) { /* zvuk není nutný */ }
}

function askGate(i) { const x = GATE_ASKS[i]; gateSay('me', x.q); setTimeout(() => gateSay('guard', x.a()), 900); }
function callGate() { gateSound('bell'); gateSay('me', gateNext('me', ['Haló, vrátnice?', 'Dobrý den, tady já. Co je nového?', 'Haló, slyšíme se?', 'Haló, jak to jde na vrátnici?'])); setTimeout(() => gateSay('guard', gateNext('chat', GATE_CHAT)), 1100); }
function hootGate() { gateSound('horn'); gateSay('guard', gateNext('horn', ['To je pořádná houkačka!', 'Tůůů! To bylo slyšet až ve věži.', 'Krásný zvuk. Ještě jednou!'])); }
function petGateDog() { gateLive.bark = 1.6; gateSound('bark'); gateSay('Brok', gateNext('dog', ['Haf haf!', 'Haf! Haf haf!', 'Vrrr… haf!'])); }

function inviteGuest(i) {
    const x = GATE_GUESTS[i], v = { ...x.v, guest: i };
    const ok = gateIn3d() ? base3d.view.invite(v) : inviteFlatGuest(x);
    gateSay('guard', ok ? `${x.n} už ${/i$/.test(x.n) ? 'jedou' : 'jede'}.` : 'Teď je tu plno. Počkej, až někdo odjede.');
}
const gateIn3d = () => !!(base3d.view && getBaseMode() !== 'flat');

// Auto stojí u brány a volá na vrátnici
function onGateCall(name, way, guest) {
    const mine = isGateMine(), x = guest >= 0 && GATE_GUESTS[guest];
    gateSound(x && x.v && x.v.paint === 'ice' && way === 'in' ? 'ice' : 'bell'); // zmrzlinář má vlastní znělku
    gateSay(name, way === 'in' ? (x ? gateNext('hi' + guest, x.hi) : gateNext('back', [`Dobrý den, tady ${name}. Otevřete, prosím.`, `Tady ${name}, už jsem zpátky. Můžu dovnitř?`, `Haló, vrátnice, tady ${name}. Vracím se domů.`])) : (x ? gateNext('bye', ['Děkujeme za návštěvu. Můžeme ven?', 'Bylo to tu moc hezké. Pustíte nás ven?', 'Máme hotovo, jedeme domů. Na shledanou!']) : gateNext('leave', [`Tady ${name}, jedu na cestu. Otevřete, prosím.`, `Tady ${name}. Mám naloženo, můžu vyjet?`, `Haló, tady ${name}. Vyrážím na cestu.`])));
    setTimeout(() => { if (isGateTab()) gateSay('guard', getGate().open ? (way === 'in' ? 'Dobrý den, máte otevřeno.' : 'Máte otevřeno. Šťastnou cestu!') : mine ? 'Chviličku, brána se hned otevře.' : way === 'in' ? gateNext('letIn', ['Dobrý den, otevírám.', 'Dobrý den, vítejte! Hned otevírám.', 'Vidím vás. Už otevírám.']) : gateNext('letOut', ['Otevírám. Šťastnou cestu!', 'Hned otevírám. Jeďte opatrně!', 'Už otevírám. Ať se vám dobře jede!'])); }, 1000);
}

// --- Záložka ---

function renderGate() { getGate(); renderBase3d(); renderGatePanel(); updateGateHud(); if (gateCams.open) renderGateCams(); clearInterval(gateLive.timer); gateLive.timer = setInterval(() => { if (!isGateTab()) return clearInterval(gateLive.timer); updateGateHud(); renderGateRoad(); updateGatePrices(); }, 1000); }
function refreshGateView() { if (gateIn3d()) base3d.view.refresh(); else if (isGateTab()) renderBase3d(); updateGateHud(); }

const gateEsc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Pod obrazem jsou tři záložky: Vrátný, Brána a Nastavení. Schované zůstávají v dokumentu, jen nejsou vidět.
const GATE_PARTS = [['vratny', 'Vrátný'], ['brana', 'Brána'], ['nastaveni', 'Nastavení']];
function showGatePart(part) {
    gateLive.part = part;
    document.querySelectorAll('#gate-panel [data-gate]').forEach(b => b.setAttribute('aria-selected', b.dataset.gate === part));
    document.querySelectorAll('#gate-panel [data-gate-part]').forEach(s => { s.hidden = s.dataset.gatePart !== part; });
}

function renderGatePanel() {
    const box = document.getElementById('gate-panel'), g = getGate(); if (!box) return;
    const btn = (key, on, text) => `<button type="button" class="btn btn-dark" data-ve="${key}" onclick="${on}">${text}</button>`, icon = i => `<span aria-hidden="true">${i}</span> `, shut = part => gateLive.part === part ? '' : ' hidden';
    const either = (key, label, on, yes, no) => `<fieldset><legend>${label}</legend><div class="b3-seg"><button type="button" data-ve="${key}-1" aria-pressed="${on}" onclick="setGateLook('${key}', true)">${yes}</button><button type="button" data-ve="${key}-0" aria-pressed="${!on}" onclick="setGateLook('${key}', false)">${no}</button></div></fieldset>`;
    const left = GATE_UP_DB.filter(u => !g.up[u.id]), row = u => `<div class="ve-row gate-up"><i class="ikona" style="--c:#d6f2dc" aria-hidden="true">${u.i}</i><span><b>${u.n}</b><small>${u.d}</small></span><button type="button" class="btn btn-green" data-ve="up-${u.id}" data-price="${u.c}" aria-label="Koupit: ${u.n}, ${kc(u.c)}" onclick="buyGateUp('${u.id}')">${kc(u.c)}</button></div>`;
    box.dataset.key = ''; // políčka se mají vrátit na uloženou hodnotu, i když se jinak nic nezměnilo
    putTower(box, `<div class="sv-tabs ve-tabs gate-tabs" role="tablist" aria-label="Vrátnice">${GATE_PARTS.map(([id, n]) => `<button type="button" role="tab" data-gate="${id}" data-ve="tab-${id}" aria-selected="${gateLive.part === id}" onclick="showGatePart('${id}')">${n}</button>`).join('')}</div>
        <div data-gate-part="vratny"${shut('vratny')}>
            <div class="gate-cards">
                <section class="gate-card"><header>${GUARD_FACE}<div><h3>${gateEsc(g.guard)}</h3><p>Vrátný. Zeptej se ho, na co chceš.</p></div></header><div class="gate-row">${GATE_ASKS.map((x, i) => btn('ask-' + i, `askGate(${i})`, x.q)).join('')}</div></section>
                <section class="gate-card"><header><i aria-hidden="true">👋</i><div><h3>Pozvat návštěvu</h3><p>Přijede k bráně, zavolá a projede se po dvoře.</p></div></header><div class="gate-row">${GATE_GUESTS.map((x, i) => isGuestNow(x) ? btn('guest-' + i, `inviteGuest(${i})`, icon(x.i) + x.n) : '').join('')}${g.up.horn ? btn('horn', 'hootGate()', icon('📯') + 'Zatroubit') : ''}</div></section>
            </div>
            <div class="ve-rows" id="gate-road"></div>
        </div>
        <div data-gate-part="brana"${shut('brana')}>
            <div class="ve-rows">${left.slice(0, 6).map(row).join('')}</div>${left.length > 6 ? `<details class="gate-dal"${gateLive.more ? ' open' : ''} ontoggle="gateLive.more = this.open"><summary>Další vylepšení (${left.length - 6})</summary><div class="ve-rows">${left.slice(6).map(row).join('')}</div></details>` : ''}
            ${Object.keys(g.up).length ? `<section class="gate-card gate-mame"><h3>Už stojí</h3><div class="gate-row">${GATE_UP_DB.filter(u => g.up[u.id]).map(u => btn('up-' + u.id, `showGateUp('${u.id}')`, icon(u.i) + u.n)).join('')}</div></section>` : ''}
            <div class="gate-card gate-own">
                <fieldset><legend>Barva brány</legend><div class="gate-row">${GATE_COLORS.map(([n, c], i) => `<button type="button" class="gate-color" style="--c:${c}" data-ve="color-${i}" aria-pressed="${g.color === i}" aria-label="${n}" title="${n}" onclick="setGateLook('color', ${i})"></button>`).join('')}</div></fieldset>
                <label>Nápis na bráně<input type="text" maxlength="22" data-ve="sign" value="${gateEsc(g.sign)}" onchange="setGateLook('sign', this.value)"></label>
            </div>
        </div>
        <div data-gate-part="nastaveni"${shut('nastaveni')}>
            <div class="gate-card gate-own">
                ${either('auto', 'Kdo otevírá autům bránu', g.auto, 'Vrátný', 'Já')}
                <label>Jméno vrátného<input type="text" maxlength="16" data-ve="guard" value="${gateEsc(g.guard)}" onchange="setGateLook('guard', this.value)"></label>
                <div class="gate-snd">${either('sound', 'Zvuk a hlasy', isBaseHeard(), 'Zapnuto', 'Vypnuto')}${btn('sounds', 'openSoundPage()', 'Vybrat zvuky')}</div>
            </div>
        </div>`);
    updateGateAsks(); renderGateRoad(); updateGatePrices();
}
// Zavřená brána nabízí jen „Otevřete“, otevřená jen „Zavřete“
function updateGateAsks() { [[1, false], [2, true]].forEach(([i, open]) => { const b = document.querySelector(`#gate-panel [data-ve="ask-${i}"]`); if (b) b.hidden = getGate().open !== open; }); }

// Kdo se vrátí: tři auta, která mají cestu nejdál za sebou. Klepnutím se jde za nimi. Poslední řádek je roční období.
const GATE_ROAD = 3;
function renderGateRoad() {
    const cars = getMapFleet().filter(c => c.kind === 'truck' && c.v.job && !isBranchVehicle(c.v)).sort((a, b) => b.p - a.p), rest = cars.length - GATE_ROAD, s = getSeason();
    putTower(document.getElementById('gate-road'), cars.slice(0, GATE_ROAD).map(c => `<button type="button" class="ve-row" data-ve="road-${gateEsc(c.id)}" onclick="goWithCar(this.dataset.ve.slice(5))"><i class="ikona" style="--c:#bfe0ff">${hallIcon('auto')}</i><span><b>${gateEsc(c.model)}</b><small>${getMapStatus(c)}</small></span><em><b>${gateEsc(c.v.job.dest)}</b><small>jet s ním</small></em></button>`).join('')
        + (rest > 0 ? `<button type="button" class="ve-row" data-ve="map" onclick="openTab('dispatch')"><i class="ikona" style="--c:#bfe0ff">${hallIcon('misto')}</i><span><b>Všechna auta na mapě</b><small>${plural(rest, 'Na cestě je ještě', 'Na cestě jsou ještě', 'Na cestě je ještě')} ${rest} ${plural(rest, 'auto', 'auta', 'aut')}</small></span></button>` : '')
        + `<button type="button" class="ve-row" data-ve="season" onclick="openSeasons()"><i class="ikona" style="--c:#ffe9b8">${s.i}</i><span><b>${isSeasonFixed() ? s.n : `${s.n}, ${getSeasonDay()}. den`}</b><small>${getSeasonNote()}</small></span><em><small>kalendář</small></em></button>`);
}
// Postavené vylepšení: obraz se vrátí na obrazovku a kamera se podívá tím směrem
function showGateUp(id) {
    if (id === 'camera') showGateCams(true);
    gateLive.spot = ['flowers', 'dog', 'booth', 'horn', 'coffee'].includes(id) ? 'guard' : ['stop', 'parking', 'fountain'].includes(id) ? 'around' : 'gate';
    if (gateIn3d()) base3d.view.setView('gate'); updateGateHud();
    if (base3d.box) base3d.box.scrollIntoView({ block: 'start', behavior: isBaseCalm() ? 'instant' : 'smooth' });
}
function updateGatePrices() { document.querySelectorAll('#gate-panel [data-price], .gate-shop [data-price]').forEach(b => { b.classList.toggle('far', state.money < +b.dataset.price); }); }

function setGateLook(key, value) {
    const g = getGate();
    if (key === 'sound') return setBaseSound(value);
    if (key === 'sign' || key === 'guard') value = String(value).trim().slice(0, key === 'sign' ? 22 : 16) || defaultState.gate[key];
    g[key] = value; saveGame();
    if (key === 'auto') gateSay('guard', value ? 'Dobře, bránu budu otevírat já.' : 'Dobře, bránu teď otevíráš ty.');
    if (key === 'guard') gateSay('guard', `Dobrý den, jmenuju se ${value}.`);
    renderGatePanel(); renderGateShop(); refreshGateView();
}

// Ovládání přímo přes obraz: velká tlačítka, rozhovor, pohledy a obchod s vylepšením
function mountGateHud(box) {
    const hud = document.createElement('div'); hud.className = 'gate-hud';
    hud.innerHTML = `<div class="gate-talk" aria-live="polite"></div><div class="gate-bar"><div class="b3-seg gate-spots" role="group" aria-label="Pohled"></div>
        <div class="b3-seg gate-keys"><button type="button" class="big" data-g="open"></button><button type="button" data-g="call">Zavolat vrátnému</button><button type="button" data-g="shop" aria-expanded="false">Vylepšit</button></div>
        <div class="b3-seg gate-zoom"><button type="button" data-zoom="1.25" aria-label="Přiblížit">+</button><button type="button" data-zoom="0.8" aria-label="Oddálit">−</button></div></div><aside class="gate-shop" aria-label="Vylepšení brány" hidden></aside><aside class="gate-shop gate-cams" aria-label="Kamery" hidden></aside>`;
    hud.querySelector('.gate-cams').onclick = e => { const b = e.target.closest('button'); e.stopPropagation(); if (b) b.dataset.cam === 'end' ? showGateCams(false) : pickGateCam(b.dataset.cam); };
    hud.querySelector('.gate-shop').onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); b.dataset.color ? setGateLook('color', +b.dataset.color) : b.dataset.shop === 'end' ? showGateShop(false) : buyGateUp(b.dataset.shop); };
    hud.addEventListener('keydown', e => { if (e.key === 'Escape' && (gateLive.shop || gateCams.open)) { e.preventDefault(); gateLive.shop ? showGateShop(false) : showGateCams(false); } });
    hud.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.g) return b.dataset.g === 'open' ? toggleGate() : b.dataset.g === 'shop' ? showGateShop(!gateLive.shop) : callGate();
        if (b.dataset.cams) return showGateCams(!gateCams.open);
        if (!gateIn3d()) return;
        if (b.dataset.zoom) return base3d.view.zoomBy(+b.dataset.zoom);
        gateLive.spot = b.dataset.spot; base3d.view.setView('gate'); updateGateHud();
    };
    box.appendChild(hud);
}
function updateGateHud() {
    const hud = base3d.box && base3d.box.querySelector('.gate-hud'); if (!hud) return;
    const g = getGate(), b = hud.querySelector('[data-g=open]'), text = g.open ? 'Zavřít bránu' : 'Otevřít bránu';
    if (b.textContent !== text) b.textContent = text; updateGateAsks();
    b.classList.toggle('ask', gateLive.waiting && !g.open); hud.querySelector('[data-g=shop]').setAttribute('aria-expanded', gateLive.shop); hud.classList.toggle('shopping', gateLive.shop || gateCams.open);
    const in3d = gateIn3d(), spots = (in3d ? [['gate', 'Brána'], ['guard', 'Vrátný'], ['season', SEASON_SPOT[getSeason().id]], ['around', 'Okolí']] : []).map(([id, n]) => `<button type="button" data-spot="${id}" aria-pressed="${gateLive.spot === id}">${n}</button>`).join('') + (hasGateLog() ? `<button type="button" data-cams="1" aria-expanded="${gateCams.open}">${in3d && g.up.camera ? 'Kamery' : 'Kniha průjezdů'}</button>` : ''), s = hud.querySelector('.gate-spots');
    s.hidden = !spots; hud.querySelector('.gate-zoom').hidden = !in3d; if (s.dataset.html !== spots) { s.dataset.html = spots; s.innerHTML = spots; }
}
function renderGateTalk() {
    const el = base3d.box && base3d.box.querySelector('.gate-talk'); if (!el) return;
    el.replaceChildren(...gateLive.talk.map(m => { const p = document.createElement('p'), n = document.createElement('b'); p.className = m.who; n.textContent = m.name; p.append(n, m.text); if (m.act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = m.act.text; b.onclick = m.act.run; p.append(b); } return p; }));
}

// --- Plochá vrátnice pro zařízení bez 3D ---

function renderFlatGate(flat) {
    const g = getGate();
    if (!flat.querySelector('.gf')) flat.innerHTML = `<div class="gf"><div class="gf-road"></div><div class="gf-car" hidden></div><div class="gf-leaf l"></div><div class="gf-leaf r"></div><div class="gf-post l"></div><div class="gf-post r"></div><div class="gf-sign"></div><div class="gf-booth">${GUARD_FACE}<i>VRÁTNICE</i></div><div class="gf-extra" aria-hidden="true"></div></div>`;
    const el = flat.querySelector('.gf'), live = gateLive.flat;
    el.style.setProperty('--gate', GATE_COLORS[g.color][1]); el.dataset.season = getSeason().id; el.querySelector('.gf-sign').textContent = g.sign;
    el.querySelector('.gf-extra').textContent = [getSeason().i, ...GATE_UP_DB.filter(u => g.up[u.id]).map(u => u.i)].join(' ');
    el.classList.toggle('open', g.open || !!(live && live.open)); setPlochaGate(g.open || !!(live && live.open));
}
function inviteFlatGuest(x) {
    if (gateLive.flat) return false;
    const live = gateLive.flat = { open: false }, car = () => document.querySelector('.gf-car'), draw = () => isGateTab() && base3d.box && !gateIn3d() && renderFlatGate(base3d.box.querySelector('.b3-flat')), wait = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
        const place = c => { const el = car(); if (el) { el.hidden = false; el.textContent = x.i; el.dataset.at = c; } movePlochaGuest(c, x); };
        place('far'); await wait(60); place('gate'); await wait(2400);
        onGateCall(x.n, 'in', GATE_GUESTS.indexOf(x)); gateLive.waiting = isGateMine(); updateGateHud(); await wait(1800);
        while (isGateMine() && !getGate().open) await wait(200);
        gateLive.waiting = false; live.open = true; gateLive.busy = true; gateSound('gate'); draw(); updateGateHud(); await wait(2100);
        place('in'); gateSound('motor'); if (hasGateLog()) addGatePass({ name: x.n, way: 'in', guest: true, kg: 0, img: '' }); await wait(isPlocha() ? 3700 : 3200);
        const el = car(); if (el) el.hidden = true;
        gateLive.flat = null; gateLive.busy = false; draw(); updateGateHud();
    })();
    return true;
}

// ============================================================
// Brána ve 3D
// ============================================================

// Odkud se na bránu dívá: body, které se mají vejít do obrazu, natočení a výška pohledu
const GATE_SPOTS = {
    gate: { x: [44, 51], y: [0, 8.6], z: [14.2, 28.8], a: 0.86, e: 0.3 },
    guard: { x: [47.6, 51.2], y: [1.4, 4.6], z: [16, 18.6], a: 0.55, e: 0.24 },
    season: { x: [55.2, 62.4], y: [0, 5], z: [14, 17.6], a: 0.5, e: 0.27 },
    top: { x: [36, 62], y: [0, 5], z: [15, 31], a: 1.2, e: 0.95 }
};

// Původní podoba. Od kapitoly 88 ji v základně nahrazuje createVratnice3d z vratnice3d.js, tady zůstává jako záloha.
function createGate3d(X) {
    const { T, scene, picks, meshes, drop, make2, sign, pickGeo, pickMat, outdoor } = X, P = BASE_PAL, CORNER = [59, 15.8];
    let group = null, sig = '', p = 0, target = 0, near = [], leaves = [], arms = [], beacons = [], flags = [], guard = null, dog = null, eye = null, clock = 0, movingSound = false;
    const pick = (id, w, h, d, x, y, z) => { const m = new T.Mesh(pickGeo, pickMat); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.userData = { id }; m.updateMatrixWorld(); picks.add(m); return m; };
    pick('gate', 1.6, 7, 10.5, 44.4, 0, 23.6); pick('gate:guard', 4.4, 5.4, 4.4, 49.1, 0, 16.3); const dogPick = pick('gate:dog', 2.4, 2, 2.4, 53, 0, 18); pick('gate:season', 7, 4, 3.4, CORNER[0], 0, CORNER[1]);

    buildBaseLand(X); // most, řeka, protější břeh a kopec s tunelem, kterým se odjíždí do světa (okoli3d.js)

    const person = () => { // vrátný: tělo stojí, ruce se hýbou
        const g = new T.Group(), skin = '#e8b58c', suit = '#24407f';
        g.add(make2(k => k.box('solid', '#20263d', 0.5, 0.85, 0.3, 0, 0, 0).box('solid', suit, 0.66, 0.78, 0.38, 0, 0.85, 0).box('solid', '#f4f6fa', 0.2, 0.4, 0.02, 0, 1.2, 0.2).box('solid', P.gold, 0.08, 0.4, 0.03, 0, 1.18, 0.21).box('solid', P.gold, 0.12, 0.1, 0.03, -0.2, 1.42, 0.2).cyl('solid', skin, 0.1, 0.1, 0.12, 0, 1.6, 0, 8)
            .add('solid', skin, new T.SphereGeometry(0.25, 14, 10), 0, 1.9, 0).cyl('solid', suit, 0.3, 0.26, 0.15, 0, 2.06, 0, 14).box('solid', P.black, 0.4, 0.05, 0.22, 0, 2.03, 0.24).box('solid', P.gold, 0.1, 0.08, 0.03, 0, 2.11, 0.28)
            .box('solid', '#1b1b22', 0.05, 0.06, 0.02, -0.09, 1.9, 0.235).box('solid', '#1b1b22', 0.05, 0.06, 0.02, 0.09, 1.9, 0.235).box('solid', skin, 0.06, 0.07, 0.07, 0, 1.83, 0.25).box('solid', '#a8443c', 0.13, 0.035, 0.03, 0, 1.755, 0.235).box('solid', '#a8443c', 0.05, 0.035, 0.03, -0.085, 1.775, 0.23).box('solid', '#a8443c', 0.05, 0.035, 0.03, 0.085, 1.775, 0.23)));
        const arm = s => { const a = make2(k => k.box('solid', suit, 0.17, 0.62, 0.2, 0, -0.62, 0).box('solid', skin, 0.15, 0.17, 0.17, 0, -0.78, 0)); a.position.set(s * 0.42, 1.55, 0); g.add(a); return a; };
        const left = arm(-1), right = arm(1), phone = make2(k => k.box('solid', P.black, 0.08, 0.34, 0.1, 0, 0, 0)); phone.position.set(-0.3, 1.78, 0.05); g.add(phone);
        g.userData = { left, right, phone }; return g;
    };

    function build() {
        const g = getGate(), up = g.up, c = GATE_COLORS[g.color][1], season = getSeason().id, text = JSON.stringify([g.color, g.sign, up, season]);
        if (text === sig) return; sig = text;
        if (group) drop(group);
        group = new T.Group(); leaves = []; arms = []; beacons = []; flags = []; dog = null; eye = null;
        const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); group.add(m); return m; }, big = !!up.booth;
        add(outdoor(make2(k => {
            // sloupky a nápis
            for (const z of [18.6, 28.6]) k.box('solid', c, 1, 5.4, 1, 44, 0, z).box('solid', P.concrete, 1.4, 0.5, 1.4, 44, 0, z).box('solid', P.white, 1.1, 0.18, 1.1, 44, 5, z);
            k.box('solid', c, 1.2, 1.6, 11, 44, 5.2, 23.6);
            // budka: vyvýšená, otevřené okno dopředu a k cestě
            k.box('bare', P.concrete, 4.2, 1.1, 4.2, 49.1, 0, 16.2); for (let i = 0; i < 3; i++) k.box('bare', '#b6bbcb', 0.45, 0.35 * (i + 1), 1.6, 45.9 + i * 0.4, 0, 15.6);
            k.box('solid', P.white, 3.7, 0.95, 0.16, 49.1, 1.1, 18).box('solid', P.white, 0.16, 0.95, 3.7, 50.9, 1.1, 16.2).box('solid', P.white, 3.7, 2.9, 0.16, 49.1, 1.1, 14.4).box('solid', P.white, 0.16, 2.9, 3.7, 47.3, 1.1, 16.2).box('neon', '#e6c48c', 3.4, 2.7, 0.04, 49.1, 1.2, 14.5).box('neon', '#d9b47a', 0.04, 2.7, 3.4, 47.4, 1.2, 16.2);
            k.box('solid', c, 3.76, 0.3, 0.2, 49.1, 1.3, 18.02).box('solid', c, 0.2, 0.3, 3.76, 50.92, 1.3, 16.2);
            for (const [x, z] of [[47.3, 18], [50.9, 18], [50.9, 14.4]]) k.box('solid', P.white, 0.2, 2.9, 0.2, x, 1.1, z);
            k.box('bare', '#8a5a3a', 3.4, 0.1, 0.8, 49.1, 2.05, 17.5).box('bare', P.black, 0.75, 0.5, 0.08, 47.95, 2.2, 17.4).box('neon', '#8fdcff', 0.65, 0.4, 0.02, 47.95, 2.25, 17.34).box('bare', '#d9342b', 0.35, 0.14, 0.25, 50.2, 2.15, 17.5).box('neon', '#fff0c4', 1.6, 0.08, 0.5, 49.1, 3.9, 16.2);
            k.box('solid', c, 4.7, 0.35, 4.7, 49.1, 4, 16.2).box('neon', P.gold, 4.74, 0.1, 4.74, 49.1, 4, 16.2);
            if (big) {
                k.box('solid', P.white, 3.6, 0.8, 3.6, 49.1, 4.35, 16.2).box('glass', '#79c6e6', 3.5, 1.5, 3.5, 49.1, 5.15, 16.2).box('solid', c, 4.3, 0.3, 4.3, 49.1, 6.65, 16.2).box('neon', P.gold, 4.34, 0.1, 4.34, 49.1, 6.65, 16.2).cyl('solid', P.white, 0.05, 0.08, 2.4, 50.6, 6.9, 14.8, 6);
                for (let i = 0; i < 6; i++) k.box('solid', P.white, 0.08, 0.8, 0.08, 46.95 + i * 0.86, 4.35, 18.4); k.box('solid', P.white, 4.4, 0.08, 0.1, 49.1, 5.1, 18.4);
            }
            if (up.horn) for (const z of [15.6, 16.8]) k.add('solid', '#d8dde8', new T.ConeGeometry(0.4, 1, 14), 50.6, big ? 7.4 : 4.9, z, 0, 0, Math.PI / 2);
            if (up.lights) { for (let i = 0; i < 14; i++) k.ball('neon', i % 2 ? '#ffe3a1' : '#ffcf70', 0.17, 44.75, 5.05 - Math.sin(i / 13 * Math.PI) * 0.45, 19.1 + i * 0.69); for (const z of [18.6, 28.6]) k.ball('neon', '#ffeac0', 0.42, 44, up.beacon ? 5.55 : 5.75, z + (z < 20 ? -0.75 : 0.75)); }
            if (up.flowers) { const f = ['#ff6bb5', '#ffd166', '#ff5c6c', '#ffffff', '#b48cff'], bed = (x, z, n, sx, sz) => { k.box('solid', '#8a5a3a', sx, 0.35, sz, x, 0, z); for (let i = 0; i < n; i++) { const fx = x + (sx > sz ? (i / (n - 1) - 0.5) * (sx - 0.5) : 0), fz = z + (sx > sz ? 0 : (i / (n - 1) - 0.5) * (sz - 0.5)); k.cyl('solid', '#3f8a57', 0.03, 0.03, 0.4, fx, 0.3, fz, 4).ball('solid', f[i % 5], 0.17, fx, 0.75, fz); } }; bed(49.1, 18.75, 8, 4, 0.6); bed(49.5, 30.4, 11, 6.5, 0.8); bed(51.7, 16.2, 6, 0.6, 3.4); }
            if (up.dog) k.box('solid', '#a5643a', 1.8, 1.3, 1.6, 54.2, 0, 15.9).box('solid', '#1b1b22', 0.8, 0.9, 0.1, 54.2, 0, 16.7).add('solid', '#7a2f22', new T.ConeGeometry(1.5, 0.9, 4), 54.2, 1.75, 15.9, 0, Math.PI / 4);
            if (up.camera) k.box('solid', P.steel, 0.12, 1, 0.12, 44, 6.8, 21.4);
            if (up.barrier) for (const z of [18.9, 28.3]) k.box('solid', P.gold, 0.55, 1.2, 0.55, 42.2, 0, z);
        })));
        add(outdoor(make2(k => SEASON_BUILD[season](k))), CORNER[0], 0, CORNER[1]);
        for (const s of [-1, 1]) { const m = sign(g.sign, 10.6, 1.3, c, '#ffc21a'); add(m, 44 + s * 0.62, 6, 23.6).rotation.y = s * Math.PI / 2; }
        const name = sign('VRÁTNICE', 3.6, 0.72, c, '#ffffff'); add(name, 49.1, big ? 7.35 : 4.78, 18.3); const name2 = sign('VRÁTNICE', 3.6, 0.72, c, '#ffffff'); add(name2, 51.3, big ? 7.35 : 4.78, 16.2).rotation.y = Math.PI / 2;
        // křídla brány
        for (const s of [-1, 1]) { const m = make2(k => { k.box('solid', c, 0.16, 0.22, 4.7, 0, 0.18, 0).box('solid', c, 0.16, 0.22, 4.7, 0, 1.5, 0).box('solid', c, 0.16, 0.22, 4.7, 0, 2.9, 0); for (let i = 0; i <= 12; i++) k.box('solid', i % 12 ? '#dfe5f2' : c, 0.09, i % 12 ? 2.8 : 3.1, i % 12 ? 0.09 : 0.18, 0, 0.15, -2.3 + i * 0.383); k.box('solid', P.gold, 0.2, 0.7, 0.9, 0, 1.3, -s * 2); }); m.userData.side = s; leaves.push(add(m, 44.85, 0, 23.6 + s * 2.35)); }
        if (up.barrier) for (const [z, s] of [[18.9, 1], [28.3, -1]]) { const m = make2(k => { for (let i = 0; i < 8; i++) k.box('solid', i % 2 ? '#ffffff' : '#e0303f', 0.14, 0.2, 0.5, 0, -0.1, s * (0.25 + i * 0.5)); }); m.userData.side = s; arms.push(add(m, 42.2, 1.15, z)); }
        if (up.beacon) for (const z of [18.6, 28.6]) { add(make2(k => k.cyl('solid', '#c46a14', 0.3, 0.3, 0.12, 0, 0, 0, 12)), 44, 5.4, z); beacons.push(add(make2(k => k.box('neon', '#ffb347', 0.5, 0.36, 0.16, 0, 0, 0).box('neon', '#e07a1f', 0.16, 0.36, 0.44, 0, 0, 0)), 44, 5.52, z)); }
        if (up.flags) [['#ffc21a', 18.6], ['#e0303f', 23.6], ['#38bdf8', 28.6]].forEach(([col, z], i) => { add(make2(k => k.cyl('solid', '#f4f6fa', 0.05, 0.07, 2.7, 0, 0, 0, 8).ball('solid', P.gold, 0.13, 0, 2.75, 0)), 44, 6.8, z); const f = make2(k => { for (let j = 0; j < 6; j++) k.box('solid', col, 0.34, 1.1, 0.04, 0.2 + j * 0.33, 0, Math.sin(j * 1.1) * 0.12); }); f.userData.i = i; flags.push(add(f, 44, 8.3, z)); });
        guard = add(person(), 49.6, 1.1, 16.7); guard.scale.setScalar(1.12); guard.rotation.y = 0.5;
        if (up.dog) { dog = new T.Group(); dog.add(make2(k => k.box('solid', '#b5763f', 0.45, 0.55, 0.95, 0, 0.35, 0).box('solid', '#f1dcc0', 0.47, 0.25, 0.4, 0, 0.35, 0.3).box('solid', '#b5763f', 0.42, 0.42, 0.45, 0, 0.85, 0.55).box('solid', '#8a5429', 0.24, 0.2, 0.25, 0, 0.87, 0.85).box('solid', '#1b1b22', 0.1, 0.08, 0.05, 0, 1, 0.98).box('solid', '#1b1b22', 0.05, 0.06, 0.02, -0.1, 1.12, 0.78).box('solid', '#1b1b22', 0.05, 0.06, 0.02, 0.1, 1.12, 0.78).box('solid', '#7a4a26', 0.12, 0.3, 0.16, -0.24, 0.95, 0.5).box('solid', '#7a4a26', 0.12, 0.3, 0.16, 0.24, 0.95, 0.5).box('solid', '#e0303f', 0.44, 0.08, 0.46, 0, 0.82, 0.5))); for (const [x, z] of [[-0.14, 0.35], [0.14, 0.35], [-0.14, -0.35], [0.14, -0.35]]) dog.add(make2(k => k.box('solid', '#a4683a', 0.13, 0.36, 0.13, x, 0, z))); const tail = make2(k => k.box('solid', '#b5763f', 0.1, 0.5, 0.1, 0, 0, 0, 0, -0.5)); tail.position.set(0, 0.8, -0.45); dog.add(tail); dog.userData.tail = tail; add(dog, 53, 0, 18.2).rotation.y = 0.5; dog.scale.setScalar(1.25); }
        if (up.camera) eye = add(make2(k => k.box('solid', P.white, 0.4, 0.4, 0.9, 0, 0, 0).box('glass', P.black, 0.26, 0.26, 0.1, 0, 0.07, 0.48)), 44, 7.8, 21.4);
        dogPick.visible = !!up.dog; scene.add(group); X.touch();
    }

    const ease = t => t * t * (3 - 2 * t);
    function step(dt) {
        clock += dt; build();
        const g = getGate(), mine = isGateMine() && !X.riding();
        gateLive.busy = near.some(n => n.inside); const asks = near.some(n => !n.inside && n.t - n.s.from > 1);
        // Brána se nikdy nezavře na auto
        target = g.open || gateLive.busy || (asks && !mine) ? 1 : 0;
        const waits = mine && !g.open && near.some(n => !n.inside); if (waits !== gateLive.waiting) { gateLive.waiting = waits; updateGateHud(); }
        const move = target !== p;
        if (move && !movingSound) gateSound('gate'); movingSound = move;
        if (move) p = target > p ? Math.min(1, p + dt / 2) : Math.max(0, p - dt / 2);
        const q = ease(p);
        leaves.forEach(m => { m.position.z = 23.6 + m.userData.side * (2.35 + q * 4.5); });
        arms.forEach(m => { m.rotation.x = -m.userData.side * q * 1.45; });
        if (move) beacons.forEach(m => { m.rotation.y += dt * 1.6; });
        flags.forEach(m => { m.rotation.y = -0.35 + Math.sin(clock * 0.9 + m.userData.i) * 0.22; });
        if (eye) eye.rotation.y = 1.2 + Math.sin(clock * 0.35) * 0.7;
        gateLive.wave = Math.max(0, gateLive.wave - dt); gateLive.bark = Math.max(0, gateLive.bark - dt);
        const u = guard.userData, talk = gateLive.wave > 0, wave = near.length ? 1 : 0, ra = wave ? 2.5 + Math.sin(clock * 5) * 0.3 : 0, la = talk ? 1 : 0, k = 1 - Math.exp(-dt * 7);
        u.right.rotation.z += (ra - u.right.rotation.z) * k; u.left.rotation.x += (la * -2.5 - u.left.rotation.x) * k; u.phone.visible = u.left.rotation.x < -1.6; guard.position.y = 1.1 + Math.sin(clock * 1.7) * 0.012;
        if (dog) { dog.userData.tail.rotation.z = Math.sin(clock * (gateLive.bark ? 14 : 5)) * 0.5; dog.position.y = gateLive.bark ? Math.abs(Math.sin(clock * 9)) * 0.18 : 0; }
        return move;
    }
    build();
    return {
        step, build, level: () => p, isOpen: () => p > 0.92, settle: () => { p = target = getGate().open ? 1 : 0; step(0.001); },
        traffic: list => { near = list; },
        onCall: (c, way) => onGateCall(c.v.model && !c.guest ? c.v.model : GATE_GUESTS[c.v.guest] ? GATE_GUESTS[c.v.guest].n : 'auto', way, c.guest ? c.v.guest : -1),
        onGone: c => { if (hasGateUp('horn')) gateSound('horn'); X.onGone(c); }
    };
}
