// ============================================================
// DRAŽBA ZABAVENÝCH TAHAČŮ
// Každé ráno přijede jeden tahač. Dražba začne, až hráč přijde, a mezi příhozy počká, jak dlouho bude chtít.
// Soupeři mají každý svůj strop a kdo na něj narazí, skončí. Čísla jsou v balance.js, vzhled v bazaar.css, stav v state.liveAuction.
// ============================================================

const LUXURY_AUCTION_VEHICLES = [
    { model: "Scania 770S V8 Black Edition", price: 3200000, startBid: 450000, spd: 1.65, img: 'semi_scania.jpg', desc: 'Vlajkový tahač po zkrachovalém dopravci. Motor V8, 770 koní, plná výbava.', seller: 'Exekutorský úřad Praha' },
    { model: "Volvo FH16 750 Globetrotter XXL", price: 3400000, startBid: 480000, spd: 1.70, img: 'semi_volvo.jpg', desc: 'Dálkový tahač s prodlouženou kabinou XXL a 750 koňmi.', seller: 'Insolvenční správce Brno' },
    { model: "Mercedes Actros Edition 2 630HP", price: 3100000, startBid: 420000, spd: 1.60, img: 'semi_mb.jpg', desc: 'Limitovaná edice s kamerami místo zrcátek a prémiovou kabinou.', seller: 'Exekuce Ostrava' },
    { model: "MAN TGX 640 Individual Lion", price: 2950000, startBid: 390000, spd: 1.55, img: 'semi_man.jpg', desc: 'Prémiová edice Individual Lion s nízkým nájezdem.', seller: 'Dražební komora Plzeň' },
    { model: "DAF XG+ 530 Exclusive", price: 2800000, startBid: 360000, spd: 1.50, img: 'semi_daf.jpg', desc: 'Největší kabina na evropském trhu, kožená sedadla a radar.', seller: 'Exekuční sklad Zdiby' }
];
const AUCTION_LOCALS = ['Karel (Doprava Plzeň)', 'Autodoprava Rychlý', 'VIP Sběratel Trans']; // malí zájemci, draží i když už všechny velké soupeře vlastníš
const AUCTION_CALLS = ['Poprvé', 'Podruhé', 'Prodáno'];

// phase: ready = dražba ještě nezačala, mine = čeká na hráče, rivals = soupeři přemýšlejí, done = konec
function isAuctionOk(a) { return !!(a && ['ready', 'mine', 'rivals', 'done'].includes(a.phase) && a.vehicle && LUXURY_AUCTION_VEHICLES.some(v => v.model === a.vehicle.model) && a.currentBid > 0 && Array.isArray(a.rivals) && Array.isArray(a.bidHistory)); }
function initLiveAuction() {
    if (!isAuctionOk(state.liveAuction)) startNewLiveAuction(true); // hra uložená dřív měla dražbu s odpočtem
    if (!window.liveAuctionTimer) window.liveAuctionTimer = setInterval(liveAuctionTick, 1000);
}

function startNewLiveAuction(force = false) {
    const old = state.liveAuction, before = old && old.vehicle ? old.vehicle.model : ''; if (!force && isAuctionOk(old) && ['mine', 'rivals'].includes(old.phase)) return;
    const v = pickOne(LUXURY_AUCTION_VEHICLES.filter(x => x.model !== before)), mix = list => [...list].sort(() => Math.random() - 0.5), big = mix(getActiveRivals()).slice(0, 2).map(id => niceName(getRivalDb(id).n));
    const names = [...big, ...mix(AUCTION_LOCALS)].slice(0, 3), [low, high] = AUCTION_LIMIT;
    state.liveAuction = { day: state.day, phase: 'ready', vehicle: { ...v }, currentBid: v.startBid, highestBidder: null, isPlayerWinning: false, count: 0, bidHistory: [], result: null,
        rivals: names.map(n => ({ n, max: Math.round(v.price * (low + Math.random() * (high - low)) / AUCTION_STEP) * AUCTION_STEP })) };
    renderLiveAuction();
}

// Ráno se vymění auto, o které nikdo nedraží. Rozdělaná dražba počká do dalšího dne.
function auctionDaily() {
    const a = state.liveAuction; if (isAuctionOk(a) && ['mine', 'rivals'].includes(a.phase) && state.day - a.day < 2) return;
    startNewLiveAuction(true);
    if (isAuctionWorth()) pushToTicker(`<b>AUKCE:</b> Dnes se draží ${state.liveAuction.vehicle.model}. Začne, až přijdeš.`, 'info');
}

// Proč teď přihodit nejde (prázdný text = jde)
function getBidBlock(amount) {
    const a = state.liveAuction; if (!isAuctionOk(a) || a.phase === 'done') return 'Tahle dražba už skončila.';
    const lock = getLock('vozy', 'semi'); if (lock) return getLockText(lock) + '.';
    if (a.isPlayerWinning) return 'Vedeš, teď je řada na ostatních.';
    if (getHomeFleetCount() >= (state.garageCapacity || 5)) return 'Garáž je plná. Nejdřív přikup stání.';
    const need = a.currentBid + amount; return state.money < need ? `Na příhoz ${kc(need)} zatím nemáš dost peněz.` : '';
}
// Má smysl na dražbu zvát? Jen když na ni hráč má: tahač nikdy neskončí pod nejnižším stropem soupeřů. Auto, na které se už přišel podívat, taky nepřipomínat.
function isAuctionWorth() { const a = state.liveAuction; return isAuctionOk(a) && (a.phase === 'mine' || a.phase === 'ready' && !a.seen) && !getBidBlock(AUCTION_STEP) && state.money >= a.vehicle.price * AUCTION_LIMIT[0] + AUCTION_STEP; }
function putBid(who, bid, mine) {
    const a = state.liveAuction; a.currentBid = bid; a.highestBidder = who; a.isPlayerWinning = mine; a.count = 0; a.phase = mine ? 'rivals' : 'mine';
    a.bidHistory.unshift({ bidder: who, amount: bid, isPlayer: mine }); if (a.bidHistory.length > 8) a.bidHistory.pop();
}
function bidAuction(amount) {
    const why = getBidBlock(amount); if (why) return void notify('AUKCE', why, 'info');
    putBid('Ty', state.liveAuction.currentBid + amount, true); renderLiveAuction();
    if (window.liveAuctionTimer) { clearInterval(window.liveAuctionTimer); window.liveAuctionTimer = setInterval(liveAuctionTick, 1000); } // soupeř si vždycky chvilku rozmyslí odpověď
}

// Jednou za vteřinu, ale jen když jsou na řadě soupeři: někdo přihodí, nebo licitátor počítá poprvé, podruhé, prodáno
const canRivalBid = r => r.max >= state.liveAuction.currentBid + AUCTION_STEP;
function liveAuctionTick() {
    const a = state.liveAuction; if (!a || a.phase !== 'rivals') return;
    const left = a.rivals.filter(canRivalBid);
    if (left.length) { const r = pickOne(left), steps = Math.min(Math.floor((r.max - a.currentBid) / AUCTION_STEP), 1 + Math.floor(Math.random() * 2)); putBid(r.n, a.currentBid + steps * AUCTION_STEP, false); }
    else if (++a.count >= AUCTION_CALLS.length) return finishAuction();
    renderLiveAuction();
}

function leaveAuction() {
    const a = state.liveAuction; if (!isAuctionOk(a) || a.phase !== 'mine') return;
    a.phase = 'done'; a.result = 'lost'; pushToTicker(`<b>AUKCE:</b> ${a.vehicle.model} vydražil ${txt(a.highestBidder)} za ${kc(a.currentBid)}.`, 'info');
    renderLiveAuction(); saveGame();
}
function finishAuction() {
    const a = state.liveAuction, v = a.vehicle; a.phase = 'done'; a.isPlayerWinning = false;
    const full = getHomeFleetCount() >= (state.garageCapacity || 5); if (full || state.money < a.currentBid) { a.result = full ? 'full' : 'nomoney'; renderLiveAuction(); return void saveGame(); }
    addMoney(-a.currentBid, 'asset'); a.result = 'won';
    state.vehicles.push({ id: Date.now(), type: 'semi', model: v.model, driverId: null, loc: 'Jirstanov', job: null, queue: [], progress: 0, cond: 98, fuel: 100, spd: v.spd, upgrades: ['gps', 'bed', 'ac'], trailer: null, cleanliness: 100, wear: 5, partQuality: 'premium', buyPrice: a.currentBid });
    pushToTicker(`<b>AUKCE:</b> ${v.model} je tvůj za ${kc(a.currentBid)}.`, 'gold'); notify('VYDRAŽENO', `${v.model} už stojí v tvojí garáži.`, 'success'); playCashSound();
    renderAll(); saveGame();
}

const fmtMil = n => n.toFixed(1).replace('.', ',');
let auctionKey = ''; // tlačítko, na kterém stála klávesnice: po odpovědi soupeřů se na něj výběr vrátí
function renderLiveAuction() {
    const el = document.getElementById('live-auction-container'); if (!el) return;
    if (!isAuctionOk(state.liveAuction)) return startNewLiveAuction(true);
    const a = state.liveAuction, v = a.vehicle, done = a.phase === 'done', wait = a.phase === 'rivals', small = getBidBlock(AUCTION_STEP), big = getBidBlock(AUCTION_STEP * 3), share = Math.round(a.currentBid / v.price * 100);
    if (el.offsetParent) a.seen = true;
    const [low, high] = AUCTION_LIMIT.map(x => Math.round(v.price * x / 1e5) / 10), usual = done || wait ? '' : `<p class="bz-why">Obvykle se vydraží za ${fmtMil(low)} až ${fmtMil(high)} mil. Kč.${state.money < v.price * AUCTION_LIMIT[0] ? ' Na to teď nemáš, soupeři by tě přehodili.' : ''}</p>`;
    const say = { ready: `Vyvolávací cena. Dražba začne tvým prvním příhozem.`, mine: `Vede ${txt(a.highestBidder)}. Dražba na tebe počká.`, rivals: a.count ? 'Vedeš ty. Nikdo další už nepřihazuje.' : 'Vedeš ty. Ostatní přemýšlejí.',
        done: a.result === 'won' ? 'Auto je tvoje a stojí v garáži. Ještě mu připoj návěs a posaď do něj řidiče.' : a.result === 'full' ? 'V garáži nebylo místo, auto si odvezli zpátky.' : a.result === 'nomoney' ? 'Na zaplacení už nebylo dost peněz, auto si odvezli zpátky.' : `Vydražil ${txt(a.highestBidder)}.` }[a.phase];
    const keys = done ? `<div class="bz-keys"><button type="button" class="btn btn-gold" data-k="next" onclick="startNewLiveAuction(true)">Další auto</button>${a.result === 'won' ? '<button type="button" class="btn btn-dark" data-k="show" onclick="openTab(\'fleet\')">Ukázat ve vozech</button>' : ''}</div>`
        : `<div class="bz-keys"><button type="button" class="btn btn-gold" data-k="small" onclick="bidAuction(${AUCTION_STEP})" ${small ? 'disabled' : ''}>Přihodit 50 tisíc</button><button type="button" class="btn btn-dark" data-k="big" onclick="bidAuction(${AUCTION_STEP * 3})" ${big ? 'disabled' : ''}>Přihodit 150 tisíc</button></div>
           ${!wait && (small || big) ? `<p class="bz-why">${small || big}</p>` : ''}${usual}
           <div class="bz-keys low">${a.phase === 'mine' ? '<button type="button" class="btn btn-dark" data-k="leave" onclick="leaveAuction()">Nechat ho soupeři</button>' : a.phase === 'ready' ? '<button type="button" class="btn btn-dark" data-k="other" onclick="startNewLiveAuction(true)">Ukázat jiné auto</button>' : ''}</div>`;
    const html = `<div class="bz-lot">
        <div><img src="${txt(v.img)}" alt="${txt(v.model)}"><h3>${txt(v.model)}</h3><p>${txt(v.desc)}</p>
            <dl><div><dt>Nový stojí</dt><dd>${kc(v.price)}</dd></div><div><dt>Rychlost</dt><dd>${v.spd.toFixed(2).replace('.', ',')}×</dd></div><div><dt>Stav</dt><dd>98 %</dd></div><div><dt>Prodává</dt><dd>${txt(v.seller)}</dd></div></dl></div>
        <div><small>${done ? 'Konečná cena' : 'Nejvyšší nabídka'}</small><strong class="bz-bid${wait || a.result === 'won' ? ' mine' : ''}">${kc(a.currentBid)}</strong><p>${share} % ceny nového. <span aria-live="polite">${say}</span></p>
            <ol class="bz-calls" ${wait || a.result === 'won' ? '' : 'hidden'}>${AUCTION_CALLS.map((c, i) => `<li class="${a.result === 'won' || a.count > i ? 'on' : ''}">${c}</li>`).join('')}</ol>
            ${keys}
            <h4>Kdo draží</h4><ul class="bz-who">${a.rivals.map(r => { const leads = a.highestBidder === r.n && !a.isPlayerWinning && a.phase !== 'ready'; return `<li class="${leads ? 'lead' : canRivalBid(r) ? '' : 'out'}"><span>${txt(r.n)}</span><span>${leads ? 'vede' : canRivalBid(r) ? 'má zájem' : 'dál nejde'}</span></li>`; }).join('')}</ul>
            ${a.bidHistory.length ? `<h4>Příhozy</h4><ul class="bz-log">${a.bidHistory.slice(0, 5).map(b => `<li class="${b.isPlayer ? 'mine' : ''}"><span>${txt(b.bidder)}</span><span>${kc(b.amount)}</span></li>`).join('')}</ul>` : ''}</div></div>`;
    if (el.dataset.html === html) return;
    const inside = el.contains(document.activeElement), key = inside && document.activeElement.dataset.k || auctionKey; el.dataset.html = html; el.innerHTML = html;
    if (key && (inside || document.activeElement === document.body)) { const b = el.querySelector(`[data-k="${key}"]:not(:disabled)`) || (wait ? null : el.querySelector('[data-k]:not(:disabled)')); auctionKey = b ? '' : key; if (b) b.focus({ preventScroll: true }); }
}
