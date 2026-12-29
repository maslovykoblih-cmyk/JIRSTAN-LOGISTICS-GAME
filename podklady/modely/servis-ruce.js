// ============================================================
// RUCE: OPRAVA PRSTEM
// Kulaté tlačítko sedí přímo na místě práce a ukazuje, jaký pohyb se dělá. Nejde to pokazit a nic neběží na čas:
// toc = točit dokola, tahni = táhnout, drhni = přejíždět sem a tam, drz = podržet, klep = klepnout.
// Když hráč pustí dřív, práce zůstane, kde byla, a může pokračovat. Klávesa Enter udělá krok sama.
//
// const hands = createServisHands(rodič, { hall, work, calm, phone, done(star), start() });
// v každém snímku hands.place(). hands.auto() udělá krok za hráče (velké tlačítko dole).
// Potřebuje servis-prace3d.js (work.hold, work.drop, work.hand).
// ============================================================

function createServisHands(to, { hall, work, calm = false, phone = false, done = () => {}, start = () => {}, bounds = () => [8, 8, innerWidth - 8, innerHeight - 8] }) {
    if (!document.getElementById('ruce-styl')) { const s = document.createElement('style'); s.id = 'ruce-styl'; s.textContent = `
.ruce{position:absolute;left:0;top:0;width:136px;height:136px;min-height:0;padding:0;border:0;border-radius:50%;background:radial-gradient(circle,#ffffff14 40%,#1022477a 100%);touch-action:none;cursor:grab;z-index:3;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.ruce[hidden]{display:none}.ruce svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}.ruce.drzi{cursor:grabbing;background:none}.ruce.drzi .znak{opacity:.25}
.ruce:focus-visible{outline:4px solid #ffc21a;outline-offset:4px}.ruce b{position:absolute;left:50%;top:100%;transform:translate(-50%,8px);background:#102447;color:#fff;font:700 17px/1 Barlow,Arial,sans-serif;padding:9px 14px;border-radius:99px;white-space:nowrap;pointer-events:none}.ruce.nahoru b{top:auto;bottom:100%;transform:translate(-50%,-8px)}
.ruce .hyb{transform-origin:68px 68px}.ruce[data-hand=toc] .hyb{animation:ruce-toc 2.6s linear infinite}.ruce[data-hand=tahni] .hyb{animation:ruce-tah 1.7s ease-in-out infinite}.ruce[data-hand=drhni] .hyb{animation:ruce-drh 1.5s ease-in-out infinite alternate}.ruce[data-hand=drz] .hyb,.ruce[data-hand=klep] .hyb{animation:ruce-klep 1.6s ease-in-out infinite}
.ruce.drzi .hyb,.ruce.klid .hyb{animation:none}@keyframes ruce-toc{to{transform:rotate(360deg)}}@keyframes ruce-tah{0%{transform:translate(-10px,0)}70%,100%{transform:translate(14px,0)}}@keyframes ruce-drh{from{transform:translateX(-15px)}to{transform:translateX(15px)}}@keyframes ruce-klep{50%{transform:scale(.88)}}@media(prefers-reduced-motion:reduce){.ruce .hyb{animation:none}}`; document.head.append(s); }
    const SAY = { toc: 'Toč dokola', tahni: 'Táhni', drhni: 'Přejížděj', drz: 'Drž a pusť v zelené', klep: 'Klepni' }, L = 2 * Math.PI * 60, st = 'fill="none" stroke-linecap="round" stroke-linejoin="round"', two = d => `<path d="${d}" ${st} stroke="#102447" stroke-width="13"/><path d="${d}" ${st} stroke="#fff" stroke-width="7"/>`;
    const ICON = { toc: two('M68 32a36 36 0 1 1-34 24M34 38v19h19'), tahni: two('M38 68h58M78 48l20 20-20 20'), drhni: two('M34 68h68M48 52L32 68l16 16M88 52l16 16-16 16'), drz: '<circle cx="68" cy="68" r="22" fill="#fff" stroke="#102447" stroke-width="3"/><circle cx="68" cy="68" r="10" fill="#ff8126"/>', klep: '<circle cx="68" cy="68" r="24" fill="#ff8126" stroke="#fff" stroke-width="6"/><circle cx="68" cy="68" r="8" fill="#fff"/>' };
    const el = document.createElement('button'); el.type = 'button'; el.className = 'ruce' + (calm ? ' klid' : ''); el.hidden = true; to.append(el);
    let hand = '', key = '', t = 0, grip = null, busy = false, raf = 0; const GREEN = [0.72, 0.95], load = () => work.load || 1; // load = kolikrát delší je tenhle pohyb
    const arc = (a, b, c, w) => `<circle cx="68" cy="68" r="60" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${(b - a) * L} ${L}" stroke-dashoffset="${-a * L}" transform="rotate(-90 68 68)"/>`;
    function draw() { el.dataset.hand = hand; el.innerHTML = `<svg viewBox="0 0 136 136" aria-hidden="true"><circle cx="68" cy="68" r="60" fill="none" stroke="#10244799" stroke-width="14"/>${hand === 'drz' ? arc(...GREEN, '#3ddc84', 10) : ''}<circle class="kolo" cx="68" cy="68" r="60" fill="none" stroke="#ffc21a" stroke-width="10" stroke-linecap="round" stroke-dasharray="0 ${L}" transform="rotate(-90 68 68)"/><g class="znak"><g class="hyb">${work.bare ? '<circle cx="68" cy="68" r="42" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="33 33" stroke-dashoffset="16" stroke-linecap="round"/>' : ICON[hand]}</g></g></svg><b>${work.say || SAY[hand]}</b>`; el.setAttribute('aria-label', work.say ? `${work.say}. ${SAY[hand]}` : (SERVIS_WORK[work.fault] || [])[work.next] || SAY[hand]); fill(); }
    function fill() { const k = el.querySelector('.kolo'); if (k) { k.setAttribute('stroke-dasharray', `${t * L} ${L}`); k.style.opacity = t > 0.005 ? 1 : 0; } }
    function set(v) { t = Math.max(t, Math.min(1, v)); fill(); work.hold(t); hall.look('work'); if (t >= 1) finish(false); }
    function finish(star) { if (busy) return; busy = true; grip = null; cancelAnimationFrame(raf); el.classList.remove('drzi'); el.hidden = true; start(); const end = () => { busy = false; t = 0; done(star); }; if (t > 0) work.drop(end, true); else work.step(work.next, end); hall.look('work'); }
    function hold(now) { if (!grip || hand !== 'drz') return; const dt = Math.min(0.12, (now - grip.now) / 1000); grip.now = now; set(t + dt / (1.7 * load())); if (grip) raf = requestAnimationFrame(hold); }
    el.addEventListener('pointerdown', e => { if (busy || !work.ready || grip) return; e.preventDefault(); el.setPointerCapture(e.pointerId); const r = el.getBoundingClientRect(); grip = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: r.left + 68, cy: r.top + 68, from: t, path: 0, now: performance.now() }; el.classList.add('drzi'); if (hand === 'drz') raf = requestAnimationFrame(hold); });
    el.addEventListener('pointermove', e => { if (!grip || e.pointerId !== grip.id) return; const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
        if (hand === 'toc') { const a0 = Math.atan2(grip.y - grip.cy, grip.x - grip.cx), a1 = Math.atan2(e.clientY - grip.cy, e.clientX - grip.cx); let d = a1 - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (Math.hypot(e.clientX - grip.cx, e.clientY - grip.cy) > 14) grip.path += d; grip.x = e.clientX; grip.y = e.clientY; set(grip.from + Math.abs(grip.path) / (Math.PI * 3 * load())); }
        else if (hand === 'drhni') { grip.path += Math.hypot(dx, dy); grip.x = e.clientX; grip.y = e.clientY; set(grip.from + grip.path / (620 * load())); }
        else if (hand === 'tahni') { grip.path = Math.max(grip.path, Math.hypot(dx, dy)); set(grip.from + grip.path / 130); } });
    const up = e => { if (!grip || e.pointerId !== grip.id) return; const g = grip; grip = null; cancelAnimationFrame(raf); el.classList.remove('drzi'); if (work.rest) work.rest(); if (e.type !== 'pointerup') return; if (hand === 'klep') return finish(false); if (hand === 'drz') { if (t >= GREEN[0]) finish(t <= GREEN[1]); return; } if (t >= 0.7) finish(false); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('click', e => { if (e.detail === 0 && work.ready) finish(false); }); // Enter a mezerník
    return {
        el, auto() { if (!busy && work.ready && work.hand) finish(false); }, get busy() { return busy || !!grip; }, get value() { return t; },
        place() { const p = work.spot(), on = !!p && !busy && work.ready; if (!on) { el.hidden = true; if (!p) key = ''; return; } const k = work.key || work.fault + work.next; if (k !== key) { key = k; hand = work.hand; t = 0; draw(); } el.hidden = false; if (grip) return; const [x, y] = hall.at('', p), [l, o, r, d] = bounds(), X = Math.max(l, Math.min(r - 136, x - 68)), Y = Math.max(o, Math.min(d - 136, y - 68)); el.classList.toggle('nahoru', Y + 136 + 50 > d); el.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`; },
        dispose() { cancelAnimationFrame(raf); el.remove(); }
    };
}
