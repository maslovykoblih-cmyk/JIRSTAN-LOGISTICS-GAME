// Měření zátěže hry: co kreslí grafika a co stojí procesor na každé stránce, jak dlouho trvá start, herní den a co zůstane v paměti.
//   node tools/pomoc/mereni.cjs <www> [stranky|start|den|pamet] [pc|tel] [json]
// Počítač bez grafiky kreslí 3D procesorem, proto se neměří snímky za vteřinu, ale práce na jeden snímek: počet kreslení, trojúhelníky, body obrazu a čas v JavaScriptu.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const www = path.resolve(process.argv[2] || 'v66/www'), co = process.argv[3] || 'stranky', kde = process.argv[4] || 'pc', json = process.argv[5] === 'json';
const firma = `(${(n => { state.start.hidden = true; state.kapitoly = { volna: true }; state.money = 3e7; state.garageCapacity = 40; state.stats.deliveries = 200; Object.assign(state.hq, { garage: 4, office: 3, workshop: 2, logistics_center: 2, fuel_depot: 2, relax_zone: 1 }); state.tower.floors = [2, 3, 4, 5];
  const m = ['Fiat Ducato', 'MB Sprinter 319', 'Mercedes-Benz Atego', 'Volvo FH 460']; while (state.drivers.length < n) state.drivers.push({ ...createDriver(), id: 900 + state.drivers.length, level: 6, deliveries: 20 });
  for (let i = 0; i < n; i++) { const c = CAR_DB.find(x => x.model === m[i % 4]) || CAR_DB[i]; state.vehicles[i] = { id: 5000 + i, type: c.cat, model: c.model, img: c.img, driverId: state.drivers[i].id, loc: getHomeCity({}), job: null, queue: [], progress: 0, cond: 100, wear: 0, cleanliness: 100, fuel: 100, spd: c.spd, dayKm: 0, load: c.load, price: c.price, autoDispatch: true, trailer: c.cat === 'semi' ? { ...TRAILERS_DB[0], id: 70 + i } : null }; }
  for (const r of ['dispatcher', 'mechanic', 'accountant']) Object.assign(state.staff[r], { active: true, days: 5, level: 12 }); GATE_UP_DB.forEach(u => { getGate().up[u.id] = 1; }); getTown().have = TOWN_BUILDS.map(b => ({ id: b.id, day: 1 })); getGate().auto = true; genOffers(true); }).toString()})(20)`;
const hlidac = () => {
  const M = window.__M = { draws: 0, tris: 0, frames: 0, js: 0, tex: 0, buf: 0, progs: 0, ctx: [], raf: 0, tim: 0, long: [], px: 0 };
  const P = WebGL2RenderingContext.prototype, n = (k, f) => { const o = P[k]; P[k] = function (...a) { f.call(this, ...a); return o.apply(this, a); }; };
  const tri = (m, c) => m === 4 ? c / 3 : 0;
  n('drawElements', function (m, c) { M.draws++; M.tris += tri(m, c); }); n('drawArrays', function (m, f, c) { M.draws++; M.tris += tri(m, c); });
  n('drawElementsInstanced', function (m, c, t, o, k) { M.draws++; M.tris += tri(m, c) * k; }); n('drawArraysInstanced', function (m, f, c, k) { M.draws++; M.tris += tri(m, c) * k; });
  n('bufferData', function (t, d) { M.buf += d && d.byteLength || (typeof d === 'number' ? d : 0); }); n('linkProgram', () => { M.progs++; });
  const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const c = g.call(this, k, ...a); if (/webgl/.test(k) && c && !M.ctx.some(x => x.deref() === c)) M.ctx.push(new WeakRef(c)); return c; };
  const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => { const a = performance.now(); try { f(t); } finally { M.raf += performance.now() - a; } });
  const i = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => i(() => { const b = performance.now(); try { f(...a); } finally { M.tim += performance.now() - b; } }, ms);
  // Při měření paměti se scény nesledují, měřidlo by je samo drželo při životě
  // Každé překreslení 3D zvlášť: kolik stojí jeden snímek které scény
  let T3; M.sc = new Map(); Object.defineProperty(window, 'THREE', { configurable: true, get: () => T3, set(v) { T3 = v; queueMicrotask(() => { const W = v.WebGLRenderer; if (!W || W.mereno || window.__bezScen) return; v.WebGLRenderer = function (o) { const gl = new W(o), f = gl.render; gl.render = function (a, b) { const d = M.draws, q = M.tris, t = performance.now(), sh = gl.shadowMap.enabled && (gl.shadowMap.autoUpdate || gl.shadowMap.needsUpdate); f.call(gl, a, b); const x = M.sc.get(gl) || { n: 0, d: 0, q: 0, ms: 0, sh: 0 }; x.n++; x.d += M.draws - d; x.q += M.tris - q; x.ms += performance.now() - t; x.sh += sh ? 1 : 0; x.px = gl.domElement.width * gl.domElement.height; M.sc.set(gl, x); }; return gl; }; v.WebGLRenderer.mereno = true; }); } });
  const krok = () => { M.frames++; r(krok); }; r(krok);
  try { new PerformanceObserver(l => l.getEntries().forEach(e => M.long.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); } catch (e) { /* bez dlouhých úloh */ }
};
const STRANKY = ['home', 'town', 'tower', 'gate', 'workshop', 'warehouse', 'gas', 'tech', 'dispatch', 'fleet', 'garage', 'dealer', 'trailers', 'auction', 'bazaar', 'market', 'today', 'customers', 'convoy', 'hr', 'bank', 'stats', 'competition', 'achievements', 'overview'];
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] }), okno = kde === 'tel' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1536, height: 712 }, deviceScaleFactor: 1.25 };
  const c = await b.newContext(okno), p = await c.newPage(), chyby = []; p.on('pageerror', e => chyby.push(e.message));
  await p.route(/^https?:/, x => x.abort()); if (co === 'pamet') await p.addInitScript(() => { window.__bezScen = true; }); await p.addInitScript(hlidac);
  await p.addInitScript(() => { sessionStorage.setItem('jirstan_rovnou', '1'); if (!localStorage.getItem('jirstan_svet')) localStorage.setItem('jirstan_svet', 'live'); localStorage.setItem('jirstan_pohyb', '1'); });
  const url = 'file://' + www + '/index.html'; await p.goto(url); await p.waitForTimeout(800);
  const out = {};
  if (co === 'start') {
    const k = await p.context().newCDPSession(p); await k.send('Profiler.enable'); const casy = [];
    for (let i = 0; i < 5; i++) { await p.goto(url); await p.waitForTimeout(1500); casy.push(await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0], r = performance.getEntriesByType('resource'); return { dom: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), souboru: r.length, obrazku: r.filter(x => /webp|jpg|png/.test(x.name)).length, skriptu: r.filter(x => /\.js/.test(x.name)).length, dlouhe: __M.long.slice(0, 12) }; })); }
    casy.sort((a, b) => a.load - b.load); out.start = casy[2];
    await k.send('Profiler.startPreciseCoverage', { callCount: false, detailed: true }); await p.goto(url); await p.waitForTimeout(1500); const v = (await k.send('Profiler.takePreciseCoverage')).result.filter(s => /js\/|data\.js|lib\//.test(s.url));
    out.nepouzite = v.map(s => { const len = fs.statSync(s.url.replace('file://', '').split('?')[0]).size, top = s.functions.find(f => f.functionName === '' && f.ranges[0].startOffset === 0); let un = 0; s.functions.forEach(f => f.ranges.forEach(r => { if (!r.count && f !== top) un = un; })); const mapa = new Uint8Array(len); s.functions.forEach(f => f.ranges.forEach(r => mapa.fill(r.count ? 1 : 0, r.startOffset, r.endOffset))); return [s.url.split('/').pop(), Math.round(len / 1024), Math.round(mapa.reduce((a, x) => a + x, 0) / len * 100)]; }).sort((a, b) => b[1] - a[1]).slice(0, 40);
  }
  await p.evaluate(f => { triggerRandomEvent = triggerInteractiveEvent = () => {}; (0, eval)(f); clearInterval(window.gameInterval); state.ask = null; state.askNext = 999; base3d.mode = map3d.mode = salon.mode = '3d'; world.mode = 'live'; Object.values(halls).forEach(h => { h.mode = '3d'; }); updateUI(); }, firma);
  if (co === 'stranky') {
    const cast = (process.argv.find(x => /^jen=/.test(x)) || '').slice(4), seznam = await p.evaluate(s => s.filter(t => document.getElementById('tab-' + t)), cast ? cast.split(',') : STRANKY); out.stranky = [];
    for (const t of seznam) out.stranky.push(await p.evaluate(async t => {
      const M = __M, cekej = ms => new Promise(r => setTimeout(r, ms)), zr = () => Object.assign(M, { draws: 0, tris: 0, frames: 0, raf: 0, tim: 0, buf: 0, long: [] }); zr(); const a = performance.now(); openTab(t); const otevreni = performance.now() - a; await cekej(3500); const dlouhe = M.long.reduce((s, x) => Math.max(s, x), 0);
      zr(); M.sc.clear(); let s = performance.now(); await cekej(2000); const ms = performance.now() - s, sc = [...M.sc.values()].map(x => `${(x.n / ms * 1000).toFixed(1)}/s ${Math.round(x.d / x.n)} kresl. ${Math.round(x.q / x.n / 1000)} tis.troj. ${(x.ms / x.n).toFixed(1)} ms ${(x.px / 1e6).toFixed(1)} Mpx stíny ${Math.round(x.sh / x.n * 100)} %`).join(' + ') || '-';
      const u = performance.now(); for (let i = 0; i < 20; i++) updateUI(); const ui = (performance.now() - u) / 20;
      return { t, otevreni: Math.round(otevreni), nejdelsi: dlouhe, jsMsZaS: Math.round(M.raf / (ms / 1000)), casovaceMsZaS: Math.round(M.tim / (ms / 1000) * 10) / 10, updateUI: Math.round(ui * 10) / 10, prvku: document.querySelectorAll('.tab-pane.active *').length, platen: M.ctx.filter(x => { const c = x.deref(); return c && !c.isContextLost(); }).length, snimek3D: sc };
    }, t));
  }
  if (co === 'den') {
    const k = await c.newCDPSession(p); await p.evaluate(() => { openTab('home'); base3d.view && base3d.view.stop(); });
    await k.send('Profiler.enable'); await k.send('Profiler.setSamplingInterval', { interval: 200 }); await k.send('Profiler.start');
    out.den = await p.evaluate(async () => { const t = []; for (let i = 0; i < 2880; i++) { const a = performance.now(); tick(); t.push(performance.now() - a); if (i % 200 === 0) await new Promise(r => setTimeout(r, 0)); } const s = t.slice().sort((a, b) => a - b); let n = 0; const o = localStorage.setItem; const a = performance.now(); saveGame(); return { prumerMs: +(t.reduce((a, b) => a + b) / t.length).toFixed(2), p99: +s[Math.floor(s.length * 0.99)].toFixed(1), max: +s[s.length - 1].toFixed(1), ulozeniMs: +(performance.now() - a).toFixed(1), ulozenaKb: Math.round(JSON.stringify(state).length / 1024) }; });
    const { profile } = await k.send('Profiler.stop'), self = {}, tot = {}, by = new Map(profile.nodes.map(x => [x.id, x])); const dt = profile.timeDeltas; profile.nodes.forEach(x => (x.children || []).forEach(q => { by.get(q).par = x.id; })); profile.samples.forEach((id, i) => { let x = by.get(id); const jm = y => y.callFrame.functionName + ' ' + y.callFrame.url.split('/').pop() + ':' + y.callFrame.lineNumber; self[jm(x)] = (self[jm(x)] || 0) + dt[i] / 1000; const vid = new Set(); while (x) { if (!vid.has(jm(x))) { vid.add(jm(x)); tot[jm(x)] = (tot[jm(x)] || 0) + dt[i] / 1000; } x = by.get(x.par); } });
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([a, b]) => `${a} ${Math.round(b)}`); out.sam = top(self, 15); out.celkem = top(tot, 45);
  }
  if (co === 'pamet') {
    const m = async () => p.evaluate(async () => { for (let i = 0; i < 4; i++) { gc(); await new Promise(r => setTimeout(r, 60)); } return [Math.round(performance.memory.usedJSHeapSize / 1e5) / 10, document.querySelectorAll('*').length, __M.ctx.filter(x => { const c = x.deref(); return c && !c.isContextLost(); }).length]; });
    out.pamet = [['start', ...await m()]];
    for (let kolo = 1; kolo <= 4; kolo++) { await p.evaluate(async s => { for (const t of s.filter(t => document.getElementById('tab-' + t))) { openTab(t); await new Promise(r => setTimeout(r, 900)); } for (let i = 0; i < 1440; i++) { tick(); if (i % 300 === 0) await new Promise(r => setTimeout(r, 0)); } openTab('home'); }, STRANKY); out.pamet.push(['kolo ' + kolo, ...await m()]); }
  }
  out.chyby = chyby; if (json) console.log(JSON.stringify(out)); else for (const k in out) { console.log('== ' + k); const v = out[k]; if (Array.isArray(v) && v[0] && typeof v[0] === 'object' && !Array.isArray(v[0])) { const h = Object.keys(v[0]); console.log(h.join('\t')); v.forEach(r => console.log(h.map(q => r[q]).join('\t'))); } else if (Array.isArray(v)) v.forEach(r => console.log(Array.isArray(r) ? r.join('\t') : r)); else console.log(JSON.stringify(v)); }
  await b.close();
})();
