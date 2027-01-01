// ============================================================
// UDÁLOSTI NA CESTĚ: řidič zavolá, hráč mu poradí
// Vždycky jde o jedno auto a jednoho řidiče. Auto počká, lhůta zakázky mezitím neběží a nic nebliká ani neodpočítává.
// Kdo telefon nezvedne, nic nepokazí: řidič si po chvíli poradí sám a vybere možnost, která nestojí peníze.
// Čísla na štítcích jsou ta samá, která se pak započítají (ceny jsou v balance.js).
// ============================================================

const road = { open: null, demo: 0, view: null }; // otevřené okno, pořadí ukázek a 3D obrázek

const roadKc = (v, base, damage) => Math.max(100, Math.round(base * (ROAD_SIZE[v.type] || 0.5) * (damage ? getGlobalFx().damage : 1) / 100) * 100);
const roadFuel = v => Math.max(100, Math.round(ROAD_DETOUR_KM * (FUEL_USE[v.type] || 18) / 100 * getFuelUnitPrice() / 100) * 100);
const roadCut = v => Math.max(100, Math.round(getExpectedPay(v) * ROAD_PAY_CUT / 100) * 100);
const firstName = d => String(d.name).split(' ')[0];
const isBadSky = () => state.weather === 'snow' || state.weather === 'storm';

// Země měst kvůli hranicím. Město, které tu chybí, se bere jako cizina, nové město sem proto patří také.
const LANDS = {
    CZ: ['Praha', 'Jirstanov', 'Brno', 'Plzeň', 'Ostrava', 'Mladá Boleslav', 'Kolín', 'České Budějovice', 'Hradec Králové', 'Ústí nad Labem', 'Liberec', 'Olomouc', 'Karlovy Vary'],
    DE: ['Mnichov', 'Berlín', 'Hamburk', 'Drážďany', 'Frankfurt'], PL: ['Varšava', 'Krakov', 'Gdaňsk'], SK: ['Bratislava', 'Košice'], AT: ['Vídeň'], HU: ['Budapešť'],
    FR: ['Paříž', 'Lyon', 'Marseille'], IT: ['Řím', 'Milán'], ES: ['Barcelona', 'Madrid'], NL: ['Amsterdam', 'Rotterdam'], BE: ['Brusel'], CH: ['Curych'], DK: ['Kodaň'], GB: ['Londýn'],
    HR: ['Záhřeb'], RS: ['Bělehrad'], RO: ['Bukurešť'], US: ['New York', 'Los Angeles', 'Miami', 'Chicago'], CA: ['Toronto']
};
const getLand = city => Object.keys(LANDS).find(k => LANDS[k].includes(city)) || city;

// n = název, c = barva, ok = kdy se může stát, say = co řidič řekne, pick = možnosti, after = na co pak vzpomíná.
// Možnost má účinky fx a výsledek say, nebo šanci p a dva konce win a lose. own = tak se řidič rozhodne sám.
const ROAD_EVENTS = {
    uzavirka: {
        n: 'Uzavírka na silnici', c: '#ffb020', after: 'Ta uzavírka byla dlouhá, ale dojelo se v klidu.',
        say: () => ['Přede mnou stojí kolona. Vypadá to na dvě hodiny. Co s tím?', 'Silnice je zavřená, opravují most. Objížďka vede přes vesnice.', 'Před námi je nehoda. Nikomu nic není, ale všechno stojí.'],
        pick: (v, d) => [
            { t: 'Objet to přes vesnice', fx: { money: -roadFuel(v), hold: 40 }, say: `${firstName(d)} ${bySex(d, 'našel', 'našla')} cestu přes vesnice. Zdržení je malé.` },
            { t: 'Počkat v koloně', own: true, fx: { hold: 120, energy: 10 }, say: `Kolona se po dvou hodinách rozjela. ${firstName(d)} si mezitím ${bySex(d, 'odpočinul', 'odpočinula')}.` },
            { t: 'Zavolat zákazníkovi', fx: { money: -roadCut(v), hold: 120, rep: 1, limit: 4 }, say: 'Zákazník ocenil, že o zdržení ví předem, a posunul vykládku.' }
        ]
    },
    kontrola: {
        n: 'Silniční kontrola', face: 'styl/policista.webp', c: '#5fa8ff', after: 'Ta kontrola na silnici byla v pohodě.',
        kind: (v, d) => numOr(d.energy, 100) < 35 ? 'tired' : numOr(v.cond, 100) < 60 ? 'car' : 'ok',
        say: (v, d, kind) => ({
            ok: ['Policie mě staví na odpočívadle. Papíry mám v pořádku a auto taky.', 'Kontrola. Chtějí vidět papíry a obejít auto. Všechno sedí.'],
            tired: [`Policie mě staví. Tachograf… no, pauzu ${bySex(d, 'jsem trochu zkrátil', 'jsem trochu zkrátila')}.`],
            car: ['Policie mě staví. Na autě se jim něco nelíbí, už dlouho nebylo v servisu.']
        })[kind || 'ok'],
        pick: (v, d, kind) => kind === 'ok' || !kind ? [
            { t: 'Ukázat papíry a auto', own: true, fx: { hold: 20, rep: 1 }, say: 'Všechno v pořádku. Policisté popřáli šťastnou cestu.' },
            { t: 'Nabídnout policistům kávu', fx: { hold: 30, energy: 10, morale: 5 }, say: `Káva zahřála všechny. ${firstName(d)} jede dál s dobrou náladou.` }
        ] : [
            { t: 'Přiznat to a zaplatit', fx: { money: -roadKc(v, ROAD_COST.fine, true), hold: 20, rep: 1 }, say: 'Pokuta byla nízká a záznam je čistý.' },
            { t: 'Zkusit to okecat', p: 0.5, win: { fx: { hold: 10 }, say: 'Policista se usmál a mávl rukou. Tentokrát to prošlo.' }, lose: { fx: { money: -roadKc(v, ROAD_COST.bigFine, true), hold: 20, morale: -10 }, say: 'Tentokrát to nevyšlo. Přišla vyšší pokuta.' } },
            kind === 'tired'
                ? { t: 'Dát si hned poctivou pauzu', own: true, fx: { hold: 180, energy: 60 }, say: `Policisté kývli. ${firstName(d)} se ${bySex(d, 'vyspal', 'vyspala')} a jede dál bez pokuty.` }
                : { t: 'Dát auto na místě do pořádku', own: true, fx: { hold: 120, energy: -15, cond: 5 }, say: `${firstName(d)} ${bySex(d, 'dotáhl a vyměnil', 'dotáhla a vyměnila')}, co bylo potřeba. Policisté to uznali.` }
        ]
    },
    pneumatika: {
        n: 'Píchlá pneumatika', c: '#ff5d6c', after: 'Nové kolo drží. Už si dávám pozor na hřebíky.',
        say: () => ['Najednou rána a kolo je prázdné. Stojím bezpečně u krajnice.', 'Do pneumatiky se zapíchl hřebík. Rezervu mám, čas taky.', 'Zadní kolo je pryč. Naštěstí mám kafe a svítí sluníčko.'].slice(0, state.weather === 'sun' && getNightLevel() < 0.3 ? 3 : 2),
        pick: (v, d) => [
            { t: 'Zavolat servis', fx: { money: -roadKc(v, ROAD_COST.service, true), hold: 60 }, say: 'Kolo vyměnili rychle a odborně. Auto je v pořádku.' },
            { t: 'Vyměnit kolo na místě', own: true, fx: { hold: 120, energy: -25 }, say: `${firstName(d)} to ${bySex(d, 'zvládl', 'zvládla')}. Jen to dalo trochu práce.` },
            { t: 'Dojet pomalu do servisu', fx: { money: -roadKc(v, ROAD_COST.limp, true), hold: 45, cond: -10 }, say: 'Dojelo to. Utrpěl i disk, takže technický stav auta trochu klesl.' }
        ]
    },
    stopar: {
        n: 'Podezřelý stopař', c: '#c48bff', after: 'Na toho stopaře s kufříkem budu vzpomínat dlouho.',
        say: v => [`U cesty stojí chlap v obleku s kufříkem. Za odvoz nabízí ${kc(roadKc(v, ROAD_COST.suitcase))} na ruku. Vypadá ale dost nervózně.`],
        pick: v => [
            { t: 'Vzít ho', p: 0.6, win: { fx: { money: roadKc(v, ROAD_COST.suitcase) }, say: 'Chlápek zaplatil, poděkoval a zmizel.' }, lose: { fx: { money: -roadKc(v, ROAD_COST.wanted, true), rep: -5 }, say: 'Chlápka hledala policie. Přišla pokuta a pár nepříjemných otázek.' } },
            { t: 'Zavolat mu taxi', fx: { money: -ROAD_COST.taxi, rep: 1 }, say: 'Chlápek nasedl do taxíku a zamával.' },
            { t: 'Jet dál', own: true, fx: {}, say: 'Jistota je jistota. Jede se dál bez zdržení.' }
        ]
    },
    hory: {
        n: 'Zkratka přes hory', c: '#7fd1ff', after: 'Ty hory z minula, to byl výhled!',
        say: () => ['Hlavní silnice stojí. Navigace nabízí zkratku přes horský průsmyk, ale cesta je kamenitá.', 'Můžu to vzít přes hory. Je to kratší, jen se tam dlouho neopravovala silnice.'],
        pick: () => [
            { t: 'Vzít to přes hory', p: isBadSky() ? 0.4 : 0.6, win: { fx: { gain: 15 }, say: 'Vyšlo to! Cesta je o pěkný kus kratší.' }, lose: { fx: { hold: 30, cond: -25 }, say: 'Kameny poškodily podvozek. Auto bude chtít do dílny.' } },
            { t: 'Zůstat na hlavní silnici', own: true, fx: { hold: 60 }, say: 'Po hodině se to rozjelo a auto je celé.' }
        ]
    },
    celnice: {
        n: 'Zdržení na hranici', c: '#ffd66b', ok: v => getLand(getTripStart(v)) !== getLand(v.job.dest), after: 'Na hranici už mě znají jménem.',
        say: () => ['Celník chce projít každou krabici. A naznačuje, že by to šlo i rychleji.', 'Na hranici mi listují papíry už potřetí. Celník čeká na „všimné“.'],
        pick: v => [
            { t: 'Dát mu „všimné“', fx: { money: -roadKc(v, ROAD_COST.bribe) }, say: 'Závora šla hned nahoru.' },
            { t: 'Zavolat celního agenta', fx: { money: -roadKc(v, ROAD_COST.agent), hold: 60 }, say: 'Agent poslal správné razítko a za hodinu bylo hotovo.' },
            { t: 'Počkat, papíry máme v pořádku', own: true, fx: { hold: 180, rep: 1 }, say: 'Trvalo to, ale všechno sedělo. Celník uznal, že jsme poctivá firma.' }
        ]
    },
    kolega: {
        n: 'Kolega u krajnice', c: '#8be07a', after: 'Ten kolega od krajnice poslal pohled.',
        say: () => ['U krajnice stojí kolega z jiné firmy, došla mu nafta. Mám zastavit?', 'Stojí tu náklaďák s blikačkami a řidič mává. Asi potřebuje pomoct.'],
        pick: (v, d) => [
            { t: 'Zastavit a pomoct', fx: { hold: 40, rep: 3, morale: 10 }, say: `Kolega jede dál a všem vypráví, jak mu ${bySex(d, 'pomohl řidič', 'pomohla řidička')} z JIRSTANu.` },
            { t: 'Zavolat mu pomoc a jet dál', own: true, fx: { hold: 5, rep: 1 }, say: 'Odtahovka je na cestě a kolega děkuje.' }
        ]
    },
    balik: {
        n: 'Balík po cestě', c: '#ff9a52', after: 'Ta paní s balíkem poslala buchty.',
        say: () => ['Paní na benzínce prosí o odvoz balíku. Máme to skoro po cestě a zaplatí.', 'Pán na odpočívadle má balík pro vnučku. Je to kousek od naší trasy.'],
        pick: v => [
            { t: 'Vzít balík za odměnu', fx: { money: roadKc(v, ROAD_COST.parcel), hold: 45 }, say: 'Balík je doručený a peníze jsou v pokladně.' },
            { t: 'Vzít ho zadarmo', fx: { hold: 45, rep: 2, morale: 5 }, say: 'Balík je doručený. Takové věci si lidé pamatují.' },
            { t: 'Dneska to nejde', own: true, fx: {}, say: 'Jede se dál bez zdržení. Balík vezme pošta.' }
        ]
    }
};

// --- Účinky a jejich štítky ---

function roadTime(min) { return min < 60 ? min + '\u00A0min' : fxNumber(min / 60).slice(1) + '\u00A0h'; }
// [text, dobré / špatné / nic]
function getRoadTags(fx) {
    const sign = (x, unit) => [(x > 0 ? '+' : '−') + Math.abs(x).toLocaleString('cs-CZ') + unit, x > 0 ? 'plus' : 'minus'], tags = [];
    if (fx.money) tags.push(sign(fx.money, '\u00A0Kč'));
    if (fx.gain) tags.push(sign(fx.gain, '\u00A0% cesty'));
    if (fx.hold) tags.push(['zdrží ' + roadTime(fx.hold), '']);
    if (fx.rep) tags.push(sign(fx.rep, '\u00A0reputace'));
    if (fx.energy) tags.push(sign(fx.energy, '\u00A0% energie'));
    if (fx.morale) tags.push(sign(fx.morale, '\u00A0% nálady'));
    if (fx.cond) tags.push(sign(fx.cond, '\u00A0% stavu auta'));
    if (fx.limit) tags.push([`lhůta +${fx.limit}\u00A0h`, 'plus']);
    return tags.length ? tags : [['bez zdržení', 'plus']];
}
function getRoadPickTags(c) { return c.p === undefined ? getRoadTags(c.fx) : [[`vyjde ${Math.round(c.p * 10)} z 10`, ''], ...getRoadTags(c.win.fx), ...getRoadTags(c.lose.fx).map(([t, k]) => ['jinak ' + t, k])]; }
function applyRoadFx(fx, v, d, name) {
    const to = (o, k, x, min) => { o[k] = Math.max(min, Math.min(100, numOr(o[k], 100) + x)); };
    if (fx.money) addMoney(fx.money);
    if (fx.rep) addReputation(fx.rep, fx.rep > 0 ? 'dobře vyřešená věc na cestě' : 'nepříjemnost na cestě');
    if (fx.energy) to(d, 'energy', fx.energy, 5);
    if (fx.morale) to(d, 'morale', fx.morale, 0);
    if (fx.cond) to(v, 'cond', fx.cond, 0);
    if (fx.gain) v.progress = Math.min(99, numOr(v.progress, 0) + fx.gain);
    if (fx.limit && v.job.deadline) v.job.deadline += fx.limit * 60;
    if (fx.hold) { v.holdUntil = getGameMinute() + fx.hold; v.holdFor = name; }
}

// --- Kdo volá a kdo stojí ---

const getRoadCar = ev => ev && state.vehicles.find(v => String(v.id) === String(ev.v));
const getRoadDriver = ev => ev && state.drivers.find(d => String(d.id) === String(ev.d));
const isCalling = v => !!state.roadEvent && String(state.roadEvent.v) === String(v.id);
function isRoadStop(v, now) { return isCalling(v) || v.holdUntil > now; }
// Krátká věta o autě, které kvůli události stojí. Jinak nic.
function getRoadNote(v) {
    if (isCalling(v)) return 'Stojí a volá, potřebuje poradit.';
    const left = numOr(v.holdUntil, 0) - getGameMinute();
    return v.job && left > 0 ? `Chvilku stojí (${v.holdFor}), pojede za ${roadTime(left)}.` : '';
}
// Auta, která právě teď opravdu jedou a nejsou ani na dvoře, ani těsně před cílem
function getRoadCars() {
    const now = getGameMinute();
    return state.vehicles.filter(v => { const d = v.job && state.drivers.find(x => String(x.id) === String(v.driverId)), p = numOr(v.progress, 0); return d && !v.isBroken && !v.job.convoy && p >= 8 && p <= 88 && !(d.restUntil > now) && numOr(v.dayKm, 0) < 800 && !isRoadStop(v, now) && !canSeeDeparture(v); });
}
function getNearCity(v) {
    if (!v.job || !CITIES[v.job.dest]) return '';
    const path = mapRoutes.path('truck', getTripStart(v), v.job.dest), [lng, lat] = mapRoutes.spot(path, numOr(v.progress, 0) / 100 * path.len), k = Math.cos(lat * Math.PI / 180), far = n => Math.hypot((CITIES[n].lng - lng) * k, CITIES[n].lat - lat);
    return Object.keys(CITIES).sort((a, b) => far(a) - far(b))[0];
}

// --- Průběh ---

// Co může hráč zvolit. i = pořadí v zápisu události. Umění přidá možnost jen tomu, kdo to umí, a vždycky až za ostatní.
function getRoadPicks(ev, v, d) {
    const own = getGift(d), more = ROAD_GIFT_PICKS[ev.id], list = ROAD_EVENTS[ev.id].pick(v, d, ev.kind).map((c, i) => ({ ...c, i }));
    if (more && (!ev.kind || ev.kind === 'ok')) list.push({ ...more(v, d), i: 9 }); // pokutu papíry nespraví
    if (ev.id === 'uzavirka' && state.tech.includes('drone_delivery')) list.push({ t: 'Poslat napřed dron', fx: { hold: 15 }, say: `Dron našel volnou cestu a ${firstName(d)} projíždí bez čekání.`, i: 8 }); // výzkum Dronové trasování
    return [...list.filter(c => !c.gift), ...list.filter(c => c.gift === own.id)];
}
// Pokračování příběhu, na které už dozrál čas. back = událost chodí i sama, ale teď ji řidič začne jinou větou.
function getRoadStory(v, past) {
    const did = state.roadDid || {}, due = f => did[f.id] && f.picks.includes(did[f.id].i) && state.day >= did[f.id].day + f.days, can = k => !past.includes(k) && (!ROAD_EVENTS[k].ok || ROAD_EVENTS[k].ok(v));
    const id = Object.keys(ROAD_EVENTS).find(k => ROAD_EVENTS[k].from && due(ROAD_EVENTS[k].from) && can(k)), back = Object.keys(ROAD_RETURNS).find(k => due(ROAD_RETURNS[k]) && can(k));
    return id ? { id, from: ROAD_EVENTS[id].from.id } : back ? { id: back, from: ROAD_RETURNS[back].id, back: true } : null;
}
function getRoadSay(ev, v, d) {
    const say = ROAD_EVENTS[ev.id].say(v, d, ev.kind), mood = ROAD_TRAIT_SAY[d.trait];
    return (ev.back ? ROAD_RETURNS[ev.id].say : say[ev.say % say.length]) + (mood && ev.say >= 3 ? ' ' + mood[ev.say % mood.length] : ''); // každý druhý hovor něco dodá podle povahy
}
function createRoadEvent(id, v, d) { const e = ROAD_EVENTS[id]; return { id, v: v.id, d: d.id, until: getGameMinute() + ROAD_WAIT, say: Math.floor(Math.random() * 6), near: getNearCity(v), kind: e.kind ? e.kind(v, d) : '' }; }
// Je čas na další hovor? Chodí zhruba po stejné době, ať má firma jedno auto, nebo dvacet.
function isRoadCallDue() {
    if (state.roadEvent || getDeliveries() < ROAD_FROM) return false;
    const quiet = (getGameMinute() - numOr(state.roadLast, -1e9)) / 60;
    return quiet >= ROAD_SURE || quiet >= ROAD_GAP && Math.random() < ROAD_CHANCE;
}
function startRoadEvent() {
    if (state.roadEvent) return false;
    const cars = getRoadCars(); if (!cars.length) return false;
    const v = pickOne(cars), d = state.drivers.find(x => String(x.id) === String(v.driverId)), past = state.roadPast = Array.isArray(state.roadPast) ? state.roadPast : [];
    const story = getRoadStory(v, past), id = story ? story.id : pickOne(Object.keys(ROAD_EVENTS).filter(k => !ROAD_EVENTS[k].from && !past.includes(k) && (!ROAD_EVENTS[k].ok || ROAD_EVENTS[k].ok(v)))); // posledních deset událostí se neopakuje
    past.push(id); if (past.length > ROAD_PAST) past.shift();
    state.roadEvent = createRoadEvent(id, v, d); if (story) { delete state.roadDid[story.from]; if (story.back) state.roadEvent.back = true; } state.roadLast = getGameMinute(); state.stats.events++;
    pushToTicker(`<b>TELEFON Z CESTY:</b> Volá ${txt(d.name)}. ${ROAD_EVENTS[id].n}.`, 'info');
    SysLog('DISPEČINK', `📞 Volá ${d.name} (${v.model}): ${ROAD_EVENTS[id].n}.`);
    renderRoadCall(); renderOverview(); saveGame();
    return true;
}
// Každou herní minutu: auto stojí, lhůta nepostupuje a po chvíli bez odpovědi si řidič poradí
function tickRoad(now) {
    const ev = state.roadEvent; if (!ev) return renderRoadCall();
    const v = getRoadCar(ev), d = getRoadDriver(ev);
    if (!v || !d || !v.job || v.isBroken || !ROAD_EVENTS[ev.id]) { state.roadEvent = null; return renderRoadCall(); }
    if (v.job.deadline) v.job.deadline++;
    if (isRoadOpen()) ev.until++;
    else if (now >= ev.until) {
        const c = getRoadPicks(ev, v, d).find(x => x.own), out = settleRoad(ev, c);
        notify('Z CESTY', `${txt(d.name)} si ${bySex(d, 'poradil sám', 'poradila sama')}: ${c.t.toLowerCase()}. ${out.say}`, 'info');
    }
    renderRoadCall();
}
function settleRoad(ev, c) {
    const v = getRoadCar(ev), d = getRoadDriver(ev), n = ROAD_EVENTS[ev.id].n, out = c.p === undefined ? c : Math.random() < c.p ? c.win : c.lose;
    applyRoadFx(out.fx, v, d, n.toLowerCase()); tellWeek(d, `${n}. ${out.say}`, out.fx);
    if ([...Object.values(ROAD_EVENTS).map(e => e.from), ...Object.values(ROAD_RETURNS)].some(f => f && f.id === ev.id)) (state.roadDid = state.roadDid || {})[ev.id] = { i: c.i, day: state.day }; // příběh může pokračovat
    state.roadEvent = null; d.road = { id: ev.id, day: state.day };
    pushToTicker(`<b>${txt(n.toUpperCase())}:</b> ${txt(c.t)}. ${out.say}`, 'info');
    SysLog('DISPEČINK', `${n} (${d.name}): ${c.t}. ${out.say}`);
    renderRoadCall(); updateUI(); renderOverview(); renderDispatch(); saveGame();
    return out;
}

// --- Telefon: malá lišta, která nic nezakryje a počká ---

function renderRoadCall() {
    const box = document.getElementById('toast-box'); if (!box || window.__IS_SIMULATION__) return;
    const ev = state.roadEvent, d = getRoadDriver(ev), bar = box.querySelector('.rd-call:not(.wk-ready)'), key = ev && d && !ev.quiet && !isRoadOpen() ? ev.id + ev.v + ev.until : '';
    if (!key) { if (bar) bar.remove(); return; }
    if (bar && bar.dataset.key === key) return;
    const e = document.createElement('div'); e.className = 'toast rd-call'; e.dataset.key = key; e.setAttribute('role', 'status');
    e.innerHTML = `<img src="${txt(getDriverPortrait(d))}" alt="" onerror="imgFallback(this)"><div><b>${txt(d.name)} volá</b><span>${ROAD_EVENTS[ev.id].n}</span></div><button type="button" class="btn btn-green" onclick="openRoadEvent()">Zvednout</button><button type="button" class="rd-quiet" onclick="hideRoadCall()" aria-label="Schovat, ${bySex(d, 'řidič', 'řidička')} si poradí" title="Schovat, ${bySex(d, 'řidič', 'řidička')} si poradí">×</button>`;
    if (bar) bar.replaceWith(e); else box.append(e);
    playNews('phone');
}
function hideRoadCall() { if (state.roadEvent) state.roadEvent.quiet = true; renderRoadCall(); }

// --- Okno ---

function isRoadOpen() { const o = document.getElementById('modal-overlay'); return !!(road.open && !road.open.done && !road.open.demo && o && o.style.display === 'flex' && o.querySelector('.rd')); }
function openRoadEvent() { const ev = state.roadEvent; if (ev && getRoadCar(ev) && getRoadDriver(ev)) showRoadWindow(ev, false); }
// Ukázka nanečisto: jedna událost po druhé, nic se nezapočítá
function tryRoadEvent() {
    if (state.roadEvent) return openRoadEvent();
    const v = pickOne(getRoadCars()) || state.vehicles.find(x => x.job && x.driverId) || state.vehicles[0], d = v && state.drivers.find(x => String(x.id) === String(v.driverId)) || state.drivers[0]; if (!v || !d) return notify('Z CESTY', 'Nejdřív je potřeba auto a řidič.', 'info');
    const ids = Object.keys(ROAD_EVENTS); showRoadWindow(createRoadEvent(ids[road.demo++ % ids.length], v, d), true);
}
function showRoadWindow(ev, demo) {
    const e = ROAD_EVENTS[ev.id], v = getRoadCar(ev), d = getRoadDriver(ev), say = getRoadSay(ev, v, d), picks = getRoadPicks(ev, v, d);
    road.open = { ev, picks, demo, done: false };
    const chips = list => list.map(([t, k]) => `<i class="${k}">${t}</i>`).join(''), from = getTripStart(v);
    showModal(`<div class="rd" style="--c:${e.c}"><div class="rd-pic">${getRoadScene(ev.id, v)}<div class="rd-3d"></div></div><div class="rd-body">
        <div class="rd-who"><img src="${txt(getDriverPortrait(d))}" alt="" onerror="imgFallback(this)"><div><small>${txt(d.name)} · ${txt(v.model)}</small><h2>${e.n}</h2><small>${v.job ? `${txt(from)} → ${txt(v.job.dest)}, ${Math.floor(numOr(v.progress, 0))} % cesty${ev.near ? `, nejblíž je ${txt(ev.near)}` : ''}` : 'Zrovna stojí na základně'}</small></div>${e.face ? `<img class="rd-other" src="${e.face}" alt="Policista" onerror="imgFallback(this)">` : ''}</div>
        <blockquote>${txt(say)}</blockquote>
        <div class="rd-picks">${picks.map((c, i) => { const cost = c.fx && c.fx.money < 0 && state.money < -c.fx.money; return `<button type="button" onclick="chooseRoad(${i})" ${cost ? 'disabled' : ''}><b>${c.t}${c.gift ? `<small>Umí to${getGift(d).why ? ': ' + txt(getGift(d).why) : ''}</small>` : ''}</b><span>${chips(getRoadPickTags(c))}${cost ? '<i>na to teď není dost peněz</i>' : ''}</span></button>`; }).join('')}</div>
        <div class="rd-end"><p>${demo ? 'Tohle je jen ukázka. Nic se nezapočítá.' : 'Tahle zakázka na tebe počká. Ostatní auta jedou dál.'}</p><button type="button" class="btn btn-dark" onclick="closeModal(); renderRoadCall()">${demo ? 'Zavřít' : 'Rozhodnu později'}</button></div></div></div>`);
    renderRoadCall(); openRoad3d(ev, v, d);
}
function chooseRoad(i) {
    const o = road.open; if (!o || o.done) return;
    if (!o.demo && (state.roadEvent !== o.ev || !getRoadCar(o.ev) || !getRoadCar(o.ev).job)) return closeModal(); // mezitím se nahrála jiná hra
    const c = o.picks[i], box = document.querySelector('#modal-content .rd'); o.done = true;
    const out = o.demo ? (c.p === undefined ? c : Math.random() < c.p ? c.win : c.lose) : settleRoad(o.ev, c);
    if (road.view) road.view.go(o.ev.id === 'stopar' && i === 0); // stopař nasedne, když ho řidič vzal
    box.classList.add('done'); box.querySelectorAll('.rd-picks button').forEach((b, k) => { b.disabled = true; b.classList.toggle('on', k === i); });
    box.querySelector('.rd-end').innerHTML = `<output><b>${out.say}</b><span>${getRoadTags(out.fx).map(([t, k]) => `<i class="${k}">${t}</i>`).join('')}</span></output>${o.demo ? '<p>Byla to ukázka, nic se nezapočítalo.</p>' : ''}
        <div class="rd-keys"><button type="button" class="btn btn-green" onclick="closeModal()">Hotovo</button>${o.demo ? '<button type="button" class="btn btn-dark" onclick="tryRoadEvent()">Další ukázka</button>' : `<button type="button" class="btn btn-dark" onclick="closeModal(); followOnMap('${txt(o.ev.v)}')">Ukázat na mapě</button>`}</div>`;
    const end = box.querySelector('.rd-end'); end.querySelector('.btn').focus({ preventScroll: true }); end.scrollIntoView({ block: 'nearest' });
}

// --- Obrázek ve 3D (udalosti3d.js). Bez něj zůstane kreslený obrázek níže. ---

function openRoad3d(ev, v, d) {
    if (getBaseMode() === 'flat' || typeof createEvent3d !== 'function' || ROAD_EVENTS[ev.id].scene === '') return; const host = document.querySelector('#modal-content .rd-3d'); if (!host) return;
    Promise.resolve(window.THREE || loadScriptOnce('lib/three.min.js')).then(() => new Promise(done => setTimeout(done, 30))).then(() => {
        const win = document.getElementById('modal-overlay'); if (!host.isConnected || win.style.display !== 'flex' || road.view) return; const e = ROAD_EVENTS[ev.id];
        const view = createEvent3d(window.THREE, host, { calm: isBaseCalm(), phone: window.innerWidth < 821 });
        try { view.show({ id: e.scene || ev.id, v: { type: v.type, model: v.model, color: v.color || '', trailer: v.type === 'semi' && v.trailer ? String(v.trailer.n || '') : '' }, look: getGarageLook(d), sign: v.type === 'van' ? 'JIRSTAN' : 'JIRSTAN LOGISTICS', night: getNightLevel(), weather: state.weather, season: getSeason().id, label: `${e.n}: ${v.model} stojí u silnice` }); } catch (x) { view.dispose(); throw x; }
        stopScenes(); road.view = view; view.warm.after(() => { if (road.view === view) host.classList.add('on'); }); host.querySelector('canvas').addEventListener('webglcontextlost', () => { host.classList.remove('on'); if (road.view === view) closeRoad3d(); });
        if (road.open && road.open.done) view.go();
    }).catch(e => { host.classList.remove('on'); console.warn('3D událost:', e); });
}
function closeRoad3d() { // zavřené okno scénu uvolní a základna nebo mapa za ním jede dál
    const view = road.view; if (!view) return; road.view = null; view.dispose(); if (!isMenuOpen()) startScenes();
}

// --- Obrázek: obloha podle hodiny a počasí, auto podle typu ---

function getRoadScene(id, v) {
    const night = getNightLevel(), w = state.weather, sky = night > 0.6 ? ['#0f1433', '#34407a'] : w === 'snow' ? ['#8494b4', '#dbe3ee'] : w !== 'sun' ? ['#45526f', '#8f9db5'] : night > 0.2 ? ['#4b4a90', '#f2a67e'] : ['#4f86cf', '#b9d6f2'];
    const wheels = list => `<g fill="#12141c" stroke="#98a3bd" stroke-width="5">${list.map(x => `<circle cx="${x}" cy="72" r="13"/>`).join('')}</g>`, cab = x => `<path d="M${x} 12h34l20 26v30h-54Z" fill="var(--c)"/><path d="M${x + 24} 18h9l13 18h-22Z" fill="#2b3f63"/>`;
    const box = (x, w8, size) => `<rect x="${x}" width="${w8}" height="62" rx="6" fill="#f4f6fa"/><rect x="${x}" y="44" width="${w8}" height="8" fill="#ffc21a"/><text x="${x + w8 / 2}" y="32" text-anchor="middle" font-size="${size}" font-weight="800" fill="#1c2a55" letter-spacing="1">JIRSTAN</text>`;
    const car = v.type === 'van' ? `<path d="M70 14q0-8 8-8h84q9 0 14 8l14 22 16 6q6 3 6 10v16H70Z" fill="#f4f6fa"/><path d="M70 48h142v8H70Z" fill="var(--c)"/><path d="M150 14h12q5 0 8 5l10 17h-30Z" fill="#2b3f63"/><text x="110" y="36" text-anchor="middle" font-size="14" font-weight="800" fill="#1c2a55">JIRSTAN</text>${wheels([98, 186])}`
        : v.type === 'solo' ? `${box(46, 106, 18)}${cab(158)}<rect x="46" y="64" width="166" height="6" fill="#171a24"/>${wheels([76, 188])}` : `${box(0, 150, 24)}${cab(158)}<rect y="64" width="212" height="6" fill="#171a24"/>${wheels([28, 62, 188])}`;
    const man = (x, suit, extra) => `<g transform="translate(${x} 118)"><circle cx="14" cy="8" r="8" fill="#f0c9a4"/><path d="M4 20q10-6 20 0v24H4Z" fill="${suit}"/><path d="M6 44h7v22H6zM15 44h7v22h-7z" fill="#1d2136"/>${extra || ''}</g>`;
    const place = ROAD_EVENTS[id].scene || id, prop = {
        uzavirka: `<g transform="translate(430 140)"><g fill="#ff7a2f"><path d="M14 0l14 40H0Z"/><path d="M74 0l14 40H60Z"/><path d="M134 0l14 40h-28Z"/></g><path d="M9 16h10l3 8H6ZM69 16h10l3 8H66ZM129 16h10l3 8h-16Z" fill="#fff"/></g><g transform="translate(486 78)"><rect x="18" y="34" width="5" height="34" fill="#c9cfdd"/><circle cx="20" cy="18" r="19" fill="#fff" stroke="#e5383b" stroke-width="7"/></g>`,
        kontrola: `<g transform="translate(450 118)"><rect y="18" width="112" height="34" rx="10" fill="#e9edf5"/><path d="M22 18l14-18h40l16 18Z" fill="#e9edf5"/><path d="M30 17l9-12h14v12zM58 5h15l10 12H58Z" fill="#2b3f63"/><rect y="32" width="112" height="9" fill="#2a62c9"/><rect x="42" y="-8" width="28" height="8" rx="3" fill="#3f8cff"/><g fill="#12141c"><circle cx="26" cy="54" r="11"/><circle cx="88" cy="54" r="11"/></g></g>`,
        pneumatika: `<g transform="translate(470 116)"><path d="M30 0l32 54H-2Z" fill="#fff" stroke="#ff4355" stroke-width="8" stroke-linejoin="round"/><rect x="27" y="18" width="6" height="18" fill="#1d2136"/><circle cx="30" cy="44" r="4" fill="#1d2136"/></g>`,
        stopar: man(470, '#2d2f45', '<path d="M24 22l12-10" stroke="#2d2f45" stroke-width="6" stroke-linecap="round"/><rect x="-14" y="38" width="20" height="15" rx="2" fill="#7a4d25"/><path d="M-8 38v-4h8v4" fill="none" stroke="#7a4d25" stroke-width="2"/>'),
        hory: '<path d="M300 150L420 34l58 62 44-40 118 94Z" fill="#6d7c9c"/><path d="M420 34l-34 33 22-5 14 12 16-10 13 3ZM522 56l-21 19 14-3 9 8 12-6 6 2Z" fill="#fff"/><g transform="translate(470 104)"><rect x="24" y="0" width="5" height="62" fill="#c9cfdd"/><path d="M4 4h44l12 11-12 11H4Z" fill="#2f8f5b"/></g>',
        celnice: '<g transform="translate(470 74)"><rect y="20" width="56" height="70" rx="4" fill="#e9edf5"/><rect x="9" y="32" width="38" height="24" fill="#2b3f63"/><rect x="-6" y="12" width="68" height="10" rx="3" fill="#33406e"/></g><g transform="translate(452 128)"><rect x="-4" y="-6" width="12" height="44" rx="3" fill="#33406e"/><rect x="-76" y="0" width="80" height="9" rx="4" fill="#fff"/><path d="M-72 0h14v9h-14zM-44 0h14v9h-14zM-16 0h14v9h-14z" fill="#e5383b"/></g>',
        kolega: `<g transform="translate(420 88) scale(.86)"><rect width="104" height="62" rx="6" fill="#7fb7a0"/><path d="M110 12h34l20 26v30h-54Z" fill="#3c6e5e"/><path d="M134 18h9l13 18h-22Z" fill="#dbe9f5"/><rect y="64" width="164" height="6" fill="#171a24"/>${wheels([26, 140])}<rect x="-3" y="52" width="7" height="8" fill="#ffb020"/></g>${man(590, '#3c6e5e', '<path d="M24 22l10-16" stroke="#3c6e5e" stroke-width="6" stroke-linecap="round"/>')}`,
        balik: `<g transform="translate(448 70)"><rect width="120" height="14" rx="4" fill="#e5383b"/><rect x="12" y="14" width="7" height="82" fill="#dfe4ee"/><rect x="101" y="14" width="7" height="82" fill="#dfe4ee"/><rect x="74" y="50" width="20" height="46" rx="4" fill="#e9edf5"/><rect x="78" y="56" width="12" height="9" fill="#2b3f63"/></g>${man(486, '#b4577f', '<rect x="16" y="24" width="24" height="18" rx="2" fill="#c98d4f"/><path d="M28 24v18" stroke="#8a5a2b" stroke-width="3"/>')}`
    }[place] || '';
    const dots = (n, f) => Array.from({ length: n }, (_, i) => f((i * 97 + 31) % 640, (i * 53 + 17) % 200)).join('');
    const drops = w === 'snow' ? `<g fill="#fff" opacity=".85">${dots(46, (x, y) => `<circle cx="${x}" cy="${y}" r="2.2"/>`)}</g>` : w !== 'sun' ? `<g stroke="#dbe6f7" stroke-width="1.6" opacity=".5">${dots(46, (x, y) => `<path d="M${x} ${y}l-4 13"/>`)}</g>` : '';
    return `<svg class="rd-scene" viewBox="0 0 640 210" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${ROAD_EVENTS[id].n}: auto stojí u silnice"><defs><linearGradient id="rd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
        <rect width="640" height="210" fill="url(#rd-sky)"/>${night > 0.6 ? `<circle cx="560" cy="40" r="16" fill="#f3efd8"/><g fill="#fff" opacity=".7">${dots(20, (x, y) => `<circle cx="${x}" cy="${y / 2}" r="1.3"/>`)}</g>` : w === 'sun' ? '<circle cx="560" cy="42" r="20" fill="#ffe08a"/>' : ''}
        <path d="M0 140Q110 90 220 130T440 120T640 135V210H0Z" fill="${night > 0.6 ? '#1e2a4d' : getSeason().id === 'winter' ? '#e6ebf3' : { spring: '#5b9159', summer: '#4d7a5b', autumn: '#9a8743' }[getSeason().id]}"/>${place === 'hory' ? prop : ''}<rect y="152" width="640" height="58" fill="#33384c"/><path d="M0 186h640" stroke="#f4f6fb" stroke-width="4" stroke-dasharray="34 26" opacity=".6"/>
        <g transform="translate(120 100)">${car}</g>${place === 'hory' ? '' : prop}${drops}</svg>`;
}
