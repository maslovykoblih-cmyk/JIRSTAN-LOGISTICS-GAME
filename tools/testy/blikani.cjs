// Testy, že 3D modely neblikají: žádné dvě plochy ve stejné výšce, žádný prázdný snímek po změně velikosti, žádné přeskakující štítky.
//   node tools/testy/blikani.cjs [složka www] [část názvu]
const { test, spust } = require('./spoustec.cjs');
// Sleduje každé 3D plátno od jeho vzniku: jestli se kreslilo, nebo se jen změnila velikost. Musí se zapnout dřív, než si hra načte knihovnu.
const sleduj = () => {
  let knihovna; const kresli = window.kresli = [], obal = R => function (o) {
    const r = new R(o), z = { r, sled: [] }, a = r.render.bind(r), b = r.setSize.bind(r); kresli.push(z);
    r.render = (sc, c) => { if (!r.getRenderTarget()) { z.scene = sc; z.cam = c; z.sled.push('kresli'); } return window.bezKresleni ? undefined : a(sc, c); };
    r.setSize = (...x) => { z.sled.push('velikost'); return b(...x); }; return r; };
  Object.defineProperty(window, 'THREE', { configurable: true, get: () => knihovna, set: v => { let R; Object.defineProperty(v, 'WebGLRenderer', { configurable: true, enumerable: true, get: () => R, set: x => { R = obal(x); } }); knihovna = v; } });
};
const zaklad = `T.ticho(); const $ = s => document.querySelector(s), cekej = ms => new Promise(o => setTimeout(o, ms)); state.start.hidden = true; state.weather = 'sun'; state.hour = 12; state.tower.floors = [2, 3, 4]; state.garageCapacity = 8;
  const otevri = async kam => { setWorldMode('photo'); if (halls[kam]) setHallMode(halls[kam], '3d'); localStorage.setItem('jirstan_base3d', '3d'); localStorage.setItem('jirstan_mapa3d', '3d'); if (kam === 'dealer') salon.mode = '3d'; openTab(kam); const ta = () => kresli.find(z => z.scene && z.r.domElement.getClientRects().length && z.r.domElement.clientWidth > 200); for (let i = 0; i < 400 && !ta(); i++) await cekej(50); await cekej(300); if (!ta()) throw new Error('scéna se neotevřela: ' + kresli.map(z => [!!z.scene, z.r.domElement.clientWidth, z.r.domElement.parentElement && z.r.domElement.parentElement.className])); return ta(); }; `;
// Projde vodorovné plochy po půl metru. Vada = nejvyšší plocha má ve stejné výšce dvě různé barvy, grafika pak neví, kterou nakreslit.
const prekryvy = `const prekryvy = scene => {
    scene.updateMatrixWorld(true); const K = 0.5, dost = 66, pole = new Map(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], M = new THREE.Matrix4();
    scene.traverseVisible(o => {
      if (!o.isMesh || !o.geometry.attributes.position) return; const m = [].concat(o.material)[0], g = o.geometry, p = g.attributes.position, c = g.attributes.color, ix = g.index, n = ix ? ix.count : p.count; if (!m || m.transparent || m.visible === false || m.polygonOffset) return;
      for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
        if (o.isInstancedMesh) { o.getMatrixAt(q, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld);
        for (let i = 0; i < n; i += 3) {
          const id = [0, 1, 2].map(k => ix ? ix.getX(i + k) : i + k); id.forEach((j, k) => v[k].fromBufferAttribute(p, j).applyMatrix4(M)); const [A, B, C] = v; if (Math.abs(A.y - B.y) > 1e-3 || Math.abs(A.y - C.y) > 1e-3) continue;
          const S = (B.z - A.z) * (C.x - A.x) - (B.x - A.x) * (C.z - A.z); if (S < 0.2) continue; const barva = m.color.getHexString() + (c ? [c.getX(id[0]), c.getY(id[0]), c.getZ(id[0])].map(x => x.toFixed(2)).join() : '') + (m.map ? m.map.uuid : '');
          for (let x = Math.ceil(Math.max(-dost, Math.min(A.x, B.x, C.x)) / K); x * K < Math.min(dost * 1.6, Math.max(A.x, B.x, C.x)); x++) for (let z = Math.ceil(Math.max(-dost, Math.min(A.z, B.z, C.z)) / K); z * K < Math.min(dost, Math.max(A.z, B.z, C.z)); z++) {
            const X = x * K + 0.07, Z = z * K + 0.05, s = (P, Q) => (Q.z - P.z) * (X - P.x) - (Q.x - P.x) * (Z - P.z); if (s(A, B) < 0 || s(B, C) < 0 || s(C, A) < 0) continue;
            const k = x + ',' + z, h = pole.get(k); if (!h || A.y > h.y + 2e-3) pole.set(k, { y: A.y, b: new Set([barva]) }); else if (Math.abs(A.y - h.y) <= 2e-3) h.b.add(barva);
          } } } });
    const vady = {}; let n = 0; pole.forEach((h, k) => { if (h.b.size > 1) { n++; const j = [...h.b].join(' × ') + ' y=' + h.y.toFixed(2); vady[j] = vady[j] || { n: 0 }; vady[j].n++; const [q, w] = k.split(',').map(x => x * K), o = vady[j].oblast = vady[j].oblast || [q, q, w, w]; o[0] = Math.min(o[0], q); o[1] = Math.max(o[1], q); o[2] = Math.min(o[2], w); o[3] = Math.max(o[3], w); } });
    return { ploch: pole.size, n, vady: Object.entries(vady).sort((a, b) => b[1].n - a[1].n).slice(0, 6) };
  }; `;
const b = (s, nazev, telo, opt = {}) => test(s, nazev, new Function(`return (async () => { ${zaklad} ${prekryvy} ${telo} })()`), { okno: [1000, 640], pred: sleduj, ...opt });

for (const [kam, jmeno] of [['tower', 'základna'], ['fleet', 'garáž'], ['workshop', 'servis'], ['warehouse', 'sklad'], ['gas', 'benzínky'], ['dispatch', 'mapa']])
  b('1 Plochy', `${jmeno}: žádné dvě barvy neleží ve stejné výšce přes sebe`, `window.bezKresleni = true; const z = await otevri('${kam}'), r = prekryvy(z.scene); return r.ploch > 500 && r.n < 12 || r;`);

for (const kam of ['fleet', 'tower', 'dispatch', 'dealer']) b('2 Velikost', `po změně velikosti se obraz hned překreslí, nic na okamžik nezmizí (${kam})`, `const z = await otevri('${kam}'), host = z.r.domElement.parentElement; z.sled.length = 0; let po = null;
    const o = new ResizeObserver(() => { if (z.sled.includes('velikost') && po === null) po = z.sled[z.sled.length - 1]; }); await cekej(100); o.observe(host); await cekej(100); z.sled.length = 0; host.style.height = '300px'; host.style.maxHeight = '300px'; host.style.minHeight = '0'; host.style.bottom = 'auto'; for (let i = 0; i < 40 && po === null; i++) await cekej(50); return po === 'kresli' || [po, z.sled.slice(0, 6), host.className, host.clientHeight];`);
b('2 Velikost', 'odchod z garáže a návrat plátno zbytečně nemaže', `const z = await otevri('fleet'); z.sled.length = 0; openTab('hr'); await cekej(400); openTab('fleet'); await cekej(600); return !z.sled.includes('velikost') && z.sled.includes('kresli') || z.sled.slice(0, 9);`);

b('3 Štítky', 'štítky dvou aut těsně u sebe si nevyměňují místo', `const z = await otevri('fleet'), h = halls.fleet, e = () => { const x = document.createElement('div'); x.style.cssText = 'position:absolute;width:120px;height:40px'; $('#hala .hl-tags').append(x); return x; }; let i = 0;
    const kopie = Object.create(h), at = n => [760, 300 + (n ? 2 : -2) * (i % 2 ? 1 : -1), true]; kopie.hall = { at }; kopie.tags = [0, 1].map(n => ({ n, e: e(), w: 120, h: 40 })); const poloha = new Set(), viditelne = new Set();
    for (; i < 40; i++) { layHallTags(kopie); poloha.add(kopie.tags.map(t => Math.round(+/,\\s*(-?[\\d.]+)/.exec(t.e.style.transform)[1] / 60)).join()); viditelne.add(kopie.tags.map(t => t.e.style.visibility).join()); } return poloha.size === 1 && viditelne.size === 1 || [[...poloha], [...viditelne]];`);
b('3 Štítky', 'schovaný štítek se nevrátí hned v dalším snímku, ale za chvilku ano', `const z = await otevri('fleet'), h = halls.fleet, e = document.createElement('div'); $('#hala .hl-tags').append(e); let y = 300; const kopie = Object.create(h); kopie.hall = { at: () => [760, y, true] }; kopie.tags = [{ n: 0, e, w: 120, h: 40 }];
    const je = () => { layHallTags(kopie); return e.style.visibility !== 'hidden'; }, a = je(); y = 5000; const c = je(); y = 300; const d = je(); await cekej(800); return a && !c && !d && je() || [a, c, d];`);
spust();
