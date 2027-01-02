// ============================================================
// PLAKÁTY: hráč vybere, kdo na plakátu bude, kde bude viset a co na něm bude stát
// Ceny a body reputace jsou v CAMPAIGNS (balance.js) a zaplatí je buyMarketing() v management.js. Tady je plakát, album a co která reklama přinese navíc.
// Jak dlouho reklama běží, počítá state.marketingCampaigns. Plakát je složený z obrázků, které už ve hře jsou.
// state.promo = { ok, kind, id, where, say, own, album: [{ n, kind, id, img, c, say, where, day }] }
// ============================================================

// c = barva plakátu, gives = co přinese, dokud běží
const PROMO_PLACES = {
    paper: { n: 'Noviny', c: '#ffc933', bg: 'plakat_paper', gives: 'Ozvou se dva lidé z okolí, kteří potřebují něco odvézt.' },
    radio: { n: 'Rádio', c: '#22c3bd', bg: 'plakat_radio', gives: 'O práci se přihlásí zkušený řidič navíc.' },
    social: { n: 'Internet', c: '#5b8cff', bg: 'plakat_social', gives: 'Do servisu přijede každý den zákazník navíc.' },
    tv: { n: 'Televize', c: '#a66bff', bg: 'plakat_tv', gives: 'Hned přijde nabídka nové smlouvy.' },
    esport: { n: 'Slavnost', c: '#ff6a4d', bg: 'plakat_esport', gives: 'V Jirstanově visí praporky a řidiči mají lepší náladu.' },
    viral: { n: 'Všude naráz', c: '#ff4f9a', bg: 'plakat_viral', gives: 'Zakázky z okolí, zkušený řidič i zákazník do servisu.' }
};
const PROMO_SAY = {
    ridic: ['S námi to dojede', 'Vždycky s úsměvem', 'Za každou zásilkou je člověk', 'Zavolejte, přijedeme', 'Dobré ráno, vezu vám to'],
    auto: ['Naložíme skoro cokoli', 'Čisté auto, čistá práce', 'Velká kola, velké srdce', 'Jedeme i za deště', 'Poznáte nás na silnici'],
    mesto: ['Jsme odsud', 'Z Jirstanova až k vám', 'Vozíme pro sousedy', 'Malé město, velké cesty', 'Tady jsme doma']
};
const PROMO_ALBUM = 60, PROMO_MOOD = 10, PROMO_PARTY = 8, PROMO_BY = 4, PROMO_LONG = 32; // plakátů v albu, nálada řidiče z plakátu, nálada všech ze slavnosti, o kolik stoupne to, z čeho je firma známá, nejdelší vlastní heslo

const isPromoOn = type => { const run = state.marketingCampaigns || {}; return run[type] > 0 || run.viral > 0 && ['paper', 'radio', 'social'].includes(type); };
function getPromo() {
    let p = state.promo; if (p && p.ok === 1 && Array.isArray(p.album)) return p; p = p && typeof p === 'object' ? p : {};
    return state.promo = { ok: 1, kind: PROMO_SAY[p.kind] ? p.kind : 'ridic', id: p.id === undefined ? '' : p.id, where: PROMO_PLACES[p.where] ? p.where : 'paper', say: Math.max(0, Math.floor(numOr(p.say, 0))), own: typeof p.own === 'string' ? p.own.slice(0, PROMO_LONG) : '', album: (Array.isArray(p.album) ? p.album : []).filter(x => x && PROMO_PLACES[x.where] && PROMO_SAY[x.kind] && typeof x.say === 'string').slice(-PROMO_ALBUM) };
}
// Kdo na plakátu je. Když řidič odešel nebo se auto prodalo, zaskočí první, kdo je po ruce.
function getPromoWho(p = getPromo()) {
    const d = state.drivers.find(x => String(x.id) === String(p.id)) || state.drivers[0], v = state.vehicles.find(x => String(x.id) === String(p.id)) || state.vehicles[0];
    if (p.kind === 'ridic' && d) return { kind: 'ridic', id: d.id, n: d.name, img: getCutout(d), c: getFaceColor(d) };
    return p.kind === 'auto' && v ? { kind: 'auto', id: v.id, n: v.model, img: getCarImage(v), c: '#8fd3ff' } : { kind: 'mesto', id: '', n: 'Jirstanov', img: 'jirstanov/krajina.webp', c: '#a6e3a1' };
}
const canOwnSay = () => state.tech.includes('branding');
function getPromoSay(p = getPromo()) { const list = PROMO_SAY[getPromoWho(p).kind]; return canOwnSay() && p.own.trim() ? p.own.trim() : list[p.say % list.length]; }
const getPosterNow = () => { const p = getPromo(), w = getPromoWho(p); return { ...w, say: getPromoSay(p), where: p.where, day: state.day }; };
// Poslední plakát, který ještě někde visí
function getRunningPoster() { const run = state.marketingCampaigns || {}; return [...getPromo().album].reverse().find(x => run[x.where] > 0) || null; }
const isOnPoster = d => { const p = getRunningPoster(); return !!p && p.kind === 'ridic' && String(p.id) === String(d.id); };

// Zaplacená kampaň (management.js): plakát přibude do alba a začne platit, co přináší
function hangPoster(type) {
    if (!PROMO_PLACES[type]) return; const p = getPromo(), x = { ...getPosterNow(), where: type }, by = getRenown().by, up = k => { by[k] = Math.min(100, by[k] + PROMO_BY); };
    p.album.push(x); if (p.album.length > PROMO_ALBUM) p.album.shift(); up({ ridic: 'jizdy', auto: 'auta', mesto: 'srdce' }[x.kind]);
    if (x.kind === 'ridic') { const d = state.drivers.find(y => String(y.id) === String(x.id)); if (d) d.morale = Math.min(100, numOr(d.morale, 100) + PROMO_MOOD); }
    if (type === 'esport') state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + PROMO_PARTY); });
    if (type === 'tv') addPromoContract();
    addKnownOffers(); pushToTicker(`<b>PLAKÁT:</b> „${txt(x.say)}“ a na něm ${txt(x.n)}.`, 'success');
}
// Obyčejná smlouva navíc, stejně placená jako ostatní
function addPromoContract() {
    const near = CZ_CITIES.filter(c => CITIES[c]), dest = pickOne(near), count = 4 + Math.floor(Math.random() * 4);
    (state.availableContracts = state.availableContracts || []).unshift({ id: newRideId(), dest, count, progress: 0, reward: count * getContractBase('Jirstanov', dest), deadlineDay: state.day + getContractDays(count, 'Jirstanov', dest), isVip: false }); renderContracts();
}
// Jednou za den se o běžícím plakátu někdo zmíní
function promoDaily() { const x = getRunningPoster(); if (x && state.day % 2 === 0) pushToTicker(`<b>PLAKÁT:</b> Lidé si všimli: „${txt(x.say)}“.`, 'info'); }

// --- Jak plakát vypadá ---
function posterHtml(x, cls = '') {
    return `<span class="pm-plakat ${x.kind} ${cls}" style="--c:${PROMO_PLACES[x.where].c}">${x.kind === 'mesto' ? '' : `<img class="pozadi" src="styl/${PROMO_PLACES[x.where].bg}.webp" alt="">`}<img src="${txt(x.img)}" alt="" onerror="imgFallback(this)"><b>${txt(x.say)}</b><em>JIRSTAN</em></span>`;
}
function getPromoHtml() {
    const p = getPromo(), now = getPosterNow(), place = PROMO_PLACES[p.where], c = CAMPAIGNS[p.where], broke = state.money < c.cost, run = state.marketingCampaigns || {}, list = PROMO_SAY[now.kind], days = c.days || c.run, who = (kind, id, n, img, color) => `<button type="button" data-pv="kdo-${kind}-${txt(id)}" aria-pressed="${now.kind === kind && String(now.id) === String(id)}"><img src="${txt(img)}" alt="" class="${kind}" style="--c:${color}" onerror="imgFallback(this)"><span>${txt(n)}</span></button>`;
    const live = Object.keys(PROMO_PLACES).filter(k => run[k] > 0);
    return `<section class="pv-blok pm-vyber"><h2>Kdo na něm bude</h2><div class="pm-kdo">${state.drivers.map(d => who('ridic', d.id, d.name.split(' ')[0], getCutout(d), getFaceColor(d))).join('')}${state.vehicles.filter((v, i, a) => a.findIndex(q => q.model === v.model) === i).map(v => who('auto', v.id, v.model, getCarImage(v), '#8fd3ff')).join('')}${who('mesto', '', 'Jirstanov', 'jirstanov/krajina.webp', '#a6e3a1')}</div>
            <h2>Co na něm bude</h2><div class="pm-rady">${list.map((s, i) => `<button type="button" data-pv="say-${i}" aria-pressed="${!(canOwnSay() && p.own.trim()) && p.say % list.length === i}">${s}</button>`).join('')}</div>
            ${canOwnSay() ? `<label class="pm-vlastni">Nebo vlastní heslo<input type="text" id="pm-say" maxlength="${PROMO_LONG}" value="${txt(p.own)}" autocomplete="off"></label>` : ''}
            <h2>Kde bude</h2><div class="pm-kde">${Object.entries(PROMO_PLACES).map(([k, x]) => `<button type="button" data-pv="kde-${k}" aria-pressed="${p.where === k}" style="--c:${x.c}"><b>${x.n}</b><small>${kc(CAMPAIGNS[k].cost)}</small></button>`).join('')}</div></section>
        <section class="pv-blok pm-nahled">${posterHtml(now, 'velky')}<p>${place.gives}</p><p>Poběží ${daysText(days)}. Reputace +${c.rep}${c.daily ? ` a každý den +${cs(c.daily, 1)}` : ''}.</p><button type="button" class="btn btn-green" data-pv="hang" ${broke ? 'disabled' : ''}>${broke ? `Chybí ${kc(c.cost - state.money)}` : `Vyvěsit za ${kc(c.cost)}`}</button></section>
        ${live.length ? `<section class="pv-blok pm-bezi"><h2>Právě běží</h2>${live.map(k => `<p style="--c:${PROMO_PLACES[k].c}"><b>${PROMO_PLACES[k].n}</b> ještě ${daysText(run[k])}. ${PROMO_PLACES[k].gives}</p>`).join('')}</section>` : ''}
        ${p.album.length ? `<section class="pv-blok pm-album"><h2>Album plakátů</h2><div>${[...p.album].reverse().map(x => `<figure>${posterHtml(x)}<figcaption>${PROMO_PLACES[x.where].n}, den ${x.day}</figcaption></figure>`).join('')}</div></section>` : ''}`;
}
// Klepnutí na stránce (povest.js). Vrací, jestli se má překreslit.
function clickPromo(k) {
    const p = getPromo(), [what, a, ...rest] = k.split('-');
    if (what === 'kdo') { if (p.kind !== a) p.say = 0; p.kind = a; p.id = rest.join('-'); } else if (what === 'kde') p.where = a; else if (what === 'say') { p.say = +a; p.own = ''; } else if (k === 'hang') buyMarketing(p.where); else return false;
    saveGame(); return true;
}
document.getElementById('povest-box').addEventListener('input', e => { if (e.target.id !== 'pm-say') return; getPromo().own = e.target.value.slice(0, PROMO_LONG); const b = document.querySelector('.pm-nahled .pm-plakat b'); if (b) b.textContent = getPromoSay(); });
document.getElementById('povest-box').addEventListener('change', e => { if (e.target.id === 'pm-say') { saveGame(); renderRenown(); } });
