// ============================================================
// DOBRÉ JMÉNO SERVISU A SMLOUVY S FIRMAMI
// Každá předaná oprava přidá dílně na jménu, za čtyři a pět hvězdiček víc (servis-hvezdy.js). Známější dílna má víc zákazníků a může si říct o víc. Jméno nikdy neklesá.
// Od druhé úrovně se ozývají stálí zákazníci s celým vozovým parkem. Nabídka nemá lhůtu a auta ze smlouvy počkají, dokud nejsou hotová.
// Volá se z opravny.js (hodina, cena, předání) a ze servis.js (záložka Zákazníci).
// Uloženo: state.service.done = počet oprav, fleet = { p, n, got, done, sum, st: 'offer' | 'on', day }, fleetAt = kdy se ozve další firma, book = { den: čistý výdělek }.
// ============================================================

// jobs = od kolika oprav, more = šance ze sta na zákazníka navíc v každou hodinu ze SERVICE_NAME_AT, pay = o kolik víc zákazníci platí, cars = kolik aut má firemní smlouva
const SERVICE_NAMES = [
    { jobs: 0, n: 'Nová dílna', more: 0, pay: 0, cars: 0 },
    { jobs: 10, n: 'Známá dílna', more: 20, pay: 0.04, cars: 2 },
    { jobs: 30, n: 'Oblíbená dílna', more: 35, pay: 0.07, cars: 3 },
    { jobs: 80, n: 'Vyhlášená dílna', more: 50, pay: 0.1, cars: 3 },
    { jobs: 200, n: 'Nejlepší dílna v kraji', more: 70, pay: 0.12, cars: 4 }, // odtud jezdí výjimečná auta (servis-hvezdy.js), na dalších stupních častěji
    { jobs: 400, n: 'Dílna, kam se jezdí zdaleka', more: 70, pay: 0.12, cars: 4 },
    { jobs: 800, n: 'Mistrovská dílna', more: 70, pay: 0.12, cars: 4 }
];
const SERVICE_NAME_AT = [10, 15]; // hodiny, kdy přijíždějí zákazníci navíc
const FLEET_REST = 5, FLEET_BONUS = 0.1, FLEET_AT = [8, 9, 11, 13], FLEET_MOOD = 6; // za kolik dní se ozve další firma, prémie ze zaplacených oprav, kdy auta přijedou, o kolik stoupne nálada firmy

const getNameLevel = (n = getFame()) => SERVICE_NAMES.reduce((a, x, i) => n >= x.jobs ? i : a, 0);
const getNamePay = () => 1 + SERVICE_NAMES[getNameLevel()].pay;
const getFleetPerson = (f = state.service.fleet) => f && SERVICE_PEOPLE.find(p => p.known && p.id === f.p) || null;
const getFleetTypes = p => p.types.filter(t => t === 'van' || state.service.lift);
const getFleetBonus = f => Math.round(f.sum * FLEET_BONUS / 100) * 100;

// Chybějící nebo poškozený záznam se srovná, volá prepareService
function prepareServiceName(s) {
    const f = s.fleet, ok = f && typeof f === 'object' && getFleetPerson(f) && ['offer', 'on'].includes(f.st) && f.n > 0, book = s.book && typeof s.book === 'object' && !Array.isArray(s.book) ? s.book : {};
    s.fleet = ok ? { p: f.p, n: Math.min(4, Math.floor(f.n)), got: Math.max(0, Math.floor(numOr(f.got, 0))), done: Math.max(0, Math.floor(numOr(f.done, 0))), sum: Math.max(0, numOr(f.sum, 0)), st: f.st, day: numOr(f.day, 0) } : null;
    if (ok && f.st === 'on') s.fleet.got = s.fleet.done + s.jobs.filter(j => j.fleet).length; else s.jobs.forEach(j => { delete j.fleet; }); // ztracené auto přijede znovu
    prepareStars(s); s.fleetAt = numOr(s.fleetAt, 0); s.book = Object.fromEntries(Object.entries(book).filter(([d, x]) => Number.isFinite(+d) && Number.isFinite(x)));
}
// Každou hodinu: zákazník navíc za dobré jméno, auta ze smlouvy a ráno nová nabídka
function serviceNameHourly(h) {
    const s = state.service, l = SERVICE_NAMES[getNameLevel()], seed = `jmeno${state.day}-${h}-`;
    masterHourly(h); if (SERVICE_NAME_AT.includes(h) && s.masterDay !== state.day && getYardCount() < SERVICE_WAIT && baseHash(seed) % 100 < l.more + (isStarGood() ? STAR_MORE : 0)) { const j = makeServiceJob(s.lift && baseHash(seed + 'velke') % 3 === 0 ? ['solo', 'semi'] : ['van'], seed, undefined, 0); if (j) s.jobs.push(j); }
    if (GUEST_AT.slice(0, getServiceGuests()).includes(h) && getYardCount() < SERVICE_WAIT) { const j = makeServiceJob(['van'], seed + 'povest', undefined, 0); if (j) s.jobs.push(j); } // přijel za jménem firmy nebo podle plakátu (povest.js)
    const f = s.fleet, p = getFleetPerson();
    if (f && f.st === 'on' && f.got < f.n && state.day >= f.day && (state.day > f.day || h >= FLEET_AT[f.got])) { const j = makeServiceJob(getFleetTypes(p), seed + 'smlouva', undefined, 0, undefined, false, p); if (j) { j.fleet = 1; f.got++; s.jobs.push(j); } }
    if (h === 7 && !f && l.cars && state.day >= s.fleetAt) { const can = SERVICE_PEOPLE.filter(x => x.known && getFleetTypes(x).length), who = can[baseHash(seed + 'firma') % can.length]; s.fleet = { p: who.id, n: l.cars, got: 0, done: 0, sum: 0, st: 'offer', day: 0 }; notify('AUTOSERVIS', `${who.n} nabízí smlouvu na opravu celého vozového parku.`, 'info'); }
}
// Kolik aut čeká na parkovišti. Auta ze smlouvy místo ostatním neberou.
const getYardCount = () => getServiceJobs('wait').filter(j => !j.fleet && !j.master).length;
function takeFleet(yes) {
    const s = state.service, f = s.fleet; if (!f || f.st !== 'offer') return;
    if (yes) { f.st = 'on'; f.day = state.day + 1; } else { s.fleet = null; s.fleetAt = state.day + FLEET_REST; } saveGame();
}
// Po každém předání: výdělek do knihy, jméno dílny a smlouva. Vrátí prémii.
function countServiceJob(j, sum, before) {
    const s = state.service, d = state.day, net = sum - numOr(j.cost, 0), book = x => { s.book[d] = numOr(s.book[d], 0) + x; }; book(net); for (const k in s.book) if (+k <= d - 7 || +k > d) delete s.book[k];
    const l = getNameLevel(), f = s.fleet; if (l > getNameLevel(before)) notify('AUTOSERVIS', `Mluví se o nás: ${SERVICE_NAMES[l].n.toLowerCase()}. ${l > MASTER_LEVEL ? 'Výjimečná auta pojedou častěji.' : `Přijede víc zákazníků a zaplatí o ${Math.round(SERVICE_NAMES[l].pay * 100)} % víc.`}`, 'success');
    if (!j.fleet || !f || f.st !== 'on') return 0; f.done++; f.sum += sum; if (f.done < f.n) return 0;
    const bonus = getFleetBonus(f), p = getFleetPerson(); s.fleet = null; s.fleetAt = d + FLEET_REST; book(bonus); s.earned += bonus; addMoney(bonus); state.stats.totalEarned += bonus; moveMood(p.id, FLEET_MOOD);
    notify('AUTOSERVIS', `${p.n}: všechna auta jsou hotová. Firma přidala prémii ${kc(bonus)}.`, 'success'); return bonus;
}
const getServiceWeek = () => Object.values(state.service.book).reduce((a, x) => a + x, 0);

// --- Co je vidět ---
function renderFleetDeal() {
    const f = state.service.fleet, p = getFleetPerson(); if (!p) return ''; const face = `<img src="styl/${p.id}.webp" alt="" style="background:${p.c}">`, cars = n => `${n} ${n < 5 ? 'auta' : 'aut'}`;
    if (f.st === 'offer') return `<div class="sv-fleet" style="--c:${p.c}">${face}<div><b>${p.n}</b><p>Chtěli bychom u vás nechat opravit ${cars(f.n)}. Zaplatíme každou opravu a na konci prémii ${Math.round(FLEET_BONUS * 100)} %.</p></div><div class="sv-keys"><button type="button" class="sv-main" data-k="fleet-yes">Vzít smlouvu</button><button type="button" class="sv-side" data-k="fleet-no">Teď ne</button></div></div>`;
    return `<div class="sv-fleet" style="--c:${p.c}">${face}<div><b>${p.n}</b><p>${f.got ? `Hotovo ${f.done} z ${f.n}. ${f.done ? `Prémie zatím ${kc(getFleetBonus(f))}.` : 'Auta počkají, až na ně bude čas.'}` : 'První auto přijede zítra ráno.'}</p></div></div>`;
}
function renderServiceName() {
    const s = state.service, l = getNameLevel(), now = SERVICE_NAMES[l], next = SERVICE_NAMES[l + 1], week = getServiceWeek(), left = next && Math.ceil(next.jobs - getFame());
    return `<div class="sv-name"><div><b>${now.n}</b>${week > 0 ? `<span>za týden <b class="cislo plus">+${kc(week)}</b></span>` : ''}</div>${next ? getRoad((getFame() - now.jobs) / (next.jobs - now.jobs)) : ''}<p>${next ? `Ještě ${left} ${plural(left, 'oprava', 'opravy', 'oprav')} a ${next.pay > now.pay ? `přijede víc zákazníků, platit budou o ${Math.round(next.pay * 100)} % víc než v nové dílně` : 'výjimečná auta pojedou častěji'}.` : 'Lepší jméno v kraji nikdo nemá.'}${next ? ' Za pět hvězdiček platí oprava za dvě.' : ''}</p>${renderStarLine()}<div class="sv-keys"><button type="button" class="sv-side" data-k="tab-slava">Vzkazy a stěna slávy</button></div></div>`;
}
