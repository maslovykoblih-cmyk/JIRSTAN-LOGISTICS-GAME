// ============================================================
// HVĚZDIČKY, VZKAZY A VÝJIMEČNÁ AUTA V SERVISU
// Každý zákazník nechá po opravě tři až pět hvězdiček a krátký vzkaz. Za méně než tři to není nikdy, oprava se nedá pokazit.
// Hvězdičky přidá to, co zákazník ocení: vhodné díly, práce vlastníma rukama nebo mistr z party. Podle nich roste jméno dílny (servis-jmeno.js): tři = 1 oprava, čtyři = 1,5 a pět = 2.
// Nejlepší dílna v kraji dostává výjimečná auta. Přijede jen jedno, čeká, dokud není hotové, a parta ho nechá hráči. Opravené zůstane na stěně slávy.
// Uloženo v state.service: fame = kolik oprav se počítá do jména, rate = posledních 20 hodnocení, notes = posledních 6 vzkazů { p, f, st, k, i, d }, wall = { id: { n, d, st } }, masterAt = od kterého dne může přijet další, masterDay = kdy přijelo poslední (ten den se servis věnuje jemu a ostatní za jménem nepřijedou)
// ============================================================

const STAR_FAME = { 3: 1, 4: 1.5, 5: 2 }, STAR_KEEP = 20, STAR_NOTES = 6, STAR_GOOD = 4.5, STAR_MORE = 4;  // kolik hodnocení se pamatuje, kolik vzkazů, od jakého průměru jezdí zákazníci navíc a o kolik je větší šance
const MASTER_LEVEL = 4, MASTER_REST = [7, 5, 3], MASTER_PAY = 1.25, MASTER_AT = 9;                                   // od kterého stupně dílny, za kolik dní přijede další (podle stupně), kolikrát líp platí, v kolik hodin
const STAR_SAY = {
    own: ['Majitel se do toho pustil sám. To se jen tak nevidí.', 'Díval jsem se pod ruce a učil se.', 'Opraveno rukama a s úsměvem.', 'Takhle pečlivě to doma neumím ani já.'],
    best: ['Dali tam lepší díly a je to znát.', 'Auto jede líp než nové.', 'Nešetřilo se na mně. Děkuju.', 'Tohle vydrží roky.'],
    setri: ['Přesně to, co bylo potřeba, a ani koruna navíc.', 'Poctivá cena. Přijedu zas.', 'Nic zbytečného mi nenutili.', 'Peněženka i auto jsou spokojené.'],
    mistr: ['Mechanik věděl hned, kam sáhnout.', 'To byl mistr svého oboru.', 'Hotovo dřív, než jsem dopil čaj.', 'Takové ruce by chtěl každý.'],
    zaklad: ['Jezdí to. Díky.', 'V pořádku, příště zase tady.', 'Dobrá práce.', 'Auto je zpátky a já taky.']
};
// Výjimečná auta. Modely jsou z hoste3d.js, faults = co jim může být, poprvé první, příště další.
const MASTERS = {
    hasici: { n: 'Hasiči z Jirstanova', c: '#ff8a80', trait: 'parada', faults: ['cerpadlo', 'zarovky', 'gumy'], hi: 'Dobrý den. Žebřík funguje, auto ne. Zatím máme půjčené.', back: 'Zase my. Minule jste {co} a stihli jsme i kočku na stromě.', bye: 'Kdyby hořelo, jedeme k vám první.' },
    veteran: { n: 'Veterán po dědovi', c: '#e0c9a0', trait: 'parada', faults: ['starter', 'sedacka', 'svicky'], hi: 'Je mu přes devadesát a chodí s ním celá rodina.', back: 'Minule jste {co} a děda by měl radost.', bye: 'Přijeďte se na něj podívat na sraz.' },
    svatba: { n: 'Svatební auto', c: '#ffc4dc', trait: 'stedry', faults: ['klakson', 'sterace', 'baterie'], hi: 'Svatba je až v sobotu, ale klid nemá ani auto.', back: 'Minule jste {co}. Nevěsta plakala, ale štěstím.', bye: 'Necháme vám kousek dortu.' },
    skolni: { n: 'Školní autobus', c: '#ffd66b', trait: 'povida', faults: ['topeni', 'zamek', 'okno'], hi: 'Děti prosí, ať to netrvá krátce. Mají volno.', back: 'Minule jste {co}. Děti vám namalovaly obrázek.', bye: 'Celá třída vám mává.' },
    traktor: { n: 'Traktor ze statku', c: '#a9c8ff', trait: 'setri', faults: ['gumy', 'remen', 'palivo'], hi: 'Jel jsem k vám dvě hodiny. Nespěchám, už kvůli koloně za mnou.', back: 'Minule jste {co} a pole je zorané.', bye: 'Brambory složím u vrátnice.' },
    popelari: { n: 'Popeláři', c: '#a8e6b8', trait: 'pohoda', faults: ['chladic', 'kapalina', 'klakson'], hi: 'Dobré ráno. Vlastně pro nás už odpoledne.', back: 'Minule jste {co} a ulice je zase čistá.', bye: 'Vaši popelnici bereme přednostně.' },
    cirkus: { n: 'Cirkus Karolína', c: '#ffb3a8', trait: 'povida', faults: ['kotouce', 'starter', 'sklo'], hi: 'Vážení, přijel cirkus! Jen už nemůže odjet.', back: 'Minule jste {co}. Lev od té doby klidně spí.', bye: 'Lístky do první řady jsou vaše.' }
};
const MASTER_PEOPLE = Object.entries(MASTERS).map(([id, m]) => ({ id: 'mistr_' + id, host: id, n: m.n, sign: '', c: m.c, trait: m.trait, hi: m.hi, back: m.back, bye: m.bye, types: [HOSTE[id].jako] }));

// Chybějící nebo poškozený záznam se srovná, volá prepareServiceName
function prepareStars(s) {
    const list = x => Array.isArray(x) ? x : [], star = x => x === 3 || x === 4 || x === 5, wall = s.wall && typeof s.wall === 'object' ? s.wall : {};
    s.fame = Math.max(numOr(s.fame, 0), numOr(s.done, 0)); s.rate = list(s.rate).filter(star).slice(-STAR_KEEP); s.masterAt = numOr(s.masterAt, 0); s.masterDay = numOr(s.masterDay, 0);
    s.notes = list(s.notes).filter(x => x && star(x.st) && STAR_SAY[x.k] && STAR_SAY[x.k][x.i] && SERVICE_DID[x.f] && getNotePerson(x) && Number.isFinite(x.d)).slice(-STAR_NOTES);
    s.wall = Object.fromEntries(Object.entries(wall).filter(([id, x]) => MASTERS[id] && x && Number.isFinite(x.d) && star(x.st)).map(([id, x]) => [id, { n: Math.max(1, Math.floor(numOr(x.n, 1))), d: x.d, st: x.st }]));
    s.jobs = s.jobs.filter(j => !j.master || MASTERS[j.master]);
}
const getNotePerson = x => SERVICE_PEOPLE.find(p => p.id === x.p) || MASTER_PEOPLE.find(p => p.id === x.p);
const getFame = () => Math.max(numOr(state.service.fame, 0), numOr(state.service.done, 0));
const getStarAvg = () => { const r = state.service.rate || []; return r.length ? r.reduce((a, x) => a + x, 0) / r.length : 0; };
const isStarGood = () => (state.service.rate || []).length >= 10 && getStarAvg() >= STAR_GOOD; // pár prvních hodnocení ještě nic neznamená

// Kolik hvězdiček oprava dostane a za co. Kdo šetří, ocení běžné díly, ostatní lepší.
function getJobStars(j) {
    const p = getServicePerson(j), cheap = !!p && p.trait === 'setri', parts = cheap ? !j.best : !!j.best, own = j.tip > 0, f = getCrewField(j), mistr = !own && SERVICE_CREW[j.who] && f in SERVICE_CREW[j.who].start && getCrewLevel(j.who, f) === CREW_LEVELS.length - 1;
    return { st: 3 + (parts ? 1 : 0) + (own || mistr ? 1 : 0), k: own ? 'own' : parts ? cheap ? 'setri' : 'best' : mistr ? 'mistr' : 'zaklad' };
}
// Po každém předání, volá payServiceJob. before = jméno dílny před touhle opravou
function rateServiceJob(j, before) {
    const s = state.service, { st, k } = getJobStars(j), p = getServicePerson(j), last = s.notes.filter(x => x.k === k).pop(), i = last ? (last.i + 1) % STAR_SAY[k].length : baseHash('vzkaz' + j.id) % STAR_SAY[k].length;
    s.fame = before + STAR_FAME[st]; s.rate = [...s.rate, st].slice(-STAR_KEEP); if (p) s.notes = [...s.notes, { p: p.id, f: j.fault, st, k, i, d: state.day }].slice(-STAR_NOTES);
    if (!j.master) return; const w = s.wall[j.master]; s.wall[j.master] = { n: w ? w.n + 1 : 1, d: state.day, st: Math.max(st, w ? w.st : 0) }; s.masterAt = state.day + getMasterRest();
    if (!w) notify('AUTOSERVIS', `${j.n}: fotka je na stěně slávy.`, 'gold');
}

// --- Výjimečná auta ---
const getMasterRest = () => MASTER_REST[Math.max(0, Math.min(2, getNameLevel() - MASTER_LEVEL))];
const isMasterReady = id => HOSTE[id].jako === 'van' || state.service.lift; // velké auto potřebuje zvedák
function masterHourly(h) {
    const s = state.service; if (h !== MASTER_AT || getNameLevel() < MASTER_LEVEL || state.day < s.masterAt || s.jobs.some(j => j.master)) return;
    const can = Object.keys(MASTERS).filter(isMasterReady), fresh = can.filter(id => !s.wall[id]), pool = fresh.length ? fresh : can; if (!pool.length) return;
    const id = pool[baseHash('mistr' + state.day) % pool.length], p = MASTER_PEOPLE.find(x => x.host === id), j = makeServiceJob(p.types, 'mistr' + state.day, undefined, 0, undefined, false, p); if (!j) return;
    const f = MASTERS[id].faults, n = s.wall[id] ? s.wall[id].n : 0; j.master = id; s.masterDay = state.day; j.model = HOSTE[id].n; j.fault = f[n % f.length]; j.line = n % SERVICE_WORK[j.fault].say.length; s.jobs.push(j);
    notify('AUTOSERVIS', `Přijelo výjimečné auto: ${j.n}. Počká, dokud na něj nebudeš mít čas.`, 'gold');
}
// Fotka auta: jednou se vykreslí z 3D modelu a zůstane v paměti. Bez 3D je místo ní ikona.
const hostPhotos = {};
function getHostPhoto(id) {
    if (hostPhotos[id] !== undefined) return hostPhotos[id]; const T = window.THREE; if (!T || isHallFlat(servis)) return '';
    hostPhotos[id] = ''; let gl;
    try {
        gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setSize(480, 320, false); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
        const k = new BaseKit(T), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1.5, 0.1, 80), geo = (HOSTE[id].make(k), k.geometry()), mats = [], box = new T.Box3(); scene.add(new T.HemisphereLight('#ffffff', '#8f9bb8', 2.4)); const sun = new T.DirectionalLight('#fff3dc', 2.6); sun.position.set(5, 8, 7); scene.add(sun);
        for (const n in geo) { const m = n === 'lit' || n === 'neon' ? new T.MeshBasicMaterial({ vertexColors: true }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: n === 'gloss' || n === 'glass' ? 0.35 : 0.7, ...(n === 'pane' ? { transparent: true, opacity: 0.3 } : {}) }); mats.push(m); scene.add(new T.Mesh(geo[n], m)); geo[n].computeBoundingBox(); box.union(geo[n].boundingBox); }
        const mid = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()).length(), far = size * 1.62; cam.position.set(mid.x + far * 0.62, mid.y + far * 0.22, mid.z + far * 0.75); cam.lookAt(mid); gl.render(scene, cam);
        hostPhotos[id] = gl.domElement.toDataURL('image/webp', 0.85); for (const n in geo) geo[n].dispose(); mats.forEach(m => m.dispose());
    } catch (e) { hostPhotos[id] = ''; }
    if (gl) { gl.dispose(); gl.forceContextLoss(); } return hostPhotos[id];
}
const masterFace = (id, cls = '') => { const img = getHostPhoto(id); return img ? `<img class="sv-foto ${cls}" src="${img}" alt="" style="background:${MASTERS[id].c}">` : ''; };

// --- Co je vidět ---
const starsText = n => `<span class="sv-hvezdy" role="img" aria-label="${n} z 5 hvězdiček">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
function renderStarLine() { const n = state.service.rate.length; return n ? `<p class="sv-prumer">${starsText(Math.round(getStarAvg()))} <b>${getStarAvg().toFixed(1).replace('.', ',')}</b> z posledních ${n} ${plural(n, 'opravy', 'oprav', 'oprav')}</p>` : ''; }
// Podstránka: vzkazy a stěna slávy
function renderServisFame() {
    const s = state.service, ids = Object.keys(MASTERS), got = ids.filter(id => s.wall[id]), open = getNameLevel() >= MASTER_LEVEL;
    return `${hallBack('Zákazníci')}<h2>Co píšou zákazníci</h2>${renderStarLine()}<p class="sv-sub">Hvězdičky přidají vhodné díly, oprava vlastníma rukama nebo mistr z party.${isStarGood() ? ' Kvůli tvému hodnocení jezdí víc lidí.' : ' Od průměru 4,5 přijede víc lidí.'}</p>
        <div class="sv-vzkazy">${s.notes.length ? [...s.notes].reverse().map(x => { const p = getNotePerson(x); return `<div style="--c:${p.c}"><div><b>${txt(p.n)}</b>${starsText(x.st)}</div><p>„${STAR_SAY[x.k][x.i]}“</p></div>`; }).join('') : '<p class="sv-sub">První vzkaz přijde po první opravě.</p>'}</div>
        <h2>Stěna slávy</h2><p class="sv-sub">${open ? got.length === ids.length ? 'Byli tu všichni. Rádi se vracejí.' : `Výjimečná auta přijíždějí jednou za čas. Zatím jich tu bylo ${got.length} ze ${ids.length}.` : `Výjimečná auta přijedou, až budeš ${SERVICE_NAMES[MASTER_LEVEL].n}.`}</p>
        <div class="sv-slava">${ids.map(id => { const w = s.wall[id]; return `<figure class="${w ? '' : 'neni'}" style="--c:${MASTERS[id].c}">${w ? masterFace(id) || hallIcon('auto') : hallIcon('auto')}<figcaption><b>${w ? MASTERS[id].n : 'Ještě nepřijelo'}</b>${w ? starsText(w.st) : ''}</figcaption></figure>`; }).join('')}</div>`;
}
