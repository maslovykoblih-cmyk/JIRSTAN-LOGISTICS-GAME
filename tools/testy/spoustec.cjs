// Společný spouštěč testů pro opravy.cjs a ucinky.cjs. Každý test běží na čerstvé hře, náhoda je pevně nastavená, internet je vypnutý.
const { chromium } = require('playwright'); const path = require('path');
const W = path.resolve(process.argv[2] || path.join(__dirname, '../../v66/www')), jen = process.argv[3];
const testy = [];
const test = (skupina, nazev, fn, opt = {}) => testy.push({ skupina, nazev, fn, ...opt });

// Pomocníci dostupní uvnitř stránky
const pomoc = () => {
  let a = 12345; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  window.alert = () => {};
  window.T = {
    ticho() { clearInterval(window.gameInterval); clearInterval(window.liveAuctionTimer); triggerInteractiveEvent = () => {}; triggerRandomEvent = () => {} },
    usad() { document.getAnimations().forEach(a => { try { a.finish() } catch (e) { /* nekonečná animace nemá konec */ } }) }, // příjezd záložky hned na místo, ať se měří hotové rozložení
    dostav() { for (const id in state.hqBuild) finishHQ(id) }, // objednané budovy hned dokončí
    tik(n) { for (let i = 0; i < n; i++) tick() },
    vuz(model, dalsi = {}) { const c = CAR_DB.find(x => x.model === model) || CAR_DB[0]; const v = { id: Math.floor(Math.random() * 1e12), type: c.cat, model: c.model, driverId: null, loc: 'Praha', job: null, queue: [], progress: 0, cond: 100, wear: 0, cleanliness: 100, fuel: 100, spd: c.spd, upgrades: [], trailer: null, ...dalsi }; state.vehicles.push(v); return v },
    lod(dalsi = {}) { const s = { ...SHIP_DB[0], type: 'ship', id: 777, loc: 'Hamburk', progress: 99.999, fuel: 100, cond: 100, wear: 0, cleanliness: 100, queue: [], job: { id: 5, dest: 'New York', pay: 500000, dist: 6000, cargo: 'Kontejnery', type: 'ship' }, ...dalsi }; state.ships.push(s); return s },
    drahy() { return [...CAR_DB].filter(c => c.cat === 'semi').sort((x, y) => y.price - x.price)[0] },
  };
};

// Úvodní menu zkouší menu.cjs, ostatní sady jdou rovnou do hry
const rovnou = () => { try { sessionStorage.setItem('jirstan_rovnou', '1'); } catch (e) { /* bez úložiště */ } };

const spust = async () => {
  const b = await chromium.launch(); let ok = 0; const vadne = []; const fronta = testy.filter(t => !jen || (t.skupina + t.nazev).includes(jen)), vys = new Map();
  const delnik = async () => { let t; while ((t = fronta.shift())) {
    const c = await b.newContext({ ...(t.okno ? { viewport: { width: t.okno[0], height: t.okno[1] } } : {}), ...(t.dotyk ? { hasTouch: true, isMobile: true } : {}) }); const p = await c.newPage(); const chyby = []; p.on('pageerror', e => chyby.push(e.message)); p.on('console', m => /^SIM30/.test(m.text()) && console.log('  ', m.text()));
    let r; try { await p.addInitScript(pomoc); if (t.pred) await p.addInitScript(t.pred); if (!t.menu) await p.addInitScript(rovnou); await p.route(/^https?:/, x => x.abort()); await p.goto('file://' + path.join(W, 'index.html')); await p.waitForTimeout(150); if (t.okno) await p.waitForFunction(() => !document.getAnimations().some(a => a instanceof CSSTransition && a.playState === 'running'), null, { timeout: 5000 }).catch(() => {}); if (!t.kariera && !t.menu) await p.evaluate(() => { if (typeof refreshCareer === 'function') { state.kapitoly = { volna: true }; refreshCareer() } }); /* zámky kariéry zkouší kapitoly.cjs, ostatní sady mají všechno odemčené */ if (!t.dotazy) await p.evaluate(() => { askConfirm = (text, then) => then(true) }); /* na dotazy ve hře odpoví ano */ r = t.venku ? await t.fn(p) : await p.evaluate(t.fn, t.data) } catch (e) { r = 'výjimka: ' + e.message.split('\n')[0] }
    if (r === true && chyby.length) r = 'chyba skriptu: ' + chyby[0]; vys.set(t, r); await c.close() } };
  const vse = [...fronta]; await Promise.all(Array.from({ length: 6 }, delnik)); await b.close(); let s = '';
  for (const t of vse) { const r = vys.get(t); if (t.skupina !== s) console.log('\n' + (s = t.skupina)); r === true ? ok++ : vadne.push(t); console.log(r === true ? '  OK    ' : '  CHYBA ', t.nazev, r === true ? '' : '→ ' + JSON.stringify(r)) }
  console.log(`\n${ok} z ${vse.length} testů prošlo`); process.exit(vadne.length ? 1 : 0);
};

module.exports = { test, spust, W };
