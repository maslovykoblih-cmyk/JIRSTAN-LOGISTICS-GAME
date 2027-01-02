// ============================================================
// POLEP AUT: hráč vybere tvar a barvu pro celou firmu, nebo jen pro jedno auto
// Tvary a barvy kreslí cedule3d.js (WRAP_SHAPES, WRAP_COLORS, paintWrap). Tady je výběr na stránce Pověst a náhled. Je zadarmo a je jen pro radost.
// state.polep = { tvar, barva, stridat }, jedno auto může mít vlastní v.polep = { tvar, barva }. Bez výběru jsou oranžové šipky.
// ============================================================

const polepView = { car: '' }; // prázdné = celá firma, jinak číslo auta
const getPolepCar = () => polepView.car && state.vehicles.find(v => String(v.id) === polepView.car) || null;
const isPolep = x => !!(x && WRAP_SHAPES[x.tvar] && WRAP_COLORS[x.barva]);
function getPolep() { const p = state.polep; if (isPolep(p)) return p; return state.polep = { ...WRAP_PICK, stridat: !!(p && p.stridat) }; }
// Na které auto jde celý polep. Ostatní (sklápěče, sólo tahače) nosí jen znak na dveřích.
const hasPolepSide = v => (getWrapList(v) || []).some(p => p[0].endsWith('Pruh')) || !!(v.trailer && getWrapList({ ...v, trailer: v.trailer.n }, 'trailer'));
function openPolep(id = '') { polepView.car = String(id); openRenown('polep'); }

function clickPolep(k) {
    const [what, a, ...rest] = k.split('-'); if (what !== 'polep') return false;
    const car = getPolepCar(), val = rest.join('-');
    if (a === 'auto') polepView.car = val;
    else if (a === 'stridat') getPolep().stridat = !getPolep().stridat;
    else if (a === 'firma') { if (car) delete car.polep; }
    else if (a === 'tvar' && WRAP_SHAPES[val] || a === 'barva' && WRAP_COLORS[val]) { if (car) car.polep = { ...(isPolep(car.polep) ? car.polep : WRAP_PICK), ...pickParts(car), [a]: val }; else getPolep()[a] = val; }
    else return false;
    saveGame(); return true;
}
// Co má auto právě na sobě
function pickParts(v) { const [tvar, barva] = getWrapPick(v).split('-'); return { tvar, barva }; }

function getPolepHtml() {
    const firm = getPolep(), car = getPolepCar(), now = car ? pickParts(car) : firm, own = car && isPolep(car.polep), pick = (k, v, on, html, more = '') => `<button type="button" data-pv="polep-${k}-${v}" aria-pressed="${on}" ${more}>${html}</button>`, cars = state.vehicles.filter(hasPolepSide);
    return `<section class="pv-blok pm-vyber po-vyber"><h2>Tvar</h2><div class="po-tvary">${Object.entries(WRAP_SHAPES).map(([id, x]) => pick('tvar', id, now.tvar === id, `<canvas data-polep="${id}-${now.barva}" width="508" height="153" aria-hidden="true"></canvas><span>${x[0]}</span>`)).join('')}</div>
            <h2>Barva</h2><div class="po-barvy">${Object.entries(WRAP_COLORS).map(([id, x]) => pick('barva', id, now.barva === id, `<i aria-hidden="true"><u style="background:${x[1]}"></u><u style="background:${x[2]}"></u><u style="background:${x[3]}"></u></i><span>${x[0]}</span>`)).join('')}</div></section>
        <section class="pv-blok po-nahled"><div class="po-auto"><canvas data-polep="${now.tvar}-${now.barva}" data-jmeno="1" width="1016" height="306" role="img" aria-label="Bok auta: ${WRAP_SHAPES[now.tvar][0].toLowerCase()}, ${WRAP_COLORS[now.barva][0].toLowerCase()}"></canvas></div>
            <p>${car ? own ? `${txt(car.model)} má vlastní polep.` : `${txt(car.model)} má polep jako celá firma. Vyber tvar nebo barvu a bude mít vlastní.` : firm.stridat ? 'Každé auto má jiný tvar, barva je stejná.' : 'Takhle jezdí celá firma. Polep je zadarmo a změníš ho kdykoli.'}</p>
            ${car ? own ? '<button type="button" class="btn" data-pv="polep-firma-x">Vrátit polep firmy</button>' : '' : `<button type="button" class="btn" data-pv="polep-stridat-x" aria-pressed="${!!firm.stridat}">${firm.stridat ? 'Všem stejný tvar' : 'Každému autu jiný tvar'}</button>`}</section>
        ${cars.length ? `<section class="pv-blok pm-vyber po-pro"><h2>Pro koho</h2><div class="pm-kdo">${pick('auto', '', !car, '<img src="logo_jirstan.png" alt="" class="firma" style="--c:#ffc933"><span>Celá firma</span>')}${cars.map(v => pick('auto', txt(v.id), car === v, `<img src="${txt(getCarImage(v))}" alt="" style="--c:#8fd3ff" onerror="imgFallback(this)"><span>${txt(v.model)}${isPolep(v.polep) ? ' ★' : ''}</span>`)).join('')}</div></section>` : ''}`;
}
// Plátna na stránce. Jméno firmy je z obrázku s nápisy, kreslí se, až se načte.
function drawPolep(box) {
    box.querySelectorAll('canvas[data-polep]').forEach(c => {
        if (c.dataset.hotovo === c.dataset.polep) return; c.dataset.hotovo = c.dataset.polep;
        const [x, y, w, h] = WRAP_PARTS.dodavkaPruh, q = c.getContext('2d'), k = c.width / w, [tvar, barva] = c.dataset.polep.split('-'); q.setTransform(k, 0, 0, k, -x * k, -y * k); q.clearRect(x, y, w, h); paintWrap(q, tvar, barva);
        if (!c.dataset.jmeno) return; const i = new Image(), [a, b, e, f] = WRAP_PARTS.jmeno; i.onload = () => { q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(i, a, b, e, f, c.width * 0.27, c.height * 0.12, c.width * 0.62, c.width * 0.62 * f / e); }; i.src = wrapPic.src;
    });
}
