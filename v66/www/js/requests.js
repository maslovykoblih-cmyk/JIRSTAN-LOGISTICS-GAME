// ============================================================
// ŽÁDOSTI ŘIDIČŮ: jednou za pár dní za tebou někdo přijde (volno, prémie, vlastní auto, nebo se jen pochlubit)
// Vždycky jen jeden. Nespěchá, na odpověď počká, jak dlouho bude potřeba, a nikdo kvůli ní neodejde. Odpověď mění náladu (d.morale), jiné číslo vztahu ve hře není.
// Žádost je v state.ask, další den v state.askNext. Předloha podklady/styl-hry.html#ridici.
// ============================================================

const ASK_FIRST = 3, ASK_EVERY = 3, ASK_COFFEE = 500;
const CUTOUTS = { 'portrety/ridic_1.jpg': ['styl/ridic_1.webp', '#ff8f5a'], 'portrety/ridic_2.jpg': ['styl/ridic_2.webp', '#4db8ff'], 'portrety/ridic_3.jpg': ['styl/ridic_3.webp', '#ffcf4a'], 'portrety/ridic_4.jpg': ['styl/ridic_4.webp', '#5fd6a4'], 'portrety/ridic_5.jpg': ['styl/ridic_5.webp', '#b59bff'], 'portrety/ridic_6.jpg': ['styl/ridic_6.webp', '#ff8fb8'], 'portrety/ridic_7.jpg': ['styl/ridic_7.webp', '#a9d98a'], 'portrety/ridic_8.jpg': ['styl/ridic_8.webp', '#c7a8ff'], 'portrety/ridic_9.jpg': ['styl/ridic_9.webp', '#7cc8ff'], 'portrety/ridic_10.jpg': ['styl/ridic_10.webp', '#ffd873'],
    'portrety/ridic_11.jpg': ['styl/ridic_11.webp', '#c5dc8e'], 'portrety/ridic_12.jpg': ['styl/ridic_12.webp', '#ffb0a0'], 'portrety/ridic_13.jpg': ['styl/ridic_13.webp', '#f2b6a0'], 'portrety/ridic_14.jpg': ['styl/ridic_14.webp', '#d3b4ff'], 'portrety/ridic_15.jpg': ['styl/ridic_15.webp', '#8fdcd8'], 'portrety/ridic_16.jpg': ['styl/ridic_16.webp', '#a8d0ff'] };
// Portrét bez pozadí a barva, na které stojí. Kdo ho nemá, zůstane na svojí fotce.
function getCutout(d) { const img = getDriverPortrait(d); return (CUTOUTS[img] || [img])[0]; }
function getFaceColor(d) { return (CUTOUTS[getDriverPortrait(d)] || ['', '#cfc8ea'])[1]; }

const ASK_WORDS = {
    off: ['Šéfe, v pátek má dcera vystoupení ve škole. Můžu si vzít volno?', 'Babička slaví devadesátiny a sejde se celá rodina. Pustíš mě na chvíli?', 'Doma mi teče pračka. Můžu si dneska odskočit?', 'Přijel kamarád, kterého jsme neviděli pět let. Dáš mi dneska volno?'],
    pay: ['Za poslední dobu toho mám najeto dost. Šla by nějaká prémie?', 'Potřebujeme doma novou ledničku. Nepřidal by se k výplatě nějaký bonus?', 'Kolegové říkají, že jezdím dobře. Co takhle malá odměna?'],
    car: ['Na dvoře stojí {auto} a nikdo s ním nejezdí. Můžu ho dostat já?', 'S autem {auto} bych si rozuměl{a}. Nechal bys mi ho?'],
    cab: ['Šéfe, do kabiny by se mi hodila jedna věc: {vec}. Šlo by to?', 'V autě teď trávím dost času. Nejvíc by mi pomohlo tohle: {vec}. Co ty na to?'],
    dream: ['Mám jeden sen.'], // věta je ve sny.js
    good: ['Dneska jsem to k rampě trefil{a} na první pokus. Bez jediné opravy!', 'Zákazník mi dneska poděkoval a dal mi koláč. To se nestává.', 'Celý týden bez jediného škrábance. Jen aby se vědělo!']
};
const ASK_SHORT = { off: 'Jde o volno', pay: 'Jde o prémii', car: 'Jde o auto', cab: 'Jde o kabinu', good: 'Má dobrou zprávu', dream: 'Má jeden sen' };
const getAskPrize = d => 2000 + 1500 * Math.max(1, numOr(d.level, 1));
// Auto pro řidiče bez auta: nikdo s ním nejezdí, stojí a není rozbité
function getAskCar(d) { const mine = getDriverCar(d); if (mine) return null; return state.vehicles.find(v => !v.driverId && !v.job && !v.isBroken && !isBranchVehicle(v)) || null; }

// Co by si řidič nejradši nechal namontovat: první chybějící věc do kabiny, na kterou má firma bez potíží peníze
function getAskCab(d) { const v = getDriverCar(d); return v && getMissingUpgrades(v, SERVIS_CAB).list.find(u => (!u.requires || hasUpgrade(v, u.requires)) && getBuyPrice(u.cost) * 4 < state.money) || null; }

function prepareAsk() {
    const a = state.ask, day = getToday();
    if (a && (!state.drivers.some(d => String(d.id) === String(a.driver)) || !ASK_WORDS[a.kind] || a.kind === 'car' && !getAskCar(state.drivers.find(d => String(d.id) === String(a.driver))) || a.kind === 'cab' && !getAskCab(state.drivers.find(d => String(d.id) === String(a.driver))) || a.kind === 'dream' && getDream(state.drivers.find(d => String(d.id) === String(a.driver))))) state.ask = null; // řidič odešel, nebo už auto má
    if (!Number.isFinite(state.askNext)) state.askNext = Math.max(ASK_FIRST, day + 1);
    if (state.ask || day < state.askNext) return;
    const who = state.drivers.filter(d => String(d.id) !== String(state.askLast)), list = who.length ? who : state.drivers; if (!list.length) return;
    const h = baseHash(`žádost ${day} ${state.currentSaveSlot || 1}`), waiting = list.find(getAskCar), dreamer = !waiting && state.askKind !== 'dream' && list.find(canTellDream), d = waiting || dreamer || list[h % list.length];
    const kinds = waiting ? ['car'] : dreamer ? ['dream'] : ['off', numOr(d.level, 1) >= 2 && state.money > getAskPrize(d) * 5 && 'pay', numOr(d.deliveries, 0) > 0 && 'good', getAskCab(d) && 'cab'].filter(Boolean), kind = kinds[(h >>> 3) % kinds.length];
    state.ask = { kind, driver: d.id, day, line: (h >>> 6) % ASK_WORDS[kind].length };
}
// Otevřená žádost i s odpověďmi, nebo null
function getRequest() {
    const a = state.ask, d = a && state.drivers.find(x => String(x.id) === String(a.driver)); if (!d) return null;
    const car = a.kind === 'car' ? getAskCar(d) : null; if (!ASK_WORDS[a.kind] || a.kind === 'car' && !car) return null; const kit = a.kind === 'cab' ? getAskCab(d) : null; if (a.kind === 'cab' && !kit) return null;
    if (a.kind === 'dream') { const x = getDreamAsk(d); return { driver: d, kind: a.kind, short: ASK_SHORT.dream, ...x }; }
    const to = bySex(d, 'mu', 'jí'), him = bySex(d, 'ho', 'ji'), v = getDriverCar(d), prize = getAskPrize(d), hours = getSleepHours(8, v), text = ASK_WORDS[a.kind][a.line] || ASK_WORDS[a.kind][0];
    const options = {
        off: [{ t: 'Jasně, běž', s: `${hours} h volna${v && v.job ? ', náklad počká' : ''}`, m: 10, run: () => forceRest(d.id) }, { t: 'Zítra to půjde líp', m: 4 }, { t: 'Tentokrát ne', m: -6 }],
        pay: [{ t: `Dát ${kc(prize)}`, m: 12, cost: prize }, { t: `Pochválit ${him}`, m: 3 }, { t: 'Teď to nejde', m: -6 }],
        car: car && [{ t: `Dát ${to} ${car.model}`, m: 10, run: () => seatDriver(d.id, car.id) }, { t: 'Brzy nějaké přibude', m: 2 }, { t: 'Teď ne', m: -3 }],
        cab: kit && [{ t: `Namontovat za ${kc(getBuyPrice(kit.cost))}`, m: 12, need: getBuyPrice(kit.cost), run: () => upgradeVehicle(v.id, kit.id) }, { t: 'Podívám se na to', m: 2 }, { t: 'Teď to nejde', m: -3 }],
        good: [{ t: 'Skvělá práce!', m: 5 }, { t: 'Dáme si na to kávu', m: 8, cost: ASK_COFFEE }]
    }[a.kind];
    return { driver: d, kind: a.kind, short: ASK_SHORT[a.kind], text: text.replace('{auto}', car ? car.model : '').replace('{vec}', kit ? kit.ask : '').replace('{a}', bySex(d, '', 'a')), options };
}
const getAskEffect = o => [o.s, o.cost && !o.t.includes('Kč') ? kc(o.cost) : '', o.m ? `nálada ${o.m > 0 ? '+' : '−'}${Math.abs(o.m)}` : ''].filter(Boolean).join(', ');
function answerRequest(i) {
    const r = getRequest(), o = r && r.options[i]; if (!o) return;
    const price = o.cost || o.need; if (price && state.money < price) return notify('ŘIDIČI', `Na tohle teď ve firmě chybí peníze (${kc(price)}).`, 'info'); // need zaplatí až nákup dílu
    const d = r.driver; if (o.cost) addMoney(-o.cost);
    d.morale = Math.max(getMoodFloor(d), Math.min(100, numOr(d.morale, 100) + o.m)); state.ask = null; state.askKind = r.kind; state.askLast = d.id; state.askNext = getToday() + ASK_EVERY;
    if (o.run) o.run(); if (o.m >= 8) addGoodDeed();
    people.said = { id: d.id, t: o.say ? o.say : o.m >= 8 ? 'Díky, šéfe. Tohle ti nezapomenu.' : o.m > 0 ? 'Díky, to potěší.' : 'Dobře, chápu. Tak snad příště.' };
    saveGame(); updateUI(); renderHR(); renderHome(); refreshDots();
}
