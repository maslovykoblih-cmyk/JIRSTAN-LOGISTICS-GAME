// ============================================================
// ÚČINKY VYLEPŠENÍ
// Čísla jsou jen jednou, v poli `fx` u každé položky (core.js, data.js a tabulky níže).
// Hra z nich počítá a stejná čísla se vypisují hráči, takže se popis a skutečnost nemůžou rozejít.
// Hodnota 0.25 znamená +25 %, -0.10 znamená -10 %.
// ============================================================

const FX_TEXT = {
    speed: 'rychlost zakázek {p}',
    overseasSpeed: 'rychlost lodí a letadel {p}',
    fuel: 'spotřeba {p}',
    fuelPrice: 'cena nafty {p}',
    fatigue: 'únava řidičů {p}',
    wear: 'opotřebení {p}',
    breakdown: 'riziko poruch {p}',
    mood: 'nálada řidiče {p} za hodinu jízdy',
    tank: 'nádrž {p}',
    service: 'cena oprav flotily {p}',
    repair: 'cena ručních oprav v dílně {p}',
    pay: 'odměny za zakázky {p}',
    payTruck: 'odměny kamionů {p}',
    payTrailer: 'odměny jízd s návěsem {p}',
    payNight: 'odměny za doručení mezi 20:00 a 6:00 {p}',
    payOverseas: 'odměny lodí a letadel {p}',
    contracts: 'odměny z firemních smluv {p}',
    partnerPay: 'odměny za zakázky partnerů {p}',
    partnerRep: 'růst vztahů s partnery {p}',
    damage: 'pokuty, škody a poruchy na cestách {p}',
    xp: 'zkušenosti řidičů za zakázky {p}',
    research: 'rychlost výzkumu {p}',
    repDaily: 'reputace {n} denně',
    restHours: 'spánek řidičů {n} h',
    hire: 'cena náboru řidičů {p}',
    training: 'cena školení a licencí {p}',
    buy: 'cena vozidel, návěsů, strojů a tuningu {p}',
    dailyCost: 'denní provozní náklady {p}',
    interest: 'úroky z vkladů {p}',
    audit: 'nález auditu {p}'
};
// Tyhle účinky se sčítají, všechny ostatní se násobí mezi sebou
const FX_ADD = ['speed', 'overseasSpeed', 'xp', 'research', 'repDaily', 'restHours', 'audit', 'mood'];

const GAS_FX = { level: { fuel: -0.02 }, diner: { fatigue: -0.10 } };
const INSURANCE_FX = { damage: -0.80 };
const INSURANCE_PRICE = 150000;
const PART_FX = { cheap: { fuel: 0.25, wear: 0.50 }, premium: { fuel: -0.10, wear: -0.30 } };
const DIRTY_FX = { fuel: 0.15 };       // vůz s čistotou pod 50 %
const FUEL_TANK_LITRES = [5000, 10000, 25000, 50000, 75000, 100000]; // podle úrovně nádrže v sídle
const OFFICE_REP_FROM = 3;             // od téhle úrovně přidává kancelář reputaci: +1, +2, +3
const WASH_PRICE = 2400, WASH_DISCOUNT = 300; // cena mytí a sleva za každou další úroveň myčky
const TOW_PRICE = 15000, AUTO_TOW_PRICE = 10000;
const MAX_REPUTATION = 200;
const MORALE_LIMIT = 70;               // pod touhle morálkou se řidič unaví rychleji
const MORALE_FATIGUE = 0.30;           // o kolik víc při nulové morálce
const FAV_MORALE = 0.02;               // o kolik za minutu jízdy zvedne náladu oblíbené auto (drivers.js)

function fxNumber(value, percent) {
    const n = Math.round(Math.abs(value) * (percent ? 1000 : 10)) / 10;
    return (value < 0 ? '−' : '+') + n.toLocaleString('cs-CZ') + (percent ? '\u00A0%' : '');
}

function fxText(fx) {
    return Object.keys(fx || {}).filter(k => fx[k]).map(k => {
        if (k === 'payLic') return `odměny za ${fx.payLic.label} ${fxNumber(fx.payLic.value, true)}`;
        return (FX_TEXT[k] || k + ' {p}').replace('{p}', fxNumber(fx[k], true)).replace('{n}', fxNumber(fx[k], false));
    }).join(', ');
}

function fxSentence(fx) {
    const t = fxText(fx);
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}

// Popis položky: vlastní věta (note) a k ní účinek složený z čísel
function fxDescription(item) {
    return [item.note, fxSentence(item.fx)].filter(Boolean).join(' ');
}

// Díl je v jednom autě, proto „řidiče“, ne „řidičů“
const getUpgradeSay = (u, note) => (note ? fxDescription(u) : fxSentence(u.fx)).replace('řidičů', 'řidiče');
UPGRADES_DB.forEach(u => { if (u.van) { u.van = { ...u, ...u.van }; u.van.desc = getUpgradeSay(u.van, true); } u.desc = getUpgradeSay(u, true); });
TECH_DB.forEach(t => { t.desc = fxDescription(t); });
HQ_DB.forEach(h => {
    if (h.fx) h.bonus = fxSentence(h.fx) + ' za úroveň';
    if (h.id === 'fuel_depot') h.bonus = 'Kapacita po úrovních: ' + FUEL_TANK_LITRES.slice(1).map(l => l / 1000).join(' / ') + ' tisíc litrů';
    if (h.id === 'office') h.bonus = 'Reputace za den: ' + [0, 1, 2].map(i => `L${OFFICE_REP_FROM + i} +${i + 1}`).join(', ');
});
TOWER_FLOORS_DB.forEach(f => { f.bonus = fxSentence(f.fx); });
Object.values(FACTIONS_DB).forEach(f => f.perks.forEach((p, i) => { p.desc = `Stupeň ${i + 1}: ${fxText(p.fx)}`; }));
Object.values(STAFF_DEFS).forEach(s => {
    if (s.fx) s.desc += ' ' + fxSentence(s.fx) + '.';
    if (s.id === 'mechanic') s.desc += ` Za každou další úroveň ${fxText({ service: MECHANIC_LEVEL_FX })}, nejvýš ${fxNumber(MECHANIC_LEVEL_FX * MECHANIC_LEVEL_MAX, true)}.`;
    if (s.id === 'accountant') s.desc += ` Úrok spořicího účtu +${pct(SAVINGS_CFO_BONUS)} denně za každou úroveň.`;
    s.skills.forEach(sk => { sk.desc = fxDescription(sk); });
});
TRAITS.forEach(t => { t.fx = { speed: t.speed - 1, fuel: t.cons - 1, fatigue: t.fatigue - 1 }; t.desc = fxText(t.fx) || 'bez vlivu na jízdu'; });
WEATHER_TYPES.forEach(w => { if (w.speedMod !== 1) w.desc = `${w.desc} ${fxSentence({ speed: w.speedMod - 1 })}.`; });

// Složí seznam účinků do jednoho: násobitele začínají na 1, sčítané hodnoty na 0
function combineFx(list) {
    const r = { payLic: {} };
    Object.keys(FX_TEXT).forEach(k => { r[k] = FX_ADD.includes(k) ? 0 : 1; });
    list.forEach(fx => {
        for (const k in fx) {
            if (k === 'payLic') fx.payLic.lics.forEach(l => { r.payLic[l] = (r.payLic[l] || 1) * (1 + fx.payLic.value); });
            else if (FX_ADD.includes(k)) r[k] += fx[k];
            else r[k] *= 1 + fx[k];
        }
    });
    // bez toho by z 20 % vyšlo 0,19999 a ceny by skákaly o korunu
    Object.keys(FX_TEXT).forEach(k => { r[k] = Math.round(r[k] * 1e9) / 1e9; });
    return r;
}

function scaleFx(fx, times) {
    const r = {};
    for (const k in fx) r[k] = fx[k] * times;
    return r;
}

// U partnerů platí z dosažených stupňů vždy ta silnější hodnota (3. stupeň nahrazuje 1. a 2.)
function getFactionFx(id) {
    const points = (state.factions && state.factions[id]) || 0;
    const best = {}, lics = [];
    FACTIONS_DB[id].perks.filter(p => points >= p.req).forEach(p => {
        for (const k in p.fx) {
            if (k === 'payLic') lics.push({ payLic: p.fx.payLic });
            else if (best[k] === undefined || Math.abs(p.fx[k]) > Math.abs(best[k])) best[k] = p.fx[k];
        }
    });
    return [best, ...lics];
}

function getGameMinute() {
    return state.day * 1440 + state.hour * 60 + state.minute;
}

// Dočasný bonus k odměnám (minihra, hospodářský boom)
function getOrderBuff(at = getGameMinute()) {
    const b = state.orderBuff;
    return b && at < b.until ? b.pct : 0;
}

function setOrderBuff(pct, hours) {
    const now = getGameMinute();
    if (getOrderBuff(now) > pct) return; // silnější bonus se slabším nepřepíše
    state.orderBuff = { pct: pct, until: now + hours * 60 };
}

// Všechno, co právě působí na celou firmu
function getGlobalFx() {
    const list = [];
    (state.tech || []).forEach(id => { const t = TECH_DB.find(x => x.id === id); if (t && t.fx && !isOnTrial(id)) list.push(t.fx); });
    list.push(...getLabFx()); // cesty, které hráč vybral v laboratoři (vyzkum-objevy.js)

    Object.keys(STAFF_DEFS).forEach(role => {
        const st = state.staff && state.staff[role];
        if (!st || !st.active) return;
        if (STAFF_DEFS[role].fx) list.push(STAFF_DEFS[role].fx);
        STAFF_DEFS[role].skills.forEach(sk => { if (sk.fx && st.skills && st.skills[sk.id]) list.push(sk.fx); });
    });

    HQ_DB.forEach(h => { const lvl = (state.hq && state.hq[h.id]) || 0; if (h.fx && lvl > 0) list.push(scaleFx(h.fx, lvl)); });
    if (state.hq && state.hq.office >= OFFICE_REP_FROM) list.push({ repDaily: state.hq.office - OFFICE_REP_FROM + 1 });
    Object.keys(FACTIONS_DB).forEach(id => list.push(...getFactionFx(id)));

    const floors = (state.tower && state.tower.floors) || [];
    TOWER_FLOORS_DB.forEach(f => { if (floors.includes(f.id)) list.push(f.fx); });
    if (floors.includes(1)) list.push({ speed: 0.05 });

    if (state.gasNetwork) {
        if (state.gasNetwork.level > 0) list.push(scaleFx(GAS_FX.level, state.gasNetwork.level));
        if (state.gasNetwork.hasDiner) list.push(GAS_FX.diner);
    }
    if (state.insurance && state.insurance.active) list.push(INSURANCE_FX);

    list.push(getMechanicLevelFx());
    // Vedení: Stanislav Srnka (CEO) +1 % k odměnám a Jirka Silák (COO) sleva na ruční opravy v dílně za každou úroveň (čísla v balance.js)
    const ceo = (state.drivers || []).find(d => isFounder(d, 1));
    if (ceo && ceo.level > 0) { const save = getCeoSave(ceo.level); list.push({ pay: getCeoBonus(ceo.level) }); if (save) list.push({ hire: -save, training: -save }); }
    const coo = (state.drivers || []).find(d => isFounder(d, 2));
    if (coo && coo.level > 0) list.push({ repair: -getCooDiscount(coo.level) });

    if (getWages().paid === 'stedre') list.push({ xp: WAGE_MODES.stedre.xp }); // štědrá výplata (mzdy.js)
    const meet = getMeetFx(); if (meet) list.push(meet); // na čem jsme se dnes domluvili na poradě (porada.js)
    const buff = getOrderBuff();
    if (buff > 0) list.push({ pay: buff });
    return combineFx(list);
}

function getCeoBonus(level) { return Math.min(getCeoCap(), level || 0) * 0.01; }
function getCooDiscount(level) { return Math.min(COO_REPAIR_MAX, (level || 0) * COO_REPAIR); }

// Vylepšení tak, jak platí pro tenhle vůz: dodávka má u většiny vlastní cenu, název i účinek (core.js)
const getUpgradeFor = (u, v) => v.type === 'van' && u.van || u;
const hasUpgrade = (v, id) => (v.upgrades || []).includes(id);
// Co se do vozu dá namontovat. Co už v něm je ze starší hry, to zůstává.
const getUpgradesFor = v => UPGRADES_DB.filter(u => v.type !== 'van' || u.van || hasUpgrade(v, u.id)).map(u => getUpgradeFor(u, v));

// Tuning jednoho vozu. Silnější chip nahrazuje slabší, jejich účinky se nesčítají.
function getVehicleFx(v) {
    const own = getUpgradesFor(v).filter(u => hasUpgrade(v, u.id));
    return combineFx(own.filter(u => !own.some(o => o.replaces === u.id)).map(u => u.fx));
}

// Dovednost řidiče: prvních 10 úrovní přidává 5 % rychlosti, každá další 1 %
function getDriverSpeedBonus(d) {
    const spd = Number(d && d.skills && d.skills.spd) || 0;
    return Math.min(10, spd) * 0.05 + Math.max(0, spd - 10) * 0.01;
}

function getMoraleFatigue(d) {
    const m = Math.max(0, Math.min(100, numOr(d && d.morale, 100)));
    return 1 + Math.max(0, MORALE_LIMIT - m) / MORALE_LIMIT * MORALE_FATIGUE;
}

// Zkušenosti řidiče za jednu doručenou zakázku
function getDeliveryXp() { return Math.round(100 * (1 + getGlobalFx().xp)); }

// Výsledné násobitele jednoho kamionu, 1 = bez vylepšení. Počítá s nimi jízda i karta v dílně.
function getTruckStats(v, d, g = getGlobalFx()) {
    const own = getVehicleFx(v);
    const trait = TRAITS.find(t => d && t.id === d.trait) || { speed: 1, cons: 1, fatigue: 1 };
    const part = combineFx([PART_FX[v.partQuality] || {}]);
    const dirty = numOr(v.cleanliness, 100) < 50 ? 1 + DIRTY_FX.fuel : 1;
    const test = getTrialFx(v); // novinka, která se zkouší jen na tomhle autě
    const pack = getConvoyFx(v) || {}; // povaha prvního řidiče v konvoji (konvoj.js)
    const kurz = getCourseFx(d); // osvědčení z akademie (akademie.js)
    return {
        speed: (1 + g.speed + own.speed + test.speed + getDriverSpeedBonus(d)) * (Number(trait.speed) || 1) * (pack.speed || 1),
        fuel: g.fuel * own.fuel * test.fuel * part.fuel * dirty * (Number(trait.cons) || 1) * (pack.fuel || 1) * kurz.fuel,
        fatigue: g.fatigue * own.fatigue * getMoraleFatigue(d) * (Number(trait.fatigue) || 1) * (pack.fatigue || 1) * kurz.fatigue,
        wear: g.wear * own.wear * test.wear * part.wear * kurz.wear,
        breakdown: g.breakdown * own.breakdown * kurz.breakdown,
        mood: own.mood
    };
}

// Kolikrát se při doručení vynásobí odměna ze zakázky
function getJobPayMultiplier(v, type, g = getGlobalFx()) {
    let m = g.pay;
    if (type === 'truck') {
        m *= g.payTruck * getMachineLoad(v);
        const d = state.drivers.find(x => x.id == v.driverId);
        if (d && d.level >= 10) m *= 1.03;
        if (d && d.level >= 20) m *= 1.05;
        m *= getCourseFx(d).pay;
        if (v.trailer) m *= ((typeof v.trailer.bonus === 'number') ? v.trailer.bonus : 1.05) * g.payTrailer;
        if (v.job && g.payLic[v.job.reqLic]) m *= g.payLic[v.job.reqLic];
        if (v.job && v.job.ownLoad > 0) m *= 1 + QUARRY_PAY; // štěrk z vlastní skládky
    } else {
        m *= g.payOverseas * getMachineLoad(v);
    }
    if (state.hour >= 20 || state.hour < 6) m *= g.payNight;
    return m;
}

// --- Ceny, které vylepšení mění ---
function getFuelUnitPrice() {
    let price = (state.fuelHedge || state.fuelPrice || 35.5) * getGlobalFx().fuelPrice;
    if (state.fuelDiscount && state.fuelDiscount.active && state.day <= state.fuelDiscount.endDay) price *= 1 - state.fuelDiscount.discount;
    return price;
}
function getBuyPrice(price) { return Math.floor(price * getGlobalFx().buy); }
function getTrainingPrice(price) { return Math.floor(price * getGlobalFx().training); }
function getHirePrice() { return Math.floor(50000 * getGlobalFx().hire); }
function getContractReward(c) { return Math.floor(c.reward * getGlobalFx().contracts); }

function getInsurancePrice() {
    const p = state.insurancePenalty;
    return Math.floor(INSURANCE_PRICE * (p && p.active && state.day <= p.endDay ? p.multiplier : 1));
}

function hasQuickfix() {
    const m = state.staff && state.staff.mechanic;
    return !!(m && m.active && m.skills && m.skills.quickfix);
}

// Cena servisu podle stavu, opotřebení a velikosti stroje, ještě bez slev
function getServiceBase(v) {
    return ((100 - numOr(v.cond, 100)) * SERVICE_COND + (v.wear || 0) * SERVICE_WEAR) * getServiceSize(v);
}

// Automatický servis v terénu. Porucha stojí navíc odtah (rychloservis ho nepotřebuje) a celou ji kryje pojištění.
function getAutoServiceCost(v) {
    const g = getGlobalFx();
    const repair = getServiceBase(v) * g.service;
    if (!v.isBroken) return Math.floor(repair);
    return Math.floor((repair + (hasQuickfix() ? 0 : AUTO_TOW_PRICE)) * g.damage);
}

function getTowPrice() { return hasQuickfix() ? 0 : Math.floor(TOW_PRICE * getGlobalFx().damage); }

// Bonus budovy v sídle v celých procentech, pro výpis
function getHqBonus(id) {
    const fx = HQ_DB.find(h => h.id === id).fx;
    return Math.round(Math.abs(Object.values(fx)[0]) * (state.hq[id] || 0) * 100);
}

// Který partner stojí za zakázkou. Zakázky partnerů odemyká výzkum Korporátní sítě.
function getPartnerFor(cargo, reqLic) {
    if (!state.tech.includes('corp_network')) return null;
    return Object.keys(FACTIONS_DB).find(id => FACTIONS_DB[id].lics.includes(reqLic) || FACTIONS_DB[id].goods.test(cargo)) || null;
}

function getWashPrice() {
    const cw = state.carwash || {};
    return cw.recycleWater ? 0 : WASH_PRICE - WASH_DISCOUNT * (Math.min(5, cw.level || 1) - 1);
}

// why = za co to je, ať to hráč najde na stránce Pověst (povest.js)
function addReputation(amount, why) {
    const now = numOr(state.reputation, 100);
    state.reputation = amount > 0 ? Math.max(now, Math.min(MAX_REPUTATION, now + amount)) : Math.max(0, now + amount);
    noteRenown(state.reputation - now, why);
}

// Satelitní patrola (5. patro věže) dnes hlídá flotilu: 50 % na 1. úrovni, 90 % na 5.
function getPatrolProtection() {
    if (!(state.tower && (state.tower.floors || []).includes(5)) || !isTowerFloorUsedToday(5)) return 0;
    return Math.min(0.9, 0.4 + 0.1 * (state.tower.levels[5] || 1));
}

// Spokojený tým věže zvládne z denní akce patra víc, nespokojený míň
function getTowerMood() {
    const h = numOr(state.tower && state.tower.happiness, 80);
    return h >= 90 ? 1.25 : (h < 40 ? 0.5 : 1);
}

function getSleepHours(base, v) { return base + getGlobalFx().restHours + (v ? getVehicleFx(v).restHours : 0); } // v = auto, ve kterém řidič spí
