// ============================================================
// ZÁZEMÍ: vybavení přízemí pro řidiče, vybavení vedení firmy a vitrína s věcmi, které si firma vysloužila. Třetí záložka na stránce Věž a budovy.
// Většina věcí je jen pro radost. Účinek mají dvě: kuchyňka (nálada přes noc) a sprchy (odpočinek přes noc). Co se koupí, zůstane napořád.
// state.rooms = { ok: 1, have: { kuchyn: 2 } (kolik stupňů stojí), got: { dodavka: den } (co je ve vitríně), seen: kolik věcí z vitríny už hráč viděl }
// Kdy se odemknou patra věže, je v kapitoly.js (getFloorLock). Předměty ve 3D dodá grafika, zadání G16.
// ============================================================
Object.assign(HALL_ICONS, {
    sprcha: '<path d="M5 21V7a3.500 3.500 0 0 1 7 0M8.500 10a3.500 3.500 0 0 1 7 0zM9 14v2M12 14v4M15 14v2"/>', gauc: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 17v2M18 17v2"/>',
    mic: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8l3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 3.500V8M20 10l-4.200.8M17 19l-2.700-3.800M7 19l2.700-3.800M4 10l4.200.8"/>', tlapka: '<path d="M8 17c0-2.500 2-4.500 4-4.500s4 2 4 4.500-2 2.500-4 2.500-4 0-4-2.500z"/><circle cx="6" cy="11.500" r="1.500"/><circle cx="9.500" cy="7" r="1.600"/><circle cx="14.500" cy="7" r="1.600"/><circle cx="18" cy="11.500" r="1.500"/>',
    nasten: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M7 9h4v4H7zM14 9h3M14 12h3M7 16h10"/>', nota: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
    stul: '<path d="M3 9h18M5 9v10M19 9v10M13 9v6h6"/>', zasedani: '<path d="M4 5h16v10H4zM12 15v3M8 20l4-2 4 2"/>', globus: '<circle cx="12" cy="10.500" r="6.500"/><path d="M5.500 10.500h13M12 4c3 3.500 3 9.500 0 13M12 4c-3 3.500-3 9.500 0 13M8 21h8M12 17v4"/>', fikus: '<path d="M8 15h8l-1 6H9zM12 15V7M12 11c-4 0-5.500-2.500-5.500-5.500 3 0 5.500 1.500 5.500 5.500zM12 9c0-3.500 2-5.500 5.500-5.500C17.500 7 15.500 9 12 9z"/>'
});
const ROOM_KITCHEN_MOOD = 1, ROOM_SHOWER_ENERGY = 2, ROOM_JOY = 2, ROOM_FAN_JOY = 8; // za noc a stupeň; jednou při koupi všem a tomu, čí je to oblíbená věc
const roomPeople = n => [() => state.drivers.length >= n, `Počká, až bude ve firmě aspoň ${n} ${plural(n, 'řidič', 'řidiči', 'řidičů')}.`], roomOffice = n => [() => hqLevel('office') >= n, `Počká, až bude kancelář na úrovni ${n}.`];
// Stupeň: název, cena, co o něm řidič řekne, [podmínka, proč ještě počká]. part: lide = přízemí, vedeni = první patro
const ROOM_THINGS = [
    { id: 'kuchyn', part: 'lide', n: 'Kuchyňka', icon: 'hrnek', c: '#ff9a3c', fan: 'dobré jídlo', steps: [['Rychlovarná konvice', 5000, 'Ta konvice hučí jako tahač do kopce. Ale čaj je výborný.'], ['Linka se sporákem', 35000, 'Dneska jsem smažil vajíčka. Přišli úplně všichni.', roomPeople(3)], ['Jídelna s velkým stolem', 120000, 'U velkého stolu se konečně najíme spolu.', roomPeople(6)]], fx: k => `nálada každou noc +${k * ROOM_KITCHEN_MOOD} %` },
    { id: 'sprchy', part: 'lide', n: 'Sprchy a šatna', icon: 'sprcha', c: '#35b6f0', fan: 'teplá sprcha', steps: [['Teplá sprcha', 20000, 'Po cestě rovnou pod sprchu. Nic lepšího není.'], ['Šatna se skříňkami', 60000, 'Mám vlastní skříňku. Zevnitř je nálepka s tahačem.', roomPeople(4)], ['Sauna', 150000, 'Sauna po noční jízdě? Jsem jako znovuzrozený člověk.', roomPeople(8)]], fx: k => `odpočinek každou noc +${k * ROOM_SHOWER_ENERGY} %` },
    { id: 'gauc', part: 'lide', n: 'Odpočívárna', icon: 'gauc', c: '#a57bff', fan: 'měkký gauč', steps: [['Gauč po tetě', 8000, 'Ten gauč trochu vrže, ale usne se na něm hned.'], ['Křesla a televize', 40000, 'Včera jsme koukali na závody tahačů. Řvali jsme jak na stadionu.', roomPeople(3)], ['Tichý pokoj s postelemi', 110000, 'V tichém pokoji je slyšet jenom ticho. Nádhera.', roomPeople(6)]] },
    { id: 'hry', part: 'lide', n: 'Herna', icon: 'mic', c: '#2fc98b', fan: 'stolní fotbálek', steps: [['Stolní fotbálek', 12000, 'Ve fotbálku vedu na góly. Jen to nikdo nezapisuje.'], ['Kulečník', 45000, 'Dal jsem dneska osmičku přes dva rohy. Nikdo se nedíval.', roomPeople(4)], ['Závodní automat', 90000, 'Na automatu jedu rychle. Na silnici radši v klidu.', roomPeople(6)]] },
    { id: 'kocour', part: 'lide', n: 'Kocourův koutek', icon: 'tlapka', c: '#ff7fa8', fan: 'kocour', steps: [['Pelíšek', 5000, 'Kocour má nový pelíšek. Spí samozřejmě vedle něj.'], ['Škrabadlo', 9000, 'Kocour má škrabadlo a sedačky v autech mají konečně klid.'], ['Kocouří domeček', 25000, 'Ten kocour bydlí líp než já.']] },
    { id: 'nastenka', part: 'lide', n: 'Stěna vzpomínek', icon: 'nasten', c: '#ffc21a', fan: 'fotky z cest', steps: [['Korková nástěnka', 6000, 'Na nástěnce visí jídelníček a moje fotka z Brna.'], ['Rám na pohledy', 18000, 'Koukám na ty pohledy pokaždé, když si beru klíče.', [() => state.drivers.some(isDreamDone), 'Počká, až si někdo z řidičů splní sen.']], ['Mapa cest s vlaječkami', 30000, 'Na mapě cest už skoro nemáme kam píchnout vlaječku.', [() => Object.keys({ ...visited('van'), ...visited('solo'), ...visited('semi') }).length >= 10, 'Počká, až auta navštíví 10 měst.']]] },
    { id: 'hudba', part: 'lide', n: 'Hudební koutek', icon: 'nota', c: '#22c3bd', fan: 'hudba', steps: [['Rádio na polici', 6000, 'V přízemí hraje rádio. Vrátný si prozpěvuje.'], ['Gramofon s deskami', 22000, 'Na gramofonu dneska točíme něco pomalého.'], ['Malé pódium', 85000, 'V pátek hrajeme na pódiu. Zatím umíme dvě písničky.', roomPeople(8)]] },
    { id: 'stul', part: 'vedeni', n: 'Stůl majitele', icon: 'stul', c: '#e08a4a', steps: [['Pořádný psací stůl', 15000, 'Šéf má nový stůl. Už tam nejsou ty krabice od banánů.'], ['Velký stůl do rohu', 50000, 'Na šéfův stůl se teď vejdou všechny mapy naráz.', roomOffice(1)], ['Stůl z ořechu', 150000, 'Ten ořechový stůl voní až na chodbu.', roomOffice(3)]] },
    { id: 'zasedani', part: 'vedeni', n: 'Zasedačka', icon: 'zasedani', c: '#5b8cff', steps: [['Tabule a židle', 20000, 'Na tabuli v zasedačce někdo nakreslil kocoura.'], ['Dlouhý stůl s plátnem', 70000, 'V zasedačce je plátno. Jirka na něm ukazoval fotky z dovolené.', roomOffice(2)], ['Zasedačka s výhledem na dvůr', 150000, 'Ze zasedačky je vidět celý dvůr. Zamávej, až pojedu.', roomOffice(4)]] },
    { id: 'mapa', part: 'vedeni', n: 'Mapy', icon: 'globus', c: '#35c98a', steps: [['Mapa republiky', 8000, 'Na mapě v kanceláři je moje trasa nakreslená modře.'], ['Mapa Evropy přes celou stěnu', 40000, 'Ta mapa Evropy je větší než moje kuchyň.', [() => carsOf('semi') > 0, 'Počká na první tahač.']], ['Glóbus na podstavci', 90000, 'Glóbus v kanceláři se točí potichu. Zkoušel jsem to.', [() => state.ships.length + state.planes.length > 0, 'Počká na první loď nebo letadlo.']]] },
    { id: 'zelen', part: 'vedeni', n: 'Zeleň', icon: 'fikus', c: '#7ccf3a', steps: [['Fíkus', 5000, 'Simona mluví na fíkus. Prý mu to svědčí.'], ['Zelená stěna', 45000, 'V kanceláři roste zelená stěna. Voní to tam jak v lese.', roomOffice(1)], ['Akvárium', 120000, 'V akváriu je ryba, která vypadá jako náš vrátný.', roomOffice(3)]] },
    { id: 'kava', part: 'vedeni', n: 'Káva pro návštěvy', icon: 'hrnek', c: '#c98a5a', steps: [['Kávovar', 18000, 'Nahoře mají kávovar. Chodím tam s otázkami, které nemám.'], ['Kavárnička s barem', 65000, 'U baru v patře prý dělají kakao se šlehačkou.', roomOffice(2)], ['Pražírna na vlastní kávu', 110000, 'Naše káva z pražírny voní až na parkoviště.', roomOffice(4)]] }
];
const roomTown = n => () => getTown().have.length >= n, roomService = n => () => numOr(state.service && state.service.done, 0) >= n, roomDreams = n => () => state.drivers.filter(isDreamDone).length >= n, roomRides = n => () => getDeliveries() >= n;
// Vitrína: nedá se koupit nic. Jednou získané zůstane, i když se auto prodá nebo pověst klesne.
const ROOM_PRIZES = [
    { id: 'dodavka', n: 'Fotka první dodávky', how: 'za první doručenou zakázku', icon: 'auto', c: '#ff9a3c', ok: roomRides(1) }, { id: 'sto', n: 'Stý dodací list v rámečku', how: 'za sto zakázek', icon: 'krabice', c: '#ffc21a', ok: roomRides(100) }, { id: 'tisic', n: 'Zlatý volant', how: 'za tisíc zakázek', icon: 'auto', c: '#ff7a5c', ok: roomRides(1000) },
    { id: 'solo', n: 'Model prvního sólo vozu', how: 'za první sólo vůz', icon: 'auto', c: '#35b6f0', ok: () => carsOf('solo') > 0 }, { id: 'tahac', n: 'Model prvního tahače', how: 'za první tahač', icon: 'auto', c: '#5b8cff', ok: () => carsOf('semi') > 0 }, { id: 'lod', n: 'Loď v láhvi', how: 'za první loď', icon: 'lod', c: '#22c3bd', ok: () => state.ships.length > 0 }, { id: 'letadlo', n: 'Vrtule na zdi', how: 'za první letadlo', icon: 'letadlo', c: '#a57bff', ok: () => state.planes.length > 0 },
    { id: 'klic', n: 'Klíč z první opravy', how: 'za prvních 10 aut opravených v servisu', icon: 'klic', c: '#ff7a5c', ok: roomService(10) }, { id: 'pist', n: 'Vyleštěný píst', how: 'za 50 aut opravených v servisu', icon: 'klic', c: '#ffc21a', ok: roomService(50) },
    { id: 'kamen', n: 'Základní kámen z Jirstanova', how: 'za první stavbu v Jirstanově', icon: 'stavba', c: '#7ccf3a', ok: roomTown(1) }, { id: 'obraz', n: 'Obraz Jirstanova od dětí ze školy', how: 'za šest staveb v Jirstanově', icon: 'nasten', c: '#2fc98b', ok: roomTown(6) }, { id: 'klice', n: 'Klíče od města', how: 'za všech dvanáct staveb v Jirstanově', icon: 'stavba', c: '#ffc21a', ok: roomTown(12) },
    { id: 'plaketa', n: 'Plaketa Zavedená firma', how: 'za stupeň pověsti Zavedená firma', icon: 'hvezda', c: '#ffc21a', ok: () => getRenownTop() >= 2 }, { id: 'pojem', n: 'Skleněná hvězda Pojem', how: 'za nejvyšší stupeň pověsti', icon: 'hvezda', c: '#a57bff', ok: () => getRenownTop() >= 4 },
    { id: 'konvoj', n: 'Vlajka z prvního konvoje', how: 'za první dojetý konvoj', icon: 'auto', c: '#ff7fa8', ok: () => !!(state.convoy && Array.isArray(state.convoy.done) && state.convoy.done.length) }, { id: 'sen', n: 'Děkovný dopis od řidiče', how: 'za první splněný sen', icon: 'nasten', c: '#ff7fa8', ok: roomDreams(1) }, { id: 'sny', n: 'Kronika splněných snů', how: 'za pět splněných snů', icon: 'nasten', c: '#35b6f0', ok: roomDreams(5) },
    { id: 'vynalez', n: 'První vynález pod sklem', how: 'za první dokončený výzkum', icon: 'cip', c: '#a57bff', ok: () => state.tech.length > 0 }
];

const getRoomIcon = (x, size = '') => `<i class="ikona ${size}" style="--c:${x.c}">${HALL_ICONS[x.icon] ? hallIcon(x.icon) : homeIcon(x.icon)}</i>`;
function getRooms() {
    let r = state.rooms; if (r && r.ok === 1 && r.have && r.got) return r; const old = r && typeof r === 'object' ? r : {}, have = {}, got = {};
    ROOM_THINGS.forEach(x => { const k = Math.min(x.steps.length, Math.max(0, Math.floor(numOr(old.have && old.have[x.id], 0)))); if (k) have[x.id] = k; }); ROOM_PRIZES.forEach(p => { if (p.ok()) got[p.id] = state.day; }); // starší hra dostane vysloužené věci potichu
    return state.rooms = { ok: 1, have, got, seen: Object.keys(got).length };
}
const roomStep = id => Math.min(ROOM_THINGS.find(x => x.id === id).steps.length, Math.max(0, numOr(getRooms().have[id], 0)));
// Co do vitríny přibylo od posledně
function checkRoomPrizes() { const r = getRooms(); ROOM_PRIZES.forEach(p => { if (r.got[p.id] === undefined && p.ok()) r.got[p.id] = state.day; }); }
function getRoomNews() { const r = getRooms(), ids = Object.keys(r.got), n = ids.length - r.seen; if (n <= 0) return null; const p = ROOM_PRIZES.find(x => x.id === ids[ids.length - 1]); return p ? { t: n === 1 ? 'Nová věc ve vitríně' : `Ve vitríně ${plural(n, 'je', 'jsou', 'je')} ${n} nové věci`.replace(/(\d+) nové věci/, (m, a) => a > 4 ? `${a} nových věcí` : m), s: p.n, tab: 'tower', rooms: true } : null; }

// Oblíbená věc řidiče je pořád stejná a nikam se neukládá
const getRoomFav = d => { const all = ROOM_THINGS.filter(x => x.part === 'lide'); return all[baseHash(`zazemi${d.id}${d.name}`) % all.length]; };
const getRoomFans = id => state.drivers.filter(d => getRoomFav(d).id === id);
function getRoomSay(d) { // jedna věta do řeči řidiče (drivers.js), každý den o něčem jiném
    const own = ROOM_THINGS.filter(x => roomStep(x.id)), fav = getRoomFav(d); if (!roomStep(fav.id) && baseHash(d.id + 'prani' + state.day) % 2) return `Víš, co by tu dole bodlo? ${fav.steps[0][0]}.`;
    if (!own.length) return ''; const x = own[baseHash(d.id + 'vec' + state.day) % own.length]; return x.steps[roomStep(x.id) - 1][2];
}
function getRoomLock(x) { const s = x.steps[roomStep(x.id)]; return s && s[3] && !s[3][0]() ? s[3][1] : ''; }
function buyRoomStep(id) {
    const x = ROOM_THINGS.find(t => t.id === id), k = x ? roomStep(id) : 0, s = x && x.steps[k]; if (!s || getRoomLock(x) || state.money < s[1]) return false;
    addMoney(-s[1], 'asset'); getRooms().have[id] = k + 1; const fans = x.part === 'lide' ? getRoomFans(id) : [];
    if (x.part === 'lide') state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + (fans.includes(d) ? ROOM_FAN_JOY : ROOM_JOY)); });
    notify('ZÁZEMÍ', `${s[0]}: hotovo.${fans.length ? ` Největší radost má ${fans[0].name.split(' ')[0]}.` : ''}`, 'success'); renderRooms(); updateUI(); saveGame(); return true;
}
function roomsDaily() { // volá se z daily()
    const mood = roomStep('kuchyn') * ROOM_KITCHEN_MOOD, rest = roomStep('sprchy') * ROOM_SHOWER_ENERGY; checkRoomPrizes();
    if (mood || rest) state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + mood); d.energy = Math.min(100, numOr(d.energy, 100) + rest); });
}

// --- Stránka ---
function openRooms() { openTab('tower'); showTowerTab('zazemi'); const c = document.querySelector('.ve-tabs'); if (c) c.scrollIntoView({ block: 'start' }); }
function getRoomCard(x) {
    const k = roomStep(x.id), s = x.steps[k], now = x.steps[k - 1], lock = getRoomLock(x), fans = x.part === 'lide' ? getRoomFans(x.id) : [], poor = s && !lock && state.money < s[1];
    return `<article class="zz-vec" style="--c:${x.c}">${getRoomIcon(x, 'velka')}<h3>${x.n}</h3><ol>${x.steps.map((q, i) => `<li class="${i < k ? 'je' : ''}">${q[0]}</li>`).join('')}</ol>
        ${x.fx && (k || s) ? `<p>${k ? `Přidává: ${x.fx(k)}.` : `Přidá: ${x.fx(1)}.`}</p>` : ''}${fans.length ? `<div class="zz-lide">${fans.slice(0, 5).map(d => `<img src="${txt(getCutout(d))}" alt="" style="--c:${getFaceColor(d)}" onerror="imgFallback(this)">`).join('')}<small>${now ? 'Má tu radost' : 'Přál by si to'} ${fans.slice(0, 2).map(d => txt(d.name.split(' ')[0])).join(' a ')}${fans.length > 2 ? ' a další' : ''}</small></div>` : ''}
        ${!s ? '<p class="zz-hotovo">Všechno je hotové.</p>' : lock ? `<p class="zz-pocka">${s[0]}. ${lock}</p>` : `<button type="button" class="btn btn-green" data-zz="${x.id}" ${poor ? 'disabled' : ''}>${poor ? `Chybí ${kc(s[1] - state.money)}` : `Pořídit za ${kc(s[1])}`}</button>`}</article>`;
}
function renderRooms() {
    const box = document.getElementById('zazemi-box'); if (!box || tower.tab !== 'zazemi' || getActiveTab() !== 'tower') return; checkRoomPrizes(); const r = getRooms(); r.seen = Object.keys(r.got).length;
    const part = id => ROOM_THINGS.filter(x => x.part === id).map(getRoomCard).join('');
    const html = `<h2>Přízemí pro řidiče</h2><p class="zz-uvod">Každá věc má svoje místo i venku na základně.</p><div class="zz-veci">${part('lide')}</div><h2>Vedení firmy</h2><div class="zz-veci">${part('vedeni')}</div>
        <h2>Vitrína</h2><p class="zz-uvod">Tohle se koupit nedá, firma si to musí vysloužit.</p><div class="zz-vitrina">${ROOM_PRIZES.map(p => `<figure class="${r.got[p.id] === undefined ? 'neni' : ''}" style="--c:${p.c}">${getRoomIcon(p, 'velka')}<figcaption><b>${p.n}</b><small>${r.got[p.id] === undefined ? `Dostaneš ${p.how}` : `den ${r.got[p.id]}`}</small></figcaption></figure>`).join('')}</div>`;
    if (box.dataset.html === html) return; const on = box.contains(document.activeElement) && document.activeElement.dataset.zz; box.dataset.html = html; box.innerHTML = html;
    if (on) { const b = box.querySelector(`[data-zz="${on}"]`); if (b) b.focus({ preventScroll: true }); }
}
document.getElementById('zazemi-box').addEventListener('click', e => { const b = e.target.closest('button[data-zz]'); if (b) buyRoomStep(b.dataset.zz); });
