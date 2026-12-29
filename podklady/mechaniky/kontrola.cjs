// Kontrola návrhu servisu: úplnost textů, rozmanitost a hlavně peníze. Hru nespouští ani nemění.
//   node podklady/mechaniky/kontrola.cjs
const { PLACES, FAULTS, EQUIPMENT, TRAITS, PEOPLE, FIELDS } = require('./servis-data.js');
const zle = [], chce = (ok, co) => { if (!ok) zle.push(co); };

// Čísla ze hry (opravny.js) a změřené denní výdělky jízd, dvě jízdy po 400 km (29. 12. 2026)
const RATE = { van: 900, solo: 1300, semi: 1800 }, SCALE = { van: [1, 1], solo: [1.3, 2], semi: [1.5, 2.6] }, RIDE = { van: 11144, solo: 23688, semi: 30148 }, TIP = 0.1, COMES = 0.8;
const zisk = (f, t) => f.h * SCALE[t][0] * RATE[t] + f.d * SCALE[t][1] * 0.25, tip = (f, t) => f.h * SCALE[t][0] * RATE[t] * TIP;

// --- Texty ---
const veta = x => /^[A-ZÁ-Ž].*[.!?“]$/.test(x);
const ids = FAULTS.map(f => f.id); chce(new Set(ids).size === ids.length, 'dvě závady se stejným id'); chce(FAULTS.length >= 30, 'méně než 30 závad');
for (const f of FAULTS) {
    chce(PLACES[f.place], f.id + ': neznámé místo'); chce(!f.need || EQUIPMENT[f.need], f.id + ': neznámé vybavení');
    if (!f.done) { chce(f.say.length >= 2 && f.say.every(veta), f.id + ': věty zákazníka'); chce(f.clue.length >= 2 && f.clue.every(veta), f.id + ': stopy'); chce(f.steps.length >= 3 && f.steps.length <= 5, f.id + ': kroky'); }
    for (const t of f.types || ['van', 'solo', 'semi']) chce(zisk(f, t) / (f.h * SCALE[t][0]) <= RIDE[t] / 10 * 1.6, `${f.id} ${t}: hodina práce vydělá moc proti jízdě`);
}
const vety = FAULTS.flatMap(f => f.say || []); for (const v of vety) chce(!/\bjsem\b/.test(v), 'větu může říct muž i žena, nesmí mít minulý čas s „jsem“: ' + v); chce(new Set(vety).size === vety.length, 'dvě závady mají stejnou větu');
chce(PEOPLE.length >= 25 && PEOPLE.length <= 30, 'počet zákazníků'); chce(new Set(PEOPLE.map(p => p.id)).size === PEOPLE.length, 'dva zákazníci se stejným id');
for (const p of PEOPLE) { chce(TRAITS[p.trait], p.id + ': povaha'); chce([p.hi, p.back, p.bye].every(veta) && p.back.includes('{co}'), p.id + ': věty'); chce(p.known || p.in || (p.sign && p.c), p.id + ': nápis a barva'); }
for (const t of ['van', 'solo', 'semi']) chce(PEOPLE.filter(p => p.types.includes(t)).length >= 5, t + ': málo zákazníků');
for (const t in TRAITS) chce(PEOPLE.filter(p => p.trait === t).length >= 2, t + ': povahu má jen jeden člověk');
chce(Object.values(FIELDS).flat().sort().join() === Object.keys(PLACES).sort().join(), 'každé místo patří právě jednomu oboru');

// --- Peníze: průměrný den podle toho, co servis má ---
const umi = (have, t, brake) => FAULTS.filter(f => (!f.need || have.includes(f.need)) && (!f.types || f.types.includes(t)) && (brake === undefined || !!f.brake === brake));
const prum = (list, t, fn = zisk) => list.reduce((a, f) => a + fn(f, t), 0) / list.length;
const tipy = PEOPLE.reduce((a, p) => a + TRAITS[p.trait].tip, 0) / PEOPLE.length;
function den(have, sam) {
    const pit = have.includes('pit'), brake = pit ? false : undefined, w = (l, t) => prum(l, t) + (sam ? prum(l, t, tip) * tipy : 0), avg = (types, b) => types.reduce((a, t) => a + w(umi(have, t, b), t), 0) / types.length;
    let kc = 2 * COMES * avg(['van'], brake); if (have.includes('lift')) kc += 2 * COMES * avg(['solo', 'semi'], brake); if (pit) kc += COMES * avg(have.includes('lift') ? ['van', 'solo', 'semi'] : ['van'], true);
    for (const id of have) { const e = EQUIPMENT[id]; if (e.more) kc += e.more * e.types.reduce((a, t) => a + w(FAULTS.filter(f => f.need === id && (!f.types || f.types.includes(t))), t), 0) / e.types.length; }
    return Math.round(kc);
}
const cesta = ['basic', 'vanLift', 'diag', 'lift', 'pit', 'truckBay', 'paint'], have = [], kc = n => n.toLocaleString('cs-CZ').padStart(8) + ' Kč'; let pred = 0;
console.log('Vybavení'.padEnd(28) + 'den'.padStart(11) + 'vše sám'.padStart(11) + 'přidá'.padStart(11) + '  vrátí se za');
for (const id of cesta) {
    have.push(id); const e = EQUIPMENT[id], a = den(have), b = den(have, true), plus = a - pred, dni = e.cost ? Math.round(e.cost / plus) : 0; pred = a;
    const strop = 0.85 * (have.includes('lift') ? RIDE.van + RIDE.semi : RIDE.van); chce(b < strop, `${e.n}: ${b} Kč denně je víc než strop ${Math.round(strop)}`);
    if (e.cost) chce(dni >= 25 && dni <= 100, `${e.n}: vrátí se za ${dni} dní, má to být 25 až 100`);
    console.log(e.n.padEnd(28) + kc(a) + kc(b) + kc(plus) + (dni ? `  ${dni} dní` : ''));
}
// --- Zvedák slouží i vlastním dodávkám: za kolik dní se vrátí podle toho, kolik jich hráč má ---
// Opotřebení ze hry (engine.js, balance.js): dodávka ujede 800 km za 600 minut, stav -0.01 a opotřebení +0.05 za minutu, 300 a 200 Kč za procento, velikost 0.3
const L = EQUIPMENT.vanLift, OPRAVY = km => km / 800 * 600 * (0.01 * 300 + 0.05 * 200) * 0.3, cizi = den(['basic', 'vanLift']) - den(['basic']);
console.log(`\nZvedák pro dodávky za ${L.cost.toLocaleString('cs-CZ')} Kč, vlastní dodávka jezdí 400 km denně a na opravách stojí ${Math.round(OPRAVY(400)).toLocaleString('cs-CZ')} Kč`);
for (const n of [1, 3, 5, 10]) {
    const vlastni = Math.round(n * OPRAVY(400) * L.own), dni = Math.round(L.cost / (cizi + vlastni)); chce(dni >= 25 && dni <= 100, `zvedák s ${n} dodávkami se vrátí za ${dni} dní`);
    console.log(`  ${String(n).padStart(2)} dodávek: ušetří ${String(vlastni).padStart(5)} Kč, cizí přidají ${cizi} Kč, vrátí se za ${dni} dní`);
}
console.log(`\n${FAULTS.length} závad, ${PEOPLE.length} zákazníků, ${Object.keys(TRAITS).length} povah, ${new Set(FAULTS.map(f => f.scene)).size} obrázků zblízka`);
console.log(zle.length ? 'CHYBY:\n- ' + zle.join('\n- ') : 'Všechno sedí.'); process.exit(zle.length ? 1 : 0);
