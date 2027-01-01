// ============================================================
// PŘÁNÍ Z JIRSTANOVA: hotové stavby občas něco potřebují odvézt nebo přivézt
// Nejvýš jedno nové přání za dva dny a dvě naráz. Čekají, dokud je hráč nevezme nebo neodmítne, a nic nestojí.
// Platí se jako běžná jízda na stejnou vzdálenost, navíc je jen malé poděkování. Stavby jsou v mestecko.js, obrázek v mestecko-obraz.js.
// state.town.orders = [jízda s townOrder = id stavby], next = od kterého dne může přijít další, done = kolik přání je splněných, thanks = { id, type } poslední poděkování
// ============================================================

const TOWN_ORDERS = 2, TOWN_ORDER_DAYS = 2, TOWN_ORDER_BIG = 0.1; // kolik přání čeká naráz, po kolika dnech přijde další, o kolik víc veze vylepšená stavba
// Poděkování: co se stane a jak to zní na kartě
const TOWN_THANKS = {
    mood: { t: 'bude mít řidič lepší náladu', go: (v, d) => { if (d) d.morale = Math.min(100, numOr(d.morale, 100) + 8); } },
    rest: { t: 'si řidič odpočine', go: (v, d) => { if (d) d.energy = Math.min(100, numOr(d.energy, 100) + 15); } },
    wash: { t: 'ti umyjí auto', go: v => { v.cleanliness = 100; } },
    name: { t: 'ti stoupne reputace', go: () => addReputation(1, 'splněné přání v Jirstanově') },
    all: { t: 'bude mít celá parta lepší náladu', go: () => state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + 2); }) }
};
// types = čím se dá jet, fx = poděkování, end = věta k němu, jobs = [kam: ven z Jirstanova nebo sem, náklad bez názvů zboží z trhu, proč]
const TOWN_JOBS = {
    pekarna: { types: ['van', 'solo'], fx: 'mood', end: 'Na cestu přibalili pytlík teplých koláčů.', jobs: [['ven', 'Rohlíky a housky', 'Peklo se celou noc a vedlejší město čeká na snídani.'], ['ven', 'Svatební dort', 'Má tři patra a nevěsta se na něj moc těší.'], ['sem', 'Pytle s mákem', 'Bez máku nebudou makovce a to by nešlo.']] },
    trznice: { types: ['van', 'solo'], fx: 'mood', end: 'V kabině přistála miska jahod.', jobs: [['ven', 'Jahody a med', 'Jahody dozrály všechny naráz a chtějí do světa.'], ['sem', 'Hrnky od hrnčíře', 'Hrnčíř má plnou dílnu a trh je už v sobotu.'], ['ven', 'Bylinky v květináčích', 'Bylinkářka slíbila mátu i sousedům.']] },
    knihovna: { types: ['van'], fx: 'mood', end: 'Půjčili vám audioknihu na dlouhé cesty.', jobs: [['ven', 'Pojízdná knihovna', 'Knížky jedou na návštěvu tam, kde žádnou knihovnu nemají.'], ['sem', 'Bedny nových knih', 'Přišly novinky a čtenáři už stojí u dveří.'], ['ven', 'Půjčené atlasy', 'Atlasy silnic se vrací do vedlejší knihovny. Nikdo je nechtěl pustit.']] },
    skola: { types: ['van'], fx: 'name', end: 'Děti nakreslily vaše auto a vyvěsily ho na chodbě.', jobs: [['ven', 'Batohy a spacáky', 'Třída jede na výlet autobusem a věci se do něj nevešly.'], ['sem', 'Lavice a tabule', 'Přibyla jedna třída a děti zatím sedí na parapetu.'], ['ven', 'Kulisy z besídky', 'S divadlem pojedou hrát i do jiného města.']] },
    kino: { types: ['van', 'solo'], fx: 'all', end: 'Celá parta dostala lístky na večerní film.', jobs: [['sem', 'Kotouče s filmy', 'Sál je vyprodaný, chybí už jen film.'], ['sem', 'Pytle popcornu', 'Popcorn došel v půlce pohádky.'], ['ven', 'Putovní plátno', 'Letní kino se půjčuje dál. Stačí mu louka a tma.']] },
    hasicarna: { types: ['van', 'solo'], fx: 'wash', end: 'Na oplátku vám umyli auto hadicí.', jobs: [['sem', 'Přilby a obleky', 'Mladí hasiči vyrostli a přilby jim jsou malé.'], ['ven', 'Hadice na soutěž', 'Jede se na závody a loni byli druzí.'], ['sem', 'Houkačka po opravě', 'Zatím houkají pusou a moc to nefunguje.']] },
    koupaliste: { types: ['van', 'solo', 'semi'], fx: 'rest', end: 'Zbyl i čas na jedno zaplavání.', jobs: [['sem', 'Lehátka a slunečníky', 'Lidí přišlo víc, než je lehátek.'], ['sem', 'Nafukovací krokodýl', 'Plavčík ho vybral sám. Je větší než vaše auto.'], ['ven', 'Plavací kruhy', 'Kruhy jedou na plavecký kurz do města.']] },
    nadrazi: { types: ['van', 'solo', 'semi'], fx: 'name', end: 'Výpravčí vám na pozdrav zvedl plácačku.', jobs: [['ven', 'Balíky z vlaku', 'Vlak přivezl balíky, které pokračují po silnici.'], ['ven', 'Zapomenuté kufry', 'Ve ztrátách a nálezech už není místo. Kufry jedou domů.'], ['sem', 'Nádražní hodiny', 'Hodiny byly na opravě a všichni zatím chodí pozdě.']] },
    park: { types: ['van', 'solo', 'semi'], fx: 'rest', end: 'Chvilka na lavičce u jezírka udělala dobře.', jobs: [['sem', 'Sazenice stromů', 'Mezi jezírkem a lavičkou je holé místo.'], ['ven', 'Kachní budky', 'Truhlář jich udělal víc, než je kachen. Jinde se hodí.'], ['sem', 'Houpací lavičky', 'Na tu jednu se teď stojí fronta.']] },
    hriste: { types: ['van', 'solo', 'semi'], fx: 'name', end: 'Děti si mohly zatroubit a budou o tom vyprávět.', jobs: [['sem', 'Písek na pískoviště', 'Poslední hrad byl tak velký, že písek došel.'], ['sem', 'Prolézačka', 'Děti si ji samy nakreslily. Má tvar kamionu.'], ['ven', 'Branky a míče', 'Turnaj se letos hraje jinde a branky jsou odsud.']] },
    kasna: { types: ['van'], fx: 'mood', end: 'Za sklem kabiny teď jezdí pohled s kašnou.', jobs: [['sem', 'Květiny do truhlíků', 'Kašna je hezká, jen kolem ní nic nekvete.'], ['sem', 'Kamenná ryba', 'Kameník ji dokončil. Bude stříkat vodu.'], ['ven', 'Pohledy s kašnou', 'Kašnu chtějí mít na pohledech i jinde.']] },
    rozhledna: { types: ['van'], fx: 'rest', end: 'Výhled z vrchu byl zadarmo a čaj taky.', jobs: [['sem', 'Dalekohled', 'Děti chtějí vidět až na konec dálnice.'], ['ven', 'Turistické známky', 'Známky s rozhlednou sbírají lidé po celém kraji.'], ['sem', 'Deky a čaj', 'Nahoře fouká a lidé tam stejně vydrží hodinu.']] }
};
// Uložená přání, i z poškozené hry. Volá je getTown.
const fixTownOrders = list => (Array.isArray(list) ? list : []).filter((o, i, all) => o && TOWN_JOBS[o.townOrder] && CITIES[o.dest] && RIDE_RATE[o.type] && o.pay > 0 && o.dist > 0 && o.id && all.findIndex(x => x && x.townOrder === o.townOrder) === i).slice(0, TOWN_ORDERS);

const getTownOrderRide = id => getRides(j => j.townOrder === id || j.townOrderLead === id)[0];
// Přání, pro která ještě nikdo nejede. Hledá je i findOffer (freight.js).
const getTownOrders = () => state.town ? getTown().orders.filter(o => !getTownOrderRide(o.townOrder)) : [];
const hasTownCar = type => state.vehicles.some(v => v.type === type && !isBranchVehicle(v));
const getTownOrderPay = o => o.pay + (o.lead ? o.lead.pay : 0);

function makeTownOrder() {
    const t = getTown(), free = t.have.filter(x => !t.orders.some(o => o.townOrder === x.id) && !(t.now && t.now.id === x.id) && TOWN_JOBS[x.id].types.some(hasTownCar) && (x.id !== 'koupaliste' || getSeason().id !== 'winter'));
    if (!free.length) return null; const x = pickOne(free.sort((a, b) => numOr(a.asked, 0) - numOr(b.asked, 0)).slice(0, 3)), b = TOWN_JOBS[x.id]; // dřív přijde na řadu ten, kdo dlouho nic nechtěl
    const own = b.types.filter(hasTownCar), type = x.up ? own[own.length - 1] : pickOne(own), k = numOr(x.jobs, 0), [way, cargo] = b.jobs[k % b.jobs.length], city = getTownSource(), dist = getRouteKm(HOME_TOWN, city), why = [], dest = way === 'ven' ? city : HOME_TOWN;
    let pay = getRidePay(type, dist); if (x.up) { pay *= 1 + TOWN_ORDER_BIG; why.push(['big', TOWN_ORDER_BIG]); }
    const goods = getCommonCargo(), o = { id: newRideId(), townOrder: x.id, say: k % b.jobs.length, type, dest, dist, cargo, reqLic: null, slow: 1.5, why, pay: priceRide(pay, type, dist, cargo, dest, why) };
    if (way === 'sem') { o.from = city; o.lead = { townOrderLead: x.id, type, dest: city, dist, cargo: pickOne(goods), reqLic: null, pay: Math.floor(getRidePay(type, dist) + getFuelExtra(type, dist)) }; }
    x.asked = state.day; x.jobs = k + 1; return o;
}
// Každé ráno (townDaily): přání pro auto, které firma už nemá, zmizí a občas přijde nové
function townOrdersDaily() {
    const t = getTown(); t.orders = t.orders.filter(o => hasTownCar(o.type) || getTownOrderRide(o.townOrder));
    if (t.orders.length < TOWN_ORDERS && state.day >= t.next) { const o = makeTownOrder(); if (o) { t.orders.push(o); t.next = state.day + TOWN_ORDER_DAYS; } }
    renderTownOrders();
}
function refuseTownOrder(id) { const t = getTown(); t.orders = t.orders.filter(o => String(o.id) !== String(id) || getTownOrderRide(o.townOrder)); t.next = Math.max(t.next, state.day + 1); saveGame(); renderTownOrders(); }
// Auto dojelo (engine.js). Opožděné přání je taky splněné, jen bez poděkování.
function townOrderDelivered(v, job, late) {
    const t = getTown(), b = TOWN_JOBS[job.townOrder], n = getTownBuild(job.townOrder); if (!b || !t.orders.some(o => o.townOrder === job.townOrder)) return;
    t.orders = t.orders.filter(o => o.townOrder !== job.townOrder); t.done++; addGoodDeed();
    if (late) notify('JIRSTANOV', `${n.n}: dorazilo to o něco později, ale jsou rádi.`, 'info');
    else { TOWN_THANKS[b.fx].go(v, state.drivers.find(d => String(d.id) === String(v.driverId))); t.thanks = { id: n.id, type: v.type }; notify('JIRSTANOV', `${n.n} děkuje. ${b.end}`, 'success'); }
    renderTownOrders();
}

// --- Karty na stránce Jirstanov a nahoře na burze ---
function getTownOrderCards() {
    return getTown().orders.map(o => {
        const b = getTownBuild(o.townOrder), job = TOWN_JOBS[b.id], r = getTownOrderRide(b.id);
        return `<article class="mz-karta" style="--c:${b.c}"><header><h3>${b.n}</h3><strong>+${kc(getTownOrderPay(o))}</strong></header><p>${job.jobs[numOr(o.say, 0)][2]}</p><p class="mz-co"><b>${o.cargo}</b><span>${o.from ? `${o.from} → ${HOME_TOWN}` : `${HOME_TOWN} → ${o.dest}`}, ${cs(o.dist)} km</span></p>
            ${r ? `<p class="mz-jede">Veze to ${txt(r.v.model)}.</p>` : `<p>Jako dík ${TOWN_THANKS[job.fx].t}.</p><div class="mz-do"><button type="button" class="btn btn-green" data-mz="take" data-id="${o.id}">Poslat auto</button><button type="button" class="btn btn-dark" data-mz="no" data-id="${o.id}">Teď ne</button></div>`}</article>`;
    }).join('');
}
const getTownOrdersHtml = () => { const html = getTownOrderCards(); return html ? `<section class="mz"><h2>Přání z Jirstanova</h2><div>${html}</div></section>` : ''; };
// Nahoře na burze: jen přání, která sedí k vybranému druhu auta
const getTownOffersHtml = filter => state.town && getTownOrders().some(o => ['all', 'mine', o.type].includes(filter)) ? getTownOrdersHtml() : '';
function seenTownOrders() { if (state.town) getTown().orders.forEach(o => { o.seen = 1; }); }
function renderTownOrders() { renderTown(); if (getActiveTab() === 'auction') renderAuction(); }
// Domů: jedna zmínka, dokud se hráč nepodívá
function getTownOrderNews() { const o = getTownOrders().find(x => !x.seen); return o ? { t: o.from ? `${getTownBuild(o.townOrder).n} na něco čeká` : `${getTownBuild(o.townOrder).n} chce něco poslat`, s: `${o.cargo}, ${o.from || o.dest}`, tab: 'town' } : null; }
['town-box', 'auction-list'].forEach(id => document.getElementById(id).addEventListener('click', e => {
    const b = e.target.closest('[data-mz]'); if (b) b.dataset.mz === 'take' ? takeJobModal(b.dataset.id) : refuseTownOrder(b.dataset.id);
}));
