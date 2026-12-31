// Testy tmavého režimu a karet bez zdvojených údajů.
//   node tools/testy/tmavy.cjs [složka www] [část názvu]
const { test, spust } = require('./spoustec.cjs');
const zaklad = `T.ticho(); state.money = 5e6; state.start.hidden = true; state.kapitoly = { volna: true }; state.stats.deliveries = 300; state.ask = null; state.askNext = 999;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], cekej = ms => new Promise(o => setTimeout(o, ms)); `;
const m = (s, n, telo, opt = {}) => test(s, n, new Function(`return (async () => { ${zaklad} ${telo} })()`), opt);

// Přečte text na všech stránkách a změří, jak je vidět proti tomu, co je pod ním. Text na fotkách a ve 3D se nepočítá.
const mereni = () => {
    return (async () => { const cekej = ms => new Promise(o => setTimeout(o, ms)); const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cv.canvas.width = cv.canvas.height = 1;
    const cache = {}, rgba = c => cache[c] || (cv.clearRect(0, 0, 1, 1), cv.fillStyle = c, cv.fillRect(0, 0, 1, 1), cache[c] = (d => [d[0], d[1], d[2], d[3] / 255])(cv.getImageData(0, 0, 1, 1).data));
    const over = (t, u) => [0, 1, 2].map(i => t[i] * t[3] + u[i] * (1 - t[3])).concat(1), lum = c => { const f = x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    const stops = g => (g.match(/(?:rgba?|color|oklab|oklch)\([^()]*\)/g) || []).map(rgba);
    const bg = e => { const vrstvy = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (/url\(/.test(s.backgroundImage) || x.matches('canvas, .b3-scene, #hala, #svet')) return null; const g = stops(s.backgroundImage); if (g.length) { const m = [0, 1, 2, 3].map(i => g.reduce((a, q) => a + q[i], 0) / g.length); vrstvy.push(m); if (m[3] > .97) break; } const c = rgba(s.backgroundColor); if (c[3]) { vrstvy.push(c); if (c[3] > .97) break; } } let o = [30, 25, 60, 1]; for (const v of vrstvy.reverse()) o = over(v, o); return o; };
    const out = {}, zkus = kde => { const root = document.getElementById('modal-overlay').style.display === 'flex' ? document.querySelector('.modal-box') : document.querySelector('.content'); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; n = w.nextNode();) { const t = n.textContent.trim(), e = n.parentElement; if (!/[a-zá-ž0-9]/i.test(t) || !e.getClientRects().length || e.closest('svg, option, [disabled], .b3-scene, .m3-scene, canvas')) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity < .5) continue; const u = bg(e); if (!u) continue; const f = over(rgba(s.color), u), a = lum(f), c = lum(u), k = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (k < 3) { const klic = (e.closest('[class]') || e).className.toString().split(' ').slice(0, 2).join('.') + '<' + ((e.closest('[class]') || e).parentElement.closest('[class],[id]') || {}).className; (out[klic] = out[klic] || [kde, k.toFixed(1), t.slice(0, 26), s.color, u.map(Math.round).slice(0, 3).join()]); } } };
    const tabs = [...document.querySelectorAll('.tab-pane')].map(x => x.id.slice(4));
    for (const t of tabs) { try { openTab(t); await cekej(40); zkus(t); } catch (e) { out['CHYBA ' + t] = [e.message]; } }
    for (const x of ['skola', 'kancelar']) { openTab('hr'); showPeopleTab(x); await cekej(60); zkus('hr ' + x); } showPeopleTab('ridici');
     return out; })();
};

let s = '1 Tmavý režim';
m(s, 'sám od sebe je vypnutý, zapíná se v nastavení a zapamatuje se', `const a = isDarkMode(); openMenu(); showMenuPage('settings'); const c = $('[data-set=dark]'); c.click(); const b = isDarkMode() && localStorage.getItem('jirstan_tma') === '1'; c.click(); return !a && b && !isDarkMode() && localStorage.getItem('jirstan_tma') === '0' || [a, b];`);
for (const tma of [true, false]) m(s, `text je čitelný na všech stránkách (${tma ? 'tmavý' : 'světlý'} režim)`, `setDarkMode(${tma}); const o = await (${mereni})(), z = Object.entries(o); return !z.length || z.slice(0, 6);`);
m(s, 'světlý vzhled nemá žádnou tmavou proměnnou', `setDarkMode(false); const c = getComputedStyle(document.body); return ['--bila', '--bila2', '--tint', '--ink', '--mix', '--mixp'].every(x => !c.getPropertyValue(x)) || 'proměnná platí i ve světlém';`);

s = '2 Karty';
m(s, 'na kartě řidiče je každé číslo jen jednou a licence jsou jen ve Školení', `const d = state.drivers[1]; d.trait = 'racer'; openDriver(d.id); const t = $('.pe-card').innerText, kolik = x => t.split(x).length - 1; return kolik('+20') === 1 && kolik('Závodník') === 1 && !/Smí vozit/.test(t) && $$('.pe-info .sl-nums span').length === 4 || t;`);
m(s, 'návrh vylepšení sedí k povaze řidiče a otevře správnou část jeho auta', `const d = state.drivers[0], v = getDriverCar(d); v.upgrades = []; d.trait = 'racer'; const a = getCarTip(v, d); d.trait = 'eco'; const b = getCarTip(v, d); openDriver(d.id); const cena = $('.pe-tip em').textContent.includes(Math.floor(b.cost).toLocaleString('cs-CZ')); $('.pe-tip').click(); return a.fx.speed > 0 && b.fx.fuel < 0 && cena && $('.tab-pane.active').id === 'tab-workshop' && servis.part === b.part || [a, b, cena, servis.part];`);
m(s, 'co auto už má nebo co mu chybí k dílu, to se nenavrhne, a plně vybavené auto nemá nic', `const d = state.drivers[0], v = getDriverCar(d), vady = []; v.upgrades = []; for (let i = 0; i < 30; i++) { const u = getCarTip(v, d); if (!u) break; if (hasUpgrade(v, u.id) || u.requires && !hasUpgrade(v, u.requires) || u.part === SERVIS_CAB) vady.push(u.id); v.upgrades.push(u.id); } openDriver(d.id); return !vady.length && !getCarTip(v, d) && !$('.pe-tip') || [vady, v.upgrades];`);
m(s, 've Vozech se u jednoho auta stav a čistota neopakují, v kartách všech aut zůstanou', `T.vuz('Volvo FH 460'); openTab('fleet'); renderFleet(); await cekej(50); const vidi = () => $$('#fleet-grid .fl-dup').filter(x => x.getClientRects().length).length, a = vidi(); $$('#tab-fleet .pv-vse')[0].click(); await cekej(50); return a === 0 && vidi() > 0 || [a, vidi()];`);

spust();
