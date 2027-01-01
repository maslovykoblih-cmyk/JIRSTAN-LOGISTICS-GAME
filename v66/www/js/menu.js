// ============================================================
// ÚVODNÍ MENU: pokračovat, nová hra, uložené hry, nastavení, o hře
// Kryje hru hned od prvního obrazu. Dokud je otevřené, čas ve hře stojí. Všechny údaje čte z opravdových uložených her.
// Hra s uloženými pozicemi pracuje dál přes state.js, main.js a pwa.js, menu nic neukládá vlastním způsobem.
// ============================================================

const MENU_SKIP_KEY = 'jirstan_rovnou'; // po obnovení stránky se jde jednou rovnou do hry
// start = ještě se nehrálo, fresh = žádná uložená hra (nastaví init), gone = rozehraná pozice se v menu smazala
const menu = { box: document.getElementById('menu'), open: false, start: false, fresh: false, gone: false, page: 'main', free: false }; // free = nová hra bez kapitol a zámků

function skipMenuOnce() { try { sessionStorage.setItem(MENU_SKIP_KEY, '1'); } catch (e) { /* ukáže se menu, nic se neděje */ } }
function isMenuOpen() { return menu.open; }
const getCurrentSlot = () => Number(state.currentSaveSlot) || 1;

// Co leží v uložené pozici: { d } hra, { broken } nejde přečíst, null prázdná
function readMenuSlot(i) {
    let s = null; try { s = readSlot(i); } catch (e) { return null; }
    if (!s) return null;
    try { const d = JSON.parse(s); return d && d.version ? { d } : { broken: true }; } catch (e) { return { broken: true }; }
}
const getMenuInfo = d => `Den ${Math.floor(numOr(d.day, 1))} · ${kc(Math.floor(numOr(d.money, 0)))} · ${countCars((d.vehicles || []).length)}`;
const countCars = n => `${n}\u00A0${n === 1 ? 'auto' : n > 1 && n < 5 ? 'auta' : 'aut'}`;

// --- Otevření a zavření ---

function openMenu() {
    if (menu.open) return;
    if (!pwa.closing) saveGame();
    menu.back = document.activeElement; showMenu();
}
function showMenu() {
    menu.open = true; menu.box.hidden = false; document.body.classList.add('menu-open');
    pauseGame(); if (window.speechSynthesis) speechSynthesis.cancel();
    stopScenes();
    [...document.body.children].filter(e => /^(DIV|SECTION|MAIN)$/.test(e.tagName) && e !== menu.box && !['modal-overlay', 'toast-box'].includes(e.id) && !e.matches('.app-bar')).forEach(e => { e.inert = true; });
    showMenuPage('main');
}
function closeMenu() {
    if (!menu.open) return;
    const first = menu.fresh; menu.open = menu.start = menu.fresh = menu.gone = menu.direct = false; stopSample();
    menu.box.hidden = true; menu.box.querySelector('#menu-page').innerHTML = ''; document.body.classList.remove('menu-open');
    [...document.body.children].forEach(e => { e.inert = false; });
    if (first) saveGame();
    if (menu.back) { menu.back.focus({ preventScroll: true, focusVisible: false }); menu.back = null; }
    resumeGame(); startScenes(); showChapterEnd();
}
// 3D scény stojí, dokud je přes hru otevřené menu nebo konec kapitoly
function stopScenes() { [base3d.view, map3d.view, salon.view].forEach(v => v && v.stop()); }
function startScenes() {
    if (base3d.place === 'world' || !base3d.view) refreshWorld(); else if (base3d.box.offsetParent && getBaseMode() !== 'flat') base3d.view.start();
    if (map3d.view && !isMapFlat() && document.getElementById('tab-dispatch').classList.contains('active')) map3d.view.start();
    if (salon.view) salon.view.wake();
}

// --- Stránky ---

const MENU_PAGES = {
    main() {
        const n = [1, 2, 3].filter(readMenuSlot).length, row = (m, t, s) => `<button type="button" data-m="${m}"><b>${t}</b><span>${s}</span></button>`;
        if (menu.fresh || menu.gone) return `<button type="button" class="mn-main" data-m="go"><b>Začít hrát</b><span>jedna dodávka a velké plány</span></button>
            ${row('free', 'Volná hra', 'všechno je odemčené od začátku')}${row('load', 'Uložené hry', n ? countSlots(n) : 'zatím žádná')}${row('settings', 'Nastavení', 'tmavý režim, zvuk, pohyb, 3D')}${row('about', 'O hře', '')}`;
        return `<button type="button" class="mn-main" data-m="go"><b>Pokračovat</b><span>${getMenuInfo(state)}</span></button>
            ${row('new', 'Nová hra', 'začneš znovu s jednou dodávkou')}${row('load', 'Uložené hry', countSlots(n))}${row('settings', 'Nastavení', 'tmavý režim, zvuk, pohyb, 3D')}${row('about', 'O hře', '')}
            ${menu.start ? '' : '<p class="mn-note">Hra je uložená a čas v ní teď stojí.</p>'}`;
    },
    new() {
        const mode = (free, t, s) => `<button type="button" data-m="mode" data-free="${free ? 1 : ''}" aria-pressed="${menu.free === free}"><b>${t}</b><span>${s}</span></button>`;
        return `<h2>Nová hra</h2><div class="mn-mode" role="group" aria-label="Jak chceš hrát">${mode(false, 'Kariéra', 'šest kapitol, věci se odemykají postupně')}${mode(true, 'Volná hra', 'všechno je odemčené od začátku')}</div>
            <p class="mn-note">Vyber, kam se má nová firma ukládat. Ostatní rozehrané firmy zůstanou, jak jsou.</p>
            ${[1, 2, 3].map(i => { const s = readMenuSlot(i); return `<button type="button" data-m="start" data-slot="${i}"><b>Pozice ${i}</b><span>${!s ? 'volná' : s.broken ? 'nejde přečíst, nová hra ji nahradí' : 'je v ní ' + getMenuInfo(s.d).replace('Den', 'den')}</span></button>`; }).join('')}${MENU_BACK}`;
    },
    load() {
        const cur = getCurrentSlot();
        return `<h2>Uložené hry</h2>${[1, 2, 3].map(i => { const s = readMenuSlot(i); return s && s.d
            ? `<button type="button" data-m="play" data-slot="${i}"><b>Pozice ${i}${i === cur ? ' <i>naposledy</i>' : ''}</b><span>${getMenuInfo(s.d)}</span></button>`
            : `<div class="mn-empty"><b>Pozice ${i}</b><span>${s ? 'nejde přečíst' : 'volná'}</span></div>`; }).join('')}
            <button type="button" data-m="manager"><b>Zálohy a kopie</b><span>přenos do jiného zařízení, mazání</span></button>${MENU_BACK}`;
    },
    settings() {
        const s = getSettings(), check = (id, on, t, small) => `<label><span><b>${t}</b><small>${small}</small></span><input type="checkbox" data-set="${id}" ${on ? 'checked' : ''}></label>`;
        return `<h2>Nastavení</h2><div class="mn-set">
            <label><span><b>Hlasitost</b><small id="mn-vol">${getVolumeText(s.volume)}</small></span><input type="range" min="0" max="100" step="5" value="${s.volume}" data-set="volume" aria-label="Hlasitost"></label>
            ${check('dark', isDarkMode(), 'Tmavý režim', 'tmavé pozadí i karty, barvy zůstanou')}
            ${check('calm', isBaseCalm(), 'Méně pohybu', 'auta, lidé ani obrázky se nehýbou')}
            <div class="mn-kval" role="group" aria-label="Kvalita obrazu"><span><b>Kvalita obrazu</b><small>${QUALITY[getQuality()].s}</small></span><div>${Object.entries(QUALITY).map(([k, q]) => `<button type="button" data-m="quality" data-q="${k}" aria-pressed="${k === getQuality()}">${q.n}</button>`).join('')}</div></div>
            ${check('world', getWorldMode() === 'live', 'Živá základna za hrou', 'na slabším zařízení ji zastoupí fotka')}</div>
            <button type="button" data-m="sounds"><b>Zvuky</b><span>co má být slyšet</span></button>
            <div class="mn-small"><button type="button" data-m="refresh">Obnovit obrazovku</button><button type="button" data-m="reset">Začít tuhle hru znovu</button></div>
            <p class="mn-note">Platí hned a pro všechny uložené hry v tomhle zařízení.</p>${MENU_BACK}`;
    },
    sounds() { return getSoundPage() + (menu.direct ? '<button type="button" class="mn-back" data-m="go"><b>Zpět do hry</b></button>' : MENU_BACK.replace('main', 'settings')); },
    about() {
        return `<h2>O hře</h2><p class="mn-text">Česká hra o dopravě. Začínáš s jednou dodávkou a můžeš to dotáhnout až ke kamionům, lodím, letadlům a vlastní věži.</p>
            <p class="mn-text">Hra se sama ukládá a jde hrát i bez internetu. Nic nespěchá, čas zastavíš tím, že otevřeš tohle menu.</p><div id="app-status"></div>
            <button type="button" data-m="story"><b>Celý příběh firmy</b><span>otevře se ve hře</span></button>${MENU_BACK}`;
    }
};
const MENU_BACK = '<button type="button" class="mn-back" data-m="main"><b>Zpět</b></button>';
const countSlots = n => `${n} ze 3 pozic`;
const getVolumeText = v => v ? v + '\u00A0%' : 'vypnuto';

function showMenuPage(id, keepFocus) {
    stopSample(); menu.page = id; const page = menu.box.querySelector('#menu-page');
    page.innerHTML = MENU_PAGES[id](); page.dataset.page = id; menu.box.querySelector('.mn-col').scrollTop = 0;
    if (id === 'about') refreshAppStatus();
    if (!keepFocus) { const b = page.querySelector('button, input'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
}

// --- Co tlačítka dělají ---

// Jiná pozice se načte čistým startem stránky, ať po předchozí hře nic nezůstane
function restartInto(slot) {
    stopGame(); // rozehraná hra se už nesmí uložit přes jinou
    try { localStorage.setItem(LAST_SLOT_KEY, String(slot)); } catch (e) { /* bez úložiště jiná pozice neexistuje */ }
    skipMenuOnce(); location.reload();
}
function playSlot(i) { if (i === getCurrentSlot() && !menu.fresh && !menu.gone) closeMenu(); else restartInto(i); }

function startNewGame(i) {
    const old = readMenuSlot(i), chapters = menu.free ? { volna: true } : null; if (menu.fresh && !old && i === getCurrentSlot()) { state.kapitoly = chapters; closeMenu(); return refreshCareer(); }
    const go = () => {
        // Přepsaná hra se odloží, vrátí ji tlačítko v okně ULOŽIT
        if (old) try { localStorage.setItem(APP_BACKUP_KEY, JSON.stringify({ sloty: rawSlots(), slot: getCurrentSlot() })); } catch (e) { /* na zálohu není místo */ }
        const fresh = JSON.parse(JSON.stringify(defaultState)); fresh.currentSaveSlot = i; fresh.kapitoly = chapters;
        const write = () => { try { localStorage.setItem(`jirstan_v66_slot${i}`, JSON.stringify(fresh)); return true; } catch (e) { return false; } };
        if (!write()) { try { localStorage.removeItem(APP_BACKUP_KEY); } catch (e) { /* nic se neodložilo */ } if (!write()) return onSaveFailed(); }
        restartInto(i);
    };
    if (!old) return go();
    askPlayer({ title: `Začít znovu v pozici ${i}?`, text: old.d ? `Je v ní firma: ${getMenuInfo(old.d).replace('Den', 'den')}.\nNová hra ji nahradí. Kdyby to byl omyl, jde se k ní jednou vrátit v okně Uložit.` : 'Uložená hra v ní nejde přečíst, nová ji nahradí.', yes: 'Začít novou hru' }, go);
}

menu.box.addEventListener('click', e => {
    const s = e.target.closest('[data-try]'); if (s) return trySound(s.dataset.try);
    const b = e.target.closest('[data-m]'); if (!b) return;
    const m = b.dataset.m, slot = Number(b.dataset.slot);
    if (m === 'go') { menu.free = false; if (menu.gone) startNewGame(getCurrentSlot()); else closeMenu(); }
    else if (m === 'free') { menu.free = true; startNewGame(getCurrentSlot()); }
    else if (m === 'mode') { menu.free = !!b.dataset.free; showMenuPage('new', true); menu.box.querySelector(`[data-free="${b.dataset.free}"]`).focus({ preventScroll: true, focusVisible: false }); }
    else if (m === 'new') { menu.free = false; showMenuPage('new'); }
    else if (m === 'start') startNewGame(slot);
    else if (m === 'play') playSlot(slot);
    else if (m === 'quality') { const q = e.target.closest('[data-q]').dataset.q; setQuality(q); showMenuPage('settings', true); menu.box.querySelector(`[data-q=${q}]`).focus({ preventScroll: true }); }
    else if (m === 'refresh') { closeMenu(); manualRefresh(); }
    else if (m === 'reset') { closeMenu(); resetGame(); }
    else if (m === 'manager') openSaveManager();
    else if (m === 'story') { closeMenu(); openTab('about'); }
    else showMenuPage(m);
});

menu.box.addEventListener('input', e => {
    const id = e.target.dataset.set; if (!id) return;
    if (id === 'volume') { saveSettings({ volume: Number(e.target.value) }); menu.box.querySelector('#mn-vol').textContent = getVolumeText(getSettings().volume); }
    else if (id === 'calm') setCalmMode(e.target.checked);
    else if (id === 'dark') setDarkMode(e.target.checked);
    else if (id === 'world') setWorldMode(e.target.checked ? 'live' : 'photo');
    else if (id === 'base') { setBaseSound(e.target.checked); showMenuPage('sounds', true); menu.box.querySelector('[data-set=base]').focus({ preventScroll: true }); }
    else saveSettings({ [id]: e.target.checked });
    if (id === 'fine3d') [base3d.view, map3d.view, salon.view].forEach(v => v && v.setFine(e.target.checked));
});
menu.box.addEventListener('change', e => { if (e.target.dataset.set === 'volume') playClickSound(); }); // na zkoušku, jak je to nahlas

// Tmavý režim: celý vzhled je v tmavy.css, tady se jen zapíná. Volba platí pro tohle zařízení.
const isDarkMode = () => document.body.classList.contains('tmavy');
function setDarkMode(on) {
    try { localStorage.setItem('jirstan_tma', on ? '1' : '0'); } catch (e) { /* platí jen teď */ }
    document.body.classList.toggle('tmavy', on);
}

// Méně pohybu platí pro 3D i pro obyčejné obrazovky
function setCalmMode(on) {
    try { localStorage.setItem('jirstan_pohyb', on ? '0' : '1'); } catch (e) { /* platí jen teď */ }
    document.body.classList.toggle('calm', on);
    if (base3d.view) base3d.view.setCalm(on);
    if (salon.view) salon.view.setCalm(on);
    if (base3d.box) setBaseHint();
}

document.addEventListener('keydown', e => {
    if (!menu.open || document.querySelector('dialog[open]') || document.getElementById('modal-overlay').style.display === 'flex') return;
    if (e.key === 'Escape') { e.preventDefault(); if (menu.page === 'sounds') { if (menu.direct) closeMenu(); else showMenuPage('settings'); } else if (menu.page !== 'main') showMenuPage('main'); else if (!menu.start) closeMenu(); }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.type !== 'range') {
        const list = [...menu.box.querySelectorAll('#menu-page button, #menu-page input')], i = list.indexOf(document.activeElement); if (!list.length) return;
        e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus();
    }
});

// Okno se zálohami může pozice změnit, menu je pak ukáže znovu
new MutationObserver(() => { if (menu.open && document.getElementById('modal-overlay').style.display === 'none') showMenuPage(menu.page, true); }).observe(document.getElementById('modal-overlay'), { attributes: true, attributeFilter: ['style'] });

(function () {
    const logo = document.querySelector('.rail-logo');
    // preventDefault, protože stejná klávesa by jinak hned zmáčkla Pokračovat
    if (logo) { logo.title = 'Úvodní menu'; logo.tabIndex = 0; logo.setAttribute('role', 'button'); logo.onclick = openMenu; logo.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMenu(); } }; }
    try { document.body.classList.toggle('calm', localStorage.getItem('jirstan_pohyb') === '0'); } catch (e) { /* bez uložené volby */ }
    try { document.body.classList.toggle('tmavy', localStorage.getItem('jirstan_tma') === '1'); } catch (e) { /* bez uložené volby */ }
    let skip = false; try { skip = !!sessionStorage.getItem(MENU_SKIP_KEY); sessionStorage.removeItem(MENU_SKIP_KEY); } catch (e) { /* bez úložiště se ukáže menu */ }
    if (skip) { menu.box.hidden = true; return; }
    menu.open = menu.start = true;
    window.addEventListener('load', showMenu); // hra se načítá v init() při stejné události, menu ožije hned po ní
})();
