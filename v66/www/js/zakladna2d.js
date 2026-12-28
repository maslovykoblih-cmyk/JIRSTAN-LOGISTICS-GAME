// ============================================================
// 2D ZÁKLADNA: ZOBRAZENÍ
// Dostane fotky ze zakladna2d-foto.js a udělá z nich obraz, na který jde klepat. Samo nic nepočítá a nic nepřekresluje.
// Základna a vrátnice se posouvají prstem nebo myší, věž má vedle sebe seznam pater. onPick(id) dostane stejná id jako openPick v base3d.js.
// img ve fotce může být canvas i adresa obrázku.
// ============================================================

const Z2_SKY = { day: ['#7fc0f7', '#e3f3ff'], dusk: ['#5a56a8', '#ffc49a'], night: ['#141a45', '#46508f'], bad: ['#8a9bb8', '#d5dde9'] };

function createBase2d(host, o = {}) {
    const el = document.createElement('div'), svg = 'http://www.w3.org/2000/svg', KROKY = [1, 1.5, 2.2]; el.className = 'z2' + (o.calm ? ' z2-calm' : ''); host.append(el);
    let scene = null, now = null, step = 0, tags = [], open = false, car = null, ride = 0, moved = 0;
    const pick = id => { if (moved < 7 && o.onPick) o.onPick(id); };
    const mark = (id, on) => el.querySelectorAll(`[data-id="${id}"]`).forEach(e => e.classList.toggle('on', on));
    const live = (e, id) => { e.dataset.id = id; e.addEventListener('pointerenter', ev => ev.pointerType !== 'touch' && mark(id, true)); e.addEventListener('pointerleave', () => mark(id, false)); e.addEventListener('click', () => pick(id)); return e; };
    const photo = q => { let e = q.img; if (typeof e === 'string') { e = new Image(); e.alt = ''; e.draggable = false; e.src = q.img; } const [x, y, w, h] = q.area; Object.assign(e.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }); return e; };
    const layer = (q, c) => { const d = document.createElement('div'); d.className = 'z2-l ' + c; d.append(photo(q)); return d; };
    function hits(spots) { const s = document.createElementNS(svg, 'svg'); s.setAttribute('class', 'z2-hit'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); spots.forEach(q => { const p = document.createElementNS(svg, 'polygon'); p.setAttribute('points', q.poly.map(a => a.join()).join(' ')); s.append(live(p, q.id)); }); return s; }
    const tag = (id, n, note, cls) => { const b = live(document.createElement('button'), id), t = document.createElement('b'), s = document.createElement('small'); b.type = 'button'; b.className = 'z2-tag ' + (cls || ''); t.textContent = n; s.textContent = note || ''; b.append(t); if (note) b.append(s); return b; };

    // Obraz, který vyplní okno a jde posouvat. at = co má být na začátku uprostřed (v procentech)
    function board(q, layers, list, at) {
        const win = document.createElement('div'), map = document.createElement('div'), top = document.createElement('div'); win.className = 'z2-win'; map.className = 'z2-map'; top.className = 'z2-tags'; win.tabIndex = -1;
        map.append(...layers, hits(q.spots)); win.append(map, top); el.prepend(win); scene = { win, map, top, ratio: q.ratio, at }; tags = [];
        list.forEach(t => { const s = q.spots.find(x => x.id === t.id); if (!s) return; const b = tag(t.id, t.n, t.note, t.cls); top.append(b); tags.push({ b, at: s.top, rank: t.rank || 0 }); });
        let from = null; win.addEventListener('pointerdown', e => { moved = 0; if (e.pointerType === 'mouse' && !e.button) from = [e.clientX, e.clientY, win.scrollLeft, win.scrollTop]; });
        const move = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved < 7) return; win.classList.add('drag'); win.scrollLeft = from[2] - dx; win.scrollTop = from[3] - dy; }; win.addEventListener('pointermove', move);
        const end = () => { from = null; win.classList.remove('drag'); }; win.addEventListener('pointerup', end); win.addEventListener('pointerleave', end); fit(true);
    }
    // Šířka obrazu: krok 0 = vyplní okno, minus ukáže všechno najednou
    function fit(first) {
        if (now && now.kind === 'tower') return lines(); if (!scene) return; const { win, map, top, ratio } = scene, W = win.clientWidth, H = win.clientHeight; if (!W || !H) return;
        const old = map.offsetWidth, cx = first ? scene.at[0] / 100 : (win.scrollLeft + W / 2) / (old || 1), cy = first ? scene.at[1] / 100 : (win.scrollTop + H / 2) / (old / ratio || 1), full = Math.max(W, H * ratio), w = Math.round(step < 0 ? Math.min(W, H * ratio) : full * KROKY[step]), h = Math.round(w / ratio);
        for (const e of [map, top]) { e.style.width = w + 'px'; e.style.height = h + 'px'; } map.style.marginTop = Math.max(0, (H - h) / 2) + 'px'; top.style.margin = `${Math.max(0, (H - h) / 2)}px auto auto`; el.classList.toggle('z2-short', w < 860); win.scrollLeft = cx * w - W / 2; win.scrollTop = cy * h - H / 2;
        const taken = []; [...tags].sort((a, b) => a.rank - b.rank).forEach(t => { const bw = t.b.offsetWidth, bh = t.b.offsetHeight, x0 = t.at[0] / 100 * w, y0 = t.at[1] / 100 * h - 9; let hit = null; for (const [i, j] of [[0, 0], [0, -0.5], [-0.3, 0], [0.3, 0]]) { const x = Math.max(4, Math.min(w - bw - 4, x0 + (i - 0.5) * bw)), y = Math.max(4, y0 + (j - 1) * bh); if (!taken.some(q => x < q[2] + 4 && x + bw > q[0] - 4 && y < q[3] + 4 && y + bh > q[1] - 4)) { hit = [x, y, x + bw, y + bh]; break; } } t.b.classList.toggle('show', !!hit); const p = hit || [x0 - bw / 2, y0 - bh]; if (hit) taken.push(hit); t.b.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px)`; });
        const z = el.querySelector('.z2-zoom'); if (z) { z.children[1].disabled = step === KROKY.length - 1; z.children[0].disabled = step < 0 || step === 0 && Math.abs(full - Math.min(W, H * ratio)) < 8; }
    }
    function clear(kind, night = 0, bad = false) { clearTimeout(ride); el.querySelectorAll('.z2-win, .z2-tower, .z2-lines').forEach(e => e.remove()); scene = null; tags = []; car = null; now = { kind }; const c = Z2_SKY[night > 0.75 ? 'night' : night > 0.25 ? 'dusk' : bad ? 'bad' : 'day']; el.style.setProperty('--z2-a', c[0]); el.style.setProperty('--z2-b', c[1]); el.style.setProperty('--z2-f', night > 0.75 ? 'brightness(1.32) saturate(1.05)' : night > 0.25 ? 'brightness(1.14)' : 'brightness(1.07) saturate(1.08)'); el.dataset.kind = kind; const z = el.querySelector('.z2-zoom'); if (z) z.hidden = kind === 'tower'; el.querySelectorAll('.z2-views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === kind)); }

    // info = [{ id, n, note, cls: '' | 'key' | 'plan' | 'build', rank }]
    function base(q, info, night, bad) { if (!now || now.kind !== 'base') step = 0; clear('base', night, bad); board(q, [photo(q)], info, [47, 52]); }

    // floors odspodu: { id, n, note, status, c (barva) }
    function tower(q, floors, night, bad) {
        clear('tower', night, bad); const box = document.createElement('div'), map = document.createElement('div'), list = document.createElement('div'), s = document.createElementNS(svg, 'svg'); box.className = 'z2-tower'; map.className = 'z2-map'; list.className = 'z2-floors'; s.setAttribute('class', 'z2-lines'); s.setAttribute('aria-hidden', 'true');
        map.append(photo(q), hits(q.spots)); [...floors].reverse().forEach(f => { const b = live(document.createElement('button'), 'floor' + f.id); b.type = 'button'; b.className = 'z2-floor ' + f.status; b.style.setProperty('--c', f.c); b.innerHTML = `<i>${f.id || 'P'}</i><span><b></b><small></small></span>`; b.querySelector('b').textContent = f.n; b.querySelector('small').textContent = f.note; list.append(b); const l = document.createElementNS(svg, 'polyline'); l.dataset.id = 'floor' + f.id; l.style.setProperty('--c', f.c); s.append(l); });
        box.append(map, list); el.prepend(s, box); now.q = q; moved = 0; lines();
    }
    function lines() { // fotka se vejde do levého sloupce, čáry vedou od patra k jeho řádku
        const box = el.querySelector('.z2-tower'); if (!box) return; const map = box.firstChild, q = now.q, W = box.clientWidth * 0.41 - 14, H = box.clientHeight, w = Math.min(W * 1.12, H * q.ratio); map.style.width = w + 'px'; map.style.height = w / q.ratio + 'px';
        const r = el.getBoundingClientRect(), m = map.getBoundingClientRect(); q.spots.forEach(p => { const b = box.querySelector(`.z2-floor[data-id="${p.id}"]`), l = el.querySelector(`.z2-lines [data-id="${p.id}"]`); if (!b || !l) return; const f = b.getBoundingClientRect(), x = m.left - r.left + p.side[0] / 100 * m.width, y = m.top - r.top + p.side[1] / 100 * m.height, bx = f.left - r.left, by = f.top - r.top + f.height / 2; l.setAttribute('points', `${x},${y} ${x + (bx - x) * 0.35},${y} ${bx - 6},${by} ${bx},${by}`); });
    }

    // Vrátnice. Křídla, závora a auto jsou samostatné vrstvy
    function gate(q, info, night, bad, isOpen) { if (!now || now.kind !== 'gate') step = 0; const was = open; clear('gate', night, bad); open = isOpen === undefined ? was : isOpen; const L = q.layers, l = [layer(L.back, ''), layer(L.far, 'z2-far'), layer(L.booth, '')]; if (L.armsDown) l.push(layer(L.armsDown, 'z2-arm z2-down'), layer(L.armFar, 'z2-arm z2-up')); const seat = document.createElement('div'); seat.className = 'z2-l z2-seat'; l.push(seat); if (L.armNear) l.push(layer(L.armNear, 'z2-arm z2-up')); l.push(layer(L.front, '')); l.push(layer(L.near, 'z2-near')); board(q, l, info, [50, 50]); now.q = q; setGate(open); }
    const slide = (e, x, z) => { const s = now.q.step; e.style.transform = `translate(${s.x[0] * x + s.z[0] * z}%, ${s.x[1] * x + s.z[1] * z}%)`; };
    function setGate(v) { open = v; if (!now || now.kind !== 'gate') return; const f = c => el.querySelector(c); slide(f('.z2-far'), 0, v ? -4.5 : 0); slide(f('.z2-near'), 0, v ? 4.5 : 0); el.querySelectorAll('.z2-arm').forEach(a => { a.style.opacity = a.classList.contains('z2-up') === !!v ? 1 : 0; }); }
    // Auto přijede k bráně a počká. Vrací false, když už tu jedno je. guest = vrstva car z fotky
    function arrive(guest, done) { if (car || !now || now.kind !== 'gate') return false; car = layer(guest, 'z2-car'); el.querySelector('.z2-seat').append(car); slide(car, 46, 0); car.getBoundingClientRect(); slide(car, 0, 0); ride = setTimeout(done, o.calm ? 0 : 2600); return true; }
    function enter(done) { if (!car) return; const c = car; c.classList.add('leave'); slide(c, -44, 0); c.style.opacity = 0; ride = setTimeout(() => { c.remove(); if (car === c) car = null; if (done) done(); }, o.calm ? 0 : 3500); }

    if (o.views) { const v = document.createElement('div'); v.className = 'z2-seg z2-views'; v.setAttribute('role', 'group'); v.setAttribute('aria-label', 'Kam se dívat'); v.innerHTML = [['base', 'Základna'], ['tower', 'Věž'], ['gate', 'Vrátnice']].map(([i, n]) => `<button type="button" data-v="${i}">${n}</button>`).join(''); v.onclick = e => { const b = e.target.closest('button'); if (b) o.views(b.dataset.v); }; el.append(v); }
    const z = document.createElement('div'); z.className = 'z2-seg z2-zoom'; z.innerHTML = '<button type="button" aria-label="Oddálit">−</button><button type="button" aria-label="Přiblížit">+</button>'; z.children[0].onclick = () => { step = Math.max(-1, step - 1); fit(); }; z.children[1].onclick = () => { step = Math.min(KROKY.length - 1, step + 1); fit(); }; el.append(z);
    const ro = new ResizeObserver(() => fit()); ro.observe(el);
    return { el, base, tower, gate, setGate, arrive, enter, isOpen: () => open, busy: () => !!car, dispose() { clearTimeout(ride); ro.disconnect(); el.remove(); } };
}
