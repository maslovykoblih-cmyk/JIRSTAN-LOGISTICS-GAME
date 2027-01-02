// ============================================================
// AUTOSERVIS JIRSTAN
// Jedna stránka místo Dílny a Myčky: vzadu je hala ve 3D, vpředu panel s auty a vybavením. Všechno jde udělat i z panelu, 3D není podmínka.
// Ceny a pravidla jsou dál ve workshop.js, assets.js a effects.js, opravy pro cizí v opravny.js, halu kreslí servis3d.js a co je společné s ostatními halami, je v hala.js. Předloha podklady/autoservis.html, vzhled hala.css.
// ============================================================

const SERVIS_ROWS = 7, SERVIS_WASH = 70; // kolik strojů je v seznamu hned a pod kolik procent čistoty umyje hromadný úklid
// pick = { kind, id } otevřený stroj, part = otevřená část auta, work = co se zrovna opravuje, wash = co se zrovna myje
// tab: jobs = zákazníci, cars = moje auta, tools = vybavení; pick.kind 'job' je auto zákazníka
const servis = addHall('workshop', {
    box: 'servis-box', key: 'jirstan_servis', wait: 'Otevírám servis…', tab: 'cars', pick: null, part: -1, crew: null, all: false, work: null, wash: null, pit: null,
    render: () => renderServis(), click: clickServis, back: () => { if (servis.pick) backServis(); else if (servis.crew) showServisPersonBack(); else if (servis.tab === 'slava') showServisTab('jobs'); }, leave: () => { servis.wash = servis.work = null; if (servis.kit) closeServisClose(servis.kit); }, labels: () => getServisTags(), fill: placeServisCars,
    build: buildServis, sign: () => servis.place + (servis.kit ? servis.kit.key : '') + (servis.place === 'all' || servis.place === 'wing' || servis.hall && servis.hall.still(servis.place))
});

// Čtyři části auta, na které se dá v hale klepnout. Co do které patří, je v core.js (part), sum = co se ukáže na štítku, první nenulové vyhrává.
const SERVIS_PARTS = [
    { n: 'Motor', icon: 'rychlost', sum: { speed: 'rychlost' } },
    { n: 'Nádrž a kryty', icon: 'nafta', sum: { fuel: 'spotřeba', fuelPrice: 'cena nafty' } },
    { n: 'Kabina', icon: 'pohodli', say: 'Pohodlí pro řidiče. Míň se unaví, líp se vyspí a jezdí s lepší náladou.', sum: { fatigue: 'únava', restHours: 'spánek', mood: 'nálada za hodinu' } },
    { n: 'Podvozek', icon: 'vydrz', sum: { wear: 'opotřebení', breakdown: 'poruchy' } }
];
const SERVIS_CAB = 2;
const getPartUpgrades = (i, v) => (v ? getUpgradesFor(v) : UPGRADES_DB).filter(u => u.part === i);
function getPartSum(v, i, all) {
    const f = getVehicleFx(v), sums = Object.entries(SERVIS_PARTS[i].sum).map(([k, n]) => [k, n, FX_ADD.includes(k) ? f[k] : f[k] - 1]).filter(x => Math.abs(x[2]) > 1e-6).map(([k, n, x]) => k === 'restHours' ? `${fxNumber(x)} h ${n}` : `${fxNumber(x, true)} ${n}`);
    return sums.length ? all ? sums.join(', ') : sums[0] : 'bez úprav';
}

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
function renderServisTabs() { return renderHallTabs(servis, [['jobs', 'Zákazníci', getServiceJobs('done').length, 'hotová auta'], ['cars', 'Moje auta'], ['tools', 'Vybavení'], ['crew', 'Parta']]); }
function renderServisCars() {
    const list = getServisList(), care = getFleetCare(list), same = {}, need = list.filter(x => x.bad || x.dirty).length, shown = servis.all ? list : list.slice(0, SERVIS_ROWS), more = list.length - SERVIS_ROWS;
    list.forEach(x => { same[x.v.model] = (same[x.v.model] || 0) + 1; });
    const row = x => {
        const [cls, say] = getServisSay(x), d = x.kind === 'truck' && same[x.v.model] > 1 && state.drivers.find(q => String(q.id) === String(x.v.driverId));
        return `<button type="button" class="sv-row" data-k="car-${x.kind}-${x.id}" style="--c:${cls === 'zle' ? '#ffc0cc' : cls ? '#ffd9a8' : '#bdeed6'}">${hallIcon(x.bad ? 'klic' : x.dirty ? 'voda' : cls ? 'klic' : 'ok')}<span><b>${txt(x.v.model)}</b><small class="${cls}">${say}${d ? `, řídí ${txt(d.name)}` : ''}</small></span></button>`;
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
    const auto = state.service.auto;
    return `${renderServisTabs()}<h2>${auto && !wait.length ? 'Parta pracuje sama' : title}</h2><p class="sv-sub">${auto ? 'Opravují i předávají auta bez tebe. Ráno ti řeknou, kolik servis vydělal.' : sub}</p>
        <div class="sv-keys"><button type="button" class="${auto ? 'sv-side' : 'sv-main'}" data-k="crewauto" aria-pressed="${auto}">${auto ? 'Chci to řídit sám' : 'Ať parta pracuje sama'}</button></div>${renderFleetDeal()}<div class="sv-rows">${all.map(j => `<button type="button" class="sv-row" data-k="car-job-${j.id}" style="--c:${j.bg}">${serviceFace(j) || hallIcon('auto')}<span><b>${txt(j.n)}${serviceHeart(j)}</b><small>${j.st === 'done' ? 'hotovo, k předání' : getServiceName(j) + (j.self ? ', opravuješ ty' : j.st === 'work' ? ', pracuje se' : '')}</small></span>${j.find ? '<span class="sv-look">Prohlédnout</span>' : `<span class="cislo plus">+${kc(j.st === 'wait' ? getServiceProfit(j) : j.pay - j.cost + numOr(j.tip, 0))}</span>`}</button>`).join('')}</div>${soon ? '' : renderServiceName()}`;
}
function renderServisJob(j) {
    const f = getServiceFault(j), bay = getServiceBay(j), busy = j.st === 'wait' && getServiceOn(bay), full = j.st === 'wait' && !getServiceFree(j) && getServiceOn(getServiceBay(j, true)), cost = getPartsBill(j), head = renderServiceHead(j);
    if (j.find) return renderServisFind(j, head); if (j.self) return isServisClose() ? renderServisClose(j) : renderServisWork(j);
    if (j.st === 'work') { const p = Math.round((1 - j.left / (j.hours * 60)) * 100); return `${head}<div class="sv-bars one"><div><div>${f.n}<span class="cislo">ještě ${Math.max(1, Math.ceil(j.left / 60))} h</span></div>${getRoad(p / 100)}</div></div><p class="sv-sub">Vyděláš ${kc(j.pay - j.cost)}. Pracuje na tom ${SERVICE_CREW[j.who] ? SERVICE_CREW[j.who].n : 'mechanik'}, můžeš odejít.</p>`; }
    if (j.st === 'done') return `${head}<div class="sv-say">„${getServiceBye(j)}“<small>${getDoneSay(j)}</small></div>${getServisGift(j) ? `<div class="sv-say sv-gift"><b>${getServisGift(j).n}</b><small>„${getServisGift(j).say}“</small></div>` : ''}<div class="sv-keys"><button type="button" class="sv-main" data-k="hand">Předat, zaplatí ${kc(j.pay + numOr(j.tip, 0))}</button></div>`;
    const left = full && full.st === 'work' ? `Stání je obsazené, ještě ${Math.max(1, Math.ceil(full.left / 60))} h` : 'Na stání čeká hotové auto', poor = state.money < cost;
    return `${head}<div class="sv-say">${j.find === 0 ? `${SERVICE_CREW[j.how] ? `${SERVICE_CREW[j.how].n} to ${SERVICE_CREW[j.how].found}` : j.how === 'mech' ? 'Mechanik to našel' : 'Máš to'}: ${f.n.toLowerCase()}.<small>` : `„${getServiceSay(j)}“<small>${f.n}, `}${SERVICE_CREW[pickCrew(j)].n} to zvládne za ${workTime(getCrewHours(j)).replace('hodina', 'hodinu')}. ${cost ? `Díly teď zaplatíš ty: ${kc(cost)}.` : 'Díly jsou na polici ve skladu, neplatíš za ně nic.'}</small></div>
        <div class="sv-choice" role="radiogroup" aria-label="Jaké díly použít">${[0, 1].map(b => `<button type="button" role="radio" aria-checked="${!!j.best === !!b}" data-k="best-${b}"><b>${b ? 'Lepší díly' : 'Běžné díly'}</b><span class="cislo plus">+${kc(getServiceProfit(j, b))}</span><small>${getPartsSay(j, b)}</small></button>`).join('')}</div>
        <div class="sv-keys">${getServiceWork(j) && !busy && !poor ? `<button type="button" class="sv-main" data-k="self">Opravit vlastníma rukama<small>spropitné ${kc(getServiceTip(j))}${getServiceTrait(j).own ? j.customerId ? ' a lepší nálada' : ' a lepší pověst' : ''}</small></button>` : ''}<button type="button" class="${getServiceWork(j) && !busy && !poor ? 'sv-side' : 'sv-main'}" data-k="start" ${full || poor ? 'disabled' : ''}>${full ? left : poor ? `Na díly chybí ${kc(cost - state.money)}` : getServiceWork(j) ? 'Nechat na mechanikovi' : 'Začít opravu'}</button></div>`;
}
function renderServisCar(x) {
    const { v, kind } = x, k = SERVIS_KINDS[kind], first = x.bad, washFirst = !x.bad && x.dirty, wash = getWashPrice(), at = servis.work && String(servis.work.id) === String(v.id);
    const bar = (n, val, color, say) => `<div><div>${n}<span class="cislo">${Math.round(val)} %</span></div><div class="silnice small"><i style="--p:${Math.round(val)}%;background:${color}"></i></div>${say ? `<p>${say}</p>` : ''}</div>`, low = (n, m) => n < m ? '#e0446a' : n < m + 20 ? '#f0a030' : '#22b07d';
    const sub = v.job && v.job.dest ? `${x.broken ? 'Stojí na cestě' : 'Právě jede'} do města ${v.job.dest}. Servis ho dá do pořádku i tam.` : kind === 'truck' ? isHallFlat(servis) ? 'Klepni na část auta a uvidíš její vylepšení.' : 'Klepni v hale na část auta a uvidíš její vylepšení.' : kind === 'bus' ? 'Autobusy tu jen myjeme.' : 'Do haly se nevejde, mechanici za ním přijedou.';
    const bars = (k.fix ? bar('Stav', x.cond, low(x.cond, 50), x.broken ? 'Stojí a nikam nedojede.' : '') + bar('Opotřebení', x.wear, x.wear >= 80 ? '#e0446a' : x.wear >= 50 ? '#f0a030' : '#22b07d', x.wear >= 80 ? 'Nad 80 % hrozí porucha na cestě.' : '') : '') + (k.wash ? bar('Čistota', x.clean, low(x.clean, 50), x.dirty ? 'Bere víc nafty, řidiči klesá nálada a zákazník platí míň.' : '') : '');
    const key = (id, n, cost, main) => `<button type="button" class="${main ? 'sv-main' : 'sv-side'}" data-k="${id}" ${state.money < cost ? 'disabled' : ''}>${state.money < cost ? `${n}: chybí ${kc(cost - state.money)}` : `${n} ${cost ? 'za ' + kc(cost) : 'zdarma'}`}</button>`;
    const parts = kind === 'truck' ? `<div class="sv-parts" role="group" aria-label="Části auta">${SERVIS_PARTS.map((p, i) => `<button type="button" data-k="part-${i}">${hallIcon(p.icon)}<span><b>${p.n}</b><small>${getPartSum(v, i)}</small></span></button>`).join('')}</div>` : '';
    const lift = kind !== 'truck' || v.type !== 'van' || !(x.price > 0) ? '' : getVanTool() ? `<p class="sv-sub sv-own">${getVanTool() === 'jama' ? 'Ve vlastní jámě' : 'Na vlastním zvedáku'} ušetříš ${kc(Math.round(x.price / getOwnLift(v)) - x.price)}.</p>` : `<button type="button" class="sv-more" data-k="tab-tools">S jámou nebo zvedákem to bude levnější</button>`;
    return `${hallBack(isHallFlat(servis) || kind !== 'truck' ? 'Moje auta' : 'Celá hala')}<h2>${txt(v.model)}</h2><p class="sv-sub">${sub}</p><div class="sv-bars">${bars}</div>
        <div class="sv-keys">${k.fix ? x.price > 0 || x.broken ? key('fix', 'Opravit', x.price, first) : hallDone(at ? 'Mechanik dotahuje kola' : 'Opravené') : ''}${k.wash ? x.wash ? key('wash', 'Umýt', wash, washFirst) : hallDone('Čisté') : ''}</div>${lift}${parts}
        ${kind === 'truck' ? `<details class="sv-how"><summary data-k="how">Jak auto jezdí</summary>${renderTruckStats(v, getGlobalFx())}</details>` : ''}`;
}
function renderServisPart(x) {
    const i = servis.part, p = SERVIS_PARTS[i], v = x.v, list = getPartUpgrades(i, v).filter(u => !UPGRADES_DB.some(o => o.replaces === u.id && hasUpgrade(v, o.id))), miss = getMissingUpgrades(v, i), short = miss.cost - state.money;
    return `${hallBack(txt(v.model))}<h2>${p.n}</h2><p class="sv-sub">${p.say && !list.some(u => hasUpgrade(v, u.id)) ? p.say : getPartSum(v, i, true)}</p>
        ${miss.list.length > 1 ? `<div class="sv-keys"><button type="button" class="sv-side" data-k="fit" ${short > 0 ? 'disabled' : ''}>${short > 0 ? `Na všechno chybí ${kc(short)}` : `Namontovat všechno za ${kc(miss.cost)}`}</button></div>` : ''}<div class="sv-list">${list.map(u => {
        const has = hasUpgrade(v, u.id), need = !has && u.requires && !hasUpgrade(v, u.requires) ? UPGRADES_DB.find(q => q.id === u.requires) : null, cost = getBuyPrice(u.cost), poor = state.money < cost;
        return `<div><div><b>${u.n}</b><p>${has ? getUpgradeSay(u) : u.desc}</p></div>${has ? hallDone('Máš') : `<button type="button" data-k="buy-${u.id}" ${need || poor ? 'disabled' : ''}>${need ? `Nejdřív ${need.short || need.n}` : poor ? `Chybí ${kc(cost - state.money)}` : kc(cost)}</button>`}</div>`;
    }).join('')}</div>`;
}
// Vybavení: [klíč, ikona, barva, název, co dělá, cena (0 = máš), co ukázat místo ceny, co udělá klepnutí, co musí být dřív]
function getServisTools() {
    const cw = state.carwash, m = state.staff.mechanic, lvl = numOr(state.hq.workshop, 0), left = n => `ještě ${daysText(n)}`, hq = HQ_DB.find(h => h.id === 'workshop'), names = { lift: 'zvedák pro nákladní auta', vanLift: 'zvedák pro dodávky' };
    const tool = (id, icon, c, n, say) => { const more = SERVICE_MORE[id], need = more ? more.need : SERVICE_NEEDS[id], has = state.service[id]; return [id, icon, c, n, say, has ? 0 : more ? more.cost : SERVICE_COST[id], 'Máš', () => buyServiceTool(id), !has && need && !state.service[need] ? `Nejdřív ${names[need]}` : '']; };
    return [
        ...(state.service.vanLift ? [] : [tool('jama', 'klic', '#e3cda4', 'Montážní jáma', 'Levnější než zvedák. Pod dodávku se dostaneš bez zvedání: spojky, tlumiče, výfuky a řízení. Svoje opravíš o dvacetinu levněji.')]),
        tool('vanLift', 'auto', '#ffb48a', 'Zvedák pro dodávky', `Svoje dodávky opravíš o desetinu levněji.${state.service.jama ? ' Bereš navíc ložiska kol' : ' Bereš všechno zespodu, i ložiska kol'} a přijede víc zákazníků.`),
        tool('van2', 'auto', '#ffcfae', 'Druhé stání pro dodávky', 'Venku před halou, s vlastním zvedákem. Mechanici opravují dvě dodávky naráz a přijede víc zákazníků.'),
        tool('diag', 'rychlost', '#b9e4ff', 'Diagnostika', 'Při hledání závady vyškrtne dvě místa. Najde i chyby v elektronice, které jinak nevezmeš.'),
        tool('lift', 'auto', '#8fc4ff', 'Zvedák pro nákladní auta', 'Bereš i velká auta zákazníků, platí víc.'),
        tool('truck2', 'auto', '#b3d6ff', 'Druhé stání pro nákladní auta', 'Venku před halou, s vlastním zvedákem. Mechanici opravují dvě velká auta naráz a přijede víc zákazníků.'),
        tool('pit', 'klic', '#ffc98f', 'Brzdová stolice', 'Práce na brzdách mají vlastní stání a jsou o třetinu rychlejší. Přijede víc zákazníků.'),
        tool('truckBay', 'auto', '#c9d6ff', 'Stání pro celý kamion', 'Kamion přijede i s návěsem. Bereš točnice, únik vzduchu a kola návěsu.'),
        tool('paint', 'vosk', '#ffc4e1', 'Lakovna', 'Bereš promáčklé nárazníky, škrábance, rez a nápisy firem.'),
        ['shop', 'klic', '#ffc98f', `Větší autoservis, úroveň ${lvl} z ${hq.maxLvl}`, 'Každá úroveň zlevní opravy o desetinu a auta se o něco míň opotřebí.', lvl < hq.maxLvl && !(state.hqBuild || {}).workshop ? hq.baseCost * (lvl + 1) : 0, lvl < hq.maxLvl ? `Staví se, ${getBuildEnd('workshop')}` : 'Nejvyšší', () => buyHqUpgrade('workshop', hq.baseCost * (lvl + 1))],
        ['mech', 'klic', '#ffd27a', 'Hlavní mechanik', m.active ? `Opravy jsou o 30 % levnější. Bere ${kc(OFFICE_WAGE.mechanic)} týdně s ostatními výplatami.` : `Opravy budou o 30 % levnější. První týden je v ceně, potom bere ${kc(OFFICE_WAGE.mechanic)} týdně.`, m.active ? 0 : STAFF_DEFS.mechanic.cost, 'Pracuje', () => hireStaff('mechanic')],
        ['level', 'voda', '#8fd3ff', `Myčka, úroveň ${cw.level} z 5`, cw.recycleWater ? 'Mytí už je napořád zdarma.' : `Další úroveň zlevní mytí o ${kc(WASH_DISCOUNT)}.`, cw.level < 5 && !cw.recycleWater ? CARWASH_COST.level * cw.level : 0, cw.recycleWater ? 'Zdarma' : 'Nejvyšší', upgradeCarwashLevel],
        ['rec', 'voda', '#8fe0b8', 'Recyklace vody', 'Mytí bude napořád zdarma.', cw.recycleWater ? 0 : CARWASH_COST.recycle, 'Máš', buyRecycleWaterUpgrade],
        ['wax', 'vosk', '#ffd9f0', 'Vosk na tři dny', cw.waxActivated ? `Umytá auta vydělávají o 5 % víc, ${left(Math.max(1, cw.waxUntil - state.day))}.` : 'Auta umytá s voskem vydělají tři dny o 5 % víc.', cw.waxActivated ? 0 : CARWASH_COST.wax, 'Máš', buyCarwashWax],
        ['team', 'lide', '#c4b2ff', 'Myčkový tým', `Sám umyje každé auto, které klesne pod ${AUTO_WASH_BELOW} %.`, cw.autoWashStaff ? 0 : CARWASH_COST.staff, 'Máš', buyAutoWashStaff],
        ['open', 'lide', '#a9c8ff', 'Myčka i pro veřejnost', `Vydělá ${kc(CARWASH_INCOME)} denně.`, cw.publicAccess ? 0 : CARWASH_COST.publicAccess, 'Máš', buyPublicAccessCarwash]
    ];
}
function renderServisTools() {
    return `${renderServisTabs()}<h2>Vybavení</h2><p class="sv-sub">Co koupíš, začne platit hned. Jen větší autoservis se chvíli staví.</p><div class="sv-list tools">${getServisTools().map(([id, icon, c, n, say, cost, done, , lock]) => `<div><i class="ikona" style="--c:${c}">${hallIcon(icon)}</i><div><b>${n}</b><p>${say}${lock ? ` ${lock}.` : ''}</p>${id === 'mech' ? '<details class="sv-who"><summary data-k="who">Kdo je Bohumil K.</summary><p>Šéfmechanik a mistr dílny, 58 let. „Srdce a mozek dílny. Veterán, který dokáže spravit zadřený motor poslepu a udrží na cestě i to nejvíce ojeté auto v naší flotile. Když chybí náhradní díly, prostě si je sám vyrobí ve své uzavřené 3D tiskárně.“</p></details>' : ''}</div>${cost ? `<button type="button" data-k="tool-${id}" ${lock || state.money < cost ? 'disabled' : ''}>${!lock && state.money < cost ? `Chybí ${kc(cost - state.money)}` : kc(cost)}</button>` : hallDone(done)}</div>`).join('')}</div>`;
}
function renderServisPanel() {
    const x = getServisPick(), j = getServisJob(); if (!x && !j) { if (servis.pick) servis.place = 'all'; servis.pick = null; servis.part = -1; } else if (j) servis.part = -1; else if (x.kind !== 'truck') servis.part = -1;
    const html = j ? renderServisJob(j) : x ? servis.part >= 0 ? renderServisPart(x) : renderServisCar(x) : ({ tools: renderServisTools, jobs: renderServisJobs, crew: renderServisCrew, slava: renderServisFame }[servis.tab] || renderServisCars)();
    putHallPanel(servis, html);
}
function renderServis() {
    if (getActiveTab() !== 'workshop') return;
    renderServisPanel(); drawHall(servis);
}
function renderWorkshop() { renderServis(); }
function renderCarwash() { renderServis(); renderMycka(); }

// --- Klepnutí v panelu ---
function openServis(kind, id) { // otevře stroj, bez něj celou halu
    Object.assign(servis, { crew: null, tab: kind === 'job' ? 'jobs' : 'cars', pick: kind ? { kind, id } : null, part: -1 }); servis.place = getServisPlace(); if (kind === 'truck') vyberAuto(id); renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0;
    const back = document.querySelector('#servis-box .sv-back'); if (back) back.focus({ preventScroll: true, focusVisible: false });
}
function openServisCar(id) { openTab('workshop'); openServis('truck', id); }
function openServisCab(id) { openServisCar(id); if (servis.part !== SERVIS_CAB) showServisPart(SERVIS_CAB); } // rovnou pohodlí řidiče
function showServisTab(tab) { Object.assign(servis, { tab, pick: null, part: -1, crew: null, place: 'all' }); renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0; }
// Auto zákazníka je vidět na zvedáku, jen když je volný
function getServisPlace() { const x = getServisPick(), j = getServisJob(); if (j) { const bay = getServiceBay(j), on = getServiceOn(bay); return SERVIS_STANDS.includes(bay) && (!on || on === j) ? bay : 'all'; } return x && x.kind === 'truck' ? getServisBay(x.v) : 'all'; }
function backServis() {
    if (servis.part >= 0) { const i = servis.part; servis.part = -1; renderServis(); const b = document.querySelector(`#servis-box [data-k="part-${i}"]`); if (b && b.offsetParent) b.focus({ preventScroll: true, focusVisible: false }); return; }
    const p = servis.pick; Object.assign(servis, { pick: null, place: 'all' }); renderServis();
    const b = p && document.querySelector(`#servis-box [data-k="car-${p.kind}-${p.id}"]`); if (b) { b.scrollIntoView({ block: 'nearest', behavior: 'instant' }); b.focus({ preventScroll: true, focusVisible: false }); }
}
function showServisPersonBack() { const id = servis.crew; servis.crew = null; renderServis(); const b = document.querySelector(`#servis-box [data-k="crew-${id}"]`); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function fixServisCar() {
    const x = getServisPick(); if (!x || state.money < x.price) return;
    if (x.kind === 'truck') { servis.place = getServisBay(x.v); servis.work = { id: x.id, until: Date.now() + (isBaseCalm() ? 0 : 3200) }; setTimeout(() => { servis.work = null; renderServis(); }, isBaseCalm() ? 0 : 3250); }
    repairVehicle(x.id, x.kind, x.price);
}
function washServisCar() {
    const x = getServisPick(), price = getWashPrice(); if (!x || !x.wash || state.money < price) return;
    const bay = hasWashBay(); if (x.kind === 'truck') { servis.wash = { id: x.id, dirt: getServisDirt(x) }; servis.place = bay ? 'wash' : getServisBay(x.v); }
    manualWashVehicle(x.id, x.kind, price);
    if (!bay && servis.hall && x.kind === 'truck' && !isBaseCalm()) setTimeout(() => { servis.wash = null; renderServis(); }, 2200); // malý servis myje ručně na místě
    else if (bay && servis.hall && x.kind === 'truck') servis.hall.wash(() => { servis.wash = null; renderServis(); }); else servis.wash = null;
}
function careServisFleet() {
    const care = getFleetCare(); if (!care.cost && !care.fix.length) return; if (state.money < care.cost) return notify('FINANCE', `Na opravy a mytí chybí ${kc(care.cost - state.money)}.`, 'warning');
    addMoney(-care.cost); care.fix.forEach(x => { if (x.kind === 'truck') addBook(x.v, 'r', x.price); fixMachine(x.v); }); care.wash.forEach(x => washMachine(x.v));
    const count = (n, one, few, many) => `${n} ${n === 1 ? one : n < 5 ? few : many}`;
    notify('SERVIS', `${[care.fix.length && `Opraveno: ${count(care.fix.length, 'stroj', 'stroje', 'strojů')}`, care.wash.length && `umyto: ${count(care.wash.length, 'stroj', 'stroje', 'strojů')}`].filter(Boolean).join(', ')}. Stálo to ${kc(care.cost)}.`, 'success'); renderServis(); updateUI(); saveGame();
}
function clickServis(k) {
    const [a, kind, ...id] = k.split('-');
    if (k === 'fix') return fixServisCar(); if (k === 'wash') return washServisCar(); if (k === 'care') return careServisFleet();
    if (k === 'crewauto') { setServiceAuto(!state.service.auto); return renderServis(); }
    if (a === 'fleet') { takeFleet(kind === 'yes'); return renderServis(); }
    if (k === 'all') { servis.all = !servis.all; return renderServis(); }
    if (a === 'tab') return showServisTab(kind); const j = getServisJob();
    if (j && a === 'best') { j.best = +kind; return renderServis(); } if (j && k === 'start') { startServiceJob(j.id, j.best); servis.place = getServisPlace(); return renderServis(); }
    if (j && a === 'look') { if (servis.kit && servis.kit.mode === 'find' && !isHallFlat(servis)) return peekServis(j, kind); if (lookAtPart(j.id, kind)) servis.place = getServisPlace(); return renderServis(); }
    if (j && k === 'ask') { letMechanicFind(j.id); servis.place = getServisPlace(); return renderServis(); }
    if (j && k === 'self') { startOwnWork(j.id, j.best); servis.place = getServisPlace(); renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0; return focusServisStep(); }
    if (j && k === 'auto') return toggleServisAuto();
    if (j && k === 'step') { if (isServisClose()) return pushServisHands(); doWorkStep(j.id); renderServis(); return focusServisStep(); }
    if (j && k === 'leave') { leaveOwnWork(j.id); return renderServis(); }
    if (j && k === 'hand') { servis.pick = null; servis.place = 'all'; handOverService(j.id); renderServis(); const t = document.querySelector('#servis-box [data-k=tab-jobs]'); return t.focus({ preventScroll: true, focusVisible: false }); }
    if (a === 'car') return openServis(kind, id.join('-')); if (a === 'part') return showServisPart(+kind);
    if (k === 'fit' && servis.pick) return fitWholePart(servis.pick.id, servis.part);
    if (a === 'buy' && servis.pick) return upgradeVehicle(servis.pick.id, kind);
    if (a === 'crew') { if (!SERVICE_CREW[kind].here()) return showServisTab('tools'); servis.crew = kind; renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0; return; }
    if (a === 'course' && servis.crew) { buyCrewCourse(servis.crew, kind); return renderServis(); }
    if (a === 'tool') { const t = getServisTools().find(x => x[0] === kind); if (t && t[5] && !t[8]) { t[7](); renderServis(); } return; }
}
function focusServisStep() { const b = document.querySelector('#servis-box [data-k=step], #servis-box .sv-main'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function showServisPart(i) { servis.part = servis.part === i ? -1 : i; if (servis.place === 'wash') servis.place = getServisPlace(); renderServis(); document.querySelector('#servis-box .sv-panel').scrollTop = 0; }
// --- Co stojí v hale ---
const getServisDirt = x => servis.wash && String(servis.wash.id) === String(x.id) ? servis.wash.dirt : Math.max(0, Math.min(1, (80 - x.clean) / 56));
const getServisModel = (x, bay) => x.job ? { id: x.job.id, v: { type: x.job.type, model: x.job.model, ...(x.job.master ? { host: x.job.master } : {}), ...(bay === 'truckBay' ? { trailer: 'Plachta' } : {}) }, sign: bay === 'truckBay' ? '' : x.job.sign, bg: x.job.bg, fg: '#2a1a3a', dirt: 0.12 } : ({ id: 'a' + x.id, v: { type: x.v.type, model: x.v.model, color: x.v.color }, sign: x.v.type === 'van' ? 'JIRSTAN' : 'JIRSTAN LOGISTICS', dirt: getServisDirt(x) });
function getServisStands() {
    const cars = getServisList().filter(x => x.kind === 'truck').sort((a, b) => (b.v.job ? 0 : 1) - (a.v.job ? 0 : 1) || b.score - a.score), p = getServisPick(), own = p && p.kind === 'truck' ? p : null, stand = { van: null, truck: null, pit: null, wash: null, truckBay: null, paint: null };
    const jobs = state.service.jobs, picked = getServisJob(), on = bay => { const j = getServiceOn(bay) || (picked && picked.st === 'wait' && getServiceBay(picked) === bay ? picked : null); return j ? { job: j } : null; };
    for (const bay of ['pit', 'truckBay', 'paint']) stand[bay] = on(bay); for (const bay of ['van', 'truck']) stand[bay] = own && servis.place !== 'wash' && getServisBay(own.v) === bay ? own : on(bay) || cars.find(x => getServisBay(x.v) === bay && x.bad && !(own && String(own.id) === String(x.id))) || null;
    if (own && servis.place === 'wash') stand.wash = own;
    const inside = Object.values(stand).map(x => x && x.job); stand.yard = jobs.filter(j => !inside.includes(j)).sort((a, b) => (b.st !== 'wait') - (a.st !== 'wait')).slice(0, SERVICE_WAIT).map(job => ({ job })); // moje auto má přednost, cizí zatím počká venku
    return stand;
}
function placeServisCars(now) {
    const stand = getServisStands();
    const s = state.service, have = [s.pit, s.vanLift, s.jama, s.lift, s.diag, s.truckBay, s.paint, hasWashBay(), getServiceRooms()].join(); if (servis.pit !== have) { servis.pit = have; servis.hall.equip({ basic: true, pit: s.pit, vanLift: s.vanLift, jama: s.jama, lift: s.lift, diag: s.diag, truckBay: s.truckBay, paint: s.paint, wash: hasWashBay(), rooms: getServiceRooms() }, now); } servis.hall.yard(stand.yard.map(getServisModel)); placeServisCrew(now);
    for (const bay of SERVIS_STANDS) {
        const x = stand[bay]; if (bay === 'truckBay' && !s.truckBay || bay === 'paint' && !s.paint) continue; servis.hall.park(bay, x && getServisModel(x, bay), now);
        if (servis.kit && servis.kit.mode === 'work' && servis.kit.bay === bay) continue; // výšku si řídí oprava zblízka
        if (bay === 'van' || bay === 'truck' || bay === 'truckBay') servis.hall.lift(bay, !!x && state.service[{ van: 'vanLift', truck: 'lift' }[bay] || bay] && (x.job ? x.job.st === 'work' && !x.job.self : x.bad || !!servis.work && String(servis.work.id) === String(x.id)), now);
    }
}
// --- Štítky v hale ---
const PART_SPOTS = { van: [[-0.6, 1.35, 2.3], [-1.1, 0.55, -0.6], [-0.9, 2.5, 0.9], [-1, 0.45, -1.6]], solo: [[-0.8, 1.5, 4.1], [-1.3, 0.8, -0.4], [-1.1, 2.8, 2.9], [-1.2, 0.5, -2.9]], semi: [[-0.9, 1.7, 2.9], [-1.3, 0.8, -0.3], [-1.1, 3.2, 1.9], [-1.2, 0.6, -1.7]] };
function getServisTags() {
    const list = [], add = (...a) => list.push(hallTag(...a)), x = getServisPick(), j = getServisJob(), stand = getServisStands();
    if (servis.place === 'all' || servis.place === 'wing') {
        const wing = servis.phone && (state.service.truckBay || state.service.paint), go = place => () => { servis.place = place; renderServis(); }; // na telefon se přístavba nevejde, má svůj pohled
        if (servis.place === 'wing') add('', [18.4, 1.2, 6], 'klic', 'Zpátky do haly', go('all'), { far: 9999 }); else if (wing) add('', [18.4, 1.2, 6], 'auto', 'Přístavba', go('wing'), { far: 9999 });
        if (servis.place === 'all') add('', [-21.6, 3.6, -1], 'lide', 'Příjem', () => showServisTab('jobs'));
        stand.yard.forEach((y, i) => add('yard' + i, [0, y.job.type === 'van' ? 2.9 : 3.6, 0], 'auto', `${txt(y.job.n)}<small>${y.job.st === 'done' ? 'hotovo, k předání' : getServiceName(y.job)}</small>${y.job.st === 'work' ? `<i style="--p:${Math.round((1 - y.job.left / (y.job.hours * 60)) * 20) * 5}%"></i>` : ''}`, () => openServis('job', y.job.id)));
        for (const bay of ['van', 'truck', 'pit', 'truckBay', 'paint']) { const q = stand[bay] && stand[bay].job; if (q) add(bay, [0, bay === 'van' ? 5.7 : bay === 'pit' ? 4.4 : 5.9, 0], q.st === 'done' ? 'ok' : 'klic', q.st === 'done' ? `${getServiceFault(q).n}<small>hotovo, k předání</small>` : `${getServiceFault(q).n}<small>${txt(q.n)}</small><i style="--p:${Math.round((1 - q.left / (q.hours * 60)) * 20) * 5}%"></i>`, () => openServis('job', q.id), { cls: q.st === 'done' ? 'ok' : '' }); }
        const rooms = getServiceRooms(); if (rooms === 4) for (const [bay, n] of [['truckBay', 'Velké stání'], ['paint', 'Lakovna']]) if (!state.service[bay]) add(bay, [0, 2.6, 8], 'plus', `${n}<small>${kc(SERVICE_COST[bay])}</small>`, () => showServisTab('tools'));
        if (rooms < 4) add('', [(servis.hall ? servis.hall.edge() : 0) + 5, 2.4, 2], 'plus', 'Tady může servis růst', () => showServisTab('tools'));
        if (rooms > 2 && !state.service.pit) add('pit', [0, 2.6, 0], 'plus', `Brzdová stolice<small>${kc(SERVICE_COST.pit)}</small>`, () => showServisTab('tools'));
        if (rooms > 1 && !state.service.lift && !stand.truck) add('truck', [0, 2.6, 0], 'plus', `Zvedák pro nákladní auta<small>${kc(SERVICE_COST.lift)}</small>`, () => showServisTab('tools'));
        if (!getVanTool() && !stand.van) add('van', [0, 2.6, 0], 'plus', `Montážní jáma<small>${kc(SERVICE_COST.jama)}</small>`, () => showServisTab('tools'));
        for (const bay of ['van', 'truck']) { const c = stand[bay]; if (c && !c.job) add(bay, [0, bay === 'van' ? 5.7 : 5.9, 0], 'klic', `${txt(c.v.model)}<small>${getServisSay(c)[1]}</small>`, () => openServis('truck', c.id), { cls: 'zle' }); }
        const dirty = getServisList().filter(c => c.kind === 'truck' && c.dirty).sort((a, b) => a.clean - b.clean);
        if (hasWashBay()) add('wash', [0, 5.9, 0], 'voda', dirty.length ? `Myčka<small>${dirty.length === 1 ? 'jedno auto chce umýt' : `${carsText(dirty.length)} ${dirty.length < 5 ? 'chtějí' : 'chce'} umýt`}</small>` : 'Myčka', () => { if (dirty.length) return openServis('truck', dirty[0].id); showServisTab('tools'); }, { cls: dirty.length ? '' : 'ok' });
    } else if (j && servis.hall && servis.hall.still(servis.place)) {
        const bay = servis.place, f = getServiceFault(j), spot = PART_SPOTS[j.type][f.spot], close = servis.kit ? servis.kit.mode : ''; if (close) return close === 'find' ? getFindTags(j) : list; if (stand[bay] && stand[bay].job === j) if (j.find) getLookParts(j).forEach(p => { const seen = isPartOk(j, p), w = SERVICE_PLACES[p]; add(bay, w.at[j.type], seen ? 'ok' : w.icon, w.n, seen ? null : () => clickServis('look-' + p), { car: true, cls: seen ? 'ok' : '' }); });
        else if (j.self) add(bay, getServiceAt(j), 'klic', getServiceWork(j).steps[j.step][0], () => clickServis('step'), { car: true, on: true });
        else add(bay, getServiceWork(j) ? getServiceAt(j) : spot, j.st === 'done' ? 'ok' : 'klic', j.st === 'done' ? 'Opraveno' : f.n, null, { car: true, cls: j.st === 'done' ? 'ok' : 'zle' });
    } else if (x && x.kind === 'truck' && servis.hall && servis.hall.still(servis.place)) {
        if (servis.wash) add(servis.place, [0, 4.4, 0], 'voda', 'Myje se…', null);
        else if (servis.work) add(servis.place, PART_SPOTS[x.v.type][0], 'klic', 'Mechanik pracuje…', null, { car: true });
        else if (!(servis.phone && servis.place === 'wash')) SERVIS_PARTS.forEach((p, i) => add(servis.place, PART_SPOTS[x.v.type][i], p.icon, servis.phone ? p.n : `${p.n}<small>${getPartSum(x.v, i)}</small>`, () => showServisPart(i), { car: true, on: servis.part === i }));
    }
    return list;
}
