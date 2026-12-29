// ============================================================
// PODKLADY: plán dne ve skladu (krok 5). HRA TENTO SOUBOR NENAČÍTÁ.
// Ze skutečného stavu skladu složí, co se dnes na ještěrce pojede. Samotnou jízdu dělá createSkladSmeny (podklady/modely/sklad-smeny3d.js, grafické vlákno):
//   const plan = planSkladDay(w), s = plan.offers[0]; smeny.play(s.play, { legs: s.legs, events: s.events, wish: s.wish, cold: w.cold, on });
// Nic neukládá ani nemění. Stejný den dá pokaždé totéž, takže nahraná hra nabídne stejné směny.
// Kontrola: node podklady/mechaniky/kontrola-dalsi.cjs
// ============================================================

const PLAN_RACKS = ['food', 'parts', 'electronics', 'fresh_food'], PLAN_MARKS = ['kruh', 'trojuhelnik', 'ctverec'], PLAN_EVENTS = ['kocour', 'kaluz', 'balicky', 'robot'];
// Co se dnes děje. when = kdy to může přijít, shift = co nabídne jako první, events = co se bude dít v hale (klíče z modelu), hall = co navíc by šlo ukázat ve 3D
const SKLAD_DAYS = [
    { id: 'klid', n: 'Klidný den', say: 'Nic zvláštního. Kocour spí na papírech.', events: ['robot', 'balicky'] },
    { id: 'dest', n: 'Prší', say: 'Každý, kdo přijde, za sebou nechá loužičku.', when: w => ['rain', 'storm'].includes(w.weather), events: ['kaluz', 'robot', 'kaluz'], hall: 'mokré stopy u vrat a kapky na oknech' },
    { id: 'snih', n: 'Sněží', say: 'Vrata zavírej rychle, prosí kocour.', when: w => w.weather === 'snow', events: ['kaluz', 'kocour'], hall: 'sníh za vraty a na autech' },
    { id: 'uklid', n: 'Velký úklid', say: 'Robot má dnes svůj velký den. Nech mu kousek místa.', shift: 'inventura', events: ['robot', 'kaluz', 'robot'], hall: 'druhý úklidový robot' },
    { id: 'posta', n: 'Zmatek z pošty', say: 'Přišlo to všechno naráz a část se rozutekla po hale.', shift: 'trideni', events: ['balicky', 'kocour'] },
    { id: 'servis', n: 'Servis volá', say: 'V servisu docházejí díly. Zatím se nic neděje, jen by se hodily.', when: w => w.shelf < w.shelfMax / 2, shift: 'dilna', events: ['robot', 'kocour'] },
    { id: 'lod', n: 'Přišla loď', say: 'Přivezla věci z druhého konce světa a trochu mořského vzduchu.', when: w => w.ship > 0, shift: 'prijem', events: ['balicky', 'kaluz'], hall: 'lodní kontejner u rampy' },
    { id: 'sezona', n: 'Začíná sezóna', say: 'Města dnes budou chtít to, co stojí v sezónním regálu.', when: w => w.seasonDay <= 2 && w.stock[w.seasonGood] > 0, shift: 'vydej', events: ['kocour', 'balicky'] },
    { id: 'svatba', n: 'Svatba', say: 'Skleničky na hostinu. Nevěsta prosí, ať necinkají dřív než přípitek.', when: w => w.stamps >= 5, shift: 'krehke', events: ['kocour'], hall: 'bílá mašle na paletě' },
    { id: 'stavba', n: 'Staví se střecha', say: 'Stavebniny potřebují trubky. Dlouhé jsou víc než dost.', when: w => w.stamps >= 30, shift: 'dlouhe', events: ['robot'] },
    { id: 'navsteva', n: 'Přišla školka', say: 'Děti stojí za čárou a mávají. Klakson je dnes povolený.', events: ['kocour', 'balicky'], wish: 'kocour', hall: 'pět dětí s reflexními vestami za žlutou čárou' },
    { id: 'narozeniny', n: 'Ve skladu se slaví', say: 'Na stole je dort a na regálu visí balonek.', events: ['kocour', 'robot'], hall: 'dort na stole a balonky' }
];
const PLAN_FROM = { prijem: 0, vydej: 0, kolecko: 0, dilna: 0, krehke: 5, inventura: 5, trideni: 15, dlouhe: 30 }; // od kolika razítek se směna nabízí
// Která přání model u směny umí a která dávají smysl
const PLAN_WISHES = { prijem: ['presne', 'dve', 'balicky'], vydej: ['dve', 'balicky', 'kocour', 'cisto'], kolecko: ['presne', 'dve', 'balicky'], dilna: ['presne', 'dve', 'kocour', 'cisto'], krehke: ['balicky', 'kocour', 'cisto'], trideni: ['dve', 'balicky', 'kocour'], dlouhe: ['balicky', 'kocour', 'cisto'], inventura: ['presne', 'balicky'] };

function planHash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; }
const planOrder = (list, seed) => list.map((x, i) => [planHash(seed + '|' + i), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

// w = { day, weather, seasonDay, seasonGood, stock: { zboží: kusů }, bought: { zboží: kusů koupených dnes }, leaving: { zboží: kusů, které dnes odjíždějí }, shelf, shelfMax, ship, stamps, cold, last: [klíče posledních směn], lastDays: [klíče posledních dnů] }
function planSkladDay(w) {
    const seed = 'sklad' + w.day, rest = w.lastDays || [], before = (w.last || []).slice(-1)[0], can = SKLAD_DAYS.filter(d => (!d.when || d.when(w)) && (!d.shift || d.shift !== before) && (!d.shift || w.stamps >= PLAN_FROM[d.shift])), fresh = can.filter(d => !rest.slice(-3).includes(d.id)), pool = fresh.length ? fresh : can;
    // Co se opravdu stalo (déšť, loď, servis), má přednost před vymyšleným dnem, ale ne pokaždé
    const real = pool.filter(d => d.when && !['svatba', 'stavba'].includes(d.id)), day = planOrder(real.length && planHash(seed + 'co') % 3 ? real : pool, seed)[0];
    const need = [day.shift, w.shelf < w.shelfMax / 2 && 'dilna', planSum(w.bought) && planSum(w.leaving) ? 'kolecko' : planSum(w.bought) ? 'prijem' : planSum(w.leaving) ? 'vydej' : ''].filter(Boolean);
    const open = Object.keys(PLAN_FROM).filter(k => w.stamps >= PLAN_FROM[k]), last = w.last || [], age = k => last.lastIndexOf(k), rested = planOrder(open, seed + 'jiné').sort((a, b) => age(a) - age(b)); // co se nejelo nejdéle, jde první
    const list = [...new Set([...need.filter(k => open.includes(k) && k !== last[last.length - 1]), ...rested])];
    return { day, offers: list.slice(0, 2).map(k => planShift(k, w, day)), more: list.slice(2) };
}
const planSum = o => Object.values(o || {}).reduce((a, n) => a + n, 0);

// Druhy zboží pro tolik palet: každý aspoň jednou, víc ten, kterého je víc. Nikdy tři stejné za sebou.
function planGoods(have, n, seed, spare) {
    const l = Object.entries(have || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]), src = l.length ? l : spare, out = []; for (let i = 0; i < n; i++) out.push(src[i % src.length]);
    return planOrder(out, seed);
}
function planShift(id, w, day) {
    const seed = `sklad${w.day}-${id}`, spot = g => PLAN_RACKS.includes(g) ? 'rack:' + g : 'season', pack = g => PLAN_RACKS.includes(g) ? g : 'season', spare = [...PLAN_RACKS, ...(w.seasonGood ? [w.seasonGood] : [])];
    const into = n => planGoods(w.bought, n, seed + 'dovnitř', planOrder(spare, seed).slice(0, 3)).map(g => ['firm', spot(g), pack(g)]), out = n => planGoods(w.leaving, n, seed + 'ven', planOrder(spare, seed + 'v').slice(0, 3)).map(g => [spot(g), 'mine', pack(g)]);
    const n = w.stamps < 5 ? 3 : 4; let legs, play = id;
    if (id === 'prijem') legs = into(n);
    else if (id === 'vydej') legs = [...out(n - 1), ['pad:' + planHash(seed) % 2, 'mine', planHash(seed + 'p') % 2 ? 'sudy' : 'prepravky']];
    else if (id === 'kolecko') { const a = into(2), b = out(2); legs = [a[0], b[0], a[1], b[1]]; play = 'prijem'; } // dovnitř plná, ven plná
    else if (id === 'dilna') legs = planOrder(['pneu', 'olej', 'baterie', 'desticky'], seed).slice(0, 3).map(p => ['firm', 'shelf', p]);
    else if (id === 'krehke') legs = [['pad:0', 'mine', 'sklo'], ['firm', 'mine', 'sklo'], ['pad:1', 'mine', 'sklo']];
    else if (id === 'trideni') legs = planOrder([...PLAN_MARKS, ...planOrder(PLAN_MARKS, seed + 'x').slice(0, 2)], seed).map(m => ['firm', 'lanes', m]);
    else if (id === 'dlouhe') legs = [['pipes', 'stand', 'trubky'], ['pipes', 'stand', 'trubky']];
    else legs = planOrder(PLAN_RACKS, seed).slice(0, 3).map((g, i) => ['lost:' + i, 'rack:' + g, g]);
    const wishes = PLAN_WISHES[id].filter(x => x !== (w.lastWish || '')), wish = day.wish && wishes.includes(day.wish) ? day.wish : planOrder(wishes, seed + 'přání')[0], calm = id === 'krehke' || id === 'dlouhe'; // s citlivým nákladem se nic neplete do cesty dvakrát
    let events = day.events.slice(0, calm ? 1 : 3); if (wish === 'kocour' || wish === 'balicky') events = [wish, ...events.filter(e => e !== wish)];
    return { id, play, legs, events, wish };
}
// Hodnocení: hvězdy jako dnes, splněné přání přidá razítko
const getShiftStamps = r => { const n = r.bumps + (r.clinks || 0) + (r.wobbles || 0); return (n <= 1 ? 3 : n <= 4 ? 2 : 1) + (r.wished ? 1 : 0); };

if (typeof module !== 'undefined') module.exports = { SKLAD_DAYS, PLAN_FROM, PLAN_WISHES, PLAN_EVENTS, planSkladDay, planShift, getShiftStamps };
