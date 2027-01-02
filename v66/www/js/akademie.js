// ============================================================
// AKADEMIE ŘIDIČŮ: jednodenní kurzy. Řidič ten den nejezdí a vrátí se odpočatý s osvědčením, které mu zůstane.
// Kdo je zrovna na cestě, je zapsaný a na kurz nastoupí, až doveze, co má. Dokud nezačal, jde odhlásit a peníze se vrátí.
//   řidič.certs = ['eko', ...] hotové kurzy, řidič.course = { id, paid, until } (until 0 = zapsaný a čeká)
// Účinky počítá effects.js (jízda i odměna), stránku kreslí skoleni.js, vzhled je v akademie.css.
// ============================================================
const COURSE_HOURS = 24, COURSE_MOOD = 10;
const COURSES = [
    { id: 'eko', n: 'Úsporná jízda', cost: 30000, fx: { fuel: -0.05 } },
    { id: 'kondice', n: 'Jízda bez únavy', cost: 30000, fx: { fatigue: -0.12 } },
    { id: 'opatrna', n: 'Bezpečná jízda', cost: 35000, fx: { wear: -0.12, breakdown: -0.25 } },
    { id: 'zakaznik', n: 'Péče o zákazníka', cost: 45000, fx: { pay: 0.03 } }
];
const getCourse = id => COURSES.find(c => c.id === id);
const getCerts = d => (d && Array.isArray(d.certs) ? d.certs : []).filter(getCourse);
const isOnCourse = d => !!(d && d.course && d.course.until > getGameMinute()); // právě sedí na kurzu
const isCourseBooked = d => !!(d && d.course);                                 // zapsaný nebo na kurzu: nové jízdy mu nikdo sám nedává
const getCourseLeft = d => Math.max(1, Math.ceil((d.course.until - getGameMinute()) / 60));

// Násobitele ze všech hotových kurzů, 1 = beze změny
function getCourseFx(d) {
    const out = { fuel: 1, fatigue: 1, wear: 1, breakdown: 1, pay: 1 };
    getCerts(d).forEach(id => Object.entries(getCourse(id).fx).forEach(([k, n]) => { out[k] *= 1 + n; }));
    return out;
}

function tryStartCourse(d) {
    if (!d.course || d.course.until) return false;
    const v = getDriverCar(d); if (v && (v.job || (v.queue || []).length || v.handlingUntil > getGameMinute() || inConvoy(v))) return false;
    d.course.until = getGameMinute() + COURSE_HOURS * 60; d.restUntil = 0; d.energy = 100;
    notify('AKADEMIE', `${d.name} je na kurzu ${getCourse(d.course.id).n}. Vrátí se zítra v tuhle dobu.`, 'info'); return true;
}
function finishCourse(d) {
    const c = getCourse(d.course.id); delete d.course; if (!c) return;
    d.certs = [...getCerts(d).filter(x => x !== c.id), c.id]; d.energy = 100; d.morale = Math.min(100, numOr(d.morale, 100) + COURSE_MOOD); state.stats.trainings = numOr(state.stats.trainings, 0) + 1;
    notify('AKADEMIE', `${d.name} má hotový kurz ${c.n}: ${fxText(c.fx)}.`, 'gold');
}
// Volá se s každou herní minutou (engine.js)
function courseTick() {
    let moved = false;
    (state.drivers || []).forEach(d => {
        if (!d.course) return;
        if (!d.course.until) moved = tryStartCourse(d) || moved;
        else if (d.course.until <= getGameMinute()) { finishCourse(d); moved = true; }
    });
    if (moved) refreshCourses();
}
function refreshCourses() { renderHR(); renderSchool(); renderOverview(); saveGame(); }

function bookCourse(did, cid) {
    const d = state.drivers.find(x => String(x.id) === String(did)), c = getCourse(cid); if (!d || !c || d.course || getCerts(d).includes(cid)) return false;
    const cost = getTrainingPrice(c.cost);
    if (state.money < cost) { notify('FINANCE', `Na kurz chybí ${kc(cost - state.money)}.`, 'warning'); return false; }
    addMoney(-cost); d.course = { id: cid, paid: cost, until: 0 };
    if (!tryStartCourse(d)) notify('AKADEMIE', `${d.name} ${bySex(d, 'je zapsaný', 'je zapsaná')}. Na kurz půjde, až doveze, co má.`, 'success');
    refreshCourses(); return true;
}
function cancelCourse(did) {
    const d = state.drivers.find(x => String(x.id) === String(did)); if (!d || !d.course || d.course.until) return false;
    addMoney(numOr(d.course.paid, 0)); delete d.course; refreshCourses(); return true;
}

// --- Na stránce Školení ---
function getCourseHtml(d) {
    const now = d.course && getCourse(d.course.id);
    const state_ = !now ? '' : `<div class="ak-now"><span><b>${now.n}</b><small>${d.course.until ? `Právě na kurzu, ještě ${getCourseLeft(d)} h. Auto mezitím stojí.` : `${bySex(d, 'Zapsaný', 'Zapsaná')}. Nastoupí, až doveze, co má. Nové jízdy ${bySex(d, 'mu', 'jí')} mezitím dispečer nedává.`}</small></span>${d.course.until ? '' : '<button type="button" class="btn btn-dark" data-sl="uncourse">Odhlásit</button>'}</div>`;
    const card = c => {
        const own = getCerts(d).includes(c.id), cost = getTrainingPrice(c.cost), on = now && now.id === c.id;
        return `<button type="button" class="ak-kurz${own ? ' own' : ''}" data-sl="course:${c.id}" ${own || now || state.money < cost ? 'disabled' : ''}><b>${c.n}</b><small>${fxSentence(c.fx)}</small><em>${own ? '✓ hotovo' : on ? d.course.until ? 'probíhá' : 'zapsaný' : kc(cost)}</em></button>`;
    };
    return `<h3>Akademie: jeden den na kurzu</h3><p class="sl-note">Řidič ${COURSE_HOURS} hodin nejezdí. Vrátí se odpočatý, s lepší náladou a s osvědčením napořád. Vždy jen jeden kurz najednou.</p>${state_}<div class="ak-kurzy">${COURSES.map(card).join('')}</div>`;
}
const getCourseChips = d => (d.course ? `<i class="cast">${d.course.until ? 'na kurzu' : 'zapsaný kurz'}</i>` : '') + getCerts(d).map(id => `<i class="ma">✓ ${getCourse(id).n}</i>`).join('');
