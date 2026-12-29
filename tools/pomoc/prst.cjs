// opravdová myš na kulatém tlačítku: opraví baterii od začátku do konce bez tlačítek v panelu
const { chromium } = require('playwright'), K = require('./kroky-servis.cjs');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), ch = []; p.on('pageerror', e => ch.push(e.message));
 await p.goto('file://' + process.env.R + '/v66/www/index.html'); await p.waitForTimeout(700); await p.evaluate(() => skipMenuOnce()); await p.reload(); await p.waitForTimeout(700);
 await p.evaluate(() => { clearInterval(window.gameInterval); state.start.hidden = true; state.day = 9; state.money = 3e6; }); await p.evaluate(K.hala);
 await p.evaluate(async () => { state.service.jobs = []; window.J = dej({ type: 'van', fault: 'baterie', find: 0 }); openServis('job', J.id); servis.hall.frame(12); clickServis('self'); servis.hall.frame(12); servis.hall.frame(4); await new Promise(o => setTimeout(o, 300)); });
 const log = []; let t0 = Date.now();
 for (let i = 0; i < 40 && Date.now() - t0 < 85000; i++) { const q = await p.evaluate(() => { servis.hall.frame(1); const e = document.querySelector('.ruce'), r = e.getBoundingClientRect(), m = document.elementFromPoint(r.x + 68, r.y + 68); return { self: J.self, st: J.st, skryte: e.hidden, x: r.x + 68, y: r.y + 68, hand: e.dataset.hand, kryje: m && m !== e && !e.contains(m) ? m.className : '', n: servis.kit.moves.next }; });
  if (!q.self) { log.push(q.st); break; } if (q.skryte) continue; log.push(q.n + q.hand + (q.kryje ? '!' + q.kryje : ''));
  await p.mouse.move(q.x + (q.hand === 'toc' ? 40 : 0), q.y); await p.mouse.down();
  if (q.hand === 'toc') for (let a = 0; a < 13; a++) { await p.mouse.move(q.x + 40 * Math.cos(a * 1.5), q.y + 40 * Math.sin(a * 1.5)); await p.evaluate(() => new Promise(o => requestAnimationFrame(o))); } if (q.hand === 'tahni') await p.mouse.move(q.x + 140, q.y, { steps: 4 }); if (q.hand === 'drhni') for (let a = 0; a < 14; a++) await p.mouse.move(q.x + (a % 2 ? 40 : -40), q.y), await p.evaluate(() => new Promise(o => requestAnimationFrame(o))); if (q.hand === 'drz') await p.waitForTimeout(2600);
  await p.mouse.up(); log.push((await p.evaluate(() => servis.kit.hands.value)).toFixed(2)); }
 console.log(log.join(' '), 'chyby', ch, await p.evaluate(() => [J.st, J.tip])); await b.close(); })();
