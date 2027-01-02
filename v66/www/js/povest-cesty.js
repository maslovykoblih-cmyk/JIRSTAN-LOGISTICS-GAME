// ============================================================
// TŘI CESTY POVĚSTI A VYŠŠÍ STUPNĚ JMÉNA
// Spolehlivost, pěkná auta a dobré srdce mají každá pět úrovní. Body přibývají ráno podle podílu, ne podle počtu jízd, takže malá firma postupuje stejně rychle jako velká.
// Nic z toho neklesá. Hráč si může vybrat jednu cestu, na které si dá záležet, ta roste o polovinu rychleji a jde kdykoli změnit.
// Stupně jména nad Pojmem (povest.js) nejsou za reputaci, ale za to, co firma dokázala. Stačí vždycky dvě věci ze tří.
// state.renown.way = { ok, pts: { jizdy, auta, srdce }, pick, streak: jízd za sebou včas, best: nejdelší řada, known: kolik zvláštních zakázek, happy: nejvíc spokojených řidičů naráz, towns: { město: 1 } }
// ============================================================

const WAY_AT = [0, 40, 110, 220, 380, 600], WAY_DAY = 10, WAY_PICK = 1.5; // kolik bodů chce která úroveň, kolik přinese dokonalý den, vybraná cesta
const WAY_CAKES = 7, WAY_HAPPY = 80, GOALS_NEED = 2;                       // po kolika dnech přijdou koláče, od jaké nálady je řidič spokojený, kolik věcí ze tří stačí
// pay = o kolik víc platí stálí zákazníci nebo zvláštní zakázky téhle cesty, offers = kolik jich čeká navíc, hire = zkušení zájemci o práci navíc, cakes = o kolik koláče zvednou náladu
const WAYS = {
    jizdy: [{ t: 'Stálí zákazníci platí o 1 % víc.', pay: 0.01 }, { t: 'Čeká na tebe jedna zakázka navíc.', offers: 1 }, { t: 'Stálí zákazníci platí o 3 % víc.', pay: 0.03 }, { t: 'Za pozdní příjezd ubude jen polovina reputace.', calm: 0.5 }, { t: 'Stálí zákazníci platí o 5 % víc.', pay: 0.05 }],
    auta: [{ t: 'Zvou tě na svatby a výstavy, jedna zakázka navíc.', offers: 1 }, { t: 'Svatby a výstavy platí o 3 % víc.', pay: 0.03 }, { t: 'Ozvou se i filmaři, další zakázka navíc.', offers: 2 }, { t: 'Svatby, výstavy a filmy platí o 6 % víc.', pay: 0.06 }, { t: 'Svatby, výstavy a filmy platí o 10 % víc.', pay: 0.1 }],
    srdce: [{ t: 'Jirstanov jednou za týden pošle řidičům koláče.', cakes: 2 }, { t: 'O práci se hlásí zkušený řidič navíc.', hire: 1 }, { t: 'Čeká na tebe zakázka navíc od těch, kterým pomáháš.', offers: 1 }, { t: 'Koláčů je dvakrát tolik.', cakes: 4 }, { t: 'O práci se hlásí další zkušený řidič.', hire: 2 }]
};
const FILM_LOADS = ['Kulisy na natáčení', 'Kostýmy pro filmaře', 'Kamery a světla', 'Historické auto do filmu'];

// Srovná uložený stav. Kdo už nějakou dobu jezdí, dostane body podle toho, čím je známý.
function getWay() {
    const r = getRenown(), w = r.way; if (w && w.ok === 1 && w.pts && w.towns) return w;
    const o = w && typeof w === 'object' ? w : {}, n = x => Math.max(0, numOr(x, 0)), old = o.pts && typeof o.pts === 'object' ? o.pts : null, days = Math.min(40, Math.max(0, numOr(state.day, 1) - 1)), towns = {};
    for (const m of Object.values((state.kapitoly && state.kapitoly.mesta) || {})) for (const t in m || {}) if (CITIES[t] && !CITIES[t].isOverseas) towns[t] = 1; for (const t in o.towns || {}) if (CITIES[t]) towns[t] = 1;
    return r.way = { ok: 1, pts: Object.fromEntries(Object.keys(WAYS).map(k => [k, old ? n(old[k]) : Math.round(r.by[k] / 100 * WAY_DAY * days / 2)])), pick: WAYS[o.pick] ? o.pick : '', streak: n(o.streak), best: n(o.best), known: n(o.known), happy: n(o.happy), towns };
}
const getWayLevel = (k, p = getWay().pts[k]) => WAY_AT.reduce((a, x, i) => p >= x ? i : a, 0);
// Účinek platí vždycky jen ten nejvyšší, který už hráč má
const getWayFx = (k, fx) => WAYS[k].slice(0, getWayLevel(k)).reduce((a, x) => x[fx] === undefined ? a : x[fx], 0);
const getTopWay = () => Math.max(...Object.keys(WAYS).map(k => getWayLevel(k)));
function pickWay(k) { const w = getWay(); if (!WAYS[k]) return; w.pick = w.pick === k ? '' : k; saveGame(); }

// Každá jízda autem, volá noteRide
function noteWayRide(v, late) {
    const w = getWay(), j = v.job; w.streak = late ? 0 : w.streak + 1; w.best = Math.max(w.best, w.streak); if (!j) return;
    if (j.known) w.known++; if (CITIES[j.dest] && !CITIES[j.dest].isOverseas) w.towns[j.dest] = 1;
}
// Každé ráno, volá renownDaily. part = podíl 0 až 1 pro každou cestu, kde se včera něco dělo
function wayDaily(part) {
    const w = getWay();
    for (const k in part) { const was = getWayLevel(k); w.pts[k] += WAY_DAY * Math.max(0, Math.min(1, part[k])) * (w.pick === k ? WAY_PICK : 1); const now = getWayLevel(k); if (now > was) { notify('DOBRÉ JMÉNO', `${RENOWN_BY[k].n}: ${now}. úroveň. ${WAYS[k][now - 1].t}`, 'gold'); addKnownOffers(); } }
    w.happy = Math.max(w.happy, state.drivers.filter(d => numOr(d.morale, 100) >= WAY_HAPPY).length);
    const cakes = getWayFx('srdce', 'cakes'); if (cakes && state.drivers.length && state.day % WAY_CAKES === 0) { state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + cakes); }); notify('JIRSTANOV', `Na vrátnici čekal plech koláčů. Řidičům stoupla nálada o ${cakes}.`, 'success'); }
    checkRenownGoals();
}

// --- Stupně nad Pojmem ---
const getWayTowns = cz => Object.keys(getWay().towns).filter(t => t !== HOME_TOWN && CZ_CITIES.includes(t) === cz);
const getWayLands = () => new Set(getWayTowns(false).map(getLand)).size;
// Co se pro stupeň počítá: [věta, kolik je hotovo, kolik je potřeba]
const RENOWN_GOALS = {
    5: () => [['Jízdy včas za sebou', getWay().best, 50], ['Česká města, kam jsi dojel', getWayTowns(true).length, 10], ['Zvláštní zakázky', getWay().known, 15]],
    6: () => [['Země, kam jsi dojel', getWayLands(), 5], ['Úroveň cesty Pěkná auta', getWayLevel('auta'), 2], ['Spokojení řidiči naráz', getWay().happy, 5]],
    7: () => [['Jízdy včas za sebou', getWay().best, 200], ['Úroveň cesty Dobré srdce', getWayLevel('srdce'), 3], ['Autoservis je aspoň Vyhlášená dílna', getNameLevel(), 3]],
    8: () => [['Země, kam jsi dojel', getWayLands(), 10], ['Zvláštní zakázky', getWay().known, 80], ['Úroveň tvojí nejlepší cesty', getTopWay(), 4]],
    9: () => [['Jízdy včas za sebou', getWay().best, 500], ['Země, kam jsi dojel', getWayLands(), 14], ['Úroveň tvojí nejlepší cesty', getTopWay(), 5]]
};
const getRenownGoals = l => RENOWN_GOALS[l] ? RENOWN_GOALS[l]() : [];
function checkRenownGoals() { // nejvýš jeden stupeň za ráno, ať si ho hráč užije
    const r = getRenown(), g = getRenownGoals(r.top + 1); if (!g.length || g.filter(x => x[1] >= x[2]).length < GOALS_NEED) return; raiseRenown(r.top + 1);
}

// --- Stránka ---
const wayBar = (x, c) => `<span class="pv-bar" role="img" aria-label="${Math.round(Math.min(1, x) * 100)} ze 100"><i style="width:${Math.max(3, Math.min(100, x * 100))}%;--c:${c}"></i></span>`;
function getGoalsHtml(l) {
    return `<div class="pv-cile">${getRenownGoals(l).map(([t, now, need]) => `<div class="${now >= need ? 'je' : ''}"><b>${t}</b>${now >= need ? '<span>Hotovo</span>' : `<span>${cs(Math.floor(now))} z ${cs(need)}</span>${wayBar(now / need, 'var(--text-main)')}`}</div>`).join('')}</div>`;
}
function getWaysHtml() {
    const w = getWay();
    return `<section class="pv-blok pv-cesty"><h2>Čím jsi známý</h2><div>${Object.entries(RENOWN_BY).map(([k, x]) => {
        const l = getWayLevel(k), next = WAYS[k][l], on = w.pick === k, have = WAYS[k].slice(0, l).filter((q, i, a) => !a.slice(i + 1).some(z => Object.keys(z).some(f => f !== 't' && q[f] !== undefined)));
        return `<article style="--c:${x.c}"><h3>${x.n}</h3><p class="pv-uroven">${l ? `${l}. úroveň z ${WAYS[k].length}` : 'Zatím na začátku'}</p>${next ? wayBar((w.pts[k] - WAY_AT[l]) / (WAY_AT[l + 1] - WAY_AT[l]), x.c) : ''}<p>${x.say}</p>
            ${have.length ? `<ul>${have.map(q => `<li>${q.t}</li>`).join('')}</ul>` : ''}${next ? `<p class="pv-pak"><b>Na ${l + 1}. úrovni:</b> ${next.t}</p><button type="button" data-pv="way-${k}" aria-pressed="${on}">${on ? 'Na tomhle si dávám záležet' : 'Dát si na tom záležet'}</button>` : '<p class="pv-pak"><b>Lepší už to nebude.</b></p>'}</article>`;
    }).join('')}</div><p class="pv-rada">Cesta, na které si dáš záležet, roste o polovinu rychleji. Vybrat jinou můžeš kdykoli.</p></section>`;
}
