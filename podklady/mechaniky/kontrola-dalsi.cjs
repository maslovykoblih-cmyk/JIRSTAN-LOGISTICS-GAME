// Kontrola návrhu kroků 4 a 5 (renovace a sklad): texty, úplnost a peníze. Čte čísla přímo ze souborů hry, nic nemění.
//   node podklady/mechaniky/kontrola-dalsi.cjs
const fs = require('fs'), path = require('path'), js = f => fs.readFileSync(path.join(__dirname, '../../v66/www/js', f), 'utf8');
const R = require('./renovace-data.js'), K = require('./sklad-data.js'), D = require('./servis-data.js'), zle = [], chce = (ok, co) => { if (!ok) zle.push(co); };
const kc = n => Math.round(n).toLocaleString('cs-CZ').padStart(9) + ' Kč', veta = x => /^[A-ZÁ-Ž].*[.!?]$/.test(x);
const core = js('core.js'), opr = js('opravny.js'), lide = js('servis-lide.js'), bal = js('balance.js');
const cena = m => { const x = core.match(new RegExp(`model: "${m.replace(/[.+()]/g, '\\$&')}", price: (\\d+)`)); return x ? +x[1] : 0; };
const barvy = [...core.match(/const CAR_COLORS = \[([\s\S]*?)\];/)[1].matchAll(/id: '(\w+)'/g)].map(m => m[1]);
const lidi = [...lide.matchAll(/\{ id: '(\w+)'(?:, known: 1)?, n: '[^']*', sign: '[^']*', c: '[^']*', types: \[([^\]]*)\]/g)].map(m => ({ id: m[1], types: m[2].match(/\w+/g) }));
const umi = x => opr.includes(`{ id: '${x}', n:`);
const RIDE = { van: 11144, solo: 23688, semi: 30148 }; // změřený denní výdělek jednoho auta (29. 12. 2026)

// --- Renovace: texty a vazby na hru ---
chce(lidi.length === 27, 'ze hry se nenačetlo 27 zákazníků');
for (const p in R.PARTS) chce(umi(R.PARTS[p].fix) && umi(R.PARTS[p].swap), p + ': opravu hra neumí'); chce(umi(R.PAINT), 'lakování hra neumí');
chce(Object.keys(R.BUYERS).sort().join() === lidi.map(p => p.id).sort().join(), 'přání nemají přesně všichni zákazníci');
for (const id in R.BUYERS) { const [a, b, say] = R.BUYERS[id]; chce(veta(say), id + ': věta'); for (const w of [a, b]) { if (w.color) chce(barvy.includes(w.color), id + ': barvu hra nemá'); const q = w.new || w.old; if (q) chce(R.PARTS[q], id + ': neznámá část'); } chce(!(a.color && b.color) && (a.new || a.old || 1) !== (b.new || b.old || 2), id + ': přání se tlučou'); }
for (const t in RIDE) chce(lidi.filter(p => p.types.includes(t)).length >= 5, t + ': málo zájemců');
for (const p in R.PARTS) for (const s of ['ok', 'fix', 'swap']) if (s !== 'ok') chce(R.WRECKS.some(w => w.parts[p] !== 'ok'), p + ': nikdy se neopravuje');
// --- Renovace: peníze. Hráč platí vrak a díly, zájemce platí vrak, díly s malou přirážkou a práci. ---
console.log('Vrak'.padEnd(20) + 'nové'.padStart(12) + 'zaplatíš'.padStart(12) + 'z nového' .padStart(9) + 'dní'.padStart(5) + 'vyděláš bez přání'.padStart(19) + 'obě přání'.padStart(12) + 'denně nejvýš'.padStart(14));
for (const w of R.WRECKS) {
    const nove = cena(w.base); chce(nove, w.id + ': auto není v ceníku'); chce(veta(w.say) && R.FINDS[w.find], w.id + ': text nebo poklad'); chce(Object.keys(w.parts).join() === Object.keys(R.PARTS).join(), w.id + ': části');
    const kdo = lidi.filter(p => p.types.includes(w.type) && R.BUYERS[p.id].slice(0, 2).every(x => !x.old || w.parts[x.old] !== 'swap')); chce(kdo.length >= 4, w.id + ': málo zájemců, kterým jde vyhovět');
    const list = Object.values(w.parts).filter(s => s !== 'ok'), vse = [];
    for (let m = 0; m < 2 ** list.length; m++) for (const lak of [1, 0.5]) { // každá kombinace oprav a výměn, bez lakovny i s ní
        let h = R.LAK.h, d = R.LAK_COST[w.type] * lak, ok = 1; list.forEach((s, i) => { const o = m >> i & 1; if (o && s === 'swap') ok = 0; const q = o ? R.FIX : R.SWAP; h += q.h; d += q.d * nove; }); if (!ok) continue;
        const prace = h * R.RATE[w.type] * R.WORK, dil = d * (R.MARGIN - 1); vse.push({ cost: w.buy * nove + d, min: prace + dil, max: prace * (1 + 2 * R.WISH) + dil });
    }
    const dni = R.REST, cost = [Math.min(...vse.map(x => x.cost)), Math.max(...vse.map(x => x.cost))], min = Math.min(...vse.map(x => x.min)), max = Math.max(...vse.map(x => x.max)); // dřív než za REST dní další vrak koupit nejde
    chce(list.length >= 3 && list.length <= 5, w.id + ': počet částí'); chce(min > 0, w.id + ': dá se prodělat'); chce(max / dni <= RIDE[w.type] * 0.4, `${w.id}: ${Math.round(max / dni)} Kč denně je víc než 40 % jízdy`); chce(cost[0] / nove >= 0.35 && cost[1] / nove <= 0.65, `${w.id}: stojí ${Math.round(cost[0] / nove * 100)} až ${Math.round(cost[1] / nove * 100)} % nového`);
    console.log(w.n.padEnd(20) + kc(nove) + kc(cost[1]) + (Math.round(cost[0] / nove * 100) + '–' + Math.round(cost[1] / nove * 100) + ' %').padStart(9) + String(dni).padStart(5) + kc(min).padStart(19) + kc(max) + kc(max / dni).padStart(14));
}
// --- Sklad ---
const zaklad = name => Object.fromEntries([...bal.match(new RegExp(`const ${name} = \\{([^}]*)\\}`))[1].matchAll(/(\w+): ([\d.]+)/g)].map(m => [m[1], +m[2]])), B = zaklad('COMMODITY_BASE'), S = zaklad('CITY_SPREAD'), best = Math.max(...Object.keys(B).map(k => B[k] * S[k]));
console.log(`\nZboží v sezóně (nejlepší dnešní zboží vydělá nejvýš ${Math.round(best)} Kč na kusu)`);
for (const k in K.GOODS) { const g = K.GOODS[k], mimo = g.price * g.spread, v = g.price * (g.spread + K.SEASON_UP); chce(!B[k], k + ': klíč už hra má'); chce(v <= best, k + ': vydělá víc než elektronika'); console.log('  ' + g.n.padEnd(18) + kc(g.price) + ' za kus, zisk nejvýš' + kc(mimo) + ', v sezóně' + kc(v)); }
chce(new Set(Object.values(K.GOODS).map(g => g.up)).size === 4, 'každé období má mít jedno zboží');
for (const k in K.SHIFTS) { const s = K.SHIFTS[k]; chce(veta(s.say) && (!s.gives || veta(s.gives)), k + ': věty'); chce(s.worth <= (/období/.test(s.when) ? 6000 : 4000), k + ': směna dává moc'); chce(s.loads.every(l => K.LOADS[l]), k + ': neznámý náklad'); }
chce(Object.values(K.SHIFTS).filter(s => !s.from).length >= 3, 'začátečník má málo směn'); chce(new Set(K.SPECIALS.map(s => s.id)).size === 12, 'dvanáct zvláštních nákladů'); for (const s of K.SPECIALS) chce(veta(s.say) && K.LOADS[s.load], s.id + ': zvláštní náklad'); for (const l in K.LOADS) chce(K.SPECIALS.some(s => s.load === l) && veta(K.LOADS[l].say), l + ': náklad');
// Kolik dílů servis denně spotřebuje a kolik police ušetří
const SCALE = { van: 1, solo: 2, semi: 2.6 }, prum = (t, have) => { const l = D.FAULTS.filter(f => (!f.need || have.includes(f.need)) && (!f.types || f.types.includes(t))); return l.reduce((a, f) => a + f.d * SCALE[t], 0) / l.length; }, usp = 1 - B.parts / K.SHELF.unit;
console.log(`\nPolice pro servis, díly vyjdou o ${Math.round(usp * 100)} % levněji`);
for (const [n, have, big] of [['malý servis', [], 0], ['plně vybavený', Object.keys(D.EQUIPMENT), 1]]) { const den = 1.6 * prum('van', have) + big * (0.8 * prum('solo', have) + 0.8 * prum('semi', have) + 0.8 * prum('solo', have)); chce(den * usp < 4000, n + ': police šetří moc'); console.log(`  ${n.padEnd(15)} spotřebuje ${Math.ceil(den / K.SHELF.unit)} ks denně, ušetří${kc(den * usp)} denně, plná police vydrží ${(K.SHELF.max * K.SHELF.unit / den).toFixed(1)} dne`); }
// --- Plán dne: čtyři herní roky. Každá směna musí být jiná a složená jen z míst a nákladů, které 3D model umí. ---
const P = require('./sklad-plan.js'), Z = ['zahrada', 'napoje', 'skola', 'hracky'], KDE = /^(firm|season|rack:(food|parts|electronics|fresh_food)|pad:[01]|pipes|lost:[012])$/, KAM = /^(rack:(food|parts|electronics|fresh_food)|season|mine|shelf|lanes|stand)$/, NAKLAD = /^(food|parts|electronics|fresh_food|season|sudy|prepravky|sklo|trubky|pneu|olej|baterie|desticky|kruh|trojuhelnik|ctverec)$/;
chce(Object.keys(P.PLAN_FROM).sort().join() === Object.keys(K.SHIFTS).sort().join() && Object.keys(K.SHIFTS).every(k => K.SHIFTS[k].from === P.PLAN_FROM[k]), 'směny v plánu a v datech se liší'); for (const d of P.SKLAD_DAYS) chce(veta(d.say) && d.events.every(e => P.PLAN_EVENTS.includes(e)), d.id + ': den');
let last = [], lastDays = [], stamps = 0, lastWish = ''; const videl = new Set(), dny = new Set();
for (let day = 1; day <= 112; day++) {
    const r = k => ((day * 7919 + k * 104729) % 1000) / 1000, sg = Z[Math.floor((day - 1) / 7) % 4], w = { day, weather: r(1) < 0.2 ? 'rain' : r(1) < 0.27 ? 'snow' : 'sun', seasonDay: (day - 1) % 7 + 1, seasonGood: sg, stock: { [sg]: r(2) < 0.6 ? 80 : 0 }, bought: r(3) < 0.45 ? { food: 90, electronics: 40 } : {}, leaving: r(4) < 0.6 ? { parts: 80, [sg]: 30 } : {}, shelf: r(5) * 200, shelfMax: 200, ship: r(6) < 0.08 ? 1 : 0, stamps, cold: 1, last, lastDays, lastWish }, p = P.planSkladDay(w), q = P.planSkladDay(w);
    chce(JSON.stringify(p) === JSON.stringify(q), day + ': stejný den dal něco jiného'); chce(p.offers.length === 2 && p.offers[0].id !== p.offers[1].id, day + ': mají být dvě různé směny'); chce(p.offers[0].id !== last[last.length - 1], day + ': stejná směna dva dny po sobě'); chce(!lastDays.slice(-3).includes(p.day.id), day + ': den se opakuje moc brzy');
    for (const o of p.offers) { chce(o.legs.length >= 2 && o.legs.length <= 5 && o.legs.every(l => KDE.test(l[0]) && KAM.test(l[1]) && NAKLAD.test(l[2])), `${day} ${o.id}: místo nebo náklad, který model neumí`); chce(P.PLAN_WISHES[o.id].includes(o.wish), o.id + ': přání'); chce(P.PLAN_FROM[o.id] <= stamps, o.id + ': směna přišla moc brzy'); }
    videl.add(p.offers[0].id); dny.add(p.day.id); last = [...last, p.offers[0].id].slice(-6); lastDays = [...lastDays, p.day.id].slice(-6); lastWish = p.offers[0].wish; stamps += 3;
}
chce(videl.size === Object.keys(P.PLAN_FROM).length, 'některá směna nikdy nepřijde první'); chce(dny.size === P.SKLAD_DAYS.length, 'některý den nikdy nepřijde');
console.log(`\nPlán dne: 112 dní, ${dny.size} různých dnů, ${videl.size} směn, nikdy stejná směna dva dny po sobě`);
console.log(`\n${R.WRECKS.length} vraků, ${Object.keys(R.BUYERS).length} zájemců, ${Object.keys(K.GOODS).length} nové druhy zboží, ${Object.keys(K.SHIFTS).length} směn, ${Object.keys(K.LOADS).length} druhů nákladu, ${K.SPECIALS.length} zvláštních`);
console.log(zle.length ? 'CHYBY:\n- ' + zle.join('\n- ') : 'Všechno sedí.'); process.exit(zle.length ? 1 : 0);
