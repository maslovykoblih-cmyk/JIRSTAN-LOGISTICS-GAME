// ============================================================
// LIDÉ: záložky Řidiči a Kancelář, okna lidí z kanceláře, kurzy a nálada týmu
// Každý člověk je na stránce jednou, jako krátký řádek s tím, co firmě opravdu přináší. Klepnutí nic neutratí, jen otevře okno.
// Velká karta řidiče je v drivers.js, nákupy v ui.js a management.js, čísla v balance.js a effects.js, vzhled v drivers.css.
// ============================================================

// Kdo sedí v kanceláři: jméno, fotka, barva a co přinese, když ho firma ještě nemá. role = klíč ve STAFF_DEFS, driver = řidič z vedení.
const OFFICE_TEAM = {
    dispatcher: { n: 'Dispečer', img: 'staff_dispatcher.jpg', c: '#bcdcff', role: 'dispatcher', gives: 'Rozdělí za tebe běžné jízdy', job: 'Rozdělí běžné jízdy autům, která mu svěříš. S každou úrovní zvládne o auto víc. Lepší zakázky nechá tobě.' },
    mechanic: { n: 'Mechanik', img: 'staff_mechanic.jpg', c: '#ffd27a', role: 'mechanic', gives: 'Zlevní opravy všech aut', job: `Stará se o všechna auta a opravy s ním stojí míň. S každou úrovní ušetří o ${pct(-MECHANIC_LEVEL_FX)} víc, nejvýš do úrovně ${MECHANIC_LEVEL_MAX + 1}.` },
    accountant: { n: 'Simona Vránová', img: 'cfo.jpg', c: '#ffc9dd', role: 'accountant', gives: 'Zvýší úrok na spořicím účtu', face: '50% 42%', job: `Hlídá peníze a daně. S každou úrovní zvedne úrok na spořicím účtu o ${pct(SAVINGS_CFO_BONUS)} denně.` },
    radim: { n: 'Radim Hradil', img: 'portrety/ridic_1.jpg', driver: 1, job: 'Zakladatel a ředitel. Když je potřeba, sedne i za volant.' },
    vojta: { n: 'Vojtěch Lipan', img: 'portrety/ridic_2.jpg', driver: 2, job: 'Spoluzakladatel a šéf provozu. Zná každý šroubek ve flotile.' },
    astra: { n: 'Astra', img: 'security_dog.jpg', c: '#a9dcf5', job: 'Hlídá firmu ve dne v noci. Zloděje a sabotéry zastaví dřív, než něco udělají.' }
};
const ASTRA_BLOCK = 0.05, ASTRA_MAX = 14; // kolik potíží zastaví za úroveň a od které úrovně už víc nejde (počítá engine.js)

const licName = l => l.n.length > 3 ? l.n[0] + l.n.slice(1).toLowerCase() : l.n;
const getAstraLevel = () => numOr(state.securityDog && state.securityDog.level, 1);
const getAstraShare = l => pct(Math.min(0.70, l * ASTRA_BLOCK));
const getBoss = who => state.drivers.find(d => d.id === OFFICE_TEAM[who].driver);

// O kolik mechanik zlevňuje opravy i s úrovní a Rychloservisem
function getMechanicSaving(level = state.staff.mechanic.level || 1) {
    const def = STAFF_DEFS.mechanic, own = state.staff.mechanic.skills || {};
    return 1 - def.skills.reduce((a, s) => a * (1 + (own[s.id] && s.fx.service || 0)), (1 + def.fx.service) * (1 + Math.min(MECHANIC_LEVEL_MAX, level - 1) * MECHANIC_LEVEL_FX));
}
// Co člověk firmě přináší právě teď
function getOfficeSay(who) {
    const t = OFFICE_TEAM[who], boss = t.driver && getBoss(who);
    if (who === 'astra') return `Zastaví ${getAstraShare(getAstraLevel())} nehod a sabotáží`;
    if (t.driver) return !boss ? 'Ve firmě už nepracuje' : who === 'radim' ? `Odměny za zakázky +${pct(getCeoBonus(boss.level))}` : `Ruční opravy −${pct(getCooDiscount(boss.level))}`;
    if (!state.staff[t.role].active) return who === 'dispatcher' && getDispatcherLock() || t.gives;
    return { dispatcher: () => `Řídí ${getDispatchedCars().length} z ${getDispatcherLimit()} aut`, mechanic: () => `Opravy o ${pct(getMechanicSaving(), 0)} levnější`, accountant: () => `Úrok na spoření ${pct(getSavingsRate())}` }[who]();
}

// --- Stránka ---
function showPeopleTab(part) {
    people.part = part; document.querySelectorAll('.lide-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.lide === part));
    document.querySelectorAll('#tab-hr [data-lide-part]').forEach(s => { s.hidden = s.dataset.lidePart !== part; });
}
function openOffice(who) { closeModal(); openTab('hr'); showPeopleTab('kancelar'); if (who) showOfficeWindow(who); }

function renderStaffHire() {
    putTower(document.getElementById('staff-hire-grid'), Object.keys(OFFICE_TEAM).map(who => {
        const t = OFFICE_TEAM[who], s = t.role && state.staff[t.role], boss = t.driver && getBoss(who), face = `<img src="${txt(boss ? getCutout(boss) : t.img)}" alt="" ${t.face ? `style="object-position:${t.face}"` : ''} onerror="imgFallback(this)">`, lock = who === 'dispatcher' && !s.active && getDispatcherLock();
        const [right, under] = who === 'astra' ? [`úroveň ${getAstraLevel()}`, 'ostraha'] : t.driver ? [boss ? `úroveň ${boss.level}` : '', boss ? 'vedení' : ''] : s.active ? [`úroveň ${s.level || 1}`, `smlouva ${daysText(s.days)}`] : lock ? ['', 'později'] : [kc(STAFF_DEFS[t.role].cost), 'najmout'];
        return towerRow(who, face, t.c || (boss ? getFaceColor(boss) : '#e4e0f2'), t.n, getOfficeSay(who), right, under, lock || t.driver && !boss ? 'done' : s && !s.active && state.money < STAFF_DEFS[t.role].cost ? 'poor' : '');
    }).join(''));
}

// Všichni řidiči pod sebou: kdo je na tom nejhůř, ten je nahoře
function renderTeam() {
    const bar = (n, v) => `<div><div>${n}<span class="cislo">${v} %</span></div><div class="silnice small"><i style="--p:${v}%;background:${v > 60 ? '#22b07d' : v > 25 ? '#f0a030' : '#e0446a'}"></i></div></div>`;
    putTower(document.getElementById('team-box'), !state.drivers.length ? '' : `<div class="ve-team"><div class="sv-bars two">${bar('Energie všech', teamMean('energy'))}${bar('Nálada všech', teamMean('morale'))}</div><div class="ve-cares"><button type="button" data-ve="nalada"><b>Potěšit tým</b><small>zvedne náladu všem</small></button><button type="button" data-ve="nabor"><b>Najmout</b><small>${kc(getHirePrice())}</small></button></div></div>`);
    const worst = d => Math.min(numOr(d.energy, 100), numOr(d.morale, 100)), show = (n, v) => { const x = Math.round(Math.max(0, Math.min(100, numOr(v, 100)))); return `<span class="${x < 30 ? 'low' : ''}">${n} ${x} %</span>`; }, el = document.getElementById('hr-grid'); if (!el) return;
    putTower(el, state.drivers.map((d, i) => [d, i]).sort(([a, i], [b, j]) => worst(a) - worst(b) || i - j).map(([d]) => { const v = getDriverCar(d); return towerRow(d.id, `<img src="${txt(getCutout(d))}" alt="" onerror="imgFallback(this)">`, getFaceColor(d), txt(d.name), `${getDriverState(d).short}, úroveň ${d.level}${v ? `, ${txt(v.model)}` : ''}`, '', `${show('energie', d.energy)}<br>${show('nálada', d.morale)}`, 'hr-driver-card'); }).join(''));
}

// --- Okna lidí z kanceláře ---
const buyRow = (n, say, price, run, own, off) => `<button type="button" class="pe-buy ${own ? 'own' : ''}" ${own || off ? 'disabled' : ''} onclick="${run}"><span><b>${n}</b><small>${say}</small></span><em>${price}</em></button>`;
const trainKey = (who, cost, run, cls = 'btn-green') => [towerPrice(who === 'accountant' ? 'Poslat na školení' : 'Vycvičit', cost), `${run}; showOfficeWindow('${who}')`, cls, state.money < cost];

function showOfficeWindow(who) {
    const t = OFFICE_TEAM[who]; if (!t) return;
    if (t.role) return showStaffWindow(who, t); if (who === 'astra') return showAstraWindow(t);
    const d = getBoss(who), radim = who === 'radim'; if (!d) return showTowerModal(t.n, 'Ve firmě už nepracuje.', [], [], '', { id: 'lide-' + who });
    const says = l => radim ? `odměny za všechny zakázky +${pct(getCeoBonus(l))}` : `ruční opravy −${pct(getCooDiscount(l))}`;
    showTowerModal(t.n, t.job, [['Úroveň', d.level], ['Teď', says(d.level)], ['Po výcviku', says(d.level + 1)]], [trainKey(who, 20000 * (d.level || 1), `upgradeDriver(${d.id})`), ['Ukázat kartu řidiče', `closeModal(); openDriver(${d.id})`, 'btn-blue']], '',
        { id: 'lide-' + who, links: [radim ? linkTab('auction', 'krabice', '#ffe08a', 'Burza zakázek', 'Bonus je v každé odměně') : linkTab('workshop', 'klic', '#ffc0b0', 'Autoservis', 'Sleva platí na každou ruční opravu'), linkFloor(1, 'Tady má kancelář')] });
}
function showAstraWindow(t) {
    const l = getAstraLevel(), max = l >= ASTRA_MAX, cost = 15000 * l;
    showTowerModal(t.n, t.job, [['Úroveň', max ? `${l}, nejvyšší` : l], ['Teď', `zastaví ${getAstraShare(l)} nehod a sabotáží`], !max && ['Po výcviku', `zastaví ${getAstraShare(l + 1)}`]].filter(Boolean), [!max && trainKey('astra', cost, 'upgradeAstra()')], '',
        { id: 'lide-astra', links: [linkTab('warehouse', 'krabice', '#ffcf9a', 'Velkosklad', 'Tudy zloději chodí nejčastěji'), linkTab('gate', 'misto', '#ffe08a', 'Vrátnice', 'Hlídá vjezd do areálu')] });
}
function showStaffWindow(who, t) {
    const def = STAFF_DEFS[t.role], s = state.staff[t.role], lock = who === 'dispatcher' && getDispatcherLock(), renew = `sama se prodlouží o 30 dní za ${kc(STAFF_RENEW[t.role])}`, id = 'lide-' + who;
    const links = { dispatcher: () => [linkTab('auction', 'krabice', '#ffe08a', 'Burza zakázek', 'Odtud vybírá jízdy'), linkTab('dispatch', 'misto', '#bcdcff', 'Mapa jízd', 'Kde teď auta jsou'), linkHq('office')], mechanic: () => [linkTab('workshop', 'klic', '#ffc0b0', 'Opravy a mytí', 'Tady je sleva vidět na každé opravě'), linkTab('fleet', 'auto', '#9fd0ff', 'Vozy', 'Stav všech aut'), linkHq('workshop')], accountant: () => [{ icon: 'cip', c: '#e2ccff', t: 'Finance', say: `Spořicí účet nese ${pct(getSavingsRate())} denně`, run: `closeModal(); openTab('bank')` }, linkFloor(1, 'Tady má kancelář')] }[who]();
    if (!s.active) return showTowerModal(t.n, t.job, lock ? [] : [['Nástup', `${kc(def.cost)} na 7 dní`], ['Potom', `smlouva ${renew}`]], [lock ? [lock, '', 'btn-green', true] : [towerPrice('Najmout', def.cost), `hireStaff('${t.role}'); showOfficeWindow('${who}')`, 'btn-green', state.money < def.cost]], '', { id, links });

    const l = s.level || 1, left = Math.max(0, getStaffLevelXp(t.role) - numOr(s.xp, 0)), next = who === 'dispatcher' ? ridesText(Math.max(1, Math.ceil(left / DISPATCH_XP))) : daysText(Math.max(1, Math.ceil(left / STAFF_XP_DAILY)));
    const audited = getGameMinute() - (s.lastAudit || 0) < 1440, find = who === 'accountant' && !audited && state.money > 0 ? getAuditFind() : 0, week = def.cost / 2;
    const keys = {
        dispatcher: () => [['Kdo vybírá zakázky', 'openDispatcher()']], mechanic: () => [],
        accountant: () => [[audited ? 'Kontrola účtů hotová, zítra znovu' : find ? `Zkontrolovat účty: najde ${kc(find)}` : 'Zkontrolovat účty: teď nic nenajde', `runAudit(); showOfficeWindow('${who}')`, 'btn-green', !find], trainKey(who, getCfoTrainingPrice(), 'trainCfo()', 'btn-blue'), [`Čokoláda: nálada ve věži +${CHOCOLATE_MOOD} % za ${kc(5000)}`, `buyChocolate(); showOfficeWindow('${who}')`, 'btn-blue', state.money < 5000]]
    }[who]();
    keys.push([towerPrice('Prodloužit o 7 dní', week), `extendStaff('${t.role}', 7, ${week}); showOfficeWindow('${who}')`, 'btn-blue', state.money < week]);
    const skills = `<h3>Co se může naučit</h3><div class="pe-buys">${def.skills.map(k => buyRow(k.n, k.desc, s.skills && s.skills[k.id] ? 'umí' : kc(k.cost), `learnStaffSkill('${t.role}', '${k.id}', ${k.cost}); showOfficeWindow('${who}')`, s.skills && s.skills[k.id], state.money < k.cost)).join('')}</div>`;
    showTowerModal(t.n, t.job, [['Úroveň', `${l}, další za ${next}`], ['Teď', getOfficeSay(who)], ['Smlouva', `${daysText(s.days)}, potom ${renew}`]], keys, '', { id, links, side: skills });
}

// --- Kurzy a licence: vždycky pro jednoho řidiče, nahoře se dá přepnout na jiného ---
function openTrainingCenter(did) {
    if (did !== undefined) { people.pick = did; people.talk = 0; renderPeople(); }
    const d = getPeoplePick(), box = document.querySelector('.modal-box'), old = document.querySelector('#modal-content [data-id=kurzy]'), top = old ? box.scrollTop : 0, side = old ? old.querySelector('.pe-who').scrollLeft : 0; if (!d) return openHireModal();
    const left = Math.max(0, numOr(d.req, 100) - numOr(d.xp, 0)), one = 20000 * (d.level || 1), short = c => state.money < c;
    const course = (t, i) => { const c = getTrainingPrice(t.cost), same = i > 0 && TRAINING_DB[i - 1].xp >= left; return buyRow(t.n, same ? 'Teď by přinesl totéž co levnější kurz' : t.xp >= left ? 'Hned nová úroveň' : `+${t.xp} zkušeností, do úrovně chybí ${Math.ceil(left)}`, kc(c), `trainDriver(${d.id}, '${t.id}', ${t.cost}, ${t.xp})`, false, same || short(c)); };
    const own = LICENSES.filter(l => d.lic.includes(l.id)), can = LICENSES.filter(l => !own.includes(l) && d.level >= l.minLvl), later = LICENSES.filter(l => !own.includes(l) && !can.includes(l));
    showModal(`<div class="ve-modal two" data-id="kurzy"><h2>Kurzy a licence</h2><div class="pe-who" role="group" aria-label="Pro koho">${state.drivers.map(x => `<button type="button" aria-pressed="${x === d}" onclick="openTrainingCenter(${x.id})"><img src="${txt(getCutout(x))}" style="--c:${getFaceColor(x)}" alt="" onerror="imgFallback(this)"><span>${txt(x.name.split(' ')[0])}</span></button>`).join('')}</div>
        <div class="ve-half"><h3>${txt(d.name)}, úroveň ${d.level}</h3><div class="pe-buys">${buyRow('Výcvik s instruktorem', 'Nová úroveň, plná energie i nálada', kc(one), `upgradeDriver(${d.id})`, false, short(one))}${TRAINING_DB.map(course).join('')}</div></div>
        <div class="ve-half"><h3>Co smí vozit</h3><p class="pe-lic">${own.map(l => `<span>${licName(l)}</span>`).join('') || '<span>Zatím jen běžné zboží</span>'}</p>
        ${can.length ? `<div class="pe-buys">${can.map(l => buyRow(licName(l), 'Otevře další zakázky na burze', kc(getTrainingPrice(l.cost)), `assignLicence(${d.id}, '${l.id}', ${l.cost})`, false, short(getTrainingPrice(l.cost)))).join('')}</div>` : ''}
        ${later.length ? `<p class="pe-later">Později: ${later.map(l => `${licName(l)} od úrovně ${l.minLvl}`).join(', ')}.</p>` : ''}<div class="ve-keys"><button type="button" class="btn btn-dark" onclick="closeModal()">Zavřít</button></div></div></div>`);
    box.scrollTop = top; const row = document.querySelector('.pe-who'), on = row.querySelector('[aria-pressed=true]'); row.scrollLeft = old ? side : on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
}

// --- Nálada týmu ---
function openMoraleCenter() {
    const now = teamMean('morale'), treat = (n, cost, plus) => [`${n}: ${plus < 100 ? `nálada +${plus} %` : 'nálada na 100 %'} za ${kc(cost)}`, `boostMorale(${cost}, ${plus})`, plus < 50 ? 'btn-green' : 'btn-blue', state.money < cost || !state.drivers.length || state.drivers.every(d => numOr(d.morale, 100) >= 100)];
    showTowerModal('Potěšit tým', `Zvedne náladu všem řidičům najednou. Kdo má náladu pod ${MORALE_LIMIT} %, unaví se rychleji, při nule o ${Math.round(MORALE_FATIGUE * 100)} %.`, [['Průměrná nálada', `${now} %`]], [treat('Grilování na dvoře', 20000, 20), treat('Firemní večírek', 50000, 50), treat('Víkend v lázních', 150000, 100)], '',
        { id: 'nalada', links: [linkHq('relax_zone'), linkFloor(6, 'Večer pro tým zvedne náladu taky'), linkTab('workshop', 'pohodli', '#d9ccff', 'Kabiny aut', 'Pohodlná kabina zvedá náladu za jízdy')] });
}

document.querySelector('#tab-hr .lide').addEventListener('click', e => {
    const tab = e.target.closest('[data-lide]'), b = e.target.closest('button[data-ve]'); if (tab) return showPeopleTab(tab.dataset.lide); if (!b) return;
    if (b.dataset.ve === 'nalada') return openMoraleCenter(); if (b.dataset.ve === 'nabor') return openHireModal();
    if (OFFICE_TEAM[b.dataset.ve]) return showOfficeWindow(b.dataset.ve);
    people.pick = b.dataset.ve; people.talk = 0; renderPeople(); showPeopleCard();
});
