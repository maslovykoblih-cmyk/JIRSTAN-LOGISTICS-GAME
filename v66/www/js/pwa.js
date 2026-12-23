// ============================================================
// APLIKACE: instalace, běh bez internetu, nová verze, záloha hry
// Soubory drží v zařízení sw.js, seznam pro něj píše tools/pwa/sestav.cjs.
// ============================================================

const APP_IN_APK = !!window.Capacitor, APP_IN_FRAME = window.self !== window.top; // tam nejde stahovat soubor ani hru instalovat
const APP_BACKUP_KEY = 'jirstan_v66_pred_obnovou', APP_INSTALL_KEY = 'jirstan_instalace';
const pwa = { version: '', ready: 0, total: 0, prompt: null, updating: false, closing: false, saveWarned: 0 };

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// --- Lišta dole: nová verze, instalace ---
function showAppBar(id, text, buttons) {
    hideAppBar();
    const bar = document.createElement('div');
    bar.className = 'app-bar';
    bar.dataset.id = id;
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<span></span><div></div>';
    bar.firstChild.textContent = text;
    buttons.forEach(([label, action, main]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-sm ' + (main ? 'btn-green' : 'btn-dark');
        b.textContent = label;
        b.onclick = action;
        bar.lastChild.appendChild(b);
    });
    document.body.appendChild(bar);
}
function hideAppBar() { document.querySelector('.app-bar')?.remove(); }

// --- Stažení hry do zařízení a nová verze ---
async function startServiceWorker() {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !new URLSearchParams(location.search).has('pwa'); // při vývoji by držel staré soubory
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || APP_IN_APK || APP_IN_FRAME || local) return;
    const sw = navigator.serviceWorker;
    sw.addEventListener('message', e => {
        if (e.data.typ !== 'stav') return;
        Object.assign(pwa, { version: e.data.verze, ready: e.data.hotovo, total: e.data.celkem });
        refreshAppStatus();
    });
    sw.addEventListener('controllerchange', () => { if (pwa.updating) location.reload(); });
    try {
        const reg = await sw.register('sw.js', { updateViaCache: 'none' });
        const offer = () => { if (reg.waiting && sw.controller) showAppBar('verze', 'Je tu nová verze hry. Uložená hra zůstane.', [['Aktualizovat', () => updateApp(reg), true], ['Později', hideAppBar]]); };
        offer();
        reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(); }); });
        let checked = Date.now();
        document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checked > 30 * 60000) { checked = Date.now(); reg.update().catch(() => {}); } });
        (await sw.ready).active.postMessage({ typ: navigator.connection?.saveData ? 'stav' : 'obrazky' });
    } catch (e) { console.warn('Hra se do zařízení nestáhla, běží z internetu:', e); }
}

function updateApp(reg) {
    if (!menu.open) skipMenuOnce(); // z rozehrané hry se jde po aktualizaci rovnou zpátky do ní
    if (!pwa.closing && !menu.open) saveGame();
    pwa.updating = true;
    if (reg.waiting) reg.waiting.postMessage({ typ: 'prepni' });
    else location.reload();
}

// --- Instalace na plochu ---
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwa.prompt = e; refreshAppStatus(); });
window.addEventListener('appinstalled', () => { pwa.prompt = null; hideAppBar(); keepSavesSafe(); notify('APLIKACE', 'Hra je nainstalovaná. Najdeš ji na ploše mezi ostatními aplikacemi.', 'success'); });

async function installApp() {
    hideAppBar();
    if (!pwa.prompt) return;
    const p = pwa.prompt;
    pwa.prompt = null; // prohlížeč ho dovolí použít jen jednou
    p.prompt();
    await p.userChoice;
    refreshAppStatus();
}
function offerInstall() {
    let refused = false;
    try { refused = localStorage.getItem(APP_INSTALL_KEY) === 'ne'; } catch (e) { /* nabídne se znovu */ }
    if (refused || isInstalled() || APP_IN_APK || APP_IN_FRAME || document.querySelector('.app-bar') || !(pwa.prompt || isApple())) return;
    const no = () => { try { localStorage.setItem(APP_INSTALL_KEY, 'ne'); } catch (e) { /* zeptá se příště */ } hideAppBar(); };
    if (pwa.prompt) showAppBar('instalace', 'Dej si hru na plochu, poběží i bez internetu.', [['Nainstalovat', installApp, true], ['Teď ne', no]]);
    else showAppBar('instalace', 'Hru si dáš na plochu přes tlačítko Sdílet a „Přidat na plochu“.', [['Rozumím', no, true]]);
}

// Požádá prohlížeč, aby uloženou hru nemazal, když dochází místo
async function keepSavesSafe() { try { return await navigator.storage.persisted() || await navigator.storage.persist(); } catch (e) { return false; } }

// --- Ukládání ---
// Telefon aplikaci na pozadí klidně vypne, proto se ukládá hned při odchodu ze hry
function saveOnLeave() { if (window.gameInterval && !pwa.closing && !menu.open) saveGame(); } // v menu hra stojí a už je uložená
document.addEventListener('visibilitychange', () => { if (document.hidden) saveOnLeave(); });
window.addEventListener('pagehide', saveOnLeave);

function onSaveFailed() {
    if (Date.now() - pwa.saveWarned < 5 * 60000) return;
    pwa.saveWarned = Date.now();
    notify('HRA SE NEULOŽILA', 'V prohlížeči není místo nebo ukládání nedovolil. Otevři ULOŽIT a stáhni si zálohu.', 'danger');
}

// Ve dvou oknech by si hra navzájem přepisovala uloženou pozici. Platí to okno, které se otevřelo naposled.
function stopGame() {
    pwa.closing = true;
    clearInterval(window.gameInterval);
    clearInterval(window.liveAuctionTimer);
}
function guardOneWindow() {
    if (!navigator.locks) return;
    navigator.locks.request('jirstan-hra', { steal: true }, () => new Promise(() => {})).catch(e => {
        if (e.name !== 'AbortError') return;
        stopGame();
        askPlayer({ title: 'Hra běží v jiném okně', text: 'Tady je zastavená, aby se nepřepsala uložená hra.', yes: 'Hrát tady', no: null }, () => { skipMenuOnce(); location.reload(); });
    });
}

// --- Záloha ---
function getBackup() {
    if (!pwa.closing && !menu.open) saveGame();
    const slots = {};
    [1, 2, 3].forEach(i => { try { const s = readSlot(i); if (s) slots[i] = JSON.parse(s); } catch (e) { /* vadná pozice do zálohy nepatří */ } });
    return JSON.stringify({ hra: 'JIRSTAN LOGISTICS', format: 1, vytvoreno: new Date().toISOString(), slot: Number(state.currentSaveSlot) || 1, sloty: slots });
}

function downloadBackup() {
    const a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(new Blob([getBackup()], { type: 'application/json' }));
    a.download = `jirstan-zaloha-den-${state.day}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    notify('ZÁLOHA', 'Soubor se zálohou se stahuje. Obsahuje všechny uložené pozice.', 'success');
}

async function copyBackup() {
    const text = getBackup();
    try { await navigator.clipboard.writeText(text); notify('ZÁLOHA', 'Záloha je zkopírovaná. Vlož ji třeba do poznámek nebo do zprávy.', 'success'); }
    catch (e) { showBackupText(text); }
}

function showBackupText(text = '') {
    const box = document.getElementById('modal-content');
    box.innerHTML = `<h2 style="color:var(--orange); margin-top:0">ZÁLOHA JAKO TEXT</h2><p>${text ? 'Označ celý text a zkopíruj ho.' : 'Vlož sem text zálohy, který sis dřív zkopíroval(a).'}</p>
        <textarea id="backup-text" class="app-text" rows="7" spellcheck="false" aria-label="Text zálohy"></textarea>
        <div class="app-buttons">${text ? '' : '<button class="btn btn-green" onclick="readBackup(document.getElementById(\'backup-text\').value)">POKRAČOVAT</button>'}<button class="btn btn-dark" onclick="openSaveManager()">ZPĚT</button></div>`;
    document.getElementById('modal-overlay').style.display = 'flex';
    const area = document.getElementById('backup-text');
    area.value = text;
    area.focus();
    if (text) area.select();
}

function pickBackupFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.onchange = async () => { if (input.files[0]) readBackup(await input.files[0].text()); };
    input.click();
}

// Texty ze zálohy se ve hře vypisují do stránky, cizí soubor by v nich mohl mít schovaný kód
function cleanBackup(value) {
    if (typeof value === 'string') return /^[\p{L}\p{N} .,'-]*$/u.test(value) ? value : value.replace(/&(?=#|\w+;)/g, '& ').replace(/</g, '‹').replace(/["`]/g, '”').replace(/'/g, '’');
    if (Array.isArray(value)) return value.map(cleanBackup);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([k]) => /^[\p{L}\p{N}_ .:+-]*$/u.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k)).map(([k, v]) => [k, /id$/i.test(k) && typeof v === 'string' && !CAR_DB.some(c => c.model === v) ? v.replace(/[^\p{L}\p{N}_ .:-]/gu, '') : cleanBackup(v)])); // baseId ojetiny je název vozu, třeba „DAF XG+“
    return value;
}

const describeSave = d => d ? `den ${Math.floor(numOr(d.day, 1))}, ${kc(Math.floor(numOr(d.money, 0)))}, vozů ${(d.vehicles || []).length}` : 'prázdná pozice';

let pendingBackup = null;
function readBackup(text) {
    let b;
    try {
        b = JSON.parse(text);
        b.sloty = Object.fromEntries(Object.entries(b.sloty).filter(([i, d]) => /^[123]$/.test(i) && d && d.version && typeof d.day === 'number' && typeof d.money === 'number' && Array.isArray(d.vehicles)).map(([i, d]) => [i, cleanBackup(d)]));
        if (!Object.keys(b.sloty).length) throw new Error('prázdná');
    } catch (e) { return notify('ZÁLOHA', 'Tohle není záloha hry JIRSTAN, nebo je poškozená. Nic se nezměnilo.', 'danger'); }
    pendingBackup = b;
    const now = i => { try { return JSON.parse(readSlot(i)); } catch (e) { return null; } };
    if (!pwa.closing) saveGame();
    const made = new Date(b.vytvoreno);
    document.getElementById('modal-content').innerHTML = `<h2 style="color:var(--orange); margin-top:0">OBNOVIT ZÁLOHU?</h2><p>${isNaN(made) ? '' : `Záloha je z ${made.toLocaleString('cs-CZ')}. `}Přepíše tyhle pozice:</p>
        ${Object.keys(b.sloty).map(i => `<div class="app-row"><b>Slot ${i}</b><div>V záloze: ${describeSave(b.sloty[i])}</div><div style="color:var(--text-muted)">Teď: ${describeSave(now(i))}</div></div>`).join('')}
        <p style="color:var(--text-muted)">Dnešní stav si hra odloží, dá se k němu jednou vrátit.</p>
        <div class="app-buttons"><button class="btn btn-green" onclick="restoreBackup()">OBNOVIT</button><button class="btn btn-dark" onclick="openSaveManager()">ZRUŠIT</button></div>`;
    document.getElementById('modal-overlay').style.display = 'flex';
}

const rawSlots = () => Object.fromEntries([1, 2, 3].map(i => [i, readSlot(i)]));
function writeSlots(slots) { [1, 2, 3].forEach(i => { if (!(i in slots)) return; if (slots[i]) localStorage.setItem(`jirstan_v66_slot${i}`, slots[i]); else localStorage.removeItem(`jirstan_v66_slot${i}`); }); }

function restoreBackup(slots, slot) {
    const old = rawSlots();
    if (!slots) { if (!pendingBackup) return; slots = Object.fromEntries(Object.entries(pendingBackup.sloty).map(([i, d]) => [i, JSON.stringify(d)])); slot = pendingBackup.slot; }
    try { localStorage.setItem(APP_BACKUP_KEY, JSON.stringify({ sloty: old, slot: Number(state.currentSaveSlot) || 1 })); writeSlots(slots); }
    catch (e) {
        try { localStorage.removeItem(APP_BACKUP_KEY); writeSlots(old); } catch (x) { /* staré pozice zůstaly, kde byly */ }
        return notify('ZÁLOHA', 'Na obnovení zálohy není v prohlížeči místo. Nic se nezměnilo.', 'danger');
    }
    stopGame(); // rozehraná hra se už nesmí uložit přes obnovenou
    localStorage.setItem(LAST_SLOT_KEY, String(slots[slot] ? slot : Object.keys(slots).find(i => slots[i]) || 1));
    skipMenuOnce();
    location.reload();
}

function undoRestore() {
    try { const b = JSON.parse(localStorage.getItem(APP_BACKUP_KEY)); restoreBackup(b.sloty, b.slot); }
    catch (e) { notify('ZÁLOHA', 'Předchozí stav už není k dispozici.', 'warning'); }
}

// --- Část okna ULOŽIT ---
function getAppPanel() {
    let undo = false;
    try { undo = !!localStorage.getItem(APP_BACKUP_KEY); } catch (e) { /* bez úložiště není co vracet */ }
    const files = !APP_IN_APK && !APP_IN_FRAME;
    return `<h3 style="margin:22px 0 6px">Záloha</h3><p style="color:var(--text-muted); margin:0 0 10px">Hra je uložená jen v tomhle zařízení. Zálohou ji přeneseš jinam nebo se vrátíš, když se něco smaže.</p>
        <div class="app-buttons">${files ? '<button class="btn btn-sm btn-green" onclick="downloadBackup()">STÁHNOUT ZÁLOHU</button>' : '<button class="btn btn-sm btn-green" onclick="copyBackup()">ZKOPÍROVAT ZÁLOHU</button>'}
        <button class="btn btn-sm btn-blue" onclick="pickBackupFile()">NAČÍST SOUBOR</button><button class="btn btn-sm btn-dark" onclick="showBackupText()">VLOŽIT TEXT</button>
        ${undo ? '<button class="btn btn-sm btn-dark" onclick="undoRestore()">VRÁTIT STAV PŘED OBNOVOU</button>' : ''}</div><div id="app-status"></div>`;
}

function refreshAppStatus() {
    const el = document.getElementById('app-status');
    if (!el) return;
    const done = pwa.total && pwa.ready >= pwa.total, lines = [];
    if (APP_IN_APK) lines.push('Hra je nainstalovaná jako aplikace pro Android a běží i bez internetu.');
    else if (pwa.total) lines.push(done ? '✅ Hra je celá stažená v zařízení a běží i bez internetu.' : `Stahuje se do zařízení, hotovo ${pwa.ready} z ${pwa.total} souborů.`);
    if (!APP_IN_APK && isInstalled()) lines.push('Hraješ v nainstalované aplikaci.');
    else if (!pwa.prompt && isApple() && !APP_IN_FRAME && !APP_IN_APK) lines.push('Na iPhonu a iPadu ji dáš na plochu přes Sdílet a „Přidat na plochu“.');
    if (!lines.length && !pwa.prompt) { el.innerHTML = ''; return; }
    el.innerHTML = `<h3 style="margin:22px 0 6px">Aplikace</h3>${lines.map(l => `<p style="margin:0 0 6px">${l}</p>`).join('')}${pwa.prompt ? '<button class="btn btn-sm btn-green" onclick="installApp()">NAINSTALOVAT HRU</button>' : ''}${pwa.version ? `<p style="margin:8px 0 0; color:var(--text-muted); font-size:12px">Verze ${pwa.version}</p>` : ''}`;
}

startServiceWorker();
guardOneWindow();
if (isInstalled()) keepSavesSafe();
setTimeout(offerInstall, 120000); // až se hráč rozkouká
