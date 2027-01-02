// Obrazovka Vozy: velká karta vybraného vozu a pás náhledů nad seznamem flotily.
// Jen zobrazuje stav hry, akce (řidič, mytí, prodej) zůstávají na kartách pod ní.
(function () {
  const tab = document.getElementById('tab-fleet'), grid = document.getElementById('fleet-grid');
  const box = document.createElement('div');
  box.id = 'vozy-hero';
  tab.insertBefore(box, grid);
  const banner = tab.querySelector('.banner');
  if (banner) banner.style.display = 'none';
  let vybrany = null, posledni = '';

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const obrazek = getCarImage; // drivers.js
  const procenta = x => Math.round(Math.max(0, Math.min(100, typeof x === 'number' && !isNaN(x) ? x : 100)));
  const barva = x => x > 65 ? 'var(--green)' : x > 35 ? 'var(--orange)' : 'var(--red)';

  function kresli() {
    const vozy = state.vehicles || [];
    const v = vozy.find(x => String(x.id) === String(vybrany)) || vozy[0];
    let html = '';
    if (v) {
      const ridic = (state.drivers || []).find(d => d.id == v.driverId);
      const [trida, stav] = v.isBroken ? ['porucha', 'Porucha'] : isCalling(v) ? ['', 'Volá, potřebuje poradit'] : v.job && v.holdUntil > getGameMinute() ? ['jede', `Stojí, pojede za ${roadTime(v.holdUntil - getGameMinute())}`] : v.job ? ['jede', `Na cestě ${Math.floor(v.progress || 0)} %`] 
        : v.handlingUntil > getGameMinute() ? ['jede', `Na moři, ještě ${Math.ceil((v.handlingUntil - getGameMinute()) / 60)} h`] : ['', 'Volný'];
      const cisla = [['Technický stav', procenta(100 - (v.wear || 0))], ['Palivo', procenta(v.fuel)], ['Čistota', procenta(v.cleanliness)]];
      html = `<div class="vz" style="--foto:url(&quot;${esc(obrazek(v))}&quot;)">
        <div class="vz-info">
          <span class="vz-stav ${trida}">${stav}</span>
          <div><h2>${esc(v.model)}</h2>
            <div class="vz-pod">${ridic ? `<button type="button" class="vz-kdo" data-kdo="${ridic.id}"><img src="${esc(getDriverPortrait(ridic))}" alt="">${driverWord(ridic)} ${esc(ridic.name)}</button>` : '<span>Bez řidiče</span>'}<span>${esc(v.job ? (v.job.cargo || 'Náklad') + ' → ' + v.job.dest : v.loc || '')}</span>${getCarColorTag(v)}${getCarLoanTag(v)}</div></div>
          <div class="vz-cisla">${cisla.map(([n, x]) => `<div><span>${n}</span><b>${x} %</b><i style="--v:${x}%;--c:${barva(x)}"></i></div>`).join('')}</div>
          <div class="vz-akce">
            <button type="button" data-jdi="auction">Najít zakázku</button>
            ${v.job ? `<button type="button" data-jet="${v.id}">Jet s ním</button>` : '<button type="button" data-jdi="workshop">Do servisu</button>'}
            <button type="button" data-sprava="${v.id}">Řidič a prodej</button>
            <button type="button" data-kabina="${v.id}">Pohodlí řidiče</button>
          </div>
        </div>
        <div class="vz-foto"><img src="${esc(obrazek(v))}" alt="${esc(v.model)}"></div>
      </div>`;
    }
    html += `<div class="vz-pas">${vozy.map(x => `<button type="button" data-vuz="${x.id}" aria-pressed="${x === v}"><img src="${esc(obrazek(x))}" alt=""><span>${getCarColorTag(x, false)}${esc(x.model)}</span></button>`).join('')}<button type="button" class="vz-plus" data-jdi="dealer">+ Koupit vůz</button></div>`;
    if (html === posledni) return; // beze změny se nepřekresluje, ať obraz nebliká
    const nove = document.createElement('div'), casti = (kde, co) => co.map(x => kde.querySelector(x)); nove.innerHTML = posledni = html;
    const pevne = ['.vz-foto', '.vz h2', '.vz-pas'], stare = casti(box, pevne), dalsi = casti(nove, pevne);
    if (stare.every((x, i) => x && dalsi[i] && x.outerHTML === dalsi[i].outerHTML)) { // stejné auto: vymění se jen změněné údaje, fotka zůstane na místě
      const promenne = ['.vz-stav', '.vz-pod', '.vz-cisla', '.vz-akce'], cile = casti(nove, promenne);
      return casti(box, promenne).forEach((x, i) => { if (x.outerHTML !== cile[i].outerHTML) x.replaceWith(cile[i]); });
    }
    const posun = box.querySelector('.vz-pas')?.scrollLeft || 0;
    box.innerHTML = html;
    box.querySelector('.vz-pas').scrollLeft = posun;
  }

  box.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.kdo) return openDriver(b.dataset.kdo);
    if (b.dataset.jet) return goWithCar(b.dataset.jet);
    if (b.dataset.kabina) return openServisCab(b.dataset.kabina);
    if (b.dataset.sprava) return openCarManage(b.dataset.sprava);
    if (b.dataset.jdi === 'workshop' && state.vehicles.length) return openServisCar(vybraneAuto());
    if (b.dataset.jdi) return switchTab(b.dataset.jdi, document.querySelector(`.nav-btn[onclick*="'${b.dataset.jdi}'"]`));
    vyberAuto(vozy_id(b.dataset.vuz));
  });
  const vozy_id = id => (state.vehicles.find(x => String(x.id) === id) || {}).id;

  // Vybrané auto je společné i pro Dílnu a pás nahoře (prehledy.js)
  window.obrazekAuta = obrazek;
  window.vybraneAuto = () => ((state.vehicles || []).find(x => String(x.id) === String(vybrany)) || (state.vehicles || [])[0] || {}).id;
  window.vyberAuto = id => { vybrany = id; kresli(); dispatchEvent(new Event('vybrane-auto')); };

  const puvodni = window.renderFleet;
  window.renderFleet = function () { puvodni.apply(this, arguments); kresli(); };
  kresli();
  setInterval(() => { if (tab.classList.contains('active') && !document.hidden) kresli(); }, 1000); // auto jede, karta to musí ukázat i bez přepnutí záložky
  // Hra začíná doma (svet.js)
  renderFleet();
  switchTab('home', document.querySelector(`.nav-btn[onclick*="'home'"]`));
})();
