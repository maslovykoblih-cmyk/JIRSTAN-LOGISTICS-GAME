// ============================================================
// AUTOSERVIS JIRSTAN
// Jedna stránka místo Dílny a Myčky: vzadu je hala ve 3D, vpředu panel s auty a vybavením. Všechno jde udělat i z panelu, 3D není podmínka.
// Ceny a pravidla jsou dál ve workshop.js, assets.js a effects.js, opravy pro cizí v opravny.js, halu kreslí servis3d.js. Předloha podklady/autoservis.html, vzhled servis.css.
// ============================================================

const SERVIS_KEY = 'jirstan_servis'; // '3d' nebo 'list', bez volby rozhodne zařízení
const SERVIS_ROWS = 7, SERVIS_WASH = 70; // kolik strojů je v seznamu hned a pod kolik procent čistoty umyje hromadný úklid
// pick = { kind, id } otevřený stroj, part = otevřená část auta, place = kam se kouká kamera, work = co se zrovna opravuje, wash = co se zrovna myje
// tab: jobs = zákazníci, cars = moje auta, tools = vybavení; pick.kind 'job' je auto zákazníka
const servis = { tab: 'cars', pick: null, part: -1, place: 'all', all: false, mode: '', why: '', hall: null, loading: false, phone: false, work: null, wash: null, tags: [], stand: '', frames: [], bye: 0 };

const SERVIS_ICONS = {
    klic: HOME_ICONS.klic, voda: '<path d="M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 3z"/>', auto: HOME_ICONS.auto, lide: '<circle cx="9" cy="8" r="3.200"/><path d="M3 19c0-3.500 2.700-5.500 6-5.500s6 2 6 5.500M15.500 5.200a3.200 3.200 0 0 1 0 5.600M17.500 14c2 .7 3.500 2.300 3.500 5"/>',
    ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', plus: '<path d="M12 5v14M5 12h14"/>', rychlost: '<path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 15l4-6"/><circle cx="12" cy="15.500" r="1.300"/>', nafta: '<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3 20h13M7.500 8h4M14 11h2.500a1.500 1.500 0 0 1 1.500 1.500V16a1.700 1.700 0 0 0 3.400 0V9l-3-3"/>',
    pohodli: '<path d="M7 4v9h8a2 2 0 0 1 2 2v2H7a3 3 0 0 1-3-3V6a2 2 0 0 1 3-2zM8 17v3M15 17v3"/>', vydrz: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2.200 2.200L15.500 10"/>', vosk: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18.500 16l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z"/>'
};
const servisIcon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${SERVIS_ICONS[n]}</svg>`;
// Čtyři části auta, na které se dá v hale klepnout. Každá sdružuje vylepšení se stejným účinkem.
const SERVIS_PARTS = [
    { n: 'Motor', icon: 'rychlost', fx: 'speed', more: 'rychlejší zakázky', sum: x => `+${x} % rychlost` },
    { n: 'Nádrž a kryty', icon: 'nafta', fx: 'fuel', more: 'menší spotřeba', sum: x => `−${x} % spotřeba` },
    { n: 'Kabina', icon: 'pohodli', fx: 'fatigue', more: 'menší únava řidiče', sum: x => `−${x} % únava` },
    { n: 'Podvozek', icon: 'vydrz', fx: 'wear', more: 'pomalejší opotřebení', sum: x => `−${x} % opotřebení` }
];
const getPartUpgrades = i => UPGRADES_DB.filter(u => SERVIS_PARTS[i].fx in u.fx);
function getPartSum(v, i) { const p = SERVIS_PARTS[i], f = getVehicleFx(v)[p.fx], x = Math.round(Math.abs(FX_ADD.includes(p.fx) ? f : f - 1) * 100); return x ? p.sum(x) : 'bez úprav'; }

// --- Co je se kterým strojem ---
// Letadlo se tu nemyje a autobus neopravuje, tuning mají jen auta
const SERVIS_KINDS = { truck: { list: () => state.vehicles, fix: 1, wash: 1, img: 'auto' }, ship: { list: () => state.ships, fix: 1, wash: 1, img: 'lod' }, plane: { list: () => state.planes, fix: 1, img: 'letadlo' }, bus: { list: () => state.buses, wash: 1, img: 'bus' } };
function getServisItem(v, kind, fx = getGlobalFx()) {
    const k = SERVIS_KINDS[kind], cond = k.fix ? Math.max(0, Math.min(100, numOr(v.cond, 100))) : 100, wear = k.fix ? Math.max(0, Math.min(100, numOr(v.wear, 0))) : 0, clean = k.wash ? Math.max(0, Math.min(100, numOr(v.cleanliness, 100))) : 100;
    const broken = !!k.fix && !!v.isBroken, bad = broken || cond < 50 || wear >= 80, dirty = clean < 50;
    return { v, kind, id: v.id, cond, wear, clean, broken, bad, dirty, price: k.fix ? getRepairPrice(v, kind, fx) : 0, wash: clean < 100, score: (broken ? 1000 : 0) + (100 - cond) + wear + (dirty ? 60 : 0) + (100 - clean) / 100 };
}
function getServisList() { const fx = getGlobalFx(); return Object.keys(SERVIS_KINDS).flatMap(kind => (SERVIS_KINDS[kind].list() || []).map(v => getServisItem(v, kind, fx))).sort((a, b) => b.score - a.score); }
function getServisPick() { const p = servis.pick, v = p && p.kind !== 'job' && (SERVIS_KINDS[p.kind].list() || []).find(x => String(x.id) === String(p.id)); return v ? getServisItem(v, p.kind) : null; }
function getServisJob() { return servis.pick && servis.pick.kind === 'job' && getServiceJob(servis.pick.id) || null; }
const getServisBay = v => v.type === 'van' ? 'van' : 'truck';
function getServisSay(x) {
    if (x.broken) return ['zle', 'porucha']; if (x.bad) return ['zle', x.dirty ? 'chce opravit a umýt' : 'chce opravit']; if (x.dirty) return ['zle', 'chce umýt'];
    return x.cond < 70 || x.wear >= 50 ? ['brzy', 'brzy bude chtít opravu'] : ['', 'v pořádku'];
}
// Kolik stojí dát do pořádku všechno: opravy všech strojů a mytí těch, co mají čistotu pod 70 %
function getFleetCare(list = getServisList()) { const wash = list.filter(x => x.clean < SERVIS_WASH), fix = list.filter(x => x.price > 0 || x.broken); return { fix, wash, cost: fix.reduce((a, x) => a + x.price, 0) + wash.length * getWashPrice() }; }

// --- Panel ---
const servisBack = n => `<button type="button" class="sv-back" data-k="back">${n}</button>`;
const servisDone = n => `<span class="sv-done">${servisIcon('ok')}${n}</span>`;
function renderServisTabs() { return `<div class="sv-tabs" role="tablist">${[['jobs', 'Zákazníci'], ['cars', 'Moje auta'], ['tools', 'Vybavení']].map(([id, n]) => { const ready = id === 'jobs' ? getServiceJobs('done').length : 0; return `<button type="button" role="tab" aria-selected="${servis.tab === id}" data-k="tab-${id}">${n}${ready ? `<b aria-label="hotová auta: ${ready}">${ready}</b>` : ''}</button>`; }).join('')}</div>`; }
function renderServisCars() {
    const list = getServisList(), care = getFleetCare(list), same = {}, need = list.filter(x => x.bad || x.dirty).length, shown = servis.all ? list : list.slice(0, SERVIS_ROWS), more = list.length - SERVIS_ROWS;
    list.forEach(x => { same[x.v.model] = (same[x.v.model] || 0) + 1; });
    const row = x => {
        const [cls, say] = getServisSay(x), d = x.kind === 'truck' && same[x.v.model] > 1 && state.drivers.find(q => String(q.id) === String(x.v.driverId));
        return `<button type="button" class="sv-row" data-k="car-${x.kind}-${x.id}" style="--c:${cls === 'zle' ? '#ffc0cc' : cls ? '#ffd9a8' : '#bdeed6'}">${servisIcon(x.bad ? 'klic' : x.dirty ? 'voda' : cls ? 'klic' : 'ok')}<span><b>${txt(x.v.model)}</b><small class="${cls}">${say}${d ? `, řídí ${txt(d.name)}` : ''}</small></span></button>`;
    };
    return `${renderServisTabs()}<h2>${!list.length ? 'Nic tu nestojí' : need ? need === 1 ? 'Jeden stroj tě potřebuje' : `${need} ${need < 5 ? 'stroje tě potřebují' : 'strojů tě potřebuje'}` : 'Všechno je v pořádku'}</h2><p class="sv-sub">${list.length ? 'Nejhorší jsou nahoře.' : 'Až koupíš auto, uvidíš ho tady.'}</p>
        ${care.cost > 0 ? `<div class="sv-keys"><button type="button" class="${need ? 'sv-main' : 'sv-side'}" data-k="care" ${state.money < care.cost ? 'disabled' : ''}>${state.money < care.cost ? `Na všechno chybí ${kc(care.cost - state.money)}` : `Dát všechna do pořádku za ${kc(care.cost)}`}</button></div>` : ''}
        <div class="sv-rows">${shown.map(row).join('')}${more > 0 ? `<button type="button" class="sv-more" data-k="all">${servis.all ? 'Ukázat jen první' : `Další (${more})`}</button>` : ''}</div>`;
}
// --- Zákazníci ---
const hoursText = n => `${n} ${n === 1 ? 'hodina' : n < 5 ? 'hodiny' : 'hodin'}`;
function renderServisJobs() {
    const wait = getServiceJobs('wait'), work = getServiceJobs('work'), done = getServiceJobs('done'), all = [...done, ...wait, ...work], soon = state.day < SERVICE_FROM;
    const title = wait.length ? wait.length === 1 ? 'Čeká jeden zákazník' : `${wait.length} ${wait.length < 5 ? 'zákazníci čekají' : 'zákazníků čeká'}` : done.length ? done.length === 1 ? 'Auto je hotové' : 'Auta jsou hotová' : work.length ? 'Mechanici pracují' : 'Teď nikdo nečeká';
    const sub = wait.length ? 'Kdo nechce čekat, přijede jindy. O nic nepřijdeš.' : done.length ? 'Předej je a zákazník zaplatí. Ráno si zbylá vyzvedne sám.' : work.length ? 'Opravy běží i bez tebe.' : soon ? `První zákazníci přijedou ${SERVICE_FROM}. den.` : 'Další zákazníci přijíždějí ráno a přes den.';
    return `${renderServisTabs()}<h2>${title}</h2><p class="sv-sub">${sub}</p><div class="sv-rows">${all.map(j => `<button type="button" class="sv-row" data-k="car-job-${j.id}" style="--c:${j.bg}">${servisIcon(j.st === 'done' ? 'ok' : j.st === 'work' ? 'klic' : 'auto')}<span><b>${txt(j.n)}</b><small>${j.st === 'done' ? 'hotovo, k předání' : getServiceFault(j).n + (j.st === 'work' ? ', pracuje se' : '')}</small></span><span class="cislo plus">+${kc(j.st === 'wait' ? getServiceProfit(j) : j.pay - j.cost)}</span></button>`).join('')}</div>`;
}
function renderServisJob(j) {
    const f = getServiceFault(j), bay = getServiceBay(j), busy = j.st === 'wait' && getServiceOn(bay), cost = getServiceParts(j), head = `${servisBack('Zákazníci')}<h2>${txt(j.n)}</h2><p class="sv-sub">${txt(j.model)}</p>`;
    if (j.st === 'work') { const p = Math.round((1 - j.left / (j.hours * 60)) * 100); return `${head}<div class="sv-bars one"><div><div>${f.n}<span class="cislo">ještě ${Math.max(1, Math.ceil(j.left / 60))} h</span></div>${getRoad(p / 100)}</div></div><p class="sv-sub">Vyděláš ${kc(j.pay - j.cost)}. Můžeš odejít, mechanik to dodělá.</p>`; }
    if (j.st === 'done') return `${head}<div class="sv-say">„Díky, jezdí jako nová!“<small>${j.best ? j.customerId ? 'Nálada zákazníka hodně stoupne.' : 'Pověst firmy trochu stoupne.' : 'Hotovo přesně podle domluvy.'}</small></div><div class="sv-keys"><button type="button" class="sv-main" data-k="hand">Předat, zaplatí ${kc(j.pay)}</button></div>`;
    const left = busy && busy.st === 'work' ? `Zvedák je obsazený, ještě ${Math.max(1, Math.ceil(busy.left / 60))} h` : 'Na zvedáku čeká hotové auto', poor = state.money < cost;
    return `${head}<div class="sv-say">„${f.say}“<small>${f.n}, ${hoursText(getServiceHours(j))} práce. Díly teď zaplatíš ty: ${kc(cost)}.</small></div>
        <div class="sv-choice" role="radiogroup" aria-label="Jaké díly použít">${[0, 1].map(b => `<button type="button" role="radio" aria-checked="${!!j.best === !!b}" data-k="best-${b}"><b>${b ? 'Lepší díly' : 'Běžné díly'}</b><span class="cislo plus">+${kc(getServiceProfit(j, b))}</span><small>${b ? j.customerId ? 'Zákazník bude spokojenější a za jízdy zaplatí víc' : 'Vyděláš míň, ale pověst firmy stoupne' : 'Vyděláš teď víc'}</small></button>`).join('')}</div>
        <div class="sv-keys"><button type="button" class="sv-main" data-k="start" ${busy || poor ? 'disabled' : ''}>${busy ? left : poor ? `Na díly chybí ${kc(cost - state.money)}` : 'Začít opravu'}</button></div>`;
}
function renderServisCar(x) {
    const { v, kind } = x, k = SERVIS_KINDS[kind], first = x.bad, washFirst = !x.bad && x.dirty, wash = getWashPrice(), at = servis.work && String(servis.work.id) === String(v.id);
    const bar = (n, val, color, say) => `<div><div>${n}<span class="cislo">${Math.round(val)} %</span></div><div class="silnice small"><i style="--p:${Math.round(val)}%;background:${color}"></i></div>${say ? `<p>${say}</p>` : ''}</div>`, low = (n, m) => n < m ? '#e0446a' : n < m + 20 ? '#f0a030' : '#22b07d';
    const sub = v.job && v.job.dest ? `${x.broken ? 'Stojí na cestě' : 'Právě jede'} do města ${v.job.dest}. Servis ho dá do pořádku i tam.` : kind === 'truck' ? isServisFlat() ? 'Klepni na část auta a uvidíš její vylepšení.' : 'Klepni v hale na část auta a uvidíš její vylepšení.' : kind === 'bus' ? 'Autobusy tu jen myjeme.' : 'Do haly se nevejde, mechanici za ním přijedou.';
    const bars = (k.fix ? bar('Stav', x.cond, low(x.cond, 50), x.broken ? 'Stojí a nikam nedojede.' : '') + bar('Opotřebení', x.wear, x.wear >= 80 ? '#e0446a' : x.wear >= 50 ? '#f0a030' : '#22b07d', x.wear >= 80 ? 'Nad 80 % hrozí porucha na cestě.' : '') : '') + (k.wash ? bar('Čistota', x.clean, low(x.clean, 50), x.dirty ? 'Bere víc nafty, řidiči klesá nálada a zákazník platí míň.' : '') : '');
    const key = (id, n, cost, main) => `<button type="button" class="${main ? 'sv-main' : 'sv-side'}" data-k="${id}" ${state.money < cost ? 'disabled' : ''}>${state.money < cost ? `${n}: chybí ${kc(cost - state.money)}` : `${n} ${cost ? 'za ' + kc(cost) : 'zdarma'}`}</button>`;
    const parts = kind === 'truck' ? `<div class="sv-parts" role="group" aria-label="Části auta">${SERVIS_PARTS.map((p, i) => `<button type="button" data-k="part-${i}">${servisIcon(p.icon)}<span><b>${p.n}</b><small>${getPartSum(v, i)}</small></span></button>`).join('')}</div>` : '';
    return `${servisBack(isServisFlat() || kind !== 'truck' ? 'Moje auta' : 'Celá hala')}<h2>${txt(v.model)}</h2><p class="sv-sub">${sub}</p><div class="sv-bars">${bars}</div>
        <div class="sv-keys">${k.fix ? x.price > 0 || x.broken ? key('fix', 'Opravit', x.price, first) : servisDone(at ? 'Mechanik dotahuje kola' : 'Opravené') : ''}${k.wash ? x.wash ? key('wash', 'Umýt', wash, washFirst) : servisDone('Čisté') : ''}</div>${parts}
        ${kind === 'truck' ? `<details class="sv-how"><summary data-k="how">Jak auto jezdí</summary>${renderTruckStats(v, getGlobalFx())}</details>` : ''}`;
}
function renderServisPart(x) {
    const p = SERVIS_PARTS[servis.part], own = x.v.upgrades || [], list = getPartUpgrades(servis.part).filter(u => !UPGRADES_DB.some(o => o.replaces === u.id && own.includes(o.id)));
    return `${servisBack(txt(x.v.model))}<h2>${p.n}</h2><p class="sv-sub">${getPartSum(x.v, servis.part)}</p><div class="sv-list">${list.map(u => {
        const has = own.includes(u.id), before = !has && u.requires && !own.includes(u.requires) ? UPGRADES_DB.find(q => q.id === u.requires).n : '', cost = getBuyPrice(u.cost), poor = state.money < cost;
        return `<div><div><b>${u.n}</b><p>${Math.round(Math.abs(u.fx[p.fx]) * 100)} % ${p.more}${!has && u.note ? '. ' + u.note : ''}</p></div>${has ? servisDone('Máš') : `<button type="button" data-k="buy-${u.id}" ${before || poor ? 'disabled' : ''}>${before ? `Nejdřív ${before}` : poor ? `Chybí ${kc(cost - state.money)}` : kc(cost)}</button>`}</div>`;
    }).join('')}</div>`;
}
// Vybavení: [klíč, ikona, barva, název, co dělá, cena (0 = máš), co ukázat místo ceny, co udělá klepnutí]
function getServisTools() {
    const cw = state.carwash, m = state.staff.mechanic, lvl = numOr(state.hq.workshop, 0), left = n => `ještě ${daysText(n)}`, hq = HQ_DB.find(h => h.id === 'workshop');
    return [
        ['pit', 'klic', '#ffc98f', 'Brzdová stolice', 'Práce na brzdách mají vlastní stání a jsou o třetinu rychlejší. Přijede víc zákazníků.', state.service.pit ? 0 : SERVICE_COST.pit, 'Máš', () => buyServiceTool('pit')],
        ['lift', 'auto', '#8fc4ff', 'Zvedák pro nákladní auta', 'Bereš i velká auta zákazníků, platí víc.', state.service.lift ? 0 : SERVICE_COST.lift, 'Máš', () => buyServiceTool('lift')],
        ['shop', 'klic', '#ffc98f', `Dílna, úroveň ${lvl} z ${hq.maxLvl}`, 'Každá úroveň zlevní opravy o desetinu.', lvl < hq.maxLvl ? hq.baseCost * (lvl + 1) : 0, 'Nejvyšší', () => buyHqUpgrade('workshop', hq.baseCost * (lvl + 1))],
['mech', 'klic', '#ffd27a', 'Hlavní mechanik', m.active ? `Opravy jsou o 30 % levnější, ${left(m.days)}. Smlouva se potom sama prodlouží o 30 dní za ${kc(45000)}.` : `Opravy budou o 30 % levnější. První týden, potom ${kc(45000)} měsíčně.`, m.active ? 0 : STAFF_DEFS.mechanic.cost, 'Pracuje', () => hireStaff('mechanic')],
        ['level', 'voda', '#8fd3ff', `Myčka, úroveň ${cw.level} z 5`, cw.recycleWater ? 'Mytí už je napořád zdarma.' : `Další úroveň zlevní mytí o ${kc(WASH_DISCOUNT)}.`, cw.level < 5 && !cw.recycleWater ? CARWASH_COST.level * cw.level : 0, cw.recycleWater ? 'Zdarma' : 'Nejvyšší', upgradeCarwashLevel],
        ['rec', 'voda', '#8fe0b8', 'Recyklace vody', 'Mytí bude napořád zdarma.', cw.recycleWater ? 0 : CARWASH_COST.recycle, 'Máš', buyRecycleWaterUpgrade],
        ['wax', 'vosk', '#ffd9f0', 'Vosk na tři dny', cw.waxActivated ? `Umytá auta vydělávají o 5 % víc, ${left(Math.max(1, cw.waxUntil - state.day))}.` : 'Auta umytá s voskem vydělají tři dny o 5 % víc.', cw.waxActivated ? 0 : CARWASH_COST.wax, 'Máš', buyCarwashWax],
        ['team', 'lide', '#c4b2ff', 'Myčkový tým', `Sám umyje každé auto, které klesne pod ${AUTO_WASH_BELOW} %.`, cw.autoWashStaff ? 0 : CARWASH_COST.staff, 'Máš', buyAutoWashStaff],
        ['open', 'lide', '#a9c8ff', 'Myčka i pro veřejnost', `Vydělá ${kc(CARWASH_INCOME)} denně.`, cw.publicAccess ? 0 : CARWASH_COST.publicAccess, 'Máš', buyPublicAccessCarwash]
    ];
}
function renderServisTools() {
    return `${renderServisTabs()}<h2>Vybavení</h2><p class="sv-sub">Co koupíš, začne platit hned.</p><div class="sv-list tools">${getServisTools().map(([id, icon, c, n, say, cost, done]) => `<div><i class="ikona" style="--c:${c}">${servisIcon(icon)}</i><div><b>${n}</b><p>${say}</p>${id === 'mech' ? '<details class="sv-who"><summary data-k="who">Kdo je Bohumil K.</summary><p>Šéfmechanik a mistr dílny, 58 let. „Srdce a mozek dílny. Veterán, který dokáže spravit zadřený motor poslepu a udrží na cestě i to nejvíce ojeté auto v naší flotile. Když chybí náhradní díly, prostě si je sám vyrobí ve své uzavřené 3D tiskárně.“</p></details>' : ''}</div>${cost ? `<button type="button" data-k="tool-${id}" ${state.money < cost ? 'disabled' : ''}>${state.money < cost ? `Chybí ${kc(cost - state.money)}` : kc(cost)}</button>` : servisDone(done)}</div>`).join('')}</div>`;
}
function renderServisPanel() {
    const el = document.querySelector('#servis-box .sv-panel'), x = getServisPick(), j = getServisJob(); if (!x && !j) { if (servis.pick) servis.place = 'all'; servis.pick = null; servis.part = -1; } else if (j) servis.part = -1; else if (x.kind !== 'truck') servis.part = -1;
    const html = j ? renderServisJob(j) : x ? servis.part >= 0 ? renderServisPart(x) : renderServisCar(x) : ({ tools: renderServisTools, jobs: renderServisJobs }[servis.tab] || renderServisCars)();
    if (el.dataset.html === html) return;
    const now = document.activeElement, on = el.contains(now) && now.dataset.k, ring = on && now.matches(':focus-visible'), open = [...el.querySelectorAll('details[open] > summary')].map(s => s.dataset.k); el.dataset.html = html; el.innerHTML = html;
    open.forEach(k => { const s = el.querySelector(`summary[data-k="${k}"]`); if (s) s.parentElement.open = true; });
    if (on) { const b = el.querySelector(`[data-k="${on}"]`); (b && !b.disabled ? b : el.querySelector('.sv-main:not(:disabled), .sv-side:not(:disabled)') || el.querySelector('[data-k]:not(:disabled)') || el).focus({ preventScroll: true, focusVisible: ring }); }
}
function renderServis() {
    if (getActiveTab() !== 'workshop') return;
    renderServisPanel(); refreshServisMode(); placeServisCars(); aimServis(); putServisTags();
}
function renderWorkshop() { renderServis(); }
function renderCarwash() { renderServis(); }

// --- Klepnutí v panelu ---
function openServis(kind, id) { // otevře stroj, bez něj celou halu
    Object.assign(servis, { tab: kind === 'job' ? 'jobs' : 'cars', pick: kind ? { kind, id } : null, part: -1 }); servis.place = getServisPlace(); if (kind === 'truck') vyberAuto(id); renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0;
    const back = document.querySelector('#servis-box .sv-back'); if (back) back.focus({ preventScroll: true, focusVisible: false });
}
function openServisCar(id) { openTab('workshop'); openServis('truck', id); }
function showServisTab(tab) { Object.assign(servis, { tab, pick: null, part: -1, place: 'all' }); renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0; }
// Auto zákazníka je vidět na zvedáku, jen když je volný
function getServisPlace() { const x = getServisPick(), j = getServisJob(); if (j) { const bay = getServiceBay(j), on = getServiceOn(bay); return !on || on === j ? bay : 'all'; } return x && x.kind === 'truck' ? getServisBay(x.v) : 'all'; }
function backServis() {
    if (servis.part >= 0) { const i = servis.part; servis.part = -1; renderServis(); const b = document.querySelector(`#servis-box [data-k="part-${i}"]`); if (b && b.offsetParent) b.focus({ preventScroll: true, focusVisible: false }); return; }
    const p = servis.pick; Object.assign(servis, { pick: null, place: 'all' }); renderServis();
    const b = p && document.querySelector(`#servis-box [data-k="car-${p.kind}-${p.id}"]`); if (b) { b.scrollIntoView({ block: 'nearest', behavior: 'instant' }); b.focus({ preventScroll: true, focusVisible: false }); }
}
function fixServisCar() {
    const x = getServisPick(); if (!x || state.money < x.price) return;
    if (x.kind === 'truck') { servis.place = getServisBay(x.v); servis.work = { id: x.id, until: Date.now() + (isBaseCalm() ? 0 : 3200) }; setTimeout(() => { servis.work = null; renderServis(); }, isBaseCalm() ? 0 : 3250); }
    repairVehicle(x.id, x.kind, x.price);
}
function washServisCar() {
    const x = getServisPick(), price = getWashPrice(); if (!x || !x.wash || state.money < price) return;
    if (x.kind === 'truck') { servis.wash = { id: x.id, dirt: getServisDirt(x) }; servis.place = 'wash'; }
    manualWashVehicle(x.id, x.kind, price);
    if (servis.hall && x.kind === 'truck') servis.hall.wash(() => { servis.wash = null; renderServis(); }); else servis.wash = null;
}
function careServisFleet() {
    const care = getFleetCare(); if (!care.cost && !care.fix.length) return; if (state.money < care.cost) return notify('FINANCE', `Na opravy a mytí chybí ${kc(care.cost - state.money)}.`, 'warning');
    addMoney(-care.cost); care.fix.forEach(x => fixMachine(x.v)); care.wash.forEach(x => washMachine(x.v));
    const count = (n, one, few, many) => `${n} ${n === 1 ? one : n < 5 ? few : many}`;
    notify('SERVIS', `${[care.fix.length && `Opraveno: ${count(care.fix.length, 'stroj', 'stroje', 'strojů')}`, care.wash.length && `umyto: ${count(care.wash.length, 'stroj', 'stroje', 'strojů')}`].filter(Boolean).join(', ')}. Stálo to ${kc(care.cost)}.`, 'success'); renderServis(); updateUI(); saveGame();
}
document.getElementById('servis-box').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k, [a, kind, ...id] = k.split('-');
    if (k === 'back') return backServis(); if (k === 'fix') return fixServisCar(); if (k === 'wash') return washServisCar(); if (k === 'care') return careServisFleet();
    if (k === 'all') { servis.all = !servis.all; return renderServis(); }
    if (a === 'tab') return showServisTab(kind); const j = getServisJob();
    if (j && a === 'best') { j.best = +kind; return renderServis(); } if (j && k === 'start') { startServiceJob(j.id, j.best); servis.place = getServisPlace(); return renderServis(); }
    if (j && k === 'hand') { servis.pick = null; servis.place = 'all'; handOverService(j.id); renderServis(); const t = document.querySelector('#servis-box [data-k=tab-jobs]'); return t.focus({ preventScroll: true, focusVisible: false }); }
    if (a === 'car') return openServis(kind, id.join('-')); if (a === 'part') return showServisPart(+kind);
    if (a === 'buy' && servis.pick) return upgradeVehicle(servis.pick.id, kind);
    if (a === 'tool') { const t = getServisTools().find(x => x[0] === kind); if (t && t[5]) { t[7](); renderServis(); } return; }
    if (a === 'mode') setServisMode(kind);
});
function showServisPart(i) { servis.part = servis.part === i ? -1 : i; if (servis.place === 'wash') servis.place = getServisPlace(); renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && servis.pick && getActiveTab() === 'workshop' && !document.querySelector('dialog[open]') && document.getElementById('modal-overlay').style.display !== 'flex' && !career.end) backServis(); });

// ------------------------------------------------------------
// HALA VE 3D
// ------------------------------------------------------------
function getServisMode() {
    if (!servis.mode) { try { servis.mode = localStorage.getItem(SERVIS_KEY); } catch (e) { /* prohlížeč úložiště nepovolil */ } }
    return servis.mode = servis.mode === '3d' || servis.mode === 'list' ? servis.mode : 'auto';
}
// Bez vlastní volby platí totéž co pro základnu za hrou: slabší zařízení ukáže obrázek a všechno udělá z panelu
function isServisFlat() { const m = getServisMode(); return m === 'list' || (m === 'auto' && (!!servis.why || getWorldMode() !== 'live')); }
function setServisMode(mode) { servis.mode = mode; servis.why = ''; try { localStorage.setItem(SERVIS_KEY, mode); } catch (e) { /* volba platí jen teď */ } renderServis(); }
function refreshServisMode() {
    const box = document.getElementById('hala'), flat = isServisFlat(), show = getActiveTab() === 'workshop'; box.hidden = !show; box.classList.toggle('flat', flat);
    document.querySelectorAll('#servis-box .sv-mode button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.k === 'mode-list') === flat));
    const why = document.querySelector('#servis-box .sv-why'); why.textContent = flat ? servis.why : ''; why.hidden = !why.textContent;
    show && !flat && document.getElementById('menu').hidden ? startServisHall() : stopServisHall();
}
// Scéna se staví, až když je potřeba. Po odchodu stojí a za minutu se uklidí, ať telefonu nebere paměť.
function startServisHall() {
    clearTimeout(servis.bye); servis.bye = 0; const box = document.getElementById('hala'), phone = matchMedia('(max-width: 768px)').matches;
    if (servis.hall && servis.phone !== phone) { servis.hall.dispose(); servis.hall = null; }
    if (servis.hall) { if (!servis.host.isConnected) { box.prepend(servis.host); servis.frames = []; servis.hall.look(servis.place); } return; }
    if (servis.loading) return; servis.loading = true; box.classList.add('wait');
    const fail = why => { servis.loading = false; box.classList.remove('wait'); servis.why = why; servis.mode = 'auto'; servis.hall = null; if (servis.host) servis.host.remove(); renderServis(); };
    const run = () => setTimeout(() => {
        servis.loading = false; if (getActiveTab() !== 'workshop' || isServisFlat()) return box.classList.remove('wait');
        try {
            servis.host = document.createElement('div'); servis.host.className = 'hl-scene'; box.prepend(servis.host); servis.phone = phone; servis.frames = [];
            servis.hall = createServis3d(window.THREE, servis.host, { calm: isBaseCalm(), phone, onFrame: moveServisTags, onPick: n => { if (servis.place !== 'all') return; const t = servis.tags.find(q => q.n === n); if (t && t.act) t.act(); } });
            servis.pit = null; placeServisCars(true); aimServis(true); putServisTags(); box.classList.remove('wait');
        } catch (e) { console.warn('3D hala:', e); fail('Tohle zařízení 3D neumí, ukazuju seznam.'); }
    }, 30);
    if (window.THREE) return run();
    const s = document.createElement('script'); s.src = 'lib/three.min.js'; s.onload = run; s.onerror = () => fail('3D se nepodařilo načíst, ukazuju seznam.'); document.head.appendChild(s);
}
function stopServisHall() {
    if (!servis.hall || !servis.host.isConnected) return;
    servis.host.remove(); servis.wash = servis.work = null; clearTimeout(servis.bye); // vyjmutá scéna se sama přestane kreslit
    servis.bye = setTimeout(() => { if (servis.hall && !servis.host.isConnected) { servis.hall.dispose(); servis.hall = null; } }, 60000);
}
// Když se hala trhá, přepne se sama na seznam. Kdo si 3D vybral, tomu zůstane.
function watchServisSpeed() {
    if (servis.mode !== 'auto' || document.hidden) return; const f = servis.frames, now = performance.now(); f.push(now); if (f.length < 60) return;
    const gaps = f.slice(20).map((t, i, a) => i ? t - a[i - 1] : 0).slice(1).sort((a, b) => a - b); servis.frames = []; if (gaps[Math.floor(gaps.length / 2)] < 90) return;
    servis.why = 'Hala se tu trhala, ukazuju seznam.'; renderServis();
}

// --- Co stojí v hale ---
const getServisDirt = x => servis.wash && String(servis.wash.id) === String(x.id) ? servis.wash.dirt : Math.max(0, Math.min(1, (80 - x.clean) / 56));
const getServisModel = x => x.job ? { id: x.job.id, v: { type: x.job.type, model: x.job.model }, sign: x.job.sign, bg: x.job.bg, fg: '#2a1a3a', dirt: 0.12 } : ({ id: 'a' + x.id, v: { type: x.v.type, model: x.v.model, color: x.v.color }, sign: x.v.type === 'van' ? 'JIRSTAN' : 'JIRSTAN LOGISTICS', dirt: getServisDirt(x) });
function getServisStands() {
    const cars = getServisList().filter(x => x.kind === 'truck').sort((a, b) => (b.v.job ? 0 : 1) - (a.v.job ? 0 : 1) || b.score - a.score), p = getServisPick(), own = p && p.kind === 'truck' ? p : null, stand = { van: null, truck: null, pit: null, wash: null };
    const jobs = state.service.jobs, picked = getServisJob(), on = bay => { const j = getServiceOn(bay) || (picked && picked.st === 'wait' && getServiceBay(picked) === bay ? picked : null); return j ? { job: j } : null; };
    stand.pit = on('pit'); for (const bay of ['van', 'truck']) stand[bay] = own && servis.place !== 'wash' && getServisBay(own.v) === bay ? own : on(bay) || cars.find(x => getServisBay(x.v) === bay && x.bad && !(own && String(own.id) === String(x.id))) || null;
    if (own && servis.place === 'wash') stand.wash = own;
    const inside = Object.values(stand).map(x => x && x.job); stand.yard = jobs.filter(j => !inside.includes(j)).slice(0, SERVICE_WAIT).map(job => ({ job })); // moje auto má přednost, cizí zatím počká venku
    return stand;
}
function placeServisCars(now) {
    if (!servis.hall || !servis.host.isConnected) return; const stand = getServisStands();
    if (servis.pit !== state.service.pit) servis.hall.equip({ pit: servis.pit = state.service.pit }); servis.hall.yard(stand.yard.map(getServisModel));
    for (const bay of ['van', 'truck', 'pit', 'wash']) {
        const x = stand[bay]; servis.hall.park(bay, x && getServisModel(x), now);
        if (bay === 'van' || bay === 'truck') servis.hall.lift(bay, !!x && (x.job ? x.job.st === 'work' : x.bad || !!servis.work && String(servis.work.id) === String(x.id)), now);
    }
}
function aimServis(snap) {
    if (!servis.hall || !servis.host.isConnected) return; const panel = document.querySelector('#servis-box .sv-panel').getBoundingClientRect(), top = document.querySelector('.subbar').getBoundingClientRect().bottom;
    servis.hall.inset(servis.phone ? { bottom: Math.max(0, innerHeight - panel.top), top } : { left: panel.right, top: top - 30 }); servis.hall.look(servis.place, snap);
}

// --- Štítky v hale. Jsou to skutečná tlačítka a jezdí s tím, k čemu patří. ---
const PART_SPOTS = { van: [[-0.6, 1.35, 2.3], [-1.1, 0.55, -0.6], [-0.9, 2.5, 0.9], [-1, 0.45, -1.6]], solo: [[-0.8, 1.5, 4.1], [-1.3, 0.8, -0.4], [-1.1, 2.8, 2.9], [-1.2, 0.5, -2.9]], semi: [[-0.9, 1.7, 2.9], [-1.3, 0.8, -0.3], [-1.1, 3.2, 1.9], [-1.2, 0.6, -1.7]] };
function getServisTags() {
    const list = [], add = (n, at, icon, html, act, more = {}) => list.push({ n, at, icon, html, act, cls: '', ...more }), x = getServisPick(), j = getServisJob(), stand = getServisStands();
    if (servis.place === 'all') {
        add('', [-21.6, 3.6, -1], 'lide', 'Příjem', () => showServisTab('jobs'));
        stand.yard.forEach((y, i) => add('yard' + i, [0, y.job.type === 'van' ? 2.9 : 3.6, 0], 'auto', `${txt(y.job.n)}<small>${getServiceFault(y.job).n}</small>`, () => openServis('job', y.job.id)));
        for (const bay of ['van', 'truck', 'pit']) { const q = stand[bay] && stand[bay].job; if (q) add(bay, [0, bay === 'van' ? 5.7 : bay === 'pit' ? 4.4 : 5.9, 0], q.st === 'done' ? 'ok' : 'klic', q.st === 'done' ? `${getServiceFault(q).n}<small>hotovo, k předání</small>` : `${getServiceFault(q).n}<small>${txt(q.n)}</small><i style="--p:${Math.round((1 - q.left / (q.hours * 60)) * 20) * 5}%"></i>`, () => openServis('job', q.id), { cls: q.st === 'done' ? 'ok' : '' }); }
        if (!state.service.pit) add('pit', [0, 2.6, 0], 'plus', `Brzdová stolice<small>${kc(SERVICE_COST.pit)}</small>`, () => showServisTab('tools'));
        for (const bay of ['van', 'truck']) { const c = stand[bay]; if (c && !c.job) add(bay, [0, bay === 'van' ? 5.7 : 5.9, 0], 'klic', `${txt(c.v.model)}<small>${getServisSay(c)[1]}</small>`, () => openServis('truck', c.id), { cls: 'zle' }); }
        const dirty = getServisList().filter(c => c.kind === 'truck' && c.dirty).sort((a, b) => a.clean - b.clean);
        add('wash', [0, 5.9, 0], 'voda', dirty.length ? `Myčka<small>${dirty.length === 1 ? 'jedno auto chce umýt' : `${carsText(dirty.length)} ${dirty.length < 5 ? 'chtějí' : 'chce'} umýt`}</small>` : 'Myčka', () => { if (dirty.length) return openServis('truck', dirty[0].id); showServisTab('tools'); }, { cls: dirty.length ? '' : 'ok' });
    } else if (j && servis.hall && servis.hall.still(servis.place)) {
        const bay = servis.place, f = getServiceFault(j), spot = PART_SPOTS[j.type][f.spot]; if (stand[bay] && stand[bay].job === j) add(bay, spot, j.st === 'done' ? 'ok' : 'klic', j.st === 'done' ? 'Opraveno' : f.n, null, { car: true, cls: j.st === 'done' ? 'ok' : 'zle' });
    } else if (x && x.kind === 'truck' && servis.hall && servis.hall.still(servis.place)) {
        if (servis.wash) add(servis.place, [0, 4.4, 0], 'voda', 'Myje se…', null);
        else if (servis.work) add(servis.place, PART_SPOTS[x.v.type][0], 'klic', 'Mechanik pracuje…', null, { car: true });
        else if (!(servis.phone && servis.place === 'wash')) SERVIS_PARTS.forEach((p, i) => add(servis.place, PART_SPOTS[x.v.type][i], p.icon, servis.phone ? p.n : `${p.n}<small>${getPartSum(x.v, i)}</small>`, () => showServisPart(i), { car: true, on: servis.part === i }));
    }
    return list;
}
function putServisTags() {
    if (!servis.hall || !servis.host.isConnected) return; const box = document.querySelector('#hala .hl-tags'), list = getServisTags();
    while (box.children.length > list.length) box.lastChild.remove();
    list.forEach((t, i) => {
        let e = box.children[i]; const tag = t.act ? 'BUTTON' : 'DIV'; if (!e || e.tagName !== tag) { const q = document.createElement(tag); if (t.act) q.type = 'button'; e ? e.replaceWith(q) : box.append(q); e = q; }
        const html = `${servisIcon(t.icon)}<span>${t.html}</span>`; if (e.dataset.html !== html) { e.innerHTML = html; e.dataset.html = html; } e.className = 'hl-tag ' + t.cls; e.onclick = t.act; e.toggleAttribute('data-on', !!t.on); if (t.on === undefined) e.removeAttribute('aria-pressed'); else e.setAttribute('aria-pressed', t.on);
        t.e = e; t.w = e.offsetWidth; t.h = e.offsetHeight;
    });
    servis.tags = list; layServisTags();
}
// Volá se po každém snímku: štítky jdou za scénou, a když auto dojede na místo, vymění se
function moveServisTags() { watchServisSpeed(); const s = servis.place + (servis.place === 'all' || servis.hall && servis.hall.still(servis.place)); if (s !== servis.stand) { servis.stand = s; return putServisTags(); } layServisTags(); }
function layServisTags() {
    if (!servis.hall || !servis.tags.length) return; const panel = document.querySelector('#servis-box .sv-panel').getBoundingClientRect(), sky = document.querySelector('.subbar').getBoundingClientRect().bottom + 8, small = servis.phone, left = small ? 6 : panel.right + 10, floor = small ? panel.top - 6 : innerHeight - 10, keys = document.querySelector('#servis-box .sv-mode').getBoundingClientRect(), hot = [];
    servis.tags.map(t => ({ t, p: servis.hall.at(t.n, t.at, t.car) })).sort((a, b) => a.p[1] - b.p[1]).forEach(({ t, p }) => {
        let x = p[0] - t.w / 2, y = p[1] - t.h - 8; const away = p[0] < left - (small ? 0 : 20) || p[0] > innerWidth + (small ? 0 : 20); x = Math.max(left, Math.min(innerWidth - t.w - 6, x)); y = Math.max(sky, y);
        for (let i = 0; i < 6; i++) { const k = hot.find(q => x < q[0] + q[2] && x + t.w > q[0] && y < q[1] + q[3] + 6 && y + t.h + 6 > q[1]); if (!k) break; y = k[1] + k[3] + 7; }
        // Přepínač 3D a seznamu zůstává volný, štítek se zvedne nad něj
        if (x + t.w > keys.left - 6 && x < keys.right + 6 && y + t.h > keys.top - 6 && y < keys.bottom) y = keys.top - t.h - 8;
        const free = !hot.some(q => x < q[0] + q[2] && x + t.w > q[0] && y < q[1] + q[3] && y + t.h > q[1]);
        const seen = !away && free && y + t.h < floor; t.e.style.visibility = seen ? '' : 'hidden'; if (seen) hot.push([x, y, t.w, t.h]); t.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    });
}
window.addEventListener('resize', () => { if (getActiveTab() === 'workshop') renderServis(); });
