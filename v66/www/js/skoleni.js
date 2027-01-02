// ============================================================
// ŠKOLENÍ: třetí záložka na stránce Lidé. Na jednom místě je vidět, co který řidič přináší, jeho další úroveň a co smí vozit.
// Ceny jsou stejné jako dřív (TRAINING_DB, LICENSES), jen se licence kupují po skupinách a nečekají na úroveň.
// ============================================================
const LICENCE_GROUPS = [
    { id: 'rozvoz', n: 'Rozvoz', lics: ['express', 'stehovani'] }, { id: 'stavba', n: 'Stavba a dřevo', lics: ['sypky', 'wood'] }, { id: 'chlad', n: 'Chlazené a léky', lics: ['frigo', 'leky'] },
    { id: 'tezke', n: 'Těžké a nebezpečné', lics: ['cars', 'heavy', 'adr'] }, { id: 'ceniny', n: 'Ceniny', lics: ['ceniny'] }
];
const getLicence = id => LICENSES.find(l => l.id === id), hasLicence = (d, id) => (d.lic || []).includes(id);
const getMissingLics = (d, g) => g.lics.filter(id => !hasLicence(d, id)), getLicPrice = list => list.reduce((a, id) => a + getTrainingPrice(getLicence(id).cost), 0);

// Čím se řidič liší od úplného nováčka. Stejná čísla, se kterými počítá jízda a odměna.
function getDriverNumbers(d) {
    const t = TRAITS.find(x => x.id === d.trait) || TRAITS[0];
    const k = getCourseFx(d);
    return { speed: (1 + getDriverSpeedBonus(d)) * t.speed - 1, fuel: t.cons * k.fuel - 1, fatigue: t.fatigue * k.fatigue - 1, pay: (d.level >= 10 ? 1.03 : 1) * (d.level >= 20 ? 1.05 : 1) * k.pay - 1 };
}
function getNumbersHtml(d) {
    const x = getDriverNumbers(d);
    return `<div class="sl-nums">${[['Rychlost', x.speed, 1], ['Spotřeba', x.fuel, -1], ['Únava', x.fatigue, -1], ['Odměna', x.pay, 1]].map(([n, v, good]) => { const on = Math.abs(v) > 0.0005; return `<span class="${!on ? 'nic' : v * good > 0 ? 'plus' : 'minus'}"><small>${n}</small><b>${on ? fxNumber(v, true) : '0 %'}</b></span>`; }).join('')}</div>`;
}
// Nejlevnější cesta k další úrovni: kurz, který na ni stačí, jinak instruktor
function getLevelOffer(d) {
    const left = Math.max(0, numOr(d.req, 100) - numOr(d.xp, 0)), ways = TRAINING_DB.filter(t => t.xp >= left).map(t => ({ cost: getTrainingPrice(t.cost), run: () => trainDriver(d.id, t.id, t.cost, t.xp) }));
    return [...ways, { cost: 20000 * (d.level || 1), run: () => upgradeDriver(d.id) }].sort((a, b) => a.cost - b.cost)[0];
}
function getLevelGain(d) {
    const next = numOr(d.level, 1) + 1, up = getDriverSpeedBonus({ skills: { spd: (Number((d.skills || {}).spd) || 0) + 1 } }) - getDriverSpeedBonus(d);
    return `Rychlost ${fxNumber(up, true)}${next === 10 ? ', odměna +3 %' : next === 20 ? ', odměna +5 %' : ''}`;
}
function buyLicences(did, gid) {
    const d = state.drivers.find(x => String(x.id) === String(did)), g = LICENCE_GROUPS.find(x => x.id === gid); if (!d || !g) return;
    const list = getMissingLics(d, g), cost = getLicPrice(list); if (!list.length) return;
    if (state.money < cost) return notify('FINANCE', `Na školení chybí ${kc(cost - state.money)}.`, 'warning');
    addMoney(-cost); d.lic = [...(d.lic || []), ...list]; notify('ŠKOLENÍ', `${d.name} teď smí vozit: ${list.map(id => licName(getLicence(id))).join(', ')}.`, 'success');
    renderHR(); renderSchool(); saveGame();
}

function renderSchool() {
    const box = document.getElementById('school-box'); if (!box || people.part !== 'skola') return;
    const d = getPeoplePick(); let html = '';
    if (!d) html = '<div class="sl-one"><h2>Zatím tu nikdo není</h2><button type="button" class="btn btn-green" data-sl="hire">Najmout řidiče</button></div>';
    else {
        const v = getDriverCar(d), lvl = getLevelOffer(d), rides = Math.max(1, Math.ceil((numOr(d.req, 100) - numOr(d.xp, 0)) / getDeliveryXp())), wait = ids => v && !v.base ? (state.offers || []).filter(o => o.type === v.type && !o.region && ids.includes(o.reqLic)).length : 0;
        const row = (key, n, say, price, own, cost) => `<button type="button" class="pe-buy ${own ? 'own' : ''}" data-sl="${key}" ${own || state.money < cost ? 'disabled' : ''}><span><b>${n}</b><small>${say}</small></span><em>${price}</em></button>`;
        html = `<section class="sl-one"><header><img src="${txt(getCutout(d))}" style="--c:${getFaceColor(d)}" alt="" onerror="imgFallback(this)"><div><h2>${txt(d.name)}</h2><p>Úroveň ${d.level}${v ? `, jezdí s autem ${txt(v.model)}` : ', zatím bez auta'}</p></div></header>
            <div class="pe-buys sl-level">${hasTech('sim') ? row('sim', 'Trénink na simulátoru', `Jeden řidič denně, +${LAB_SIM_XP} zkušeností`, canTrainSim() ? 'zdarma' : 'zítra', !canTrainSim(), 0) : ''}${row('level', `Vyškolit na úroveň ${d.level + 1}`, `${getLevelGain(d)}. ${rides <= 99 ? `Sama přijde za ${ridesText(rides)}.` : 'Sama přijde časem za jízdy.'}`, kc(lvl.cost), false, lvl.cost)}</div>
            ${getCourseHtml(d)}
            <h3>Co smí vozit</h3><p class="sl-note">Běžné zboží vozí každý. Se školením přibudou zakázky, které platí o 15 % líp.</p>
            <div class="pe-buys">${LICENCE_GROUPS.map(g => { const miss = getMissingLics(d, g), part = miss.length && miss.length < g.lics.length, w = wait(miss), cost = getLicPrice(miss); return row('lic:' + g.id, g.n, `${g.lics.length > 1 ? g.lics.map(id => licName(getLicence(id))).join(', ') : 'Peníze, šperky a obrazy'}${part ? `. Chybí ${miss.map(id => licName(getLicence(id))).join(', ')}` : ''}${w ? `. Na burze teď ${w}` : ''}`, miss.length ? kc(cost) : 'umí', !miss.length, cost); }).join('')}</div></section>
        <section class="sl-all"><h2>Co kdo umí</h2><p class="sl-note">Čísla ukazují, o kolik se řidič liší od nováčka. Klepnutím vybereš, koho školit.</p>${state.drivers.map(x => `<button type="button" class="sl-row" data-sl="who:${txt(x.id)}" aria-pressed="${x === d}"><img src="${txt(getCutout(x))}" style="--c:${getFaceColor(x)}" alt="" onerror="imgFallback(this)"><span class="sl-kdo"><b>${txt(x.name)}</b><small>úroveň ${x.level}, ${getTraitName(TRAITS.find(t => t.id === x.trait) || TRAITS[0], x).toLowerCase()}</small></span>${getNumbersHtml(x)}<span class="sl-lics">${LICENCE_GROUPS.map(g => { const m = getMissingLics(x, g).length; return `<i class="${!m ? 'ma' : m < g.lics.length ? 'cast' : ''}">${!m ? '✓ ' : ''}${g.n}${m && m < g.lics.length ? ' (část)' : ''}</i>`; }).join('')}${getCourseChips(x)}</span></button>`).join('')}</section>`;
    }
    if (box.dataset.key === html) return;
    const on = box.contains(document.activeElement) ? document.activeElement.dataset.sl : ''; box.innerHTML = html; box.dataset.key = html;
    if (on) { const b = [...box.querySelectorAll('[data-sl]')].find(x => x.dataset.sl === on); if (b) b.focus({ preventScroll: true }); }
}

// Školení se otevírá z karty řidiče i odjinud. Bez udání koho zůstane vybraný řidič.
function openTrainingCenter(did) {
    if (did !== undefined) { people.pick = did; people.talk = 0; }
    closeModal(); openTab('hr'); renderPeople(); showPeopleTab('skola');
}

document.getElementById('school-box').addEventListener('click', e => {
    const b = e.target.closest('[data-sl]'); if (!b) return; const [k, id] = b.dataset.sl.split(':'), d = getPeoplePick();
    if (k === 'hire') return openHireModal();
    if (k === 'level') { getLevelOffer(d).run(); renderSchool(); return; }
    if (k === 'sim') return trainSim(d.id);
    if (k === 'lic') return buyLicences(d.id, id);
    if (k === 'course') return bookCourse(d.id, id);
    if (k === 'uncourse') return cancelCourse(d.id);
    people.pick = id; people.talk = 0; renderPeople(); const one = document.querySelector('.sl-one'), top = document.querySelector('.content').getBoundingClientRect().top;
    if (one.getBoundingClientRect().top < top - 8) document.querySelector('.lide').scrollIntoView({ block: 'start' });
});
