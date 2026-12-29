// ============================================================
// PARTA V SERVISU: KLÁRA, BOHUMIL A OTAKAR
// Každá hotová oprava někoho něco naučí. Vyšší úroveň zkrátí práci, cenu opravy ani počet zákazníků nemění.
// Volá se z opravny.js (kdo opravu dělá) a ze servis.js (záložka Parta). Uloženo ve state.service.crew: { klara: { mechanika: 3, … } }.
// ============================================================

const CREW_FIELDS = { mechanika: { n: 'Mechanika', img: 'styl/kurz_brzdy.svg', at: ['motor', 'brzdy', 'kola', 'chlazeni', 'podvozek'], d: 'motor, brzdy, kola, chlazení a podvozek' }, elektrika: { n: 'Elektrika', img: 'styl/kurz_elektrika.svg', at: ['elektrika', 'kabina'], d: 'světla, baterie a všechno v kabině' }, karoserie: { n: 'Karoserie', img: 'styl/kurz_lak.svg', at: ['karoserie'], d: 'dveře, plechy a lak' } };
const CREW_LEVELS = [{ n: 'začátek', jobs: 0, faster: 0 }, { n: 'zkušenost', jobs: 8, faster: 0.1, course: 15000 }, { n: 'mistr', jobs: 25, faster: 0.2, course: 35000 }];
// start = s kolika opravami přišli, here = kdy v servisu jsou
const SERVICE_CREW = {
    klara: { n: 'Klára', job: 'učnice', img: 'styl/mechanik_2.webp', c: '#ffc9b3', found: 'našla', start: { mechanika: 0, elektrika: 0, karoserie: 0 }, here: () => true, say: 'Je tu od začátku a chce se všechno naučit. Dívá se i na opravy, které děláš ty nebo někdo z mistrů.' },
    bohumil: { n: 'Bohumil', job: 'šéfmechanik', img: 'styl/mechanik.webp', c: '#ffd27a', found: 'našel', start: { mechanika: 25, elektrika: 0 }, here: () => !!(state.staff && state.staff.mechanic && state.staff.mechanic.active), wait: 'Najmeš ho ve Vybavení', say: 'Motorům rozumí jako nikdo jiný. Lak nechává ostatním.' },
    otakar: { n: 'Otakar', job: 'lakýrník', img: 'styl/mechanik_3.webp', c: '#c9d6ff', found: 'našel', start: { karoserie: 8 }, here: () => !!state.service.paint, wait: 'Přijde spolu s lakovnou', say: 'Pozná odstín laku od pohledu. Stará se jen o karoserii.' }
};

// Chybějící nebo poškozený záznam se doplní. Kdo servis vedl už dřív, tomu se Klára z hotových oprav něco naučila.
function prepareCrew(s) {
    const old = s.crew && typeof s.crew === 'object' ? s.crew : { klara: { mechanika: numOr(s.done, 0) } }, crew = {};
    for (const [id, p] of Object.entries(SERVICE_CREW)) { crew[id] = {}; for (const f in p.start) crew[id][f] = Math.max(p.start[f], Math.floor(numOr((old[id] || {})[f], 0))); } return crew;
}
const getCrewJobs = (id, field) => state.service.crew[id][field] || 0;
const getCrewLevel = (id, field) => CREW_LEVELS.reduce((a, l, i) => getCrewJobs(id, field) >= l.jobs ? i : a, 0);
const getCrewField = j => Object.keys(CREW_FIELDS).find(f => CREW_FIELDS[f].at.includes(getServiceWork(j).place));
// Kdo opravu udělá: volný člověk s nejvyšší úrovní v oboru. Když mají práci všichni, stihne to nejlepší z nich taky.
function pickCrew(j) {
    const f = getCrewField(j), busy = state.service.jobs.filter(x => x.st === 'work' && !x.self && x !== j).map(x => x.who), can = Object.keys(SERVICE_CREW).filter(id => SERVICE_CREW[id].here() && f in SERVICE_CREW[id].start), free = can.filter(id => !busy.includes(id));
    if (getServiceFault(j).need === 'paint' && can.includes('otakar')) return 'otakar'; // do lakovny nikoho jiného nepustí
    return (free.length ? free : can).reduce((a, id) => getCrewLevel(id, f) > getCrewLevel(a, f) ? id : a);
}
const getCrewHours = (j, who = pickCrew(j)) => getServiceHours(j) * (1 - CREW_LEVELS[getCrewLevel(who, getCrewField(j))].faster);
function workTime(h) { const m = Math.max(1, Math.round(h * 60)), r = m % 60, a = Math.floor(m / 60); return !r ? hoursText(a) : a ? `${a} h ${r} min` : `${r} min`; }

// Po hotové opravě: učí se ten, kdo ji udělal. Když pracuje mistr nebo hráč, učí se Klára, která se dívá.
function learnFromJob(j, self) {
    const f = getCrewField(j), who = SERVICE_CREW[j.who] && f in SERVICE_CREW[j.who].start ? j.who : 'klara', id = self || getCrewLevel(who, f) === 2 ? 'klara' : who, was = getCrewLevel(id, f);
    state.service.crew[id][f] = getCrewJobs(id, f) + 1; if (getCrewLevel(id, f) > was) tellCrewLevel(id, f);
}
function tellCrewLevel(id, f) { const l = CREW_LEVELS[getCrewLevel(id, f)]; notify('AUTOSERVIS', `${SERVICE_CREW[id].n}, ${CREW_FIELDS[f].n.toLowerCase()}: nová úroveň je ${l.n}. Opravy budou o ${pct(l.faster, 0)} kratší.`, 'success'); }
function buyCrewCourse(id, f) {
    const p = SERVICE_CREW[id], next = p && p.here() && f in p.start && CREW_LEVELS[getCrewLevel(id, f) + 1]; if (!next) return false; if (state.money < next.course) return notify('AUTOSERVIS', `Na kurz chybí ${kc(next.course - state.money)}.`, 'warning'), false;
    addMoney(-next.course); state.service.crew[id][f] = next.jobs; tellCrewLevel(id, f); saveGame(); return true;
}

// --- Záložka Parta ---
const crewLevels = id => Object.keys(SERVICE_CREW[id].start).map(f => `${CREW_FIELDS[f].n.toLowerCase()}: ${CREW_LEVELS[getCrewLevel(id, f)].n}`).join(', ');
function renderServisCrew() {
    if (servis.crew && SERVICE_CREW[servis.crew].here()) return renderServisPerson(servis.crew); servis.crew = null;
    return `${renderServisTabs()}<h2>Kdo opravuje</h2><p class="sv-sub">Každá oprava je něco naučí a příště jim to půjde rychleji.</p><div class="sv-rows">${Object.entries(SERVICE_CREW).map(([id, p]) => { const here = p.here(), job = here && getServiceJobs('work').find(j => j.who === id && !j.self);
        return `<button type="button" class="sv-row" data-k="crew-${id}"><img src="${p.img}" alt="" style="background:${p.c}${here ? '' : ';opacity:.5'}"><span><b>${p.n}, ${p.job}</b><small>${!here ? p.wait : job ? `opravuje: ${getServiceFault(job).n.toLowerCase()}` : crewLevels(id)}</small></span></button>`; }).join('')}</div>`;
}
function renderServisPerson(id) {
    const p = SERVICE_CREW[id];
    return `${hallBack('Parta')}<h2>${p.n}, ${p.job}</h2><div class="sv-say">${p.say}<small>Kurz úroveň přeskočí. Práce bude kratší, zákazník platí stejně.</small></div><div class="sv-list tools">${Object.keys(p.start).map(f => {
        const l = getCrewLevel(id, f), n = getCrewJobs(id, f), next = CREW_LEVELS[l + 1], poor = next && state.money < next.course, from = CREW_LEVELS[l].jobs, left = next && next.jobs - n;
        return `<div><img class="sv-kurz${l ? '' : ' ne'}" src="${CREW_FIELDS[f].img}" alt=""><div><b>${CREW_FIELDS[f].n}: ${CREW_LEVELS[l].n}</b><p>${next ? `Ještě ${left} ${plural(left, 'oprava', 'opravy', 'oprav')} do další úrovně.` : `Všechno o ${pct(CREW_LEVELS[l].faster, 0)} rychleji. Lepší už to nebude.`}</p>${next ? `<div class="silnice small"><i style="--p:${Math.round((n - from) / (next.jobs - from) * 100)}%"></i></div>` : ''}</div>${next ? `<button type="button" data-k="course-${f}" ${poor ? 'disabled' : ''}>${poor ? `Chybí ${kc(next.course - state.money)}` : `Kurz ${kc(next.course)}`}</button>` : hallDone('Mistr')}</div>`; }).join('')}</div>`;
}
