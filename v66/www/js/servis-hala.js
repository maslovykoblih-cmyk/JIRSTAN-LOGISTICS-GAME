// ============================================================
// SERVIS ZBLÍZKA: PŘÍSTAVBA, PARTA V HALE, HLEDÁNÍ A OPRAVA PŘÍMO NA AUTĚ
// Spojuje halu (servis3d.js) s vybavením, mechaniky, hledáním a opravou prstem. Pravidla, ceny a čas zůstávají v opravny.js a servis-prace.js.
// Hra dál mluví jen se servis.hall. Ta umí navíc stání truckBay a paint a když se pracuje zblízka, drží kameru u auta.
// Bez 3D nebo se seznamem zůstává oprava v kresleném obrázku (servis-ruce.js).
// kit.mode: '' = nic, 'find' = hledá se, 'work' = opravuje se rukama
// ============================================================

const SERVIS_STANDS = ['van', 'truck', 'pit', 'wash', 'truckBay', 'paint'];

function buildServis(T, host, o) {
    const kit = servis.kit = { o, mode: '', key: '', bay: '', view: '', at: '', last: 0, auto: false, who: '', tasks: {} }, box = document.createElement('div'); box.className = 'sv-hands'; box.innerHTML = '<div class="sv-tell" role="status" hidden></div>';
    const hall = createServis3d(T, host, { ...o, onFrame: () => { if (kit.hands) { const t = performance.now(), dt = o.calm ? 0 : Math.min(0.05, (t - kit.last) / 1000); kit.last = t; moveServis(kit, dt); } o.onFrame(); } });
    host.append(box); kit.box = box; kit.raw = hall; servis.pit = null;
    kit.gear = createServisGear(T, hall, o); kit.crew = createServisCrew(T, hall, o); hall.crew(true); // Bohumila z haly nahradí parta
    kit.find = createServisFind(T, hall, o); kit.work = createServisWork(T, hall.scene, o); kit.sound = createServisSounds(0.4); tuneServisSound(kit);
    kit.moves = createServisMoves(T, hall, kit.work, { ...o, tell: tellServis, sound: kit.sound });
    kit.hands = createServisHands(box, { hall, work: kit.moves, ...o, bounds: getHandsRoom, done: star => afterServisMove(kit, star) });
    return Object.assign(Object.create(hall), {
        park: kit.gear.park, lift: kit.gear.lift, still: kit.gear.still, equip: kit.gear.equip,
        look: (n, snap) => hall.look(kit.view && n === kit.bay ? kit.view : n, snap),
        frame(sec = 0) { hall.frame(sec); for (let i = 0; i < sec * 30; i++) moveServis(kit, 1 / 30); hall.frame(0); },
        dispose() { closeServisClose(kit); clearTimeout(kit.bye); for (const k of ['hands', 'moves', 'work', 'find', 'crew', 'gear', 'sound']) kit[k].dispose(); if (servis.kit === kit) servis.kit = null; hall.dispose(); }
    });
}
const isServisClose = () => !isHallFlat(servis) && !(servis.kit && servis.kit.bad); // opravuje se na autě, ne v obrázku
function tuneServisSound(kit) { kit.sound.on = getSettings().clicks && getVolume() > 0; }
function getHandsRoom() { // kde smí být kulaté tlačítko: vedle panelu, na telefonu nad ním
    const top = document.querySelector('.subbar').getBoundingClientRect().bottom + 10, keys = document.querySelector(`#${servis.box} .sv-mode`).getBoundingClientRect();
    return servis.phone ? [10, top, innerWidth - 10, keys.top - 8] : [getHallPanel(servis).getBoundingClientRect().right + 12, top, innerWidth - 12, innerHeight - 12];
}
function tellServis(say, good) {
    const kit = servis.kit; if (!kit) return; const e = kit.box.querySelector('.sv-tell'), [l, t, r] = getHandsRoom(); e.hidden = true; void e.offsetWidth; e.textContent = say; e.classList.toggle('good', !!good); e.style.left = (l + r) / 2 + 'px'; e.style.top = t + 'px'; e.hidden = false;
    clearTimeout(kit.told); kit.told = setTimeout(() => { e.hidden = true; }, 1800);
}
function aimServis(kit, view) { // pohled se musí jmenovat work, ruce si ho tak samy volají
    kit.raw.VIEWS.work = view; kit.view = 'work'; kit.raw.look('work', kit.o.calm); }

// --- Co se má na autě zrovna dít. Volá se z každého snímku, otevře nebo zavře, jen když se něco změnilo. ---
function moveServis(kit, dt) {
    let busy = kit.gear.update(dt); busy = kit.crew.update(dt) || busy; busy = kit.moves.update(dt) || busy; busy = kit.find.update(dt) || busy; if (busy) kit.raw.gl.shadowMap.needsUpdate = true;
    syncServisClose(kit); kit.hands.place();
}
function syncServisClose(kit) {
    const j = getServisJob(), n = servis.place, bay = kit.raw.bays[n], here = j && bay && bay.now && String(bay.now.id) === String(j.id) && kit.gear.still(n);
    const mode = !here || kit.bad ? '' : j.st === 'work' && j.self || kit.after === j.id ? 'work' : j.st === 'wait' && (j.find || kit.found === j.id) ? 'find' : '', key = mode && mode + j.id + n; if (key === kit.key) return;
    if (kit.key) { closeServisClose(kit); if (!mode) { servis.hall && servis.hall.look(servis.place); renderServis(); return; } }
    if (!mode || Math.abs((bay.y || 0) - (bay.up || 0)) > 0.02) return; // auto se ještě hýbe
    kit.gear.plug(false);
    if (mode === 'find' ? !kit.find.open(bay, j.type, getLookParts(j), getServiceWork(j).place) : !kit.moves.open(j.fault, j.type, bay)) { closeServisClose(kit); if (mode === 'work') kit.bad = true; return renderServis(); }
    Object.assign(kit, { key, mode, bay: n, at: '', stars: 0 }); if (mode === 'find') { hintServis(kit, j); if (!j.find) kit.at = getServiceWork(j).place; aimServis(kit, kit.find.view(kit.at || undefined)); } else { tuneServisSound(kit); aimServis(kit, kit.moves.view()); }
    renderServis();
}
function closeServisClose(kit) {
    if (kit.mode === 'work') kit.moves.close(); else if (kit.mode === 'find') kit.find.close(); if (kit.key) kit.gear.plug(true);
    Object.assign(kit, { key: '', mode: '', bay: '', view: '', at: '', auto: false }); kit.sound.stop(); kit.hands.place();
}

// --- Hledání: baterka dojede na místo a hned je jasno ---
const hintServis = (kit, j) => kit.find.hint(j.seen.length + (getServiceTrait(j).clue ? 1 : 0));
function peekServis(j, part) {
    const kit = servis.kit; if (kit.find.running || !j.find || isPartOk(j, part) || !getLookParts(j).includes(part)) return; clearTimeout(kit.bye); kit.at = part; aimServis(kit, kit.find.view(part)); putHallTags(servis);
    kit.find.peek(part, () => {
        if (lookAtPart(j.id, part)) { kit.found = j.id; tellServis('Tady to je!', true); servis.place = getServisPlace(); return renderServis(); }
        hintServis(kit, j); tellServis(SERVICE_PLACES[part].ok); renderServis();
        kit.bye = setTimeout(() => { if (kit.mode === 'find' && j.find && !kit.find.running) { kit.at = ''; aimServis(kit, kit.find.view('')); putHallTags(servis); } }, kit.o.calm ? 0 : 1900); // hláška mezitím zmizí, ať nepřekryje štítky
    });
}
function getFindTags(j) {
    const kit = servis.kit; return getLookParts(j).filter(p => !kit.at || p === kit.at).map(p => { const seen = isPartOk(j, p), w = SERVICE_PLACES[p], here = !j.find; return hallTag('', kit.find.spot(p), here ? 'klic' : seen ? 'ok' : w.icon, here ? getServiceFault(j).n : w.n, seen || here ? null : () => clickServis('look-' + p), { cls: here ? 'zle' : seen ? 'ok' : '' }); });
}

// --- Oprava rukama: jeden pohyb za druhým, nic neběží na čas a nejde to pokazit ---
function afterServisMove(kit, star) {
    if (star) { kit.stars++; tellServis('Přesně!', true); kit.sound.play('presne'); }
    if (!kit.moves.done) { aimServis(kit, kit.moves.view()); renderServis(); if (kit.auto) setTimeout(() => { if (kit.auto && kit.mode === 'work') kit.hands.auto(); }, kit.o.calm ? 0 : 120); return; }
    const j = getServisJob(); kit.auto = false; if (!j || !j.self) return; kit.after = j.id; kit.gift = kit.moves.found ? { id: j.id, ...kit.moves.found } : null; finishOwnWork(j.id); tellServis('Opraveno!', true); kit.sound.play('hura'); renderServis(); focusServisStep();
    setTimeout(() => { kit.after = ''; if (servis.kit === kit) renderServis(); }, kit.o.calm ? 0 : 1800);
}
const getServisGift = j => servis.kit && servis.kit.gift && servis.kit.gift.id === j.id ? servis.kit.gift : null;
function pushServisHands() { if (servis.kit && servis.kit.mode === 'work') servis.kit.hands.auto(); }
function toggleServisAuto() { const kit = servis.kit; if (!kit || kit.mode !== 'work') return; kit.auto = !kit.auto; renderServis(); if (kit.auto) kit.hands.auto(); }
function renderServisClose(j) {
    const kit = servis.kit, on = kit && kit.mode === 'work', m = on && kit.moves, list = on ? m.list : [], n = on ? Math.min(m.next, list.length - 1) : 0, now = on ? list[n].step : 0, steps = on ? [...new Set(list.map(q => q.step))] : [0];
    return `${hallBack('Zákazníci')}<h2 class="sv-now">${on ? m.title : 'Auto jede na stání'}</h2><p class="sv-sub">${on ? 'Dělej to prstem přímo na autě. Nic neběží na čas.' : 'Za chvilku se do toho můžeš pustit.'}</p>
        <ol class="sv-steps" aria-label="Pohyb ${n + 1} z ${Math.max(1, list.length)}">${steps.map(s => `<li class="${s < now ? 'ok' : s === now ? 'ted' : ''}"></li>`).join('')}</ol>
        <div class="sv-keys"><button type="button" class="sv-side" data-k="step" aria-label="Udělat za mě">Udělat za mě</button><button type="button" class="sv-side" data-k="auto" aria-pressed="${!!(kit && kit.auto)}">${kit && kit.auto ? 'Zastavit' : 'Dodělat vše'}</button></div>
        <button type="button" class="sv-more" data-k="leave">Nechat to dodělat mechanika</button>`;
}

// --- Kdo kde v hale pracuje ---
function getCrewTask(j) {
    const s = state.service, f = getServiceFault(j); if (j.bay === 'paint') return 'lak'; if (f.need === 'diag' && s.diag && j.bay === 'van') return 'diag';
    return j.bay !== 'pit' && (f.need === 'under' || getServiceWork(j).place === 'podvozek') ? 'pod' : 'kolo';
}
function placeServisCrew(now) {
    const kit = servis.kit, who = {}, jobs = getServiceJobs('work').filter(j => !j.self); for (const id in SERVICE_CREW) who[id] = !!SERVICE_CREW[id].here();
    const have = JSON.stringify(who); if (have !== kit.who) { kit.crew.hire(who, now); kit.who = have; kit.tasks = {}; }
    const own = servis.work && getServisPick(), helper = own && ['bohumil', 'klara'].find(id => who[id] && !jobs.some(j => j.who === id));
    for (const id in who) {
        const all = jobs.filter(x => x.who === id), j = all.find(x => x.bay === 'paint') || all[0], bay = j ? SERVIS_STANDS.includes(j.bay) ? j.bay : '' : id === helper ? getServisBay(own.v) : '', task = j && bay ? getCrewTask(j) : bay ? 'kolo' : 'volno', key = task + bay; if (!who[id] || kit.tasks[id] === key) continue;
        kit.tasks[id] = key; kit.crew.send(id, task, bay, { now, jama: bay === 'van' && !state.service.vanLift && state.service.jama });
    }
}
