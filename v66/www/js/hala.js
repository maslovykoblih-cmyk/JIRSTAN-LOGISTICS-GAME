// ============================================================
// HALY VE 3D
// Co mají autoservis, velkosklad a garáž společné: vzadu scéna přes celou obrazovku, vpředu panel, nad věcmi štítky a dole přepínač 3D a seznamu.
// Každá stránka se přihlásí přes addHall() a dodá jen to svoje: panel, scénu a štítky. Všechno jde udělat i z panelu, 3D není podmínka. Vzhled hala.css.
// ============================================================

const HALL_ICONS = {
    klic: HOME_ICONS.klic, voda: '<path d="M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 3z"/>', auto: HOME_ICONS.auto, lide: '<circle cx="9" cy="8" r="3.200"/><path d="M3 19c0-3.500 2.700-5.500 6-5.500s6 2 6 5.500M15.500 5.200a3.200 3.200 0 0 1 0 5.600M17.500 14c2 .7 3.500 2.300 3.500 5"/>',
    ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', plus: '<path d="M12 5v14M5 12h14"/>', rychlost: '<path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 15l4-6"/><circle cx="12" cy="15.500" r="1.300"/>', nafta: '<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3 20h13M7.500 8h4M14 11h2.500a1.500 1.500 0 0 1 1.500 1.500V16a1.700 1.700 0 0 0 3.400 0V9l-3-3"/>',
    pohodli: '<path d="M7 4v9h8a2 2 0 0 1 2 2v2H7a3 3 0 0 1-3-3V6a2 2 0 0 1 3-2zM8 17v3M15 17v3"/>', vydrz: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2.200 2.200L15.500 10"/>', vosk: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18.500 16l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z"/>',
    obili: '<path d="M12 21V8M12 8c-2-1.500-2-4 0-5.500 2 1.500 2 4 0 5.500M12 13c-3 0-4.500-1.500-4.500-4C10.500 9 12 10.500 12 13c0-2.500 1.500-4 4.500-4 0 2.500-1.500 4-4.500 4M12 18c-3 0-4.500-1.500-4.500-4 3 0 4.500 1.500 4.500 4 0-2.500 1.500-4 4.500-4 0 2.500-1.500 4-4.500 4"/>', ocel: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="5.500"/><circle cx="12" cy="12" r="2.500"/>',
    cip: '<rect x="3.500" y="5" width="17" height="11.500" rx="2"/><path d="M9 20h6M12 16.500V20"/>', stavba: '<path d="M4 20V10h5v10M9 20V4h6v16M15 20v-7h5v7M3 20h18"/>', jablko: '<path d="M12 8c-2-1.800-7-1.500-7 4 0 4 2.500 8 5 8 1 0 1.300-.5 2-.5s1 .5 2 .5c2.500 0 5-4 5-8 0-5.500-5-5.800-7-4zM12 8c0-2 .8-3.500 2.500-4.500"/>', snih: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>',
    talir: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 3v18M16 21v-7c-2-.5-2.500-3-2.500-5.500C13.500 5 15 3 16 3z"/>', hrnek: '<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.500h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3v2.500M12.500 3v2.500"/>',
    jesterka: '<path d="M4 16V9h5l3 5v2M12 16V5M12 16h8M9 9V5H5v4"/><circle cx="6" cy="18" r="1.800"/><circle cx="11" cy="18" r="1.800"/>', krabice: HOME_ICONS.bedna, misto: '<path d="M12 21c-4-5-6.500-8-6.500-11.500a6.500 6.500 0 0 1 13 0C18.500 13 16 16 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>', lod: '<path d="M4 14h16l-2 5H6zM7 14V8h10v6M12 8V4"/>', kamen: '<path d="M4 18l3-8 5-4 5 3 3 9z"/><path d="M7 10l5 3 5-4M12 13v5"/>'
};
const hallIcon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${HALL_ICONS[n]}</svg>`;

// Stránka haly: tab = záložka, box = id panelu, key = kam se uloží volba 3D nebo seznam, wait = nápis při otevírání
// render() překreslí stránku, build(T, místo, volby) postaví scénu, fill(hned) ji naplní, labels() vrátí štítky, click(klíč, tlačítko) obslouží panel, back() vrátí o krok zpátky, leave() uklidí po odchodu
// place = kam se kouká kamera, mode = volba hráče, why = proč se 3D neukazuje, bye = odpočet do uklizení scény
const halls = {};
function addHall(page, o) {
    const h = halls[page] = { page, place: 'all', mode: '', why: '', hall: null, host: null, loading: false, phone: false, tags: [], stand: '', frames: [], bye: 0, ...o };
    const grab = document.createElement('button'); grab.type = 'button'; grab.className = 'sv-grab'; grab.dataset.k = 'grow'; grab.setAttribute('aria-expanded', 'false'); grab.innerHTML = '<span class="off">Větší panel</span><span class="on">Větší 3D</span>'; document.querySelector(`#${h.box} .sv-side-box`).prepend(grab);
    document.getElementById(h.box).addEventListener('click', e => {
        const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k;
        if (k === 'mode-3d' || k === 'mode-list') return setHallMode(h, k.slice(5)); if (k === 'grow') return growHall(h); if (k === 'back') return h.back(); h.click(k, b);
    });
    return h;
}

// --- Panel ---
const hallBack = n => `<button type="button" class="sv-back" data-k="back">${n}</button>`;
const hallDone = n => `<span class="sv-done">${hallIcon('ok')}${n}</span>`;
// list = [klíč, název, číslo v kolečku, co to číslo znamená]
function renderHallTabs(h, list) { return `<div class="sv-tabs" role="tablist">${list.map(([id, n, count, say]) => `<button type="button" role="tab" aria-selected="${h.tab === id}" data-k="tab-${id}">${n}${count ? `<b aria-label="${say}: ${count}">${count}</b>` : ''}</button>`).join('')}</div>`; }
const getHallPanel = h => document.querySelector(`#${h.box} .sv-panel`);
const getHallKey = (h, k) => document.querySelector(`#${h.box} [data-k="${k}"]`);
// Překreslí panel, jen když se změnil. Zůstane otevřené, co bylo rozbalené, i místo, kde byl hráč klávesnicí.
function putHallPanel(h, html) {
    const el = getHallPanel(h); if (el.dataset.html === html) return; const now = document.activeElement, inside = el.contains(now);
    if (inside && now.matches('input') && h.typing) return; // rozepsané číslo se nepřepíše
    const on = inside && now.dataset.k, ring = on && now.matches(':focus-visible'), open = [...el.querySelectorAll('details[open] > summary')].map(s => s.dataset.k), side = [...el.querySelectorAll('.sv-slide')].map(s => s.scrollLeft); el.dataset.html = html; el.innerHTML = html;
    open.forEach(k => { const s = el.querySelector(`summary[data-k="${k}"]`); if (s) s.parentElement.open = true; }); el.querySelectorAll('.sv-slide').forEach((s, i) => { s.scrollLeft = side[i] || 0; });
    if (on) { const b = el.querySelector(`[data-k="${on}"]`); (b && !b.disabled ? b : el.querySelector('.sv-main:not(:disabled), .sv-side:not(:disabled)') || el.querySelector('[data-k]:not(:disabled)') || el).focus({ preventScroll: true, focusVisible: ring }); }
}
document.addEventListener('keydown', e => { const h = e.key === 'Escape' && halls[getActiveTab()]; if (h && !document.querySelector('dialog[open]') && document.getElementById('modal-overlay').style.display !== 'flex' && !career.end) h.back(); });
window.addEventListener('resize', () => { const h = halls[getActiveTab()]; if (h) h.render(); });

// Na telefonu se scéna a panel dělí o obrazovku. Tlačítko dá víc místa jednomu, nebo druhému.
function growHall(h) { const box = document.getElementById(h.box), on = box.classList.toggle('tall'); box.querySelector('.sv-grab').setAttribute('aria-expanded', on); aimHall(h); putHallTags(h); }

// --- 3D nebo seznam ---
// Klepnutí na budovu na základně vede rovnou do haly, když ji zařízení ukáže
function isHallHouse(id) { const h = halls[{ workshop: 'workshop', carwash: 'carwash', warehouse: 'warehouse' }[id]]; return !!h && !isHallFlat(h); }
function getHallMode(h) {
    if (!h.mode) { try { h.mode = localStorage.getItem(h.key); } catch (e) { /* prohlížeč úložiště nepovolil */ } }
    return h.mode = h.mode === '3d' || h.mode === 'list' ? h.mode : 'auto';
}
// Bez vlastní volby platí totéž co pro základnu za hrou: slabší zařízení ukáže obrázek a všechno udělá z panelu
const isHallBusy = h => !!h.busy && h.busy(); // celou halu si zrovna půjčila minihra
function isHallFlat(h) { if (isHallBusy(h)) return false; if (h.cards) return true; const m = getHallMode(h); return m === 'list' || (m === 'auto' && (!!h.why || getWorldMode() !== 'live')); }
const isHallTab = tab => !!halls[tab] && !(halls[tab].old && isHallFlat(halls[tab])); // old = v seznamu zůstává původní obrazovka i pozadí hry
function setHallMode(h, mode) { h.mode = mode; h.cards = false; h.why = ''; try { localStorage.setItem(h.key, mode); } catch (e) { /* volba platí jen teď */ } h.render(); }
// Volá se při každém přepnutí záložky (svet.js): ukáže halu otevřené stránky a ostatní zastaví
function refreshHalls() {
    const box = document.getElementById('hala'), h = halls[getActiveTab()], flat = !!h && isHallFlat(h);
    Object.values(halls).forEach(x => { if (x !== h) stopHall(x); });
    document.body.classList.toggle('ve-hale', !!h && !flat); // stránka pustí myš do scény pod sebou, platí pro všechny haly (styl.css)
    box.hidden = !h || flat && !!h.old; box.classList.toggle('flat', flat); if (!h) return; box.dataset.hall = h.page; box.querySelector('.hl-wait').textContent = h.wait; box.classList.toggle('wait', h.loading);
    document.querySelectorAll(`#${h.box} .sv-mode button`).forEach(b => b.setAttribute('aria-pressed', (b.dataset.k === 'mode-list') === flat));
    document.getElementById(h.box).classList.toggle('je-3d', !flat); const why = document.querySelector(`#${h.box} .sv-why`); why.textContent = flat ? h.why : ''; why.hidden = !why.textContent;
    !flat && document.getElementById('menu').hidden ? startHall(h) : stopHall(h);
}

// --- Scéna. Staví se, až když je potřeba. Po odchodu stojí a za minutu se uklidí, ať telefonu nebere paměť. ---
function dropHall(h) { clearTimeout(h.bye); h.bye = 0; if (h.hall) { h.loading = false; h.hall.dispose(); } /* i hala, která se teprve chystala, se příště otevře znovu */ if (h.host) h.host.remove(); h.hall = null; }
const isHallOn = h => !!h.hall && h.host.isConnected;
function startHall(h) {
    clearTimeout(h.bye); h.bye = 0; const box = document.getElementById('hala'), phone = matchMedia('(max-width: 768px)').matches;
    if (h.hall && h.phone !== phone) dropHall(h);
    if (h.hall) { if (!h.host.isConnected) { box.prepend(h.host); h.frames = []; h.hall.look(h.place); } return; }
    if (h.loading) return; Object.values(halls).forEach(x => { if (x !== h && x.hall) dropHall(x); }); // dvě haly najednou by telefonu zabraly moc paměti
    h.loading = true; box.classList.add('wait'); const ready = () => { h.loading = false; if (getActiveTab() === h.page) box.classList.remove('wait'); };
    const fail = why => { ready(); if (isHallBusy(h)) { h.hall = null; if (h.host) h.host.remove(); return h.failed(); } h.why = why; h.mode = 'auto'; h.hall = null; if (h.host) h.host.remove(); h.render(); };
    const run = () => setTimeout(() => {
        if (getActiveTab() !== h.page || isHallFlat(h)) return ready();
        try {
            h.host = document.createElement('div'); h.host.className = 'hl-scene'; box.prepend(h.host); h.phone = phone; h.frames = [];
            h.hall = h.build(window.THREE, h.host, { calm: isBaseCalm(), phone, onFrame: () => moveHallTags(h), onPick: n => { if (h.onScene) return h.onScene(n); if (h.place !== 'all' || isHallBusy(h)) return; const t = h.tags.find(q => q.n === n); if (t && t.act) t.act(); else if (h.pickMore) h.pickMore(n); } });
            const gl = h.hall.gl; if (!gl) ready(); tameHall(gl, () => { h.frames = []; ready(); }); h.fill(true); aimHall(h, true); putHallTags(h);
        } catch (e) { console.warn('3D hala:', e); fail('Tohle zařízení 3D neumí, ukazuju seznam.'); }
    }, 30);
    if (window.THREE) return run();
    const s = document.createElement('script'); s.src = 'lib/three.min.js'; s.onload = run; s.onerror = () => fail('3D se nepodařilo načíst, ukazuju seznam.'); document.head.appendChild(s);
}
function stopHall(h) {
    if (!isHallOn(h)) return;
    h.host.remove(); clearTimeout(h.bye); // vyjmutá scéna se sama přestane kreslit
    h.bye = setTimeout(() => { if (h.hall && !h.host.isConnected) dropHall(h); }, 60000); if (h.leave) h.leave();
}
// Kvalita všech hal: 0 = plná, 1 = hrubší obraz i stíny, 2 = nejúspornější, bez stínů. Hala, která nestíhá, si sama ubere a do konce hraní u toho zůstane.
// Stíny se překreslují s každým snímkem. Když se kreslily jen občas, zůstávaly za jedoucí ještěrkou pozadu a řidič blikal.
// Zjištěná kvalita se pamatuje týden, ať se příští hraní nerozjíždí trháním. Potom se zařízení zkusí znovu.
const HALL_PACE_KEY = 'jirstan_haly', HALL_PACE_DAYS = 7;
function readHallPace() { try { const x = JSON.parse(localStorage.getItem(HALL_PACE_KEY)); return x && [1, 2].includes(x.low) && Math.abs(Date.now() - x.at) < HALL_PACE_DAYS * 864e5 ? x.low : 0; } catch (e) { return 0; } }
function slowHallPace() { hallPace.low++; try { localStorage.setItem(HALL_PACE_KEY, JSON.stringify({ low: hallPace.low, at: Date.now() })); } catch (e) { /* platí jen teď */ } }
const hallPace = { low: readHallPace(), ratio: [9, 1.25, 1] };
const getHallLow = () => getQuality() === 'nizka' ? 2 : hallPace.low;
// Hráč si vybral jinou kvalitu: haly se postaví znovu a co si samy ubraly, zkusí ještě jednou
function resetHallPace() { hallPace.low = 0; try { localStorage.removeItem(HALL_PACE_KEY); } catch (e) { /* platí jen teď */ } Object.values(halls).forEach(h => { if (!isHallOn(h) && !h.loading) dropHall(h); }); }
function tameHall(gl, onReady) {
    if (!gl) return; const draw = gl.render.bind(gl), warm = createWarmUp(gl); let done = 0, at = null;
    warm.after(() => { if (at) gl.render(...at); if (onReady) onReady(); });
    gl.render = (scene, cam) => {
        if (!gl.getRenderTarget()) { at = [scene, cam]; if (!warm(scene, cam)) return; }
        const low = getHallLow(), max = Math.min(hallPace.ratio[low], getSharpness()); if (gl.getPixelRatio() > max && !gl.getRenderTarget()) gl.setPixelRatio(max);
        if (low !== done) { done = low; scene.traverse(q => { if (!q.isDirectionalLight || !q.castShadow) return; if (low > 1) q.castShadow = false; else { q.shadow.mapSize.multiplyScalar(0.5); if (q.shadow.map) { q.shadow.map.dispose(); q.shadow.map = null; } } }); gl.shadowMap.needsUpdate = true; }
        draw(scene, cam);
    };
}
// Když ani to nepomůže, přepne se sama na seznam. Kdo si 3D vybral, tomu zůstane.
function watchHallSpeed(h) {
    if (document.hidden) return; const f = h.frames, now = performance.now(); f.push(now); if (f.length < 60) return;
    const gaps = f.slice(20).map((t, i, a) => i ? t - a[i - 1] : 0).slice(1).sort((a, b) => a - b); h.frames = []; const mid = gaps[Math.floor(gaps.length / 2)];
    if (mid > 45 && getHallLow() < 2) return slowHallPace(); if (h.mode !== 'auto' || mid < 90) return;
    h.why = 'Hala se tu trhala, ukazuju seznam.'; h.render();
}
// Vzadu zůstane volné místo vedle panelu, na telefonu nad ním
function aimHall(h, snap) {
    if (!isHallOn(h) || isHallBusy(h)) return; const panel = getHallPanel(h).getBoundingClientRect(), keys = document.querySelector(`#${h.box} .sv-side-box`).getBoundingClientRect(), top = document.querySelector('.subbar').getBoundingClientRect().bottom;
    h.hall.inset(h.phone ? { bottom: Math.max(0, innerHeight - keys.top), top } : { left: panel.right, top: top - 30 }); h.hall.look(h.place, snap);
}
// Překreslí všechno kolem scény. Volá se na konci render() každé stránky.
function drawHall(h) { refreshHalls(); if (isHallOn(h)) { h.fill(); aimHall(h); putHallTags(h); } }

// --- Štítky v hale. Jsou to skutečná tlačítka a jezdí s tím, k čemu patří. ---
// { n: věc ve scéně, at: bod u ní, icon, html, act: co udělá klepnutí, cls, c: barva kolečka, car: jede s autem, on: zapnuté, img: tvář místo ikony, say: popis pro čtečku, far: o kolik smí být věc za okrajem }
const hallTag = (n, at, icon, html, act, more) => ({ n, at, icon, html, act, cls: '', ...more });
function putHallTags(h) {
    if (!isHallOn(h) || isHallBusy(h)) return; const box = document.querySelector('#hala .hl-tags'), list = h.labels();
    while (box.children.length > list.length) box.lastChild.remove();
    list.forEach((t, i) => {
        let e = box.children[i]; const tag = t.act ? 'BUTTON' : 'DIV'; if (!e || e.tagName !== tag) { const q = document.createElement(tag); if (t.act) q.type = 'button'; e ? e.replaceWith(q) : box.append(q); e = q; }
        const html = `${t.img ? `<img src="${txt(t.img)}" alt="">` : hallIcon(t.icon)}<span>${t.html}</span>`; if (t.say) e.setAttribute('aria-label', t.say); else e.removeAttribute('aria-label'); if (e.dataset.html !== html) { e.innerHTML = html; e.dataset.html = html; e.hid = e.row = undefined; } e.className = 'hl-tag ' + t.cls; e.style.setProperty('--c', t.c || ''); e.onclick = t.act; e.toggleAttribute('data-on', !!t.on); if (t.on === undefined) e.removeAttribute('aria-pressed'); else e.setAttribute('aria-pressed', t.on);
        t.e = e; t.w = e.offsetWidth; t.h = e.offsetHeight;
    });
    h.tags = list; layHallTags(h);
}
// Volá se po každém snímku: štítky jdou za scénou, a když auto dojede na místo, vymění se
function moveHallTags(h) { if (isHallBusy(h)) return h.paint(); watchHallSpeed(h); const s = h.sign(); if (s !== h.stand) { h.stand = s; return putHallTags(h); } layHallTags(h); }
function layHallTags(h) {
    if (!h.hall || !h.tags.length) return; const panel = getHallPanel(h).getBoundingClientRect(), sky = document.querySelector('.subbar').getBoundingClientRect().bottom + 8, small = h.phone, left = small ? 6 : panel.right + 10, keys = document.querySelector(`#${h.box} .sv-mode`).getBoundingClientRect(), floor = small ? keys.top - 4 : innerHeight - 10, hot = [];
    const now = performance.now(); // Štítek drží pořadí, dokud se nepohne aspoň o kousek, a po schování chvíli počká. Jinak by vedle jedoucích aut přeskakoval a problikával.
    h.tags.map(t => { const p = h.hall.at(t.n, t.at, t.car); if (!(Math.abs(t.e.row - p[1]) < 14)) t.e.row = p[1]; return { t, p }; }).sort((a, b) => a.t.e.row - b.t.e.row).forEach(({ t, p }) => {
        let x = p[0] - t.w / 2, y = p[1] - t.h - 8; const away = p[0] < left - (small ? 0 : 20) || p[0] > innerWidth + (t.far || (small ? 0 : 20)); x = Math.max(left, Math.min(innerWidth - t.w - 6, x)); y = Math.max(sky, y);
        for (let i = 0; i < 6; i++) { const k = hot.find(q => x < q[0] + q[2] && x + t.w > q[0] && y < q[1] + q[3] + 6 && y + t.h + 6 > q[1]); if (!k) break; y = k[1] + k[3] + 7; }
        // Přepínač 3D a seznamu zůstává volný, štítek se zvedne nad něj
        if (x + t.w > keys.left - 6 && x < keys.right + 6 && y + t.h > keys.top - 6 && y < keys.bottom) y = keys.top - t.h - 8;
        const free = !hot.some(q => x < q[0] + q[2] && x + t.w > q[0] && y < q[1] + q[3] && y + t.h > q[1]);
        const fits = !away && free && y + t.h < floor, seen = fits && !(now - t.e.hid < 700); if (!seen && t.e.shown) t.e.hid = isBaseCalm() ? undefined : now; t.e.shown = seen; t.e.style.visibility = seen ? '' : 'hidden'; if (seen) hot.push([x, y, t.w, t.h]); t.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    });
}
