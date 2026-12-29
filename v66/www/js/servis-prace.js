// ============================================================
// SERVIS NA ZKOUŠKU: NAJÍT ZÁVADU A OPRAVIT JI SÁM
// Zákazník řekne, co auto dělá, ne co je rozbité. Hráč prohlíží místa na autě, špatné místo nic nestojí a přidá stopu.
// Opravu udělá sám na čtyři až pět klepnutí, nebo ji nechá na mechanikovi. Nic nejde pokazit a nic se neodpočítává.
// Zatím čtyři závady. Pravidla a peníze jsou v opravny.js, stránka v servis.js, vzhled na konci hala.css. Hlídá to tools/testy/servis.cjs.
// Na zakázce: find = 1 závada se teprve hledá, seen = už prohlédnutá místa, self = 1 opravuje hráč, step = kolik kroků má hotovo, tip = spropitné
// ============================================================

// say = co řekne zákazník, clue = stopa po každém špatném místě, ok = co hráč uvidí tam, kde závada není, at = místo na autě ve 3D, steps = [co udělat, kde na obrázku v procentech]
const SERVICE_WORK = {
    brzdy: { n: 'Brzdy', icon: 'klic', ok: 'Destičky jsou skoro nové.', say: ['Když zastavuju, ozývá se divný zvuk.', 'Připadá mi, že zastavuju na delší dráze než dřív.', 'Něco je s kolem. Slyším to hlavně před křižovatkou.'], clue: ['Zákazník dodává: „Když nebrzdím, je ticho.“', 'Na předním kole je hodně černého prachu.', 'U předního kola je cítit teplo.'],
        at: { van: [-1.1, 0.5, 1.75], solo: [-1.3, 0.6, 3.1], semi: [-1.3, 0.6, 1.9] }, steps: [['Povolit šrouby', 40, 50], ['Sundat kolo', 40, 50], ['Vyměnit destičky', 49, 34], ['Nasadit kolo', 79, 56], ['Dotáhnout šrouby', 40, 50]] },
    gumy: { n: 'Pneumatiky', icon: 'auto', ok: 'Vzorek je hluboký a tlak v pořádku.', say: ['Auto mi pořád uhýbá doprava.', 'Za jízdy něco hučí. Čím jedu rychleji, tím víc.', 'V zatáčkách mi auto trochu plave.'], clue: ['Zákazník dodává: „Dělá to, i když vůbec nebrzdím.“', 'Auto stojí o kousek níž na jedné straně.', 'Na jednom kole skoro není vidět vzorek.'],
        at: { van: [-1.1, 0.5, -1.7], solo: [-1.3, 0.6, -2.9], semi: [-1.3, 0.6, -1.7] }, steps: [['Povolit šrouby', 40, 50], ['Sundat kolo', 40, 50], ['Dát novou pneumatiku', 79, 56], ['Vyvážit kolo', 79, 56], ['Nasadit kolo', 79, 56]] },
    olej: { n: 'Olej', icon: 'nafta', ok: 'Olej je čistý a je ho dost.', say: ['Na palubní desce mi svítí červené světlo.', 'Motor je hlasitější než dřív.', 'Včera mi auto pod kapotou divně klapalo.'], clue: ['Na palubní desce svítí světlo ve tvaru konvičky.', 'Na zemi pod motorem je tmavá skvrna.', 'Na víčku motoru je černá mastnota.'],
        at: { van: [-0.6, 1.45, 2.3], solo: [-0.8, 1.9, 4.1], semi: [-0.9, 2.1, 2.9] }, steps: [['Podsunout vanu', 47, 79], ['Vypustit starý olej', 47, 70], ['Vyměnit filtr', 76, 53], ['Nalít nový olej', 36, 21]] },
    baterie: { n: 'Baterie', icon: 'rychlost', ok: 'Baterie je nabitá a svorky drží.', say: ['Ráno mi skoro nenaskočil.', 'Světla svítí nějak slabě.', 'Na palubní desce mi svítí červené světlo.'], clue: ['Zákazník dodává: „Klakson je taky potichu.“', 'Motor se při startu točí pomalu, jako by neměl sílu.', 'Světlo v kabině svítí jen slabě.'],
        at: { van: [-1.1, 1.05, -0.1], solo: [-1.3, 0.95, 0.4], semi: [-1.3, 1.05, 0.2] }, steps: [['Odpojit svorky', 47, 33], ['Vyndat starou baterii', 47, 58], ['Vložit novou', 83, 58], ['Připojit svorky', 47, 26]] }
};
const SERVICE_PLACES = Object.keys(SERVICE_WORK), SERVICE_TIP = 0.1; // spropitné = díl z ceny práce

const getServiceWork = j => SERVICE_WORK[j.fault];
const getServiceSay = j => j.find === undefined ? [].concat(getServiceFault(j).say)[baseHash('říká' + j.id) % [].concat(getServiceFault(j).say).length] : getServiceWork(j).say[baseHash('říká' + j.id) % getServiceWork(j).say.length];
// Dokud se závada hledá, nikde ve hře se neukáže, co to je
const getServiceName = j => j.find ? 'Neví, co mu je' : getServiceFault(j).n;
const getServiceTip = j => Math.round(getServiceFault(j).h * SERVICE_SCALE[j.type][0] * SERVICE_RATE[j.type] * SERVICE_TIP / 10) * 10;

// Diagnostika vyškrtne dvě místa, kde závada není. Rozhoduje číslo zakázky, po načtení hry jsou stejná.
const getDiagParts = j => state.service.diag && j.find ? SERVICE_PLACES.filter(p => p !== j.fault).sort((a, b) => baseHash(j.id + a) - baseHash(j.id + b)).slice(0, 2) : [];
const isPartOk = (j, p) => j.seen.includes(p) || getDiagParts(j).includes(p);

// Doplní, co chybí nebo je poškozené (volá prepareService)
function checkServiceWork(j) {
    if (j.find !== undefined) { if (getServiceWork(j)) { j.find = j.find ? 1 : 0; j.seen = (Array.isArray(j.seen) ? j.seen : []).filter(x => SERVICE_WORK[x] && x !== j.fault); } else { delete j.find; delete j.seen; } }
    if (j.st === 'wait') j.find = j.find && 1; else if (j.find) j.find = 0; if (j.find === undefined) delete j.find;
    if (j.self && !(j.st === 'work' && getServiceWork(j))) delete j.self; if (j.self) j.step = Math.max(0, Math.min(getServiceWork(j).steps.length - 1, Math.floor(numOr(j.step, 0)))); if (j.tip !== undefined) j.tip = Math.max(0, numOr(j.tip, 0));
}

// --- Co udělá hráč ---
function lookAtPart(id, part) { // vrátí true, když je závada tady
    const j = getServiceJob(id); if (!j || j.st !== 'wait' || !j.find || !SERVICE_WORK[part]) return false;
    if (part === j.fault) { j.find = 0; j.how = 'self'; saveGame(); return true; }
    if (!isPartOk(j, part)) { j.seen.push(part); saveGame(); } return false;
}
function letMechanicFind(id) { const j = getServiceJob(id); if (j && j.st === 'wait' && j.find) { j.find = 0; j.how = 'mech'; saveGame(); } }
function startOwnWork(id, best) { const j = getServiceJob(id); if (!j || !getServiceWork(j) || !startServiceJob(id, best)) return false; j.self = 1; j.step = 0; saveGame(); return true; }
function doWorkStep(id) { // jeden krok opravy, po posledním je hotovo
    const j = getServiceJob(id); if (!j || j.st !== 'work' || !j.self) return false; j.step++;
    if (j.step >= getServiceWork(j).steps.length) { j.st = 'done'; j.left = 0; j.tip = getServiceTip(j); delete j.self; state.service.own = numOr(state.service.own, 0) + 1; }
    saveGame(); return true;
}
function leaveOwnWork(id) { const j = getServiceJob(id); if (j && j.self) { delete j.self; saveGame(); } }
// Když se hráč na opravu dívá, čas práce stojí. Když odejde, dodělá ji mechanik.
const isWatchingWork = j => !!j.self && getActiveTab() === 'workshop' && getServisJob() === j;

// --- Panel ---
function renderServisFind(j, head) {
    const say = j.seen.length ? getServiceWork(j).clue[Math.min(j.seen.length, 3) - 1] : '';
    return `${head}<div class="sv-say">„${getServiceSay(j)}“<small>${say || (state.service.diag ? 'Diagnostika už dvě místa vyškrtla. Prohlédni zbytek.' : 'Co by to mohlo být? Prohlédni auto. Hledání nic nestojí.')}</small></div>
        <div class="sv-parts look" role="group" aria-label="Co prohlédnout">${SERVICE_PLACES.map(p => { const seen = isPartOk(j, p), w = SERVICE_WORK[p]; return `<button type="button" data-k="look-${p}" class="${seen ? 'ok' : ''}" ${seen ? 'aria-disabled="true"' : ''}>${hallIcon(seen ? 'ok' : w.icon)}<span><b>${w.n}</b><small>${seen ? w.ok : 'Prohlédnout'}</small></span></button>`; }).join('')}</div>
        <div class="sv-keys"><button type="button" class="sv-side" data-k="ask">Ať to najde mechanik</button></div>`;
}
function renderServisWork(j) {
    const w = getServiceWork(j), [n, x, y] = w.steps[j.step];
    return `${hallBack('Zákazníci')}<h2 class="sv-now">${n}</h2><p class="sv-sub">${txt(j.n)}, ${txt(j.model)}</p><div class="sv-pic">${drawServiceWork(j.fault, j.step)}<button type="button" class="sv-spot" data-k="step" tabindex="-1" aria-hidden="true" style="left:${x}%;top:${y}%"></button></div>
        <ol class="sv-steps" aria-label="Krok ${j.step + 1} z ${w.steps.length}">${w.steps.map((s, i) => `<li class="${i < j.step ? 'ok' : i === j.step ? 'ted' : ''}"></li>`).join('')}</ol>
        <div class="sv-keys"><button type="button" class="sv-main" data-k="step">${n}</button></div>
        <button type="button" class="sv-more" data-k="leave">Nechat to dodělat mechanika</button>`;
}

// --- Obrázek zblízka. Kreslí stav po s krocích, poslední změna se jednou pohne (třída jde). ---
function drawServiceWork(fault, s) {
    const calm = isBaseCalm(), go = (on, cls) => on && !calm ? ` class="jde ${cls}"` : '', G = (x, y, html, more = '') => `<g transform="translate(${x} ${y})"><g${more}>${html}</g></g>`;
    const wrap = html => `<svg viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" rx="22" fill="#dce8f7"/><path d="M0 150h320v8a22 22 0 0 1-22 22H22a22 22 0 0 1-22-22z" fill="#9aa5bd"/>${html}</svg>`;
    if (fault === 'brzdy' || fault === 'gumy') {
        const b = fault === 'brzdy', bolts = s === 0, off = b ? s === 2 || s === 3 : s >= 2, fresh = !b && s >= 3, weight = !b && s >= 4;
        const five = (r, f) => [0, 1, 2, 3, 4].map(i => { const a = i * Math.PI * 0.4 - Math.PI / 2; return f((Math.cos(a) * r).toFixed(1), (Math.sin(a) * r).toFixed(1)); }).join('');
        const nut = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffc21a" stroke="#1f1547" stroke-width="1.500"/>`;
        const wheel = `<circle r="50" fill="${fresh ? '#23283a' : b ? '#2e3446' : '#4a4f5f'}"/>${b || fresh ? `<circle r="46.500" fill="none" stroke="#6f7993" stroke-width="6" stroke-dasharray="4 5"/>` : '<path d="M-47 16a50 50 0 0 0 26 29" stroke="#c9a27a" stroke-width="6" fill="none"/>'}<circle r="33" fill="#cfd6e4"/><circle r="27" fill="#aab4c8"/>${five(19, (x, y) => `<circle cx="${x}" cy="${y}" r="5.500" fill="#5b6580"/>`)}<circle r="8" fill="#1f1547"/>${weight ? '<rect x="-7" y="-36" width="14" height="8" rx="2" fill="#ffc21a" stroke="#1f1547"/>' : ''}`;
        const hub = `<rect x="-120" y="-8" width="122" height="16" rx="6" fill="#5b6580"/><circle r="37" fill="#b9c2d3"/><circle r="30" fill="#d9dfe9"/><circle r="13" fill="#5b6580"/>${five(8.5, (x, y) => `<circle cx="${x}" cy="${y}" r="1.800" fill="#dfe5f0"/>`)}`;
        const pad = `<path d="M10-40a42 42 0 0 1 32 34l-14 3a28 28 0 0 0-21-23z" fill="#cf3527"/>${G(0, 0, `<path d="M9-31a32 32 0 0 1 22 22l-9 3a22 22 0 0 0-15-16z" fill="${b && s >= 3 ? '#3fbf8a' : '#6b4a35'}"/>`, go(b && s === 3, 'dolu'))}`;
        const out = b ? s >= 1 && s <= 4 : s >= 1; // šrouby leží v misce
        return wrap(`<path d="M0 0h262q-10 40-32 40H214a88 88 0 0 0-172 0H0z" fill="#2466c9"/><path d="M42 40a88 88 0 0 1 172 0" fill="none" stroke="#173f86" stroke-width="7"/>
            ${G(128, 90, hub + pad)}${off ? G(253, 100, wheel, go(s === 2 || (!b && s >= 3), s === 2 ? 'zleva' : 'otoc')) : G(128, 90, wheel + (bolts ? five(19, nut) : ''), go(b && s === 4, 'zprava'))}
            <ellipse cx="36" cy="156" rx="28" ry="9" fill="#5b6580"/>${out ? G(36, 153, [-14, -7, 0, 7, 14].map((x, i) => nut(x, i % 2 ? -3 : 1)).join(''), go(s === 1, 'dolu')) : ''}`);
    }
    if (fault === 'olej') return wrap(`<rect x="70" y="42" width="160" height="66" rx="12" fill="#7f8aa3"/><rect x="82" y="26" width="136" height="24" rx="8" fill="#5b6580"/>${[0, 1, 2, 3].map(i => `<rect x="${92 + i * 32}" y="60" width="20" height="36" rx="5" fill="#98a3ba"/>`).join('')}<path d="M88 108h124l-14 20h-96z" fill="#5b6580"/>
        <rect x="104" y="17" width="22" height="12" rx="4" fill="#ffc21a" stroke="#1f1547"/>${s !== 2 ? '<rect x="142" y="124" width="16" height="10" rx="3" fill="#ffc21a" stroke="#1f1547"/>' : ''}
        ${s === 2 ? `<path${go(true, 'tece')} d="M150 128v26" stroke="#2b1c12" stroke-width="6" stroke-linecap="round"/>` : ''}
        ${G(243, 95, `<rect x="-17" y="-24" width="34" height="48" rx="8" fill="${s >= 3 ? '#ff8126' : '#4a4f5f'}"/><path d="M-10-14h20M-10-4h20M-10 6h20" stroke="#ffffff66" stroke-width="3"/>`, go(s === 3, 'zprava'))}<rect x="224" y="86" width="10" height="18" fill="#5b6580"/>
        ${s >= 1 ? G(150, 160, `<path d="M-56-10H56l-9 22h-94z" fill="#2466c9"/><path d="M-50-7h100" stroke="${s >= 2 ? '#2b1c12' : '#173f86'}" stroke-width="7"/>`, go(s === 1, 'zleva')) : G(290, 158, '<path d="M-22-8h44l-5 16h-34z" fill="#2466c9"/>')}
        ${G(36, 108, '<rect x="-20" y="-30" width="40" height="68" rx="7" fill="#e0a62c"/><rect x="-7" y="-42" width="18" height="13" rx="3" fill="#1f1547"/><rect x="-13" y="-10" width="26" height="24" rx="4" fill="#fff6dc"/>')}`);
    const old = `<rect x="-46" y="-30" width="92" height="62" rx="8" fill="#6b7080"/><rect x="-46" y="-30" width="92" height="15" rx="7" fill="#4a4f5f"/><path d="M-30 14h22M8 14h22M19 3v22" stroke="#d3d8e2" stroke-width="5"/>`, fresh = old.replace('#6b7080', '#2f9e6b').replace('#4a4f5f', '#1d6b47').replace('#d3d8e2', '#fff');
    const posts = '<rect x="-34" y="-41" width="16" height="12" rx="3" fill="#cfd6e4"/><rect x="18" y="-41" width="16" height="12" rx="3" fill="#cfd6e4"/>', on = s === 0;
    const clip = (x, c, up) => `<path d="M${x < 150 ? 20 : 300} 20Q${x} ${up ? 4 : 14} ${x} ${up ? 26 : 58}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>${G(x, up ? 28 : 62, `<rect x="-13" y="-8" width="26" height="15" rx="4" fill="${c}" stroke="#1f1547"/>`, go(s === 1, 'nahoru'))}`;
    return wrap(`<rect x="92" y="132" width="116" height="16" rx="5" fill="#5b6580"/><path d="M92 146v-34M208 146v-34" stroke="#5b6580" stroke-width="7"/>
        ${s < 2 ? G(150, 103, old + posts) : s === 2 ? `${G(48, 118, `<g transform="scale(.7)">${old + posts}</g>`, go(true, 'zprava'))}${G(266, 106, `<g transform="scale(.9)">${fresh + posts}</g>`)}` : G(150, 103, fresh + posts, go(s === 3, 'zprava'))}
        ${s < 2 ? G(266, 106, `<g transform="scale(.9)">${fresh + posts}</g>`) : ''}${clip(124, '#cf3527', !on)}${clip(176, '#23283a', !on)}`);
}
