// ============================================================
// CEDULE, BILLBOARD, SPOJLER A POLEP AUT
// SIGN_BUILD.billboard(k, druh)      billboard k silnici, plakát patří na SIGN_FACE.billboard. druh = čím svítí lampy ('lit', na stole mapy 'win')
// SIGN_BUILD.cedule(k, stupen)       firemní cedule 1 až 4: dřevěná, plechová, zděná se světly, velký svítící poutač
// SIGN_BUILD.spojler(k, v)           díl navíc na hotové auto, sedne podle modelu. Bez v se postaví na střechu běžného tahače.
// Nápisy a znak jsou v obrázku styl/polep_jirstan.webp, šest tvarů v šesti barvách se k nim dokreslí. Všechny polepy jednoho auta jsou jedna síť, tedy jedno kreslení navíc.
// companyWrap(T, v, part, mats)      polep auta, tvar a barva podle getWrapPick(v): part 'cab' | 'trailer'. null = na tohle auto se nic nelepí
// signNames(T, stupen)               nápis na ceduli
// Načíst za dodavky3d.js a navesy3d.js. Modely aut se nemění.
// ============================================================

// Výřezy v obrázku 2048 × 1024: [x, y, šířka, výška]
const WRAP_PARTS = { navesPruh: [0, 0, 1594, 440], skrinPruh: [0, 448, 1024, 260], dodavkaPruh: [1032, 448, 1016, 306], jmeno: [1032, 762, 1016, 200], logistics: [56, 724, 588, 130], znak: [708, 764, 208, 208] };

// Co se kam lepí: [výřez, šířka, výška, x od středu, y středu, z středu]. Pořadí je odspodu nahoru.
const WRAP_PLACE = {
    naves: [['navesPruh', 9.55, 2.64, 1.287, 2.53, -3.05], ['jmeno', 6.7, 1.319, 1.29, 3.02, -1.85], ['logistics', 2.6, 0.574, 1.29, 2.06, -0.1]],
    skrin: [['skrinPruh', 5.5, 1.4, 1.262, 2.7, -1.32], ['jmeno', 3.9, 0.768, 1.266, 2.98, -0.78]],
    dodavka: [['dodavkaPruh', 3.5, 1.054, 1.016, 1.48, -0.78], ['jmeno', 2.15, 0.423, 1.02, 1.77, -0.82]]
};
// Znak na dveřích kabiny: [velikost, x, y, z] podle tvaru kabiny
const WRAP_DOOR = { euro: [0.62, 1.216, 1.62, 6.12], bonnet: [0.56, 1.13, 1.32, 5.45], aero: [0.56, 1.204, 1.42, 5.04], heavy: [0.6, 1.216, 1.68, 5.55], solo: [0.46, 1.184, 1.44, 3.22] };
const WRAP_LOFT = ['Ford Transit Custom', 'Renault Master']; // nižší střechy, jméno je o kousek níž

function getWrapList(v, part = 'cab') {
    if (!v || v.paint || v.convoy) return null;
    if (part === 'trailer') return ['curtain', 'mega', 'cold'].includes(getTrailerKind(v.trailer)) ? WRAP_PLACE.naves : null;
    const look = getTruckLook(v.model, v.color); if (!look) return null;
    if (v.type === 'van') return WRAP_LOFT.some(n => String(v.model).startsWith(n)) ? WRAP_PLACE.dodavka.map(p => p[0] === 'jmeno' ? ['jmeno', 2.1, 0.413, p[3], 1.7, p[5]] : p) : WRAP_PLACE.dodavka;
    const [s, x, y, z] = WRAP_DOOR[v.type === 'solo' ? 'solo' : look.shape || 'euro'] || WRAP_DOOR.euro, door = ['znak', s, s, x, y, z];
    return v.type === 'solo' && !look.tipper ? [...WRAP_PLACE.skrin, door] : [door];
}

// Jedna síť pro oba boky. Pruhy míří vždy dopředu, písmo se na druhém boku nezrcadlí. sides = [-1] jen levý bok (rozhrnutý návěs)
const wrapGeos = {};
function wrapGeometry(T, list, dz = 0, sides = [-1, 1]) {
    const key = JSON.stringify([list, dz, sides]); if (wrapGeos[key]) return wrapGeos[key];
    const pos = [], nor = [], uv = [];
    for (const s of sides) for (const [n, w, h, x, y, z] of list) {
        const [px, py, pw, ph] = WRAP_PARTS[n], u0 = (px + 1) / 2048, u1 = (px + pw - 1) / 2048, v1 = 1 - (py + 1) / 1024, v0 = 1 - (py + ph - 1) / 1024, text = !n.endsWith('Pruh');
        const a = z + dz - w / 2, b = z + dz + w / 2, [ua, ub] = text && s > 0 ? [u1, u0] : [u0, u1], P = [[a, y - h / 2, ua, v0], [b, y - h / 2, ub, v0], [b, y + h / 2, ub, v1], [a, y + h / 2, ua, v1]];
        for (const i of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const q = P[i]; pos.push(s * x, q[1], q[0]); nor.push(s, 0, 0); uv.push(q[2], q[3]); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return wrapGeos[key] = g;
}

// --- Tvary a barvy polepu ---
// Hráč si vybere tvar a barvu: state.polep = { tvar: 'sipky', barva: 'oranz', stridat: false }. stridat = každé auto jiný tvar.
// Jedno auto může mít vlastní: v.polep = { tvar, barva }.
const WRAP_COLORS = { oranz: ['Oranžová', '#ff6a1f', '#ffc21a', '#14286a'], modra: ['Modrá', '#1f7bff', '#38d6e8', '#14286a'], cervena: ['Červená', '#f0303f', '#ffb01f', '#2a1030'], zelena: ['Zelená', '#17b35f', '#c6ec3a', '#0f3d3a'], ruzova: ['Růžová', '#ff3d8f', '#ffb13d', '#4a1a78'], fialova: ['Fialová', '#7c4dff', '#4fe0d0', '#26125e'] };
// Každý tvar kreslí na plochu šířky W a výšky 1, vzadu je x = 0, dopředu roste. f(barva, body) vyplní mnohoúhelník.
const WRAP_SHAPES = {
    sipky: ['Šipky', (W, f, [a, b, c]) => { // velké šipky míří dopředu
        const sip = (x, w, q, col) => f(col, [[x, 0.5 - q], [x + w, 0.5 - q], [x + w + q * 0.8, 0.5], [x + w, 0.5 + q], [x, 0.5 + q], [x + q * 0.8, 0.5]]);
        f(c, [[0, 0.9], [W * 0.97, 0.9], [W, 0.95], [W * 0.97, 1], [0, 1]]); f(a, [[0, 0], [0.16, 0], [0.56, 0.5], [0.16, 1], [0, 1]]); sip(0.3, 0.2, 0.5, b); sip(0.64, 0.16, 0.5, a); sip(0.93, 0.07, 0.5, c);
    }],
    blesk: ['Blesk', (W, f, [a, b, c]) => { // blesk přes celý bok
        const k = W * 0.985, z = d => [[0, 0.1 + d], [W * 0.27, 0.34 + d], [W * 0.235, 0.52 + d], [W * 0.56, 0.66 + d], [W * 0.53, 0.78 + d], [k, 0.97]], low = [[W * 0.48, 1], [W * 0.505, 0.9], [W * 0.17, 0.82], [W * 0.205, 0.64], [0, 0.55]];
        f(c, [[0, 0.3], [W * 0.2, 0.6], [W * 0.16, 0.88], [W * 0.48, 1], [0, 1]]); f(a, [...z(0), ...low]); f(b, [[0, 0.24], [W * 0.215, 0.42], [W * 0.18, 0.595], [W * 0.5, 0.745], [W * 0.475, 0.835], [W * 0.8, 0.955], [W * 0.5, 0.875], [W * 0.525, 0.79], [W * 0.195, 0.655], [W * 0.225, 0.485], [0, 0.36]]);
    }],
    hvezdy: ['Hvězdy', (W, f, [a, b, c]) => { // velká hvězda a za ní menší
        const hv = (x, y, q, col, t = 0) => f(col, Array.from({ length: 10 }, (_, i) => { const u = t + i * Math.PI / 5 - Math.PI / 2, e = i % 2 ? q * 0.46 : q; return [x + Math.cos(u) * e, y + Math.sin(u) * e]; }));
        f(c, [[0, 0.8], [W * 0.5, 0.91], [W, 0.97], [W, 1], [0, 1]]); f(a, [[0, 0.7], [W * 0.5, 0.85], [W * 0.95, 0.95], [W * 0.5, 0.9], [0, 0.79]]); hv(0.5, 0.45, 0.45, a, -0.14); hv(0.5, 0.45, 0.27, b, -0.14); hv(1.12, 0.72, 0.17, b, 0.2); hv(1.52, 0.79, 0.12, a, -0.2); hv(1.86, 0.82, 0.095, b, 0.1); hv(2.16, 0.85, 0.075, a);
    }],
    kostky: ['Kostky', (W, f, [a, b, c]) => { // kostky se dopředu rozletí
        const q = 0.2, n = Math.floor(W / q), deep = [4, 4, 4, 4, 3, 4, 2, 3, 2, 1, 2, 1, 1]; f(c, [[0, 0.92], [W, 0.92], [W, 1], [0, 1]]);
        for (let i = 0; i < n; i++) for (let j = 0; j < (deep[i] || 0); j++) { if (i > 3 && (i * 5 + j * 3) % 7 === 0) continue; const y = 0.92 - (j + 1) * q * 1.1, d = q * (i < 4 ? 0.5 : 0.5 - Math.min(0.2, (i - 3) * 0.018)), x = (i + 0.5) * q, m = y + q * 0.55; f([a, b, a, c, b][(i * 2 + j * 3) % 5], [[x - d, m - d], [x + d, m - d], [x + d, m + d], [x - d, m + d]]); }
    }],
    plameny: ['Plameny', (W, f, [a, b, c]) => { // plameny od předku dozadu
        const jaz = (h, s) => { const p = [[W, 1], [W, 1 - 0.2 * h]], t = [[0.9, 0.5, 0.18], [0.69, 0.32, 0.27], [0.45, 0.16, 0.36], [0.2, 0.05, 0.3]]; let [x, y] = p[1]; for (const [k, tip, low] of t) { const X = W * k, T0 = 1 - (1 - tip) * h, L = 1 - low * h, B = X - W * 0.1 * s; for (let i = 1; i <= 8; i++) { const u = i / 8; p.push([x + (B - x) * u, y + (T0 - y) * Math.pow(u, 1.7)]); } for (let i = 1; i <= 8; i++) { const u = i / 8; p.push([B + W * 0.075 * s * Math.sin(u * Math.PI / 2), T0 + (L - T0) * u]); } [x, y] = p[p.length - 1]; } p.push([0, 1 - 0.1 * h], [0, 1]); return p; };
        f(c, jaz(1, 1)); f(a, jaz(0.78, 1)); f(b, jaz(0.45, 1));
    }],
    zavod: ['Závodní', (W, f, [a, b, c]) => { // šikmé bloky a šachovnice
        const sik = (x, w, col, y = 0) => f(col, [[x + 0.42 * (1 - y), y], [x + w + 0.42 * (1 - y), y], [x + w, 1], [x, 1]]);
        f(a, [[0, 0], [0.55, 0], [0.13, 1], [0, 1]]); sik(0.2, 0.3, c); sik(0.57, 0.14, b); sik(0.78, 0.07, a); f(a, [[0.9, 0.86], [W, 0.86], [W - 0.06, 1], [0.84, 1]]);
        const q = 0.07; for (let i = 0; i < Math.floor((W - 1.05) / q); i++) for (const j of [0, 1]) if ((i + j) % 2) { const x = 0.98 + i * q, y = 0.86 + j * q; f('#ffffff', [[x + 0.03, y], [x + q + 0.03, y], [x + q, y + q], [x, y + q]]); }
    }]
};
const WRAP_PICK = { tvar: 'sipky', barva: 'oranz' }, WRAP_AREAS = ['navesPruh', 'skrinPruh', 'dodavkaPruh'];
function getWrapPick(v) {
    const ok = x => x && WRAP_SHAPES[x.tvar] && WRAP_COLORS[x.barva], own = v && v.polep, firm = typeof state !== 'undefined' && state.polep || {}, p = ok(own) ? own : ok(firm) ? firm : WRAP_PICK;
    if (p === own || !firm.stridat) return p.tvar + '-' + p.barva;
    const list = Object.keys(WRAP_SHAPES), n = [...String(v && v.id || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7); return list[n % list.length] + '-' + p.barva + '-s';
}
function paintWrap(q, tvar, barva) { // nakreslí tvar do tří polí obrázku 2048 × 1024
    const cols = WRAP_COLORS[barva].slice(1);
    for (const n of WRAP_AREAS) {
        const [x, y, w, h] = WRAP_PARTS[n], way = pts => { q.beginPath(); pts.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](p[0] * h, p[1] * h)); q.closePath(); }, todo = [];
        q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); q.translate(x, y); q.lineJoin = 'round';
        WRAP_SHAPES[tvar][1](w / h, (c, pts) => todo.push([c, pts]), cols);
        q.strokeStyle = '#ffffff'; q.lineWidth = h * 0.045; for (const [, p] of todo) { way(p); q.stroke(); } // bílý okraj, aby byl tvar vidět i na autě stejné barvy
        for (const [c, p] of todo) { q.fillStyle = c; way(p); q.fill(); } q.restore();
    }
}

// Nápisy jsou v obrázku, tvary se dokreslí. Ze souboru na disku prohlížeč obrázek do 3D nepustí, tam ať zůstanou dosavadní nápisy (canWrap).
const wrapPic = { src: 'styl/polep_jirstan.webp', img: null, maps: {}, wait: [] };
const canWrap = () => wrapPic.src.startsWith('data:') || location.protocol !== 'file:';
function wrapTexture(T, pick, done) {
    if (!wrapPic.img) { const i = wrapPic.img = new Image(); i.onload = () => { wrapPic.ready = true; wrapPic.wait.splice(0).forEach(f => f()); }; i.src = wrapPic.src; }
    let m = wrapPic.maps[pick];
    if (!m) { const old = Object.keys(wrapPic.maps).filter(k => k !== 'napis'); if (old.length > 9) { wrapPic.maps[old[0]].dispose(); delete wrapPic.maps[old[0]]; } // kdo zkouší barvy, nezaplní paměť
        // střídané polepy mají poloviční rozlišení, aby šetřily paměť telefonu
        const [tvar, barva, half] = pick.split('-'), c = document.createElement('canvas'), k = half ? 0.5 : 1; c.width = 2048 * k; c.height = 1024 * k; m = wrapPic.maps[pick] = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 4;
        const draw = () => { const q = c.getContext('2d'); q.scale(k, k); q.drawImage(wrapPic.img, 0, 0); if (barva) paintWrap(q, tvar, barva); m.needsUpdate = true; }; wrapPic.ready ? draw() : wrapPic.wait.push(draw);
    }
    if (done) wrapPic.ready ? done() : wrapPic.wait.push(done);
    return m;
}
// clip = ořezové roviny scény, glow = svítí i v noci, lesk = pro salon a centrum návěsů, kde se lak leskne, done = překresli, až se obrázek načte
function wrapMaterial(T, { clip = null, glow = false, lesk = false, done } = {}, pick = 'napis') {
    const m = new T[glow ? 'MeshBasicMaterial' : lesk ? 'MeshStandardMaterial' : 'MeshLambertMaterial']({ transparent: true, depthWrite: false, clippingPlanes: clip, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    if (lesk) { m.roughness = 0.45; m.envMapIntensity = 1; }
    m.visible = false; m.map = wrapTexture(T, pick, () => { m.visible = true; if (done) done(); }); return m;
}
// Materiály jedné scény: mats = wrapMaterials(T, {...}), mats(v) vrátí materiál podle toho, jaký polep auto má
function wrapMaterials(T, o) { const all = {}; return v => { const p = getWrapPick(v), old = Object.keys(all); if (!all[p] && old.length > 9) { all[old[0]].dispose(); delete all[old[0]]; } return all[p] = all[p] || wrapMaterial(T, o, p); }; }
function companyWrap(T, v, part, mats, dz = 0, sides) {
    const list = getWrapList(v, part); if (!list) return null;
    const m = new T.Mesh(wrapGeometry(T, list, dz, sides), mats(v)); m.userData.shared = true; m.renderOrder = 1; return m;
}

// Kam patří obrázky na cedulích: [šířka, výška, y středu, z]. Všechny míří na +z, cedule mají totéž i zezadu.
const SIGN_FACE = { billboard: [4.8, 3.2, 4.02, 0.19], cedule: [null, [3.3, 0.65, 1.66, 0.11], [4.5, 0.886, 2.27, 0.16], [6.6, 1.3, 2.02, 0.54], [7.5, 1.476, 6.9, 0.62]] };
// Nápis na ceduli z obou stran, u dvou větších stupňů i znak nebo LOGISTICS
function signNames(T, stupen, mat) {
    const [w, h, y, z] = SIGN_FACE.cedule[stupen], list = [['jmeno', w, h, z, y, 0]];
    if (stupen === 2) list.push(['logistics', 1.8, 0.4, z, 1.7, 0]); if (stupen === 3) list.push(['logistics', 2.7, 0.6, z, 1.1, 0]); if (stupen === 4) list.push(['logistics', 3.4, 0.75, z, 5.76, 0], ['znak', 1.9, 1.9, z, 8.85, 0]);
    const m = new T.Mesh(wrapGeometry(T, list), mat); m.rotation.y = -Math.PI / 2; m.userData.shared = true; m.renderOrder = 1; return m;
}

const SIGN_BUILD = (() => {
    const C = { navy: '#1c2f63', deep: '#14286a', gold: '#ffc21a', orange: '#ff7a1c', pink: '#ff3d77', blue: '#2f6bff', aqua: '#19c3c8', white: '#f4f6fa', steel: '#98a3bd', wood: '#b9783f', plank: '#cf9250', dark: '#262b45', stone: '#c9cfdd', green: '#3f9f5b' };
    const RAIN = [C.gold, C.orange, C.pink, C.blue, C.aqua], both = f => { f(-1); f(1); };
    const bush = (k, x, z, r, c) => k.add('solid', C.green, new k.T.IcosahedronGeometry(r, 0), x, r * 0.75, z).add('solid', c, new k.T.OctahedronGeometry(r * 0.3), x + r * 0.3, r * 1.45, z + r * 0.45);

    // Dvě nohy, deska 3 : 2 v modrém rámu, lávka a tři lampy
    function billboard(k, druh = 'lit') {
        both(s => { k.box('solid', C.steel, 0.24, 2.4, 0.24, s * 1.6, 0, -0.06).box('solid', C.stone, 0.7, 0.18, 0.7, s * 1.6, 0, -0.06); });
        k.box('solid', C.navy, 5.16, 3.56, 0.3, 0, 2.24, 0).box('solid', C.white, 4.86, 3.26, 0.04, 0, 2.39, 0.15);
        k.box('solid', C.orange, 5.3, 0.12, 0.62, 0, 2.14, 0.16).box('solid', C.gold, 5.24, 0.12, 0.36, 0, 5.8, 0);
        for (const x of [-1.6, 0, 1.6]) k.box('solid', C.dark, 0.06, 0.06, 0.62, x, 5.92, 0.3).box(druh, '#fff3c9', 0.5, 0.1, 0.2, x, 5.85, 0.62);
    }

    const CEDULE = [null,
        // Dřevěná tabule na dvou kůlech se stříškou
        k => {
            both(s => k.cyl('solid', C.wood, 0.09, 0.11, 2.2, s * 1.45, 0, 0, 6)); for (let i = 0; i < 3; i++) k.box('solid', i % 2 ? C.plank : '#dba463', 3.1, 0.31, 0.14, 0, 1.18 + i * 0.32, 0, 0, 0, (i - 1) * 0.006);
            k.box('solid', '#8a5a3a', 3.5, 0.08, 0.42, 0, 2.3, 0.17, 0, 0.5).box('solid', '#8a5a3a', 3.5, 0.08, 0.42, 0, 2.3, -0.17, 0, -0.5); bush(k, -1.1, 0.25, 0.3, C.gold); bush(k, 1.15, 0.2, 0.26, C.pink);
        },
        // Plechová tabule s barevnou hranou a truhlíkem
        k => {
            both(s => k.box('solid', C.steel, 0.16, 2.95, 0.16, s * 2.05, 0, 0)); k.box('solid', C.navy, 4.4, 1.5, 0.2, 0, 1.36, 0).box('solid', '#2a62f0', 4.16, 1.26, 0.25, 0, 1.48, 0);
            RAIN.forEach((c, i) => k.box('solid', c, 0.88, 0.14, 0.27, -1.76 + i * 0.88, 2.86, 0)); k.box('solid', C.wood, 3.3, 0.4, 0.6, 0, 0, 0); [C.pink, C.gold, C.orange].forEach((c, i) => bush(k, -1.05 + i * 1.05, 0, 0.36, c));
            for (const x of [-1, 1]) k.box('lit', '#fff3c9', 0.6, 0.08, 0.5, x, 3.0, 0);
        },
        // Nízká zděná zídka se světlou deskou a svítící linkou
        k => {
            k.box('solid', C.stone, 7.2, 0.34, 1.7, 0, 0, 0).box('solid', C.navy, 6.5, 2.66, 0.7, 0, 0.34, 0).box('solid', '#2a62f0', 6.1, 2.16, 0.98, 0, 0.66, 0).box('solid', C.stone, 6.8, 0.2, 1.1, 0, 3.0, 0);
            RAIN.forEach((c, i) => k.box('solid', c, 0.34, 3.5 - i * 0.24, 0.86, 3.5 + i * 0.34, 0.3, 0)); k.box('neon', C.gold, 6.2, 0.1, 1.02, 0, 0.56, 0);
            both(z => { for (const x of [-2, 2]) k.box('lit', '#fff3c9', 0.9, 0.14, 0.2, x, 0.34, z * 0.7); bush(k, z * 3.1, 0.95 * z, 0.42, z > 0 ? C.gold : C.pink); });
        },
        // Vysoký poutač: dva sloupy, svítící rám, kulatý znak nahoře
        k => {
            k.box('solid', C.stone, 7.4, 0.4, 2.4, 0, 0, 0).box('solid', C.navy, 6.6, 0.5, 1.7, 0, 0.4, 0); both(s => k.box('solid', C.navy, 0.62, 7, 0.62, s * 2.2, 0.4, 0).box('neon', C.gold, 0.12, 4.4, 0.66, s * 2.2, 0.9, 0));
            RAIN.forEach((c, i) => k.box('solid', c, 3.74, 0.3, 0.42, 0, 1.5 + i * 0.56, 0));
            k.box('solid', C.navy, 7.3, 2.9, 0.9, 0, 5.06, 0).box('neon', C.gold, 7.46, 0.14, 1.0, 0, 7.96, 0).box('neon', C.orange, 7.46, 0.14, 1.0, 0, 4.94, 0).box('solid', '#2a62f0', 6.9, 2.5, 1.14, 0, 5.26, 0);
            k.tube('neon', C.gold, 1.14, 1.0, 0, 8.85, 0, 'z', 14); both(s => bush(k, s * 3, 0.9 * s, 0.5, s > 0 ? C.pink : C.gold));
        }];

    // Hladký oblouk s vysokou zadní hranou, barevný proužek a svítící linka nahoře. Dodávka a skříňový vůz mají křidélko vzadu.
    function spojler(k, v = {}) {
        const s = getTruckLook(v.model, v.color) || { c: '#f4f6fa', roof: 3.85 }, T = k.T;
        if (v.type === 'van' || v.type === 'solo') {
            const van = v.type === 'van', low = { 'Fiat Ducato': 2.44, 'Ford Transit Custom': 2.24, 'Renault Master': 2.34, 'VW Crafter 35': 2.4, 'MB Sprinter 319': 2.42 }[v.model] || 2.4, y = van ? low : s.tipper ? 3.05 : 3.52, z = van ? -2.3 : s.tipper ? 2.3 : -3.95, w = van ? 1.62 : 2.2, body = v.model === 'MB Sprinter 319' && !v.color ? '#2b2f3a' : s.c;
            both(q => k.box('solid', C.dark, 0.08, 0.24, 0.36, q * w * 0.34, y - 0.04, z)); wing(k, body, w, y + 0.2, z, 0.56); both(q => k.box('solid', body, 0.05, 0.2, 0.6, q * (w / 2), y + 0.12, z).box('solid', C.orange, 0.055, 0.06, 0.6, q * (w / 2), y + 0.27, z)); k.box('neon', '#e0303f', w * 0.5, 0.05, 0.03, 0, y + 0.2, z - 0.3); return;
        }
        const back = { bonnet: [4.68, 5.35, 1.8], aero: [4.74, 5.3, 1.9], heavy: [5.0, 5.2, 1.5] }[s.shape] || [5.12, 5.78, 1.96], [z0, z1, w] = back, y = s.roof - 0.03, top = Math.max(0.42, 4.14 - s.roof);
        // obrys boku [z, výška] vytažený do šířky
        const n = 7, arcs = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [z1 + 0.28 - (z1 + 0.28 - z0 - 0.08) * (1 - Math.cos(a)), top * Math.sin(a)]; }), slab = (c, grow, width, up) => { const p = [[z0, 0], ...arcs.map(([z, h]) => [z + grow, h * up]), [z0, top * up]], g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), { depth: width, bevelEnabled: false }); g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2); k.add('solid', c, g, 0, y, 0); };
        slab(s.c, 0, w, 1); slab(C.gold, 0.012, 0.3, 1.02); slab(C.orange, 0.016, 0.16, 1.03);
        both(q => k.box('solid', C.navy, 0.07, top * 0.92, (z1 - z0) * 0.8, q * (w / 2 + 0.03), y, z0 + (z1 - z0) * 0.42)); k.box('lit', '#fff3c9', w * 0.6, 0.06, 0.05, 0, y + top * 0.97, z0 + 0.34);
    }
    function wing(k, c, w, y, z, d) { const T = k.T, p = [[-d / 2, 0.06], [-d * 0.1, 0.1], [d / 2, 0.02], [d / 2, -0.02], [-d / 2, -0.01]], g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(...q))), { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); k.add('solid', c, g, 0, y, z); }

    return { billboard, cedule: (k, stupen) => CEDULE[stupen](k), spojler };
})();

// Plakát na billboard: pozadí kampaně styl/plakat_<kampaň>.webp, postava nebo auto, heslo a JIRSTAN.
// x = getRunningPoster() z promo.js, bez kampaně null (firemní obrázek). done = překresli scénu.
function posterFace(T, x, done) {
    const W = 768, H = 512, c = document.createElement('canvas'), t = new T.CanvasTexture(c), q = c.getContext('2d'); c.width = W; c.height = H; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const load = src => new Promise(ok => { if (!src || !canWrap()) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    const fit = (i, a, b, w, h, cover) => { const s = Math[cover ? 'max' : 'min'](w / i.width, h / i.height), iw = i.width * s, ih = i.height * s; q.drawImage(i, a + (w - iw) / 2, cover ? b + (h - ih) / 2 : b + h - ih, iw, ih); };
    const words = (text, left, right, top, size) => { // heslo na nejvýš tři řádky, zmenší se, aby se vešlo
        let rows; for (;; size -= 3) { q.font = `900 ${size}px Inter, Arial, sans-serif`; rows = ['']; for (const w of text.split(' ')) { const n = rows.length - 1, r = (rows[n] + ' ' + w).trim(); if (q.measureText(r).width > right - left && rows[n]) rows.push(w); else rows[n] = r; } if (size < 26 || rows.length < 4 && rows.every(r => q.measureText(r).width <= right - left)) break; }
        q.textBaseline = 'top'; q.lineJoin = 'round'; rows.forEach((r, i) => { const y = top + i * size * 1.08; q.lineWidth = size * 0.26; q.strokeStyle = '#14286a'; q.strokeText(r, left, y); q.fillStyle = '#ffffff'; q.fillText(r, left, y); });
    };
    q.fillStyle = '#2a62f0'; q.fillRect(0, 0, W, H);
    Promise.all([load(x ? `styl/plakat_${x.where}.webp` : 'jirstanov/krajina.webp'), load(x && x.kind !== 'mesto' && x.img), load(wrapPic.src)]).then(([back, who, logo]) => {
        if (back) fit(back, 0, 0, W, H, true);
        if (who) fit(who, x.kind === 'auto' ? W * 0.3 : W * 0.5, H * 0.2, x.kind === 'auto' ? W * 0.68 : W * 0.48, H * 0.8 - (x.kind === 'auto' ? 24 : 0));
        words(x ? x.say : 'Jezdíme z Jirstanova', 34, x && x.kind === 'ridic' ? W * 0.56 : W - 34, 30, 70);
        if (logo) { const [a, b, w, h] = WRAP_PARTS.jmeno; q.drawImage(logo, a, b, w, h, 22, H - 92, 380, 75); }
        t.needsUpdate = true; if (done) done();
    });
    return t;
}
// Deska s plakátem, patří do skupiny s billboardem. Barva g.material.color = ztlumení v noci.
function posterBoard(T, map) {
    const [w, h, y, z] = SIGN_FACE.billboard, g = new T.Group(), geo = new T.PlaneGeometry(w, h), mat = new T.MeshBasicMaterial({ map });
    const m = new T.Mesh(geo, mat); m.position.set(0, y, z); g.add(m); g.material = mat; return g;
}
// Kde na základně stojí: [x, y, z]
const CEDULE_SPOT = { cedule: [45.2, -0.1, 38.6], billboard: [30, -0.1, 40.9], mapa: [-2, 0.5] }; // mapa = posun od Jirstanova
