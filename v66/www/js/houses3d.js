// ============================================================
// BUDOVY NA DVOŘE ZBLÍZKA
// Co je v dílně, garáži, skladu, přístavu a dalších budovách a kdo tam pracuje. Otevírá je floors3d.js stejně jako patra věže.
// Klidná část hry: stav hry se tu jen čte, nic se nedá pokazit ani zmeškat.
// Kdo chce budovu přidělat: další položka v HOUSES. Rozměry jsou v metrech od středu budovy.
// ============================================================

// --- Pomocníci ---

const houseLook = (h, c, s, top, pants, o) => roomLook(h, c, s, top, pants, o);
// Řidiči, kteří zrovna nikam nejedou
const houseDrivers = () => { const busy = new Set((state.vehicles || []).filter(v => v.job).map(v => String(v.driverId))); return (state.drivers || []).filter(d => !busy.has(String(d.id))); };
const houseCars = () => (state.vehicles || []).filter(v => !v.job && !isBranchVehicle(v));
const houseModel = v => ({ type: v.type, model: v.model, color: v.color, trailer: v.trailer ? String(v.trailer.n || '') : '' });
// Vozy, které jsou doma, ale na dvůr se už nevešly
function houseInside() { const out = new Set(getBaseYard().yard.map(c => c.id)); return houseCars().filter(v => !out.has(String(v.id)) && v.type !== 'bus').slice(0, 3); }
const houseBroken = () => { const all = houseCars().filter(v => v.type !== 'bus'); return all.find(v => v.isBroken) || all.slice().sort((a, b) => numOr(b.wear, 0) - numOr(a.wear, 0))[0]; };
const housePlural = (n, one, few, many) => `${n} ${n === 1 ? one : n > 1 && n < 5 ? few : many}`;
const houseGoods = { electronics: 'Elektronika', food: 'Obilí', parts: 'Ocel', fresh_food: 'Čerstvé' };

Object.assign(ROOM_SCREENS, {
    stock: { every: 1, size: 512, draw(c, w, h) { roomPaper(c, w, h, 'ZÁSOBY'); const s = state.warehouse && state.warehouse.stock || {}, cap = Math.max(1, getWarehouseCapacity()); Object.keys(houseGoods).forEach((k, i) => roomBar(c, w, 84 + i * (h - 90) / 4, `${houseGoods[k]}: ${numOr(s[k], 0)} ks`, numOr(s[k], 0) / cap * 100, ['#38bdf8', '#62e08a', '#ff8f4a', '#8be3f0'][i])); } },
    farm: { every: 2, size: 512, draw(c, w, h) { const n = getFarmCount(), m = state.market && state.market.crypto || { history: [] }, a = (m.history || []).slice(-24), lo = Math.min(...a, m.price || 1), hi = Math.max(...a, m.price || 1, lo + 1); roomPaper(c, w, h, 'SERVEROVNA'); roomText(c, `Běží ${getRunningServers()} z ${n}`, 24, 108, 34, '#7fdbe8'); c.strokeStyle = '#b48cff'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); (a.length > 1 ? a : [lo, lo]).forEach((v, i, l) => c.lineTo(24 + i * (w - 48) / (l.length - 1), h - 30 - (v - lo) / (hi - lo) * (h - 180))); c.stroke(); } },
    buses: { every: 2, size: 384, draw(c, w, h) { roomPaper(c, w, h, 'ODJEZDY'); ['Praha', 'Brno', 'Ostrava', 'Plzeň'].forEach((n, i) => { const m = (numOr(state.hour, 0) * 60 + numOr(state.minute, 0) + 8 + i * 17) % 1440, y = 104 + i * (h - 110) / 4; roomText(c, n, 24, y, 28); c.textAlign = 'right'; roomText(c, `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, w - 24, y, 28, '#ffc21a'); c.textAlign = 'left'; }); } },
    fuel: { every: 2, size: 384, draw(c, w, h) { roomPaper(c, w, h, 'NÁDRŽ'); const f = numOr(state.fuelTank, 0), m = Math.max(1, getFuelTankCapacity()); roomBar(c, w, 100, `${Math.round(f).toLocaleString('cs-CZ')} l`, f / m * 100, f / m > 0.25 ? '#62e08a' : '#ff8f4a'); } }
});

// Zvedák s autem: nahoru, chvíli stojí a zase dolů
function houseLift(r, v, x, z, top = 1.75) {
    const car = r.truck(v, x, z, 0, 1, 0.1), len = v.type === 'solo' ? 4.4 : 3; car.moves = true; r.block(2.9, len * 2); const at = t => { const p = t % 46; return top * (p < 5 ? p / 5 : p < 25 ? 1 : p < 30 ? (30 - p) / 5 : 0); };
    r.piece(k => { for (const s of [-1, 1]) k.box('solid', '#2f66b8', 0.36, 3.6, 0.5, s * 1.65, 0, 0).box('solid', '#1f3f78', 0.6, 0.12, 1, s * 1.65, 0, 0); }, 0, 0, 0);
    r.piece(k => { for (const s of [-1, 1]) for (const q of [-1.2, 1.2]) k.box('solid', '#7cc7ff', 0.8, 0.12, 0.16, s * 1.2, 0, q); }, 0, 0.32, 0, (o, t) => { const y = at(t); o.position.y = ROOM_Y + 0.32 + y; if (car.obj) car.obj.position.y = ROOM_Y + 0.1 + y; });
    return r.spot('fix', 0, len + 0.7);
}
// Regál s krabicemi. full 0 až 1 = jak je plný.
function houseRack(r, x, z, ry, w, full, seed = 0) {
    const k = r.set(x, z, ry), col = ['#c99a5f', '#b98a55', '#d8b27c', '#8fb0d8']; for (const s of [-1, 1]) for (const d of [-0.5, 0.5]) k.box('solid', '#2456a8', 0.1, 3.6, 0.1, s * w / 2, 0, d);
    for (let y = 0; y < 3; y++) { k.box('solid', '#ff8f3a', w, 0.1, 0.1, 0, 0.12 + y * 1.2, 0.5).box('solid', '#ff8f3a', w, 0.1, 0.1, 0, 0.12 + y * 1.2, -0.5).box('solid', '#8a93ab', w, 0.04, 1, 0, 0.2 + y * 1.2, 0); const n = Math.floor(w / 1.05); for (let i = 0; i < n; i++) if (((i * 7 + y * 5 + seed * 3) % 10) / 10 < full) k.box('solid', col[(i + y * 2 + seed) % 4], 0.86, 0.6 + ((i + y + seed) % 3) * 0.12, 0.86, -w / 2 + (i + 0.5) * w / n, 0.24 + y * 1.2, 0).box('solid', '#eadfc4', 0.88, 0.05, 0.2, -w / 2 + (i + 0.5) * w / n, 0.5 + y * 1.2, 0.34); }
    r.block(w + 0.1, 1.15);
}
// Pás, po kterém jedou krabice. Jede podél svého x.
function houseBelt(r, x, z, ry, L, n, speed = 0.55) {
    const k = r.set(x, z, ry); k.box('solid', '#2a3040', L, 0.12, 0.9, 0, 0.66, 0).box('solid', '#4a5478', L, 0.02, 0.76, 0, 0.78, 0).box('neon', '#6ee7c8', L, 0.05, 0.03, 0, 0.68, 0.46); for (let i = 0; i <= Math.round(L / 2); i++) k.box('solid', '#8a93ab', 0.1, 0.66, 0.8, -L / 2 + 0.1 + i * (L - 0.2) / Math.round(L / 2), 0, 0); r.block(L, 1);
    const c = Math.cos(ry), s = Math.sin(ry), col = ['#c99a5f', '#8fb0d8', '#d8b27c', '#e0a21c', '#62b08a'];
    for (let i = 0; i < n; i++) r.piece(q => q.box('solid', col[i % 5], 0.55 + (i % 3) * 0.1, 0.4 + (i % 2) * 0.16, 0.5, 0, 0, 0).box('solid', '#f4ead2', 0.2, 0.012, 0.5, 0, 0.4 + (i % 2) * 0.16, 0), 0, 0.8, 0, (o, t) => { const p = ((t * speed + i * L / n) % L) - L / 2, e = Math.min(1, (L / 2 - Math.abs(p)) / 0.5); o.position.x = x + p * c; o.position.z = z - p * s; o.scale.setScalar(Math.max(0.001, e)); });
}
function houseBench(r, x, z, ry, w = 2) { const k = r.set(x, z, ry); k.box('solid', '#8a5a3a', w, 0.08, 0.5, 0, 0.36, 0).box('solid', '#8a5a3a', w, 0.4, 0.07, 0, 0.5, -0.26, 0, -0.12); for (const s of [-1, 1]) k.box('solid', '#2a3040', 0.08, 0.36, 0.46, s * (w / 2 - 0.2), 0, 0); r.block(w, 0.6); return [-1, 1].map(s => r.spot('rest', s * w * 0.24, 0.02, 0, { sit: 1, from: [[0, 0.75], [s * 0.9, 0.1]] })); }
const houseCone = (r, x, z) => { r.set(x, z).box('solid', '#2a3040', 0.42, 0.05, 0.42, 0, 0, 0).cyl('solid', '#ff7a2f', 0.05, 0.17, 0.55, 0, 0.05, 0, 10).cyl('solid', '#ffffff', 0.1, 0.13, 0.12, 0, 0.24, 0, 10); r.block(0.4, 0.4); };

// První auto firmy: oblý veterán s dřevěnou korbou
function houseVeteran(k) {
    const c = '#2f7a55', d = '#1f3b30'; k.box('solid', '#2a2320', 1.1, 0.25, 6.4, 0, 0.55, 0).box('solid', c, 1.9, 1.1, 1.5, 0, 0.75, 1.1).box('solid', c, 1.7, 0.75, 1.2, 0, 1.85, 1).box('solid', d, 1.95, 0.12, 1.5, 0, 2.6, 1).box('glass', '#2b3f63', 1.5, 0.55, 0.06, 0, 1.95, 1.62).box('glass', '#2b3f63', 1.74, 0.5, 0.7, 0, 1.95, 1);
    k.box('solid', c, 1.1, 0.75, 1.5, 0, 0.8, 2.5).tube('solid', c, 0.55, 1.5, 0, 1.5, 2.5, 'z', 16).box('solid', '#d8dde8', 0.9, 0.8, 0.06, 0, 0.85, 3.27); for (let i = 0; i < 5; i++) k.box('solid', d, 0.05, 0.7, 0.03, -0.32 + i * 0.16, 0.9, 3.31);
    for (const s of [-1, 1]) { k.ball('solid', '#d8dde8', 0.2, s * 0.78, 1.3, 3.05).ball('lit', '#fff3c9', 0.16, s * 0.78, 1.3, 3.14).box('solid', c, 0.4, 0.14, 1.6, s * 0.85, 1, 2.5, 0, 0.12).box('solid', d, 0.4, 0.08, 1.4, s * 0.95, 0.5, 1); for (const z of [2.5, -1.9]) k.tube('solid', '#15171f', 0.5, 0.26, s * 0.85, 0.5, z, 'x', 18).tube('solid', '#c8452f', 0.3, 0.3, s * 0.85, 0.5, z, 'x', 12).tube('solid', '#ffd166', 0.09, 0.34, s * 0.85, 0.5, z, 'x', 8); }
    k.box('solid', '#8a5a3a', 2.1, 0.12, 3.5, 0, 0.95, -1.5); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box('solid', i % 2 ? '#a9713f' : '#b98a55', 0.07, 0.22, 3.5, s * 1.02, 1.1 + i * 0.26, -1.5); for (let i = 0; i < 3; i++) k.tube('solid', '#a9713f', 0.32, 0.8, -0.55 + i * 0.55, 1.4, -2.3 + i * 0.7, 'z', 12); k.box('solid', '#ffc21a', 0.7, 0.18, 0.03, 0, 0.55, 3.3);
}

// --- Budovy. size = polovina šířky a hloubky, view = odkud se kamera dívá, open = dvorek bez stěn. ---

const HOUSES = {
    garage: { color: '#ff8f3a', floor: '#8f96a8', wall: '#dfe4ee', plan: ['wwwwww', 'swwwws', 'ssssss', 'swwwws'], size: [10.2, 5.7], high: 5, view: [0.3, 0.66], clock: [2, 1.6],
        level: s => Math.ceil(numOr(s && s.level, 1) / 3), mark: () => houseInside().map(v => v.id + (v.trailer ? 't' : '')).join(),
        note: () => { const n = houseInside().length; return n ? `Uvnitř parkuje ${roomCars(n)}, na dvůr se už nevešly.` : 'Všechny vozy stojí na dvoře. Uvnitř je veterán.'; },
        build(r, L) {
            for (let i = 0; i < 5; i++) r.rug(-9.5 + i * 4.1, -0.6, 0.14, 8.6, '#ffc21a');
            r.set(-7.5, -0.6); r.piece(houseVeteran, 0, 0, 0); r.block(2.6, 7); const old = r.spot('look', 1.9, 1.4, -Math.PI / 2), shine = r.spot('write', 1.55, -0.6, -Math.PI / 2);
            const cars = houseInside(); cars.forEach((v, i) => { r.truck(houseModel(v), -3.3 + i * 4.1, -0.6, 0); r.block(2.9, v.type === 'solo' ? 8.6 : 6.2); r.spot('look', 1.95, 1.2, -Math.PI / 2); });
            for (let i = cars.length; i < 3; i++) { const k = r.set(-3.3 + i * 4.1, -0.6); k.box('solid', '#eef1f7', 0.5, 0.02, 2.4, -0.5, 0.01, 0).box('solid', '#eef1f7', 1.3, 0.02, 0.5, 0, 0.01, 1).box('solid', '#eef1f7', 0.5, 0.02, 1.3, 0.55, 0.01, 0.5).box('solid', '#eef1f7', 1.3, 0.02, 0.5, 0, 0.01, -0.1); } // volné místo s písmenem P
            const k = r.set(-3, -5.2); k.box('solid', '#2a3040', 4, 0.82, 0.8, 0, 0, 0).box('solid', '#c99a62', 4.1, 0.08, 0.9, 0, 0.82, 0).box('solid', '#c8452f', 0.7, 0.36, 0.4, -1.3, 0.9, 0).cyl('solid', '#2f66b8', 0.14, 0.14, 0.34, 0.2, 0.9, 0, 12).cyl('solid', '#e0a21c', 0.14, 0.14, 0.34, 0.6, 0.9, 0, 12); r.block(4.1, 0.9); r.spot('look', 0.5, 0.95);
            for (let i = 0; i < 2 + L * 2; i++) { const t = r.set(3 + Math.floor(i / 3) * 1.15, -5.1); for (let j = 0; j < 2; j++) t.cyl('solid', '#2c303c', 0.48, 0.48, 0.27, 0, ((i % 3) * 2 + j) * 0.29, 0, 16); if (!(i % 3)) r.block(1, 1); }
            r.coffee(9.4, 1.6, -Math.PI / 2); r.shelf(9.8, -2.2, -Math.PI / 2, 2.4, 2.2, '#5b6380'); if (L > 1) r.plant(9.5, 4.8);
            const d = houseDrivers(); r.who('Bedřich · garážmistr', houseLook('short', 5, 0, '#ff8f3a', '#2f4a8a', { cap: '#2f4a8a' }), old, ['Dobrý den, vítej v garáži!', 'Tohle je první auto firmy. Pořád jezdí!', () => `Celkem máme ${housePlural((state.vehicles || []).length, 'vůz', 'vozy', 'vozů')}.`, 'Každé auto má u nás svoje místo.']);
            r.who('Jára · leštič', houseLook('curly', 1, 1, '#38bdf8', '#2a3350'), shine, ['Leštím veterána. Musí se lesknout.', 'Vidím se v něm jako v zrcadle.', 'Zelená je nejhezčí barva.']);
            d.slice(0, Math.min(3, L)).forEach((q, i) => r.who(q.name, houseLook(['short', 'bun', 'long'][i], i, i, ['#2f9e5f', '#7a4fc0', '#c8452f'][i], '#2a3350', { vest: i % 2 ? undefined : '#ffd166' }), null, ['Mám chvíli volno.', 'Čekám na další jízdu.', () => { const v = houseCars().find(x => String(x.driverId) === String(q.id)); return v ? `Jezdím s ${v.model}. Dobré auto.` : 'Těším se, až vyrazím.'; }, roomWeather]));
        } },

    workshop: { color: '#38bdf8', floor: '#7f889e', wall: '#dfe8f2', plan: ['wwwwww', 'ssssss', 'ssssss', 'swwwws'], size: [4.7, 5.5], high: 5, view: [-0.3, 0.98], clock: [2, 0.2],
        mark: () => { const v = houseBroken(); return v ? v.id + !!v.isBroken : ''; },
        note: () => { const v = houseBroken(); return !v ? 'Není co opravovat.' : v.isBroken ? `Na zvedáku je ${v.model}. Opravíme to.` : `Na zvedáku je ${v.model}, běžná kontrola.`; },
        build(r, L) {
            const v = houseBroken(), under = houseLift(r, v ? houseModel(v) : { type: 'van', model: 'Servis 2' }, -1.9, -0.7), side = r.spot('look', 2.15, 0.9, -Math.PI / 2); r.spot('wrench', 2.15, -1.4, -Math.PI / 2);
            const k = r.set(3.9, -2.2, -Math.PI / 2); k.box('solid', '#2a3040', 4.4, 0.82, 0.85, 0, 0, 0).box('solid', '#c99a62', 4.5, 0.08, 0.95, 0, 0.82, 0).box('solid', '#3a4468', 4.4, 1.4, 0.06, 0, 1.2, -0.5); for (let i = 0; i < 8; i++) k.box('solid', ['#c8452f', '#d8dde8', '#ffc21a'][i % 3], 0.09, 0.5 + (i % 3) * 0.14, 0.05, -1.9 + i * 0.53, 1.6, -0.44); k.tube('solid', '#8a93ab', 0.16, 0.5, 1.4, 1.1, 0, 'x', 10).box('solid', '#c8452f', 0.7, 0.36, 0.4, -1.4, 0.9, 0); r.block(4.5, 1); const bench = r.spot('wrench', -0.8, 1), bench2 = r.spot('wrench', 1.3, 1);
            // vyvažovačka: kolo se na ní pomalu točí
            r.set(3.7, 2, -Math.PI / 2).box('solid', '#c8452f', 1, 1, 0.8, 0, 0, 0).box('neon', '#7fdbe8', 0.5, 0.3, 0.03, 0, 1.12, 0.3, 0, -0.4).box('solid', '#8f2c1c', 0.7, 0.45, 0.1, 0, 1, 0.22, 0, -0.4); r.block(1.9, 1.4, 0, 0.2);
            r.piece(q => { q.tube('solid', '#22252f', 0.5, 0.3, 0, 0, 0, 'x', 20).tube('solid', '#c3cad9', 0.27, 0.34, 0, 0, 0, 'x', 12); for (let i = 0; i < 5; i++) q.box('solid', '#5b6380', 0.36, 0.07, 0.07, 0, Math.sin(i * 1.257) * 0.17 - 0.035, Math.cos(i * 1.257) * 0.17); }, 0, 0.95, 0.75, (o, t) => { o.rotation.order = 'YXZ'; o.rotation.x = t * 1.4; }); const wheel = r.spot('wrench', 0, 1.75);
            // motor na jeřábku
            r.set(2.2, 4.3); r.k.box('solid', '#ffc21a', 0.14, 2.4, 0.14, 0, 0, -0.5).box('solid', '#ffc21a', 0.14, 0.14, 1.5, 0, 2.3, 0.1).box('solid', '#ffc21a', 1.1, 0.1, 0.12, 0, 0, -0.5).box('solid', '#ffc21a', 0.12, 0.1, 1.4, -0.5, 0, 0).box('solid', '#ffc21a', 0.12, 0.1, 1.4, 0.5, 0, 0); r.block(1.3, 1.6);
            r.piece(q => q.box('solid', '#2a3040', 0.03, 0.9, 0.03, 0, -0.95, 0).box('solid', '#8a93ab', 0.7, 0.5, 0.5, 0, -1.45, 0).box('solid', '#5b6380', 0.5, 0.2, 0.36, 0, -0.98, 0).tube('solid', '#2a3040', 0.12, 0.8, 0, -1.2, 0, 'x', 10), 0, 2.32, 0.6, (o, t) => { o.rotation.z = Math.sin(t * 0.9) * 0.06; });
            for (let i = 0; i < 1 + L; i++) { const t = r.set(-3.9 + Math.floor(i / 2) * 1.1, 4.7); for (let j = 0; j < 3; j++) t.cyl('solid', '#2c303c', 0.46, 0.46, 0.27, 0, ((i % 2) * 3 + j) * 0.28, 0, 16); if (!(i % 2)) r.block(1, 1); }
            if (L > 2) r.screen('service', 2.6, 1.6, 3, 0.4, 2.8, 0.17);
            const M = (h, c, s, o) => houseLook(h, c, s, '#38bdf8', '#1f3f78', { vest: '#ffd166', ...o });
            r.who('Lojza · mistr dílny', M('short', 5, 0, { cap: '#1f3f78' }), under, ['Dobrý den, vítej v dílně!', () => { const q = houseBroken(); return q ? q.isBroken ? `${q.model} má poruchu. Vydrž, spravíme to.` : `${q.model} je na kontrole. Vypadá dobře.` : 'Všechna auta jsou v pořádku.'; }, 'Zvedák jede pomalu nahoru a pomalu dolů.', () => `Naše dílna má úroveň ${numOr(state.hq.workshop, 0)}.`]);
            if (L > 1) r.who('Kája · kola', M('bun', 1, 1), wheel, ['Tohle kolo se točí rovně. Přesně tak to má být.', 'Vyvážené kolo se neklepe.', 'Venku mám celou hromadu pneumatik.']);
            r.who('Pepa · motory', M('bald', 2, 2), bench, ['Mám tu všechny klíče srovnané podle velikosti.', 'Motor visí na jeřábku. Nic mu není.', roomWeather]);
            if (L > 3) r.who('Milena · elektrika', M('long', 3, 1, { glasses: true }), bench2, ['Opravuju světla. Už zase svítí.', 'Červený drát patří k červenému.']); if (L > 4) r.who('Honza · učeň', M('curly', 0, 3), null, ['Učím se to tady. Baví mě to.', 'Dneska jsem poprvé vyměnil kolo!']);
            void side;
        } },

    warehouse: { color: '#ffc21a', floor: '#a4a9b8', wall: '#ece7da', plan: ['swssws', 'sswwss', 'ssssss', 'sswwss'], size: [8.2, 7.2], high: 5.4, view: [0.3, 0.72], clock: [2, 0],
        mark: () => Math.round(HOUSES.warehouse.full() * 5), full: () => { const s = state.warehouse && state.warehouse.stock || {}; return Object.keys(houseGoods).reduce((a, k) => a + numOr(s[k], 0), 0) / Math.max(1, getWarehouseCapacity()); },
        note: () => { const f = HOUSES.warehouse.full(); return f > 0.8 ? 'Regály jsou skoro plné.' : f > 0.1 ? 'Zboží přichází a zase odchází.' : 'V regálech je hodně volného místa.'; },
        build(r, L) {
            const f = 0.25 + this.full() * 0.75; for (let i = 0; i < 3; i++) houseRack(r, -6.3 + i * 3.6, -6.4, 0, 3.4, f, i); for (let i = 0; i < Math.min(2, L); i++) houseRack(r, -5.7 + i * 3.6, -1.7, 0, 3.4, f, i + 4);
            houseBelt(r, 5.6, -0.4, -Math.PI / 2, 9.6, 7);
            r.set(-0.9, -4.1); r.block(12.4, 2.5); for (const z of [-1.2, 1.2]) r.k.box('solid', '#ffc21a', 12, 0.012, 0.1, 0, 0.005, z);
            // ještěrka vozí palety od regálu k pásu
            const P = BASE_PAL; r.piece(k => k.box('solid', P.gold, 1, 0.75, 1.6, 0, 0.25, -0.2).box('solid', P.gold, 1.05, 0.08, 1.4, 0, 2.05, -0.15).box('solid', '#2456a8', 0.5, 0.6, 0.3, 0, 0.95, -0.25).ball('solid', '#e8b58c', 0.2, 0, 1.75, -0.25).box('solid', P.steel, 0.1, 2, 0.1, -0.3, 0.1, 0.75).box('solid', P.steel, 0.1, 2, 0.1, 0.3, 0.1, 0.75).tube('solid', P.black, 0.26, 1.1, 0, 0.26, 0.4, 'x', 10).tube('solid', P.black, 0.26, 1.1, 0, 0.26, -0.7, 'x', 10).box('solid', P.black, 0.08, 1.2, 0.08, -0.45, 0.95, -0.8).box('solid', P.black, 0.08, 1.2, 0.08, 0.45, 0.95, -0.8).box('solid', P.black, 0.1, 0.06, 1, -0.28, 0.14, 1.3).box('solid', P.black, 0.1, 0.06, 1, 0.28, 0.14, 1.3), 0, 0, 0, (o, t) => { const p = forkAt(t); o.position.x = p.x; o.position.z = -4.1; o.rotation.y = p.a; });
            r.set(0, 0); r.piece(k => k.box('solid', '#a67843', 0.9, 0.12, 0.9, 0, 0, 0).box('solid', '#c99a5f', 0.8, 0.65, 0.8, 0, 0.12, 0).box('solid', '#f4ead2', 0.2, 0.01, 0.8, 0, 0.775, 0), 0, 0.2, 0, (o, t) => { const p = forkAt(t); o.visible = p.load; o.position.x = p.x + Math.sin(p.a) * 1.3; o.position.z = -4.1 + Math.cos(p.a) * 1.3; o.rotation.y = p.a; });
            // jízda tam, otočka, vyložit, jízda zpátky, otočka, naložit
            function forkAt(t) { const c = t % 26, e = q => q * q * (3 - 2 * q), A = -5.6, B = 3.6, h = Math.PI / 2; if (c < 8) return { x: A + (B - A) * e(c / 8), a: h, load: true }; if (c < 10) return { x: B, a: h, load: true }; if (c < 13) return { x: B, a: h + Math.PI * e((c - 10) / 3), load: false }; if (c < 21) return { x: B + (A - B) * e((c - 13) / 8), a: -h, load: false }; if (c < 24) return { x: A, a: -h + Math.PI * e((c - 21) / 3), load: false }; return { x: A, a: h, load: true }; }
            const boss = r.desk(-6.3, 3.2, Math.PI / 2, { mon: 2, w: 2.2, screen: '#ffd166' }); r.screen('stock', 3.2, 2, 3, 2.6, 1.7, 0.17);
            const k = r.set(1, 3.2); k.box('solid', '#8a5a3a', 3, 0.08, 1.2, 0, 0.82, 0).box('solid', '#5b6380', 2.6, 0.8, 0.9, 0, 0, 0).box('solid', '#c99a5f', 0.7, 0.5, 0.6, -0.9, 0.9, 0).box('solid', '#d8b27c', 0.5, 0.36, 0.5, 0, 0.9, 0.1).cyl('solid', '#c8452f', 0.12, 0.12, 0.1, 0.7, 0.9, 0, 12); r.block(3, 1.2); const pack = r.spot('mix', -0.9, 0.95), pack2 = r.spot('mix', 0.6, 0.95);
            r.set(5.6, 0); const load = r.spot('hold', -1.05, 2.6, Math.PI / 2); r.spot('look', 1.05, 1.6, -Math.PI / 2); r.set(-5.7, -1.7); r.spot('look', 0, 1.1); r.spot('look', 3.4, 1.1);
            for (let i = 0; i < 2; i++) { const q = r.set(-2 + i * 1.6, 6); q.box('solid', '#a67843', 1.2, 0.14, 1.2, 0, 0, 0); for (let j = 0; j < 1 + (L + i) % 3; j++) q.box('solid', j % 2 ? '#d8b27c' : '#c99a5f', 1.1, 0.6, 1.1, 0, 0.14 + j * 0.6, 0); r.block(1.2, 1.2); }
            if (numOr(state.warehouse && state.warehouse.cold_storage, 0) > 0) { const q = r.set(7.2, 5.4); q.box('solid', '#e8f6fb', 1.6, 2.4, 2.4, 0, 0, 0).box('solid', '#8be3f0', 0.05, 2, 1.1, -0.82, 0.1, 0).box('neon', '#38bdf8', 0.06, 0.12, 1.6, -0.83, 2.15, 0); r.block(1.6, 2.4); }
            r.coffee(-6.6, 6.7, Math.PI);
            const S = (h, c, s, o) => houseLook(h, c, s, '#2456a8', '#2a3350', { vest: '#ffd166', ...o });
            r.who('Dana · vedoucí skladu', S('bun', 1, 1, { headset: true }), boss, ['Dobrý den, vítej ve skladu!', () => { const s = state.warehouse && state.warehouse.stock || {}, n = Object.keys(houseGoods).reduce((a, q) => a + numOr(s[q], 0), 0); return n ? `V regálech je ${n.toLocaleString('cs-CZ')} kusů zboží.` : 'Regály čekají na první zboží.'; }, 'Ještěrka jezdí pořád stejnou cestou. Je to bezpečné.']);
            r.who('Ota · balení', S('bald', 2, 0), pack, ['Zabalím krabici, zalepím a pošlu dál.', 'Páska musí držet rovně.']); if (L > 1) r.who('Lída · nakládka', S('long', 3, 1), load, ['Krabice jedou po pásu jedna za druhou.', 'Počítám je. Zatím všechno sedí.']);
            if (L > 2) r.who('Mirek · kontrola', S('short', 0, 2, { helmet: '#ffffff' }), null, ['Kontroluju regály. Stojí pevně.', roomWeather]); if (L > 3) r.who('Šárka · balení', S('curly', 4, 0), pack2, ['Křehké věci balím do bublinek.', 'Tahle krabice je lehká jako pírko.']);
        } },

    logistics_center: { sink: true, color: '#6ee7c8', floor: '#5b6785', wall: '#d6efe8', plan: ['wwwwww', 'swwwws', 'ssssss', 'swwwws'], size: [5.4, 4], high: 4.6, view: [0.2, 0.86], clock: [2, 4.6],
        note: () => { const n = roomOnRoad().length; return n ? `Na cestě je ${roomCars(n)}. Každá zásilka má svůj štítek.` : 'Zásilky jsou roztříděné a čekají na jízdu.'; },
        build(r, L) {
            houseBelt(r, 0, -0.9, 0, 9.6, 6 + Math.min(4, L), 0.6);
            for (let i = 0; i < 3; i++) { r.set(-3 + i * 3, -2.6); r.k.box('solid', ['#c8452f', '#2f66b8', '#2f8f6b'][i], 1.6, 1, 1.2, 0, 0, 0).box('solid', '#1f2740', 1.4, 0.05, 1, 0, 0.98, 0).box('solid', '#c99a5f', 0.5, 0.3, 0.5, -0.25, 0.9, 0.1).box('solid', '#d8b27c', 0.45, 0.34, 0.4, 0.35, 0.9, -0.15); r.block(1.6, 1.2); }
            r.set(0, -0.9); const a = r.spot('mix', -3, 0.95), b = r.spot('mix', 0, 0.95), c = r.spot('write', 3, 0.95); r.k.box('solid', '#2a3040', 0.14, 1.5, 0.14, 1.5, 0, 0.62).box('solid', '#2a3040', 0.14, 1.5, 0.14, 1.5, 0, -0.62).box('solid', '#2a3040', 0.3, 0.3, 1.4, 1.5, 1.45, 0).box('neon', '#ff8f8f', 0.05, 0.03, 0.9, 1.5, 1.42, 0); // čtečka štítků
            const boss = r.desk(-3.6, 2.5, Math.PI, { mon: 3, w: 2.4, screen: '#6ee7c8' }); r.screen('list', 2.6, 1.7, 2, 1.4, 2.7, 0.17); r.screen('map', 3, 1.7, 2, -2, 2.7, 0.17); r.plant(4.8, 3.3); r.coffee(2.6, 3.5, Math.PI);
            const S = (h, q, s, o) => houseLook(h, q, s, '#2f9e8a', '#2a3350', o);
            r.who('Iveta · vedoucí centra', S('long', 0, 1, { headset: true }), boss, ['Dobrý den, tady třídíme zásilky!', () => { const v = roomOnRoad()[0]; return v ? `${v.model} teď veze náklad: ${v.job.cargo || 'zásilky'}. Cíl je ${v.job.dest}.` : 'Všechny vozy jsou doma. Třídíme na zítra.'; }, () => `Doručili jsme už ${numOr(state.stats && state.stats.deliveries, 0).toLocaleString('cs-CZ')} zakázek.`]);
            r.who('Radek · třídění', S('short', 2, 2, { cap: '#2a3040' }), a, ['Červená, modrá, zelená. Každá barva má svůj koš.', 'Mám rád, když je všechno srovnané.']); if (L > 1) r.who('Bára · štítky', S('bun', 4, 0), c, ['Lepím štítky, aby se nic neztratilo.', 'Čtečka přečte každý štítek.']);
            if (L > 2) r.who('Tonda · třídění', S('bald', 5, 0, { vest: '#ffd166' }), b, ['Tahle krabice jede do Berlína.', 'Pás jede pořád stejně rychle.']); if (L > 3) r.who('Zuzka · expedice', S('curly', 1, 3, { glasses: true }), null, ['Nesu papíry k autu.', roomWeather]);
        } },

    crypto: { color: '#b48cff', floor: '#2b2d4a', wall: '#4a4380', plan: ['wwwwww', 'swwwws', 'ssssss', 'swwwws'], size: [4.8, 3.4], high: 4.2, view: [0.2, 0.86], clock: [2, 4.1], mark: () => getFarmCount(),
        note: () => { const n = getFarmCount(), k = getRunningServers(); return k === n ? 'Všechny servery běží. Je tu hezky chladno.' : 'Některé servery odpočívají, dokud se to nevyplatí.'; },
        build(r, L) {
            const n = Math.min(8, getFarmCount() + 1); for (let i = 0; i < n; i++) r.rack(-3.9 + (i % 4) * 1.1, i < 4 ? -2.7 : -0.4, 0, i);
            const k = r.set(2.4, -2.8); k.box('solid', '#dfe9f5', 1.5, 2.3, 0.8, 0, 0, 0).box('solid', '#2a3040', 1.2, 1.2, 0.04, 0, 0.8, 0.41); r.block(1.5, 0.8); r.piece(q => { for (let i = 0; i < 4; i++) q.box('solid', '#8be3f0', 0.16, 0.5, 0.03, Math.sin(i * Math.PI / 2) * 0.25, Math.cos(i * Math.PI / 2) * 0.25 - 0.25, 0, 0, 0, -i * Math.PI / 2); }, 0, 1.4, 0.46, (o, t) => { o.rotation.z = t * 1.8; }); // chlazení
            const boss = r.desk(2.4, 0.9, 0, { mon: 3, w: 2.4, screen: '#b48cff', top: '#3a2f63', side: '#2a2350' }); r.screen('farm', 2.2, 1.2, 2, -2.2, 2.4, 0.17); r.plant(4.2, 2.8, 0.9);
            // robot objíždí skříně pořád dokola
            r.set(-0.6, 1.9); r.block(6.6, 1); const way = t => { const p = t * 0.55 % 12, q = p < 6 ? p : 12 - p; return [-3.6 + q, p < 6 ? 1 : -1]; }; let turn = Math.PI / 2;
            r.piece(q => q.cyl('solid', '#eef1f7', 0.3, 0.36, 0.6, 0, 0.12, 0, 16).ball('solid', '#eef1f7', 0.28, 0, 0.86, 0).box('solid', '#15171f', 0.4, 0.18, 0.1, 0, 0.78, 0.22).box('neon', '#7fdbe8', 0.08, 0.08, 0.02, -0.09, 0.83, 0.28).box('neon', '#7fdbe8', 0.08, 0.08, 0.02, 0.09, 0.83, 0.28).cyl('solid', '#5b6380', 0.02, 0.02, 0.3, 0, 1.1, 0, 6).ball('neon', '#ffc21a', 0.05, 0, 1.42, 0).tube('solid', '#2a3040', 0.12, 0.7, 0, 0.12, 0, 'x', 10), 0, 0, 0, (o, t, dt) => { const [x, d] = way(t); o.position.x = x; o.position.z = 1.9; turn += baseWrap(d * Math.PI / 2 - turn) * Math.min(1, dt * 3); o.rotation.y = turn; });
            r.set(-2.2, -1.5); r.spot('look', 0, 0); r.spot('hold', 1.4, 0);
            r.who('Kuba · správce serverů', houseLook('curly', 1, 0, '#7a5cc4', '#2a2350', { glasses: true, headset: true }), boss, ['Dobrý den, tady bydlí počítače!', () => `Teď běží ${getRunningServers()} z ${getFarmCount()} serverů.`, () => 'Farma dnes ' + (getFarmProfit() > 0 ? `vydělává ${kc(getFarmProfit())} za den.` : 'šetří proud a čeká.'), 'Robot se jmenuje Bzuk. Hlídá teplotu.']);
            if (L > 2) r.who('Nela · technika', houseLook('bun', 3, 1, '#38bdf8', '#2a2350', { vest: '#b48cff' }), null, ['Kontroluju kontrolky. Zelená je dobrá.', 'Servery nemají rády teplo.', 'Bzuk mi vždycky uhne.']);
        } },

    carwash: { color: '#7fdbe8', floor: '#8fc3d8', wall: '#dff3f8', plan: ['wwwwww', 'ssssss', 'wwwwww', 'ssssss'], size: [6, 3.6], at: [0, 0.7], high: 4.6, view: [0.35, 0.68], clock: [3, 2.6],
        mark: () => { const v = HOUSES.carwash.car(); return v ? v.id : ''; }, car: () => houseCars().filter(v => v.type === 'van').sort((a, b) => numOr(a.cleanliness, 100) - numOr(b.cleanliness, 100))[0],
        note: () => state.carwash && state.carwash.waxActivated ? 'Dneska přidáváme i vosk.' : 'Kartáče jezdí tam a zpátky.',
        build(r, L) {
            const v = this.car(), z = -0.9; r.truck(v ? houseModel(v) : { type: 'van', model: 'Dodávka' }, -0.4, z, Math.PI / 2); r.set(-0.4, z); r.block(8.6, 3.6); r.rug(-0.4, z, 8.4, 3.2, '#6aa9c4'); for (const s of [-1, 1]) r.k.box('solid', '#5b6380', 8.4, 0.03, 0.12, 0, 0, s * 1.62);
            const slide = t => Math.sin(t * 0.32) * 3.1, brush = q => { for (let a = 0; a < 6; a++) q.box('solid', a % 2 ? '#ff6bb5' : '#38bdf8', 0.3, 2.5, 0.7, Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, a); };
            r.piece(q => { for (const s of [-1, 1]) q.box('solid', '#eef1f7', 0.7, 3.2, 0.3, 0, 0, s * 1.75); q.box('solid', '#2aa8c9', 0.9, 0.5, 3.9, 0, 3.1, 0).box('neon', '#7fdbe8', 0.92, 0.08, 3.92, 0, 3.06, 0); }, 0, 0, 0, (o, t) => { o.position.x = -0.4 + slide(t); });
            for (const s of [-1, 1]) r.piece(brush, 0, 0.15, s * 1.28, (o, t) => { o.position.x = -0.4 + slide(t); o.rotation.y = s * t * 2.6; });
            r.piece(q => { for (let a = 0; a < 6; a++) q.box('solid', a % 2 ? '#ff6bb5' : '#38bdf8', 0.62, 0.2, 2, 0, -0.1, 0, 0, 0, a * Math.PI / 6); }, 0, 2.72, 0, (o, t) => { o.position.x = -0.4 + slide(t); o.rotation.z = t * 2.6; });
            for (let i = 0; i < 12; i++) r.piece(q => q.ball('solid', i % 3 ? '#ffffff' : '#dff6ff', 0.13 + (i % 4) * 0.04, 0, 0, 0), 0, 0, 0, (o, t) => { const p = (t * 0.22 + i * 0.37) % 1; o.position.set(-0.4 + slide(t - p * 2.4) + Math.sin(i * 2.4) * 0.8, ROOM_Y + 0.4 + p * 2.4, z + Math.cos(i * 1.7) * 1.5); o.scale.setScalar(Math.sin(p * Math.PI) + 0.001); }); // bublinky
            const k = r.set(4.9, 1.6, -Math.PI / 2); k.box('solid', '#eef1f7', 2.4, 0.9, 0.8, 0, 0, 0).box('solid', '#2aa8c9', 2.5, 0.08, 0.9, 0, 0.9, 0); for (let i = 0; i < 5; i++) k.cyl('solid', ['#ff6bb5', '#38bdf8', '#ffc21a', '#62e08a', '#b48cff'][i], 0.12, 0.12, 0.36, -0.9 + i * 0.44, 0.98, 0, 12).cyl('solid', '#ffffff', 0.05, 0.05, 0.1, -0.9 + i * 0.44, 1.34, 0, 8); r.block(2.5, 0.9); const soap = r.spot('mix', 0, 0.95);
            for (let i = 0; i < 2; i++) { const b = r.set(-4.8 + i * 0.9, 2.9); b.cyl('solid', i ? '#ffc21a' : '#38bdf8', 0.28, 0.22, 0.42, 0, 0, 0, 14).cyl('solid', '#ffffff', 0.26, 0.26, 0.06, 0, 0.4, 0, 14); r.block(0.6, 0.6); }
            r.set(-0.4, z); const front = r.spot('point', 1.2, 2.5, Math.PI), rag = r.spot('write', -1.6, 2.4, Math.PI); r.spot('look', 3, 2.6, Math.PI);
            const S = (h, c, s, o) => houseLook(h, c, s, '#2aa8c9', '#1f4f78', { vest: '#7fdbe8', ...o });
            r.who('Vlasta · myčka', S('bun', 5, 0, { cap: '#ffffff' }), front, ['Dobrý den, vítej v myčce!', () => { const q = this.car(); return q ? `Zrovna myjeme ${q.model}. Bude jako nové.` : 'Zrovna myjeme dodávku. Bude jako nová.'; }, 'Kartáče jsou měkké, laku neublíží.', 'Bublinky mám nejradši.']);
            if (L > 1) r.who('Dušan · šampon', S('short', 0, 2), soap, ['Míchám šampon. Voní po citronech.', 'Růžová pěna, nebo modrá? Obě!']); if (L > 3) r.who('Eliška · leštění', S('long', 3, 1), rag, ['Hadříkem ještě přeleštím okna.', 'Čisté auto jede líp.']);
        } },

    fuel_depot: { open: true, color: '#ff8f3a', size: [4.4, 1.55], at: [0, 4.55], view: [0.25, 0.5], show: { x: -51, z: 9.4, w: 14, d: 13, h: 7 },
        note: () => { const f = numOr(state.fuelTank, 0) / Math.max(1, getFuelTankCapacity()); return f > 0.6 ? 'Nafty je dost.' : f > 0.2 ? 'Nafty je tak akorát.' : 'Nafta dochází. Dá se dokoupit přes Spravovat.'; },
        build(r, L) {
            r.set(0, -0.55); for (const x of [-1.3, 1.3]) r.block(0.95, 0.75, x, 0); for (const x of [-3.2, 3.2]) r.block(0.4, 0.4, x, 0); r.block(8, 1, 0, -1.3);
            r.set(-1.3, -0.55); const pump = r.spot('write', 0, 0.85), p2 = r.spot('look', 2.6, 0.85); r.spot('look', 1.3, 0.9, 0); r.set(3.7, 0.7, -0.5).box('solid', '#c8452f', 0.24, 0.55, 0.24, 0, 0, 0).cyl('solid', '#15171f', 0.05, 0.05, 0.14, 0, 0.55, 0, 8); r.block(0.4, 0.4); r.set(-3.8, 0.4, 0.5); r.k.box('solid', '#5b6380', 0.1, 1.2, 0.1, 0, 0, 0); r.screen('fuel', 1.3, 0.8, null, 0, 2, 0); r.block(0.5, 0.3);
            const S = (h, c, s, o) => houseLook(h, c, s, '#ff8f3a', '#2a3350', { vest: '#ffd166', ...o });
            r.who('Jindra · čerpačka', S('short', 1, 0, { cap: '#1c2f63' }), pump, ['Dobrý den, plnou?', () => `V nádrži je ${Math.round(numOr(state.fuelTank, 0)).toLocaleString('cs-CZ')} litrů nafty.`, 'Zelený sloupec na nádrži ukazuje, kolik nafty máme.', 'Nejdřív vypnout motor, potom tankovat.']);
            if (L > 2) r.who('Alena · měření', S('bun', 4, 1, { helmet: '#ffffff' }), p2, ['Měřím hladinu. Všechno sedí.', roomWeather]);
        } },

    relax_zone: { open: true, y: 0.12, color: '#62e08a', size: [5.4, 5.9], view: [0.3, 0.7], show: { x: -20.5, z: -17, w: 12, d: 13, h: 4.6 },
        note: () => { const n = houseDrivers().length; return n ? `Volno má ${housePlural(n, 'řidič', 'řidiči', 'řidičů')}. Tady si odpočinou.` : 'Řidiči jsou na cestě. Zahrada na ně čeká.'; },
        build(r, L) {
            r.set(0, 0); for (const [w, d] of [[4.6, 1.8], [3.8, 3], [3, 3.8], [1.8, 4.6]]) r.block(w, d, 0, 1.5); // kulaté jezírko [[-4.4, 4.6], [4.4, 4.4], [-4.5, -0.6], [4.6, -1], [-4.3, -5], [4.2, -5], [0, 5.2]].slice(0, 2 + L).forEach(([x, z]) => r.block(0.6, 0.6, x, z));
            for (let i = 0; i < L; i++) { const a = i / 5 * Math.PI * 2; r.block(1.5, 1.5, Math.cos(a) * 3.7, 1.5 + Math.sin(a) * 3.2); } for (const x of [-2.2, 2.2]) for (const z of [-5, -2.2]) r.block(0.4, 0.4, x, z);
            const s1 = houseBench(r, -0.9, -2.5, 0), s2 = houseBench(r, -4.7, -2.8, Math.PI / 2, 1.8); r.set(3.1, -0.6, Math.PI); r.k.box('solid', '#2a3040', 1, 0.1, 0.6, 0, 0.8, 0).box('solid', '#2a3040', 0.08, 0.8, 0.08, -0.4, 0, 0).box('solid', '#2a3040', 0.08, 0.8, 0.08, 0.4, 0, 0).box('neon', '#ff8f4a', 0.8, 0.02, 0.4, 0, 0.9, 0); for (let i = 0; i < 4; i++) r.k.tube('solid', '#a4502c', 0.05, 0.3, -0.27 + i * 0.18, 0.95, 0, 'z', 8); r.block(1.1, 0.7); const grill = r.spot('mix', 0, 0.8);
            r.set(0, 1.5); r.spot('look', 0, -2.95, 0); r.spot('look', 2.4, -2.1, -0.85); const fish = r.spot('hold', -2.3, -2.2, 0.8);
            for (let i = 0; i < 3; i++) r.piece(q => q.ball('solid', ['#ff8f3a', '#ffc21a', '#ffffff'][i], 0.16, 0, 0, 0, 0.6).box('solid', ['#ff8f3a', '#ffc21a', '#ffffff'][i], 0.03, 0.14, 0.2, 0, -0.06, -0.2), 0, 0.2, 0, (o, t) => { const a = t * (0.28 + i * 0.05) + i * 2.1, q = 0.9 + i * 0.4; o.position.x = Math.cos(a) * q; o.position.z = 1.5 + Math.sin(a) * q; o.rotation.y = -a; }); // rybičky
            r.who('Marcel · gril', houseLook('short', 2, 0, '#ffffff', '#2a3350', { apron: '#c8452f', cap: '#ffffff' }), grill, ['Dobrý den! Griluju klobásy.', 'Ještě chvilku a budou hotové.', 'V zahradě je klid. To se hezky odpočívá.']);
            const d = houseDrivers(), look = i => houseLook(['long', 'short', 'curly', 'bald'][i], [1, 0, 4, 5][i], i, ['#7a4fc0', '#2f9e5f', '#ff8f3a', '#38bdf8'][i], '#3a4468'), seats = [s1[0], s2[0], fish, s1[1]];
            seats.slice(0, Math.min(4, 1 + L)).forEach((s, i) => r.who(d[i] ? d[i].name : ['Olga · účtárna', 'Vašek · sklad', 'Petra · věž', 'Luboš · správa'][i], look(i), s, [['Sedím a poslouchám vodu.', 'Slunce hřeje. Mám pauzu.', 'Krmím rybičky. Jsou tři.', 'Povídáme si o cestách.'][i], d[i] ? 'Po odpočinku se jezdí líp.' : 'Mám polední pauzu.', roomWeather]));
        } },

    gravel: { open: true, color: '#b9ac97', size: [0.95, 4.4], at: [9, -1], view: [-0.35, 0.85], show: { x: -21, z: -5, w: 19, d: 13, h: 5 },
        note: () => getGravel() ? 'Bagr přehrabuje štěrk. Sklopka si pro něj přijede.' : 'Hromada je prázdná. Štěrk přiveze lom.',
        build(r, L) {
            houseCone(r, -0.4, 3.6); houseCone(r, 0.35, -3.9); r.set(0, 0); const a = r.spot('point', 0, 1.4, -Math.PI / 2), b = r.spot('hold', 0.1, -1.6, -Math.PI / 2); r.spot('look', 0, 2.8, -Math.PI / 2); r.spot('look', 0, -2.9, -Math.PI / 2);
            const S = (h, c, s, o) => houseLook(h, c, s, '#8a5a3a', '#2f4a8a', { vest: '#ffd166', helmet: '#ffc21a', ...o });
            r.who('Vratislav · štěrkovna', S('short', 5, 0), a, ['Dobrý den! Tohle je naše hromada štěrku.', () => `Je tu ${getGravel().toLocaleString('cs-CZ')} tun štěrku.`, 'Bagr otáčí rameno pomalu, ať nikoho neohrozí.', 'Štěrk jezdí na stavby silnic.']); r.who('Jolana · váha', S('bun', 3, 1, { helmet: '#ffffff' }), b, ['Vážím každé auto. Všechno sedí.', 'Kamínky jsou malé i velké.', roomWeather]);
        } },

    port_hub: { open: true, color: '#7fdbe8', size: [2.7, 6], at: [-11.4, 22], view: [-0.62, 0.6], show: { x: 48.5, z: -9, w: 32, d: 42, h: 9 }, hi: 'Zatroubit', act: (X, api) => api.horn(), hint: 'Klepnutím na loď zahouká. ',
        note: X => { const f = X.fleet, s = f.sea; return s ? s.state === 'out' ? `${s.n} odplouvá na zakázku.` : `${s.n} se vrací do přístavu.` : f.ships.length ? 'Jeřáb překládá kontejnery.' : 'Všechny lodě jsou na moři. Čekáme na ně.'; },
        build(r, L, X) {
            r.set(-1.2, -1.6); r.block(2.5, 3.7); r.set(0, 0); r.k.box('solid', '#8a5a3a', 1.1, 0.7, 0.9, 1.9, 0, -4.6).box('solid', '#a67843', 0.8, 0.5, 0.7, 1.9, 0.7, -4.6); r.block(1.1, 0.9, 1.9, -4.6); for (let i = 0; i < 3; i++) r.k.add('solid', '#d8b27c', new r.T.TorusGeometry(0.36 - i * 0.02, 0.07, 6, 18), -1.7, 0.08 + i * 0.12, 3.9, Math.PI / 2); r.block(0.9, 0.9, -1.7, 3.9); // bedna a lano
            r.set(1.7, 0); const a = r.spot('point', 0, -1.6, Math.PI / 2), b = r.spot('hold', 0, 1.2, Math.PI / 2); r.spot('look', 0, 3.4, Math.PI / 2); r.spot('look', -1.4, 5, Math.PI / 2 + 0.6); r.spot('call', -1, 1.8, 0.6); const bench = houseBench(r, -1.9, 1.6, Math.PI / 2, 1.8);
            const S = (h, c, s, o) => houseLook(h, c, s, '#1c4f7a', '#2a3350', o);
            r.who('Kapitán Neptun · přístav', houseLook('short', 5, 0, '#1c2f63', '#ffffff', { cap: '#ffffff', badge: true, tie: '#ffc21a' }), a, ['Dobrý den, vítej v přístavu!', () => { const f = X.fleet, n = f.ships.length; return n ? `U mola máme ${housePlural(n, 'loď', 'lodě', 'lodí')}.` : 'Molo je prázdné. Lodě jsou na moři.'; }, 'Lodě plují skalní bránou na širé moře.', () => { const s = X.fleet.ships[0]; return s ? `Tohle je ${s.n}. Krásná loď.` : 'Až loď připluje, uslyšíš houkačku.'; }]);
            r.who('Rút · jeřáb', S('bun', 1, 1, { vest: '#ff8f3a', helmet: '#ffc21a', headset: true }), b, ['Říkám jeřábu, který kontejner je na řadě.', 'Jeden nahoru, druhý dolů. Pěkně popořadě.', () => X.fleet.crane.job ? X.fleet.crane.job.out ? 'Teď vykládáme loď.' : 'Teď nakládáme loď.' : 'Jeřáb si na chvíli odpočinul.']);
            if (L > 1) r.who('Bořek · vazač', S('bald', 2, 2, { vest: '#ffd166', helmet: '#ffffff' }), null, ['Vážu lodě k molu. Uzel musí držet.', 'Slyšíš racky?', roomWeather]); if (L > 3) r.who('Naďa · posádka', S('long', 3, 0, { top: '#eef1f7' }), bench[0], ['Mám volno, než loď vypluje.', 'Na moři je vidět spousta hvězd.']);
        } },

    airport_hangar: { open: true, color: '#8fa8ff', size: [7, 2.4], at: [40, 8.8], view: [2.72, 0.5], show: { x: -13, z: -43, w: 52, d: 26, h: 6 }, hi: 'Vzlétnout', act: (X, api) => api.flight(), hiOff: X => !!X.fleet.air || X.fleet.tugAway, hint: '',
        note: X => { const f = X.fleet, p = f.air; return p ? `${p.n} ${f.what()}.` : f.planes.length ? 'Dráha je volná.' : 'Všechna letadla jsou na cestě.'; },
        build(r, L, X) {
            const s = houseBench(r, 3.6, 1.4, Math.PI, 2.2); r.set(-5.4, 0.9); r.k.cyl('solid', '#5b6380', 0.05, 0.3, 1.1, 0, 0, 0, 10).tube('solid', '#2f66b8', 0.13, 0.7, 0, 1.25, 0, 'z', 12); r.block(0.6, 0.6); const scope = r.spot('film', 0, 0.75); houseCone(r, -6.5, -2); houseCone(r, 6.4, -2);
            r.set(0, -1.7); const a = r.spot('point', -1.8, 0), b = r.spot('hold', 1.4, 0); r.spot('look', 4.8, 0.2); r.spot('call', -4, 0.4); r.spot('look', 0, 1.6);
            r.who('Aleš · letiště', houseLook('short', 0, 0, '#1c2f63', '#2a3350', { vest: '#ff8f3a', headset: true }), a, ['Dobrý den, vítej na letišti!', () => { const f = X.fleet; return f.air ? `${f.air.n} ${f.what()}.` : f.planes.length ? 'Dráha je volná. Může se letět.' : 'Letadla jsou na cestě. Vrátí se.'; }, 'Tahač vytlačí letadlo na dráhu a vrátí se.', roomWeather]);
            r.who('Kapitánka Andrea', houseLook('bun', 1, 1, '#ffffff', '#1c2f63', { tie: '#1c2f63', cap: '#1c2f63', badge: true }), b, ['Ráda letím nad celou základnou.', () => { const p = X.fleet.planes[0]; return p ? `${p.n} je připravené.` : 'Čekám na svoje letadlo.'; }, 'Z letadla vypadá věž jako stavebnice.']);
            if (L > 1) r.who('Vilém · pozorovatel', houseLook('bald', 5, 0, '#62b08a', '#3a4468', { glasses: true }), scope, ['Dívám se dalekohledem na dráhu.', 'Každé letadlo si zapisuju do sešitu.']); if (L > 2) r.who('Jitka · na výletě', houseLook('long', 3, 2, '#ff6bb5', '#3a4468'), s[0], ['Přišla jsem se podívat na letadla.', 'To je krása, když vzlétnou!']); if (L > 4) r.who('Oskar · na výletě', houseLook('curly', 0, 3, '#ffc21a', '#2f4a8a'), s[1], ['Mám rád ten zvuk.', 'Kolik má letadlo kol?']);
        } },

    bus_terminal: { open: true, y: 0.2, color: '#62e08a', size: [3.3, 2.7], at: [-5.6, 1.35], view: [-0.5, 0.5], show: { x: 32.5, z: 34, w: 18, d: 11, h: 5 },
        note: () => { const n = (state.buses || []).length; return n ? `Jezdí tu ${housePlural(n, 'autobus', 'autobusy', 'autobusů')}. Lidé čekají v pořádku na svůj spoj.` : 'Zatím tu není žádný autobus.'; },
        build(r, L) {
            const s = houseBench(r, -1.6, -0.6, 0), s2 = houseBench(r, 0.9, -0.6, 0); r.block(0.4, 0.4, -4.4, -2.2); r.set(-2.9, 1.2, 0.5); r.k.box('solid', '#5b6380', 0.1, 1.2, 0.1, 0, 0, 0); r.screen('buses', 1.4, 1, null, 0, 2.3, 0); r.block(0.6, 0.3); r.set(0, 0); r.k.cyl('solid', '#2f8f6b', 0.22, 0.18, 0.6, 2.7, 0, -0.7, 12); r.block(0.5, 0.5, 2.7, -0.7);
            const a = r.spot('talk', 2.5, 1.1, Math.PI / 2 - 0.5), b = r.spot('read', -0.4, 1.5, 0), c = r.spot('coffee', 1.1, 1.7, 0.5); r.spot('look', -1.8, 1.7, 0); r.spot('look', 0.4, 0.5, 0);
            r.who('Ruda · výpravčí', houseLook('short', 5, 0, '#2f9e5f', '#1c2f63', { cap: '#1c2f63', badge: true }), a, ['Dobrý den, vítej na nádraží!', () => { const n = (state.buses || []).length; return n ? `Máme ${housePlural(n, 'autobus', 'autobusy', 'autobusů')}.` : 'První autobus tu bude brzy.'; }, 'Autobus odjíždí přesně podle tabule.', roomWeather]);
            r.who('Paní Hedvika', houseLook('bun', 5, 1, '#7a4fc0', '#3a4468', { glasses: true }), s[0], ['Jedu za vnoučaty do Brna.', 'Mám pro ně buchty.']); r.who('Matyáš', houseLook('curly', 1, 2, '#ff8f3a', '#2f66b8'), b, ['Čtu si, než přijede autobus.', 'Tahle kniha je o kamionech.']);
            if (L > 1) r.who('Lucka', houseLook('long', 3, 0, '#38bdf8', '#2a3350'), s2[1], ['Jedu na výlet k moři.', 'Sedím ráda u okna.']); if (L > 3) r.who('Pan Karel', houseLook('bald', 5, 1, '#8a5a3a', '#2a3350', { cap: '#5b6380' }), c, ['Dávám si čaj a čekám.', 'Autobus jede vždycky na čas.']);
        } }
};
