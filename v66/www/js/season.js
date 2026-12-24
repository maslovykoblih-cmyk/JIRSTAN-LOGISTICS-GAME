// ============================================================
// ROČNÍ OBDOBÍ: každý týden ve hře patří jednomu období
// Období se počítá přímo ze dne hry (den 1 až 7 jaro, 8 až 14 léto, 15 až 21 podzim, 22 až 28 zima a znovu), stará hra proto nic nepotřebuje.
// Mění krajinu na základně i na mapě, počasí a sezónní náklady na burze. Nikdy nic nebere. Kdo chce, nechá si jedno období napořád (state.season).
// Čísla SEASON_DAYS, SEASON_SHARE a SEASON_PAY jsou v balance.js, barvy a sníh ve 3D nanáší season3d.js.
// ============================================================

// sky = z čeho se losuje počasí. Průměrná rychlost aut za rok vychází stejně, jako když se počasí losovalo celý rok stejně. look = barvy: grass tráva, land krajina na mapě, leaf listí tmavé, světlé a výrazné, fall co poletuje vzduchem.
const SEASONS = [
    { id: 'spring', n: 'Jaro', i: '🌸', acc: 'jaro', start: 'Začalo jaro', now: 'Stromy kvetou a u vrátnice rostou tulipány.', sky: ['sun', 'sun', 'rain', 'rain', 'storm', 'storm'],
        goods: ['Sazenice', 'Květiny', 'Zahradní nářadí', 'Ptačí budky'], look: { grass: '#5ea75c', land: '#7fbd6b', leaf: ['#5fa95a', '#8cc868', '#f4a9cb'], fall: '#ffc9e0' } },
    { id: 'summer', n: 'Léto', i: '🌻', acc: 'léto', start: 'Začalo léto', now: 'Svítí sluníčko a večer létají světlušky.', sky: ['sun', 'sun', 'sun', 'rain', 'storm', 'storm'],
        goods: ['Kola a koloběžky', 'Stany a spacáky', 'Zahradní bazény', 'Slunečníky'], look: { grass: '#5b9654', land: '#74a862', leaf: ['#3f8a57', '#57a56b', '#6fb35c'], fall: '#ffe27a' } },
    { id: 'autumn', n: 'Podzim', i: '🍂', acc: 'podzim', start: 'Začal podzim', now: 'Listí je oranžové a padá na zem.', sky: ['sun', 'sun', 'rain', 'rain', 'rain', 'storm', 'storm'],
        goods: ['Dýně', 'Jablka', 'Brambory', 'Školní sešity'], look: { grass: '#8c9450', land: '#a9a35c', leaf: ['#cf7a2c', '#e8a93c', '#b8452c'], fall: '#e8953a' } },
    { id: 'winter', n: 'Zima', i: '⛄', acc: 'zimu', start: 'Začala zima', now: 'Všude leží sníh a u vrátnice stojí sněhulák.', sky: ['sun', 'sun', 'sun', 'snow', 'snow', 'snow'],
        goods: ['Vánoční ozdoby', 'Dárky', 'Lyže a sáňky', 'Sůl na silnice'], look: { grass: '#8f9c88', land: '#8aac74', leaf: ['#7d9a94', '#a3bdbe', '#8fb0a8'], fall: '#ffffff' } }
];
const SEASON_ORDER = ['první', 'druhý', 'třetí', 'čtvrtý', 'pátý', 'šestý', 'sedmý'];

const getSeasonDate = () => Math.max(1, Math.floor(numOr(state.day, 1))) - 1;
const getSeasonDay = () => getSeasonDate() % SEASON_DAYS + 1; // kolikátý den období právě je
const isSeasonFixed = () => SEASONS.some(s => s.id === state.season);
const getCalendarSeason = (date = getSeasonDate()) => SEASONS[Math.floor(Math.max(0, date) / SEASON_DAYS) % SEASONS.length];
function getSeason() { return SEASONS.find(s => s.id === state.season) || getCalendarSeason(); }
// Za kolik dní období přijde: 0 = je právě teď, null = hráč si drží jiné
function getSeasonWait(id) {
    if (isSeasonFixed()) return state.season === id ? 0 : null;
    const steps = (SEASONS.findIndex(s => s.id === id) - SEASONS.indexOf(getSeason()) + SEASONS.length) % SEASONS.length;
    return steps && steps * SEASON_DAYS - getSeasonDay() + 1;
}
const getSeasonIn = days => days === 1 ? 'zítra' : 'za ' + daysText(days);

// Co má krajina ukazovat. První dopoledne se předchozí období pozvolna mění v nové: sníh napadne nebo roztaje, listí zezlátne.
function getSeasonLook() {
    const to = getSeason(), fresh = !isSeasonFixed() && getSeasonDate() >= SEASON_DAYS && getSeasonDay() === 1;
    const t = fresh ? Math.min(1, Math.round((numOr(state.hour, 0) * 60 + numOr(state.minute, 0)) / 720 * 20) / 20) : 1, from = t < 1 ? getCalendarSeason(getSeasonDate() - 1) : to;
    return { from: from.id, to: to.id, t, snow: (to.id === 'winter' ? t : 0) + (from.id === 'winter' && t < 1 ? 1 - t : 0) };
}

// --- Počasí ---

function getWeather() { return WEATHER_TYPES.find(w => w.id === state.weather) || WEATHER_TYPES[0]; }
function getWeatherName() { const w = getWeather(); return w.id === 'sun' && getNightLevel() > 0.6 ? '🌙 Jasná noc' : w.n; }
// Sníh patří do zimy a déšť do zbytku roku
function fixSeasonWeather() { if (state.weather && !getSeason().sky.includes(state.weather)) state.weather = state.weather === 'snow' ? 'rain' : getSeason().id === 'winter' ? 'snow' : 'sun'; }

// Uložená hra: chybějící nebo neznámá volba znamená, že se období střídají sama
function prepareSeason() { if (!isSeasonFixed()) state.season = 'auto'; fixSeasonWeather(); }

// O půlnoci. Změna se jen klidně oznámí, nic se nemusí mačkat.
function seasonDaily() {
    if (isSeasonFixed() || getSeasonDay() !== 1 || !getSeasonDate()) return;
    const s = getSeason(); fixSeasonWeather();
    notify('ROČNÍ OBDOBÍ', `${s.i} ${s.start}. ${s.now}`, 'info');
    pushToTicker(`<b>${s.i} ${s.start}.</b> Na burze jsou sezónní náklady: ${s.goods.join(', ').toLowerCase()}.`, 'success');
    showSeason(); if (isGateTab()) gateSay('guard', `${s.start}! ${s.now}`);
}

// 'auto' = střídají se samy, jinak období, které má zůstat
function setSeason(id) {
    state.season = SEASONS.some(s => s.id === id) ? id : 'auto'; fixSeasonWeather(); saveGame(); showSeason();
    const win = document.getElementById('modal-overlay'); if (document.querySelector('.sn') && win.style.display !== 'none') openSeasons(true);
}
// Překreslí všechno, co je zrovna vidět
function showSeason() {
    renderSeasonChip(); if (isGateTab()) { renderGatePanel(); updateGateHud(); if (!gateIn3d()) renderBase3d(); }
    [base3d.view, map3d.view].forEach(v => { if (v && v.running && (typeof v.running !== 'function' || v.running())) v.refresh(); });
}

// --- Náklady ---

// Běžné zboží bez licence. Co patří k některému období (třeba stany a spacáky), jezdí jen v něm a se štítkem Sezóna.
const getCommonCargo = () => CARGO_TYPES.none.filter(c => !SEASONS.some(s => s.goods.includes(c)));

// --- Lišta nahoře a kalendář ---

function renderSeasonChip() {
    const head = document.getElementById('ui-season'), body = document.getElementById('ui-weather'); if (!head || !body) return;
    const s = getSeason(), a = isSeasonFixed() ? s.n : `${s.n}, ${getSeasonDay()}. den`, b = getWeatherName();
    if (head.textContent !== a) head.textContent = a; if (body.textContent !== b) body.textContent = b;
}

// Malá krajina do kalendáře, barvy jsou stejné jako ve 3D
function getSeasonScene(id) {
    const { look } = SEASONS.find(s => s.id === id), winter = id === 'winter', [a, b, c] = look.leaf, ground = winter ? '#eef3fa' : look.grass, sky = { spring: ['#7db8ee', '#dff0fb'], summer: ['#4f9be8', '#cfeafc'], autumn: ['#8fb0cf', '#f6dfc0'], winter: ['#9db4d3', '#e8eff8'] }[id];
    const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-2" y="-12" width="4" height="13" fill="#6b4b34"/><circle cy="-20" r="12" fill="${a}"/><circle cx="4" cy="-25" r="8" fill="${b}"/><circle cx="-5" cy="-19" r="5" fill="${c}"/>${winter ? '<path d="M-11-24q3-10 13-10t11 9q-6-4-12 0t-12 1Z" fill="#fff"/>' : ''}</g>`;
    const extra = { spring: [18, 30, 82, 94].map((x, i) => `<path d="M${x} 74v-7" stroke="#3f8a57" stroke-width="1.6"/><path d="M${x - 3} 64q0 5 3 5t3-5l-1.500 2-1.500-3-1.500 3Z" fill="${['#ff5c8a', '#ffd166', '#ff8fb5', '#b48cff'][i]}"/>`).join(''), summer: '<circle cx="98" cy="16" r="8" fill="#ffe27a"/><path d="M22 74V56" stroke="#f4f6fa" stroke-width="2"/><path d="M8 58q14-15 28 0Z" fill="#ff6b5c"/><path d="M17 58q5-14 10 0Z" fill="#fff"/>',
        autumn: '<g fill="#e8852c"><ellipse cx="20" cy="72" rx="7" ry="5.500"/><ellipse cx="32" cy="74" rx="5" ry="4"/></g><path d="M20 67v-3M32 70v-2" stroke="#4d7a3b" stroke-width="2"/>' + [[52, 38], [70, 50], [92, 40]].map(([x, y]) => `<path d="M${x} ${y}q4-4 7 0-4 4-7 0Z" fill="${look.fall}"/>`).join(''),
        winter: '<g fill="#fff" stroke="#c3d0e2" stroke-width=".8"><circle cx="24" cy="68" r="8"/><circle cx="24" cy="56" r="5.500"/></g><path d="M24 56l6 1.200-6 .8Z" fill="#ff8f3a"/><path d="M19.500 51.500h9l-1-6h-7Z" fill="#262b45"/>' + [[12, 14], [40, 26], [58, 12], [76, 30], [100, 20], [108, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700" fill="#fff"/>`).join('') }[id];
    return `<svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sn-${id}" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="120" height="80" fill="url(#sn-${id})"/><path d="M0 60Q28 42 62 56T120 50V80H0Z" fill="${ground}" opacity=".7"/><path d="M0 68Q40 56 78 66T120 64V80H0Z" fill="${ground}"/>${tree(62, 66, 1)}${tree(104, 64, 0.72)}${extra}</svg>`;
}

function getSeasonNote() {
    const s = getSeason(); if (isSeasonFixed()) return `${s.now} Zůstane to tak, dokud to nezměníš.`;
    const next = SEASONS[(SEASONS.indexOf(s) + 1) % SEASONS.length]; return `${s.now} ${next.n} přijde ${getSeasonIn(getSeasonWait(next.id))}.`;
}
function openSeasons(again) {
    const s = getSeason(), fixed = isSeasonFixed(), day = getSeasonDay(), old = document.activeElement && document.activeElement.dataset.season;
    const tile = x => { const w = getSeasonWait(x.id); return `<li class="${w === 0 ? 'now' : ''}">${getSeasonScene(x.id)}<b>${x.n}</b><span>${w === 0 ? (fixed ? 'napořád' : 'teď') : w ? getSeasonIn(w) : 'nepřijde'}</span></li>`; };
    const slow = w => w.speedMod < 1 ? `auta o ${Math.round((1 - w.speedMod) * 100)}\u00A0% pomalejší` : 'auta jedou naplno';
    const pick = (id, text) => `<button type="button" data-season="${id}" aria-pressed="${id === (fixed ? state.season : 'auto')}" onclick="setSeason('${id}')">${text}</button>`;
    showModal(`<div class="sn"><header><i aria-hidden="true">${s.i}</i><div><h2>${s.n}${fixed ? '' : `<small>${day}. den ze ${SEASON_DAYS}</small>`}</h2><p>${getSeasonNote()}</p></div></header>
        ${fixed ? '' : `<div class="sn-days" role="img" aria-label="${day}. den ze ${SEASON_DAYS}">${Array.from({ length: SEASON_DAYS }, (_, i) => `<i class="${i < day ? 'on' : ''}"></i>`).join('')}</div>`}
        <ul class="sn-year">${SEASONS.map(tile).join('')}</ul>
        <div class="sn-facts"><section><h3>Počasí</h3><ul>${[...new Set(s.sky)].map(id => WEATHER_TYPES.find(w => w.id === id)).map(w => `<li><b>${w.n}:</b> ${slow(w)}</li>`).join('')}</ul></section>
        <section><h3>Co se teď vozí</h3><p>${s.goods.join(', ')}.</p><p>Na burze mají štítek <em>Sezóna</em>, platí o ${Math.round((SEASON_PAY - 1) * 100)}\u00A0% líp a nepotřebují žádnou licenci.</p></section></div>
        <h3>Jak se mají období měnit</h3><div class="sn-pick" role="group" aria-label="Jak se mají období měnit">${pick('auto', 'Samo každý týden')}${SEASONS.map(x => pick(x.id, `Pořád ${x.n.toLowerCase()}`)).join('')}</div>
        <div class="sn-end"><button type="button" class="btn btn-green" onclick="closeModal()">Hotovo</button></div></div>`);
    const box = document.querySelector('.modal-box'); if (box && !again) box.scrollTop = 0;
    const b = again && old && document.querySelector(`.sn [data-season="${old}"]`); if (b) b.focus({ preventScroll: true });
}

// --- Vrátný ---

function getSeasonTalk() {
    const s = getSeason(); if (isSeasonFixed()) return `Máme ${s.acc} a zůstane tak dlouho, jak budeš chtít.`;
    const next = SEASONS[(SEASONS.indexOf(s) + 1) % SEASONS.length]; return `Je ${s.n.toLowerCase()}, ${SEASON_ORDER[getSeasonDay() - 1]} den ze sedmi. ${next.n} přijde ${getSeasonIn(getSeasonWait(next.id))}.`;
}
// Věci, které má vrátný u budky podle období: jméno tlačítka, které na ně natočí kameru, a co o nich vrátný říká.
const SEASON_SPOT = { spring: 'Tulipány', summer: 'Bazének', autumn: 'Dýně', winter: 'Sněhulák' };
const SEASON_CORNER = {
    spring: ['Tulipány jsem zasadil sám. Každý má jinou barvu.', 'V té ptačí budce bydlí sýkorka.', 'Na jaře to tu voní nejvíc z celého roku.'],
    summer: ['Pod slunečníkem je krásný stín.', 'V bazénku si o přestávce chladím nohy.', 'Večer sem přiletí světlušky.'],
    autumn: ['Ty dýně mi přivezl farmář. Největší váží dvanáct kilo.', 'Listí hrabu na hromadu. Ježci v ní mají domov.', 'Z těch dýní bude polévka.'],
    winter: ['Sněhuláka jsem postavil ráno. Má můj starý hrnec.', 'Stromeček svítí celou noc.', 'Nos má z opravdové mrkve.']
};
function tapSeasonCorner() { const id = getSeason().id; gateSay('guard', gateNext('corner ' + id, SEASON_CORNER[id])); }
