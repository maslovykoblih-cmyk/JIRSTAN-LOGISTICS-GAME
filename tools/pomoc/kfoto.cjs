// použití: node kfoto.cjs <předpona> w h <dpr> <soubor.cjs s {název: funkce}> [čekání ms]
const { chromium } = require('playwright'); const [, , pre, w, h, dpr, kroky, cekej = '700'] = process.argv;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, hasTouch: +w < 700 }); p.on('pageerror', e => console.log('CHYBA', e.message)); p.on('console', m => m.type() === 'error' && console.log('KONZOLE', m.text().slice(0, 200)));
 await p.goto(process.env.ADRESA || 'file://' + process.env.R + '/v66/www/index.html') /* ADRESA = místní server, přes něj jdou obrázky do 3D */; await p.waitForTimeout(900);
 await p.evaluate(() => { skipMenuOnce(); }); await p.reload(); await p.waitForTimeout(900);
 await p.evaluate(() => { clearInterval(window.gameInterval); state.start.hidden = true; state.day = 9; state.stats.deliveries = 340; state.kapitoly = { cislo: 9, hotovo: [], mesta: {} }; state.money = 3214000; state.reputation = 80; genOffers(true); renderAll(); });
 for (const [n, f] of Object.entries(require(kroky))) { const r = await p.evaluate(f); if (r !== undefined) console.log(n, JSON.stringify(r)); await p.evaluate(() => document.querySelectorAll('#toast-box > *').forEach(e => { e.hidden = true; e.style.display = 'none'; })); await p.waitForTimeout(+cekej); await p.screenshot({ path: `${pre}-${n}.png` }); }
 await b.close(); })();
