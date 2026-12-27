// ============================================================
// KARIÉRA: obrazovka kapitol, nejbližší cíl nahoře, konec kapitoly a zámky na záložkách
// Pravidla, texty a odměny jsou v kapitoly.js (state.kapitoly). Vzhled v career.css, předloha podklady/styl-hry.html#kariera.
// ============================================================

// Základna v každé kapitole. Konec kapitoly už ukazuje tu z další.
const CAREER_PICS = ['styl/firma_1.webp', 'styl/firma_2.webp', 'styl/firma_3.webp', 'styl/firma_4.webp', 'styl/firma_5.webp', 'styl/firma_6.webp'];
const careerIcon = d => `<svg class="ch-i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const CAREER_LOCK = careerIcon('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), CAREER_OK = careerIcon('<path d="M5 12.500l4.500 4.500L19 7.500"/>');
const CAREER_NEWS = {
    van: careerIcon('<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>'),
    tower: careerIcon('<path d="M4 20h16M6 20v-5h4v5M10 20V10h4v10M14 20V4h4v16"/>'),
    tool: careerIcon('<path d="M14.500 6.500a4.500 4.500 0 0 1 5.700-1.200l-3 3 .5 2 2 .5 2-2a4.500 4.500 0 0 1-6 5.200L8 21.500 3.500 17l7.500-7.500"/>'),
    ship: careerIcon('<path d="M3 15h18l-2.500 5h-13zM6 15V9h6v6M12 11h5v4M9 9V5"/>'),
    home: careerIcon('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>')
};
const getNewsIcon = n => CAREER_NEWS[/Patra/.test(n) ? 'tower' : /Stroje/.test(n) ? 'tool' : /Lodě/.test(n) ? 'ship' : /Pobočka/.test(n) ? 'home' : 'van'];
// Popisek tlačítka podle toho, kam cíl vede
const CAREER_GO = { auction: 'Vybrat zakázku', dealer: 'Do autosalonu', fleet: 'Moje auta', hr: 'K řidičům', tower: 'Do věže', trailers: 'Vybrat návěs', bank: 'Do banky', overseas: 'Do zámoří' };
const ROAD_CAR = '<svg viewBox="0 0 64 39" aria-hidden="true"><rect x="1" y="4" width="38" height="25" rx="4" fill="#fff"/><path d="M41 9h9.500a5 5 0 0 1 4.300 2.500l5.300 9a6 6 0 0 1 .9 3V29H41z" fill="#ff9f58"/><path d="M46 13h4.300l4.300 7.500H46z" fill="#17112e"/><rect x="1" y="26" width="60" height="4" rx="2" fill="#2e2553"/><g fill="#17112e" stroke="#d9d2f3" stroke-width="2.500"><circle cx="14" cy="31" r="5.500"/><circle cx="49" cy="31" r="5.500"/></g></svg>';

const career = { pick: 0, end: 0, back: null }; // pick = prohlížená kapitola, end = kapitola, jejíž konec je zrovna na obrazovce
const isFreePlay = () => !!getChapters().volna;
// Postup jako silnice s autem. share 0 až 1, small = tenká bez auta
const getRoad = (share, small) => `<div class="silnice${small ? ' small' : ''}" style="--p:${Math.round(share * 1000) / 10}%"><i></i>${small ? '' : ROAD_CAR}</div>`;
const getGoalCount = g => g.ok ? 'splněno' : `${String(g.ma).replace('.', ',')} z ${g.cil}`;

// --- Zámky ---

function openCareer(n) { career.pick = n || 0; openTab('career'); }
function isCarLocked(type) { const n = getLock('vozy', type); if (n) notify('KARIÉRA', getLockText(n) + '.', 'info'); return !!n; }
const getTabId = b => (b.getAttribute('onclick').match(/switchTab\('([^']+)'/) || [])[1];
// Zamčená záložka zůstane v nabídce se zámkem. Po otevření řekne, kdy a čím se odemkne.
function renderTabLock(id) {
    const pane = document.getElementById('tab-' + id), n = pane && getLock('zalozky', id); if (!pane) return;
    let box = pane.querySelector(':scope > .ch-lock'); pane.classList.toggle('is-locked', !!n);
    if (!n) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('section'); box.className = 'ch-lock'; pane.prepend(box); }
    const now = n === getChapters().cislo, left = now ? getChapterGoals(n).filter(g => !g.ok).map(g => g.chybi(Math.round((g.cil - g.ma) * 10) / 10)) : [], names = joinNews(CHAPTERS[n - 1].odemkne.popis);
    const html = `${CAREER_LOCK}<h2>${names}</h2><p>${getLockText(n)}.</p>${left.length ? `<p>Zbývá: ${left.map((t, i) => i ? t[0].toLowerCase() + t.slice(1) : t).join(', ')}.</p>` : ''}<button type="button" class="btn btn-green" onclick="openCareer(${n})">Ukázat kapitolu</button>`;
    if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
}
function refreshLocks() {
    const free = isFreePlay(); document.body.classList.toggle('free-play', free);
    document.querySelectorAll('.nav-btn').forEach(b => { const n = getLock('zalozky', getTabId(b)); b.classList.toggle('locked', !!n); if (n) b.title = getLockText(n); else if (b.title.startsWith('Odemkne')) b.title = ''; });
    const pane = document.querySelector('.tab-pane.active'); if (!pane) return;
    if (free && pane.id === 'tab-career') openTab('home'); else renderTabLock(pane.id.slice(4));
}

// --- Nejbližší cíl nahoře. Dokud běží První kroky, mají přednost ony. ---

function renderGoal() {
    const bar = document.getElementById('goal-bar'), pane = document.querySelector('.tab-pane.active'); if (!bar) return;
    const g = isFreePlay() || getStartStep() >= 0 || pane && pane.id === 'tab-career' ? null : getNextGoal(), key = g ? g.veta + g.ma : '';
    if (bar.dataset.key === key) return;
    bar.dataset.key = key; bar.hidden = !g; if (!g) return;
    bar.innerHTML = `<span><b>${g.veta}</b><em>${getGoalCount(g)}</em></span>${getRoad(g.podil)}`;
    bar.onclick = () => openTab(g.kam); bar.title = CAREER_GO[g.kam] || '';
}

// Volá se na stejných místech jako doStartSteps(): připíše splněné cíle, ukáže konec kapitoly a srovná lištu
function doChapters() {
    if (isFreePlay()) return;
    const done = checkChapters(); if (window.__IS_SIMULATION__) return;
    if (done) { refreshLocks(); updateUI(); }
    showChapterEnd(); renderGoal();
    const pane = document.getElementById('tab-career'); if (pane && pane.classList.contains('active')) renderCareer();
}
// Po načtení hry a po překreslení všeho
function refreshCareer() { refreshLocks(); renderGoal(); showChapterEnd(); }

// --- Obrazovka Kariéra ---

const chapterReward = c => c.pay ? kc(c.pay) : 'Zlatý vůz do sbírky';
const lowerFirst = t => t[0].toLowerCase() + t.slice(1);
// „Tahače a návěsy“, „Patra věže, autobusy, stroje a servery“
function joinNews(list) {
    const [first, ...rest] = list, last = rest.pop();
    return [first, ...rest.map(lowerFirst)].join(', ') + (last ? (last.includes(' a ') ? ', ' : ' a ') + lowerFirst(last) : '');
}
function getGoldPicker() {
    const k = getChapters(), v = state.vehicles.find(x => String(x.id) === String(k.zlaty));
    return `<div class="ch-card"><h2>Kariéra je hotová</h2><p>Firma je celá tvoje a hraje se dál bez konce. ${v ? `Zlatý lak teď má ${txt(v.model)}. Můžeš ho kdykoli dát jinému autu.` : 'Vyber auto, které dostane zlatý lak.'}</p>
        <div class="ch-gold">${state.vehicles.map(x => `<button type="button" aria-pressed="${x === v}" onclick="paintGold('${txt(x.id)}')"><img src="${txt(getCarPhoto(x.model))}" alt="" onerror="imgFallback(this)"><span>${txt(x.model)}</span></button>`).join('')}</div></div>`;
}
// Zlatý lak je jeden. Když ho dostane jiné auto, to předchozí dostane zpátky svoji barvu.
function paintGold(id) {
    const k = getChapters(), find = i => state.vehicles.find(x => String(x.id) === String(i)), v = find(id); if (k.volna || k.cislo <= CHAPTERS.length || !v || String(k.zlaty) === String(id)) return;
    const old = find(k.zlaty); if (old) { if (k.barvaPred) old.color = k.barvaPred; else delete old.color; }
    k.zlaty = v.id; k.barvaPred = v.color || ''; v.color = 'gold';
    notify('ZLATÝ VŮZ', `${v.model} má zlatý lak.`, 'success'); saveGame(); renderCareer(); renderFleet();
}

function renderCareer() {
    const box = document.getElementById('career-box'); if (!box || isFreePlay()) return;
    const k = getChapters(), all = CHAPTERS.length, i = Math.min(all + 1, career.pick || k.cislo), c = CHAPTERS[i - 1];
    let card = getGoldPicker();
    if (c) {
        const past = i < k.cislo, goals = getChapterGoals(i), next = i === k.cislo && getNextGoal();
        card = `<div class="ch-card"><h2>${c.n}</h2><p>${c.o}</p>
            <ul class="ch-goals">${goals.map(g => `<li><div>${g.n}<em>${past ? 'splněno' : i > k.cislo ? g.cil : getGoalCount(g)}</em></div>${getRoad(i > k.cislo ? 0 : g.podil, true)}</li>`).join('')}</ul>
            <div class="ch-pay"><b>${chapterReward(c)}</b>${c.pay && !past ? `<p>${kc(getGoalPay(c))} hned za každý splněný cíl, zbytek na konci</p>` : ''}<p>${past ? 'Odemčeno' : 'Odemkne se'}: ${lowerFirst(joinNews(c.odemkne.popis))}</p></div>
            ${next ? `<p class="ch-next">${next.veta}.</p>` : ''}${i === k.cislo ? goals.filter(g => !g.ok && g.rada && g.rada()).map(g => `<p class="ch-tip">${g.n}: ${lowerFirst(g.rada())}</p>`).join('') : ''}<div class="ch-keys">${next ? `<button type="button" class="btn btn-green" onclick="openTab('${next.kam}')">${CAREER_GO[next.kam] || 'Ukázat'}</button>` : ''}${past ? `<button type="button" class="btn btn-dark" onclick="showChapterEnd(${i})">Připomenout konec kapitoly</button>` : ''}</div></div>`;
    }
    const way = CHAPTERS.map((x, j) => `<button type="button" class="${j + 1 < k.cislo ? 'done' : j + 1 === k.cislo ? 'now' : ''}" aria-pressed="${j + 1 === i}" aria-label="${j + 1}. ${x.n}" onclick="career.pick = ${j + 1}; renderCareer()"><i>${j + 1 < k.cislo ? CAREER_OK : j + 1 === k.cislo ? j + 1 : CAREER_LOCK}</i><span>${x.n}</span></button>`).join('');
    const html = `<div class="ch-stage" style="--w:${Math.min(1, (k.cislo - 1) / (all - 1))}"><img class="ch-photo" src="${CAREER_PICS[Math.min(all, i) - 1]}" alt="">${card}
        <div class="ch-way" role="group" aria-label="Kapitoly">${way}</div></div>
        ${k.cislo > all ? '' : '<p class="ch-free">Nechceš nic odemykat? <button type="button" onclick="askFreePlay()">Přejít na volnou hru</button></p>'}`;
    if (box.dataset.html === html) return;
    const on = box.contains(document.activeElement) && document.activeElement.getAttribute('aria-label'), same = box.querySelector('.ch-photo'); box.dataset.html = html;
    // Fotka zůstane na místě, když se nemění, ať obraz neblikne
    const fresh = document.createElement('div'); fresh.innerHTML = html;
    if (same && same.getAttribute('src') === fresh.querySelector('.ch-photo').getAttribute('src')) fresh.querySelector('.ch-photo').replaceWith(same);
    box.replaceChildren(...fresh.childNodes);
    if (on) { const b = [...box.querySelectorAll('.ch-way button')].find(x => x.getAttribute('aria-label') === on); if (b) b.focus({ preventScroll: true }); }
}
function askFreePlay() {
    askPlayer({ title: 'Přejít na volnou hru?', text: 'Všechno se hned odemkne a kapitoly s odměnami zmizí. Firma zůstane, jak je. Zpátky do kariéry se u téhle hry vrátit nejde.', yes: 'Odemknout všechno' }, () => {
        getChapters().volna = true; saveGame(); renderAll(); notify('VOLNÁ HRA', 'Všechno je odemčené.', 'success');
    });
}

// --- Konec kapitoly přes celou obrazovku. Čas ve hře stojí, zavře ho tlačítko nebo Esc. ---

function isOtherWindow() { return isMenuOpen() || !!document.querySelector('dialog[open]') || document.getElementById('modal-overlay').style.display === 'flex' || getComputedStyle(document.getElementById('minigame-container')).display !== 'none'; }
// Bez čísla jen ten, který hráč ještě neviděl, a počká, až bude zavřené jiné okno
function showChapterEnd(n) {
    const i = n || getChapters().oslava, c = CHAPTERS[i - 1], box = document.getElementById('chapter-end'); if (!c || career.end || !n && isOtherWindow()) return;
    const [head, text, key] = c.konec; openMoment({ id: i, img: CAREER_PICS[Math.min(CHAPTERS.length, i + 1) - 1], head, text, key, news: [...c.odemkne.popis.map(x => getNewsIcon(x) + x), ...(c.pay ? [`Odměna ${kc(c.pay)}`] : [])] });
}
// Velký okamžik: konec kapitoly nebo převzetí firmy (competition.js). Bez obrázku je vzadu základna.
function openMoment({ id = 'moment', img, head, text, news, key }) {
    const box = document.getElementById('chapter-end'); if (window.__IS_SIMULATION__) return;
    career.end = id; career.back = document.activeElement;
    box.innerHTML = `${img ? `<img src="${img}" alt="">` : ''}<div class="ch-shade"></div><div class="ch-end"><h1 id="chapter-end-t">${head}</h1><p>${text}</p>
        <div class="ch-news">${news.map(x => `<div>${x}</div>`).join('')}</div><button type="button" class="btn btn-green">${key}</button></div>`;
    box.classList.toggle('world', !img); document.body.classList.toggle('moment-world', !img);
    box.hidden = false; document.body.classList.add('chapter-open'); pauseGame(); stopScenes(); if (window.speechSynthesis) speechSynthesis.cancel();
    [...document.body.children].filter(e => /^(DIV|SECTION|MAIN)$/.test(e.tagName) && e !== box).forEach(e => { e.inert = true; });
    const b = box.querySelector('button'); b.onclick = hideChapterEnd; b.focus({ preventScroll: true, focusVisible: false });
}
function hideChapterEnd() {
    if (!career.end) return;
    const fresh = getChapters().oslava === career.end, box = document.getElementById('chapter-end'); career.end = 0;
    box.hidden = true; box.innerHTML = ''; document.body.classList.remove('chapter-open', 'moment-world'); [...document.body.children].forEach(e => { e.inert = false; });
    refreshWorld(); if (career.back && career.back.isConnected) career.back.focus({ preventScroll: true, focusVisible: false }); career.back = null;
    if (fresh) { closeChapterEnd(); career.pick = 0; openTab('career'); }
    resumeGame(); startScenes(); renderGoal();
}
document.addEventListener('keydown', e => { if (career.end && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); hideChapterEnd(); } }, true);
