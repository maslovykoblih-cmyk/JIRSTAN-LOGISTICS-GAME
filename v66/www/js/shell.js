// Nová slupka aplikace: 7 sekcí vlevo (na telefonu dole) a podzáložky nahoře.
// Herní logiku nemění. Původní tlačítka .nav-btn se jen přesunou, takže switchTab() funguje beze změny.
(function () {
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const SEKCE = [
    ['Domů', '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', ['home', 'town', 'tower', 'gate', 'workshop', 'carwash', 'warehouse', 'gas', 'overseas', 'buses', 'machines', 'tech', 'growth']],
    ['Kariéra', '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3.500 3.500 0 0 0 0-7H8a3.500 3.500 0 0 1 0-7h8"/>', ['career']],
    ['Vozy', '<path d="M2 7h11v9H2zM13 10h4l4 3v3h-8"/><circle cx="6" cy="17.500" r="1.800"/><circle cx="17" cy="17.500" r="1.800"/>', ['fleet', 'overview', 'trailers', 'dealer', 'bazaar']],
    ['Mapa', '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', ['dispatch', 'depots']],
    ['Zakázky', '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', ['auction', 'customers', 'today', 'convoy']],
    ['Lidé', '<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.700-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 010 6.500M18 14.500c2 .800 3 2.800 3 5.500"/>', ['hr']],
    ['Firma', '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>', ['bank', 'povest', 'stats', 'competition', 'achievements', 'multiplayer', 'about']],
  ];

  const bar = document.querySelector('.sidebar'), nav = bar.querySelector('.sidebar-nav'), main = document.querySelector('.main');
  const tlacitka = [...nav.querySelectorAll('.nav-btn')];
  const idZalozky = b => (b.getAttribute('onclick').match(/switchTab\('([^']+)'/) || [])[1];

  document.body.classList.add('shell');
  const rail = document.createElement('nav');
  rail.className = 'rail';
  rail.setAttribute('aria-label', 'Sekce');
  const sub = document.createElement('div');
  sub.className = 'subbar';
  nav.textContent = '';

  // Schované stránky: kód zůstává, jen se na ně nedá přijít z nabídky. Multiplayer se zatím nikam nepřipojuje.
  tlacitka.filter(b => ['multiplayer'].includes(idZalozky(b))).forEach(b => { b.hidden = true; b.style.setProperty('display', 'none', 'important'); });

  const skupiny = SEKCE.map(([nazev, ikona, zalozky]) => {
    const g = document.createElement('div');
    g.className = 'subgroup';
    zalozky.forEach(z => { const b = tlacitka.find(t => idZalozky(t) === z); if (b) g.appendChild(b); });
    nav.appendChild(g);
    const r = document.createElement('button');
    r.type = 'button';
    r.className = 'rail-btn';
    r.dataset.s = nazev;
    r.innerHTML = svg(ikona) + `<span>${nazev}</span><b hidden></b>`; // tečka: něco tu čeká na hráče (svet.js)
    const s = { nazev, g, r, posledni: g.querySelector('.nav-btn') };
    r.onclick = () => s.posledni.click();
    rail.appendChild(r);
    return s;
  });
  // Tlačítko, které by v seznamu sekcí chybělo, nesmí zmizet
  tlacitka.filter(b => !b.parentElement || !nav.contains(b)).forEach(b => skupiny[skupiny.length - 1].g.appendChild(b));

  const logo = document.createElement('img');
  logo.className = 'rail-logo';
  logo.src = 'ikona_js.webp';
  logo.alt = 'Jirstan Logistics';
  bar.querySelector('.brand').replaceWith(logo);
  sub.append(nav, bar.querySelector('.sidebar-footer'));
  bar.appendChild(rail);
  main.insertBefore(sub, main.querySelector('.content'));
  main.querySelector('.top-bar').prepend(document.getElementById('goal-bar')); // cíl a peníze jsou v jednom řádku

  // Aktivní sekce se odvozuje z otevřené záložky, ať ji otevřel kdokoli
  function sync() {
    const pane = document.querySelector('.tab-pane.active');
    if (!pane) return;
    const id = pane.id.slice(4);
    const b = tlacitka.find(t => idZalozky(t) === id);
    skupiny.forEach(s => {
      const on = !!b && s.g.contains(b);
      s.g.classList.toggle('on', on);
      s.r.classList.toggle('on', on);
      if (on) { document.body.dataset.sekce = s.nazev; s.r.setAttribute('aria-current', 'page'); s.posledni = b; b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
      else s.r.removeAttribute('aria-current');
    });
    document.body.dataset.tab = id;
    if (typeof base3d !== 'undefined' && base3d.box) fitBaseHeight(); // záložky teď můžou mít jiný počet řádků, scéna základny se srovná hned, ne až po překreslení
  }
  const hlidac = new MutationObserver(sync);
  document.querySelectorAll('.tab-pane').forEach(p => hlidac.observe(p, { attributes: true, attributeFilter: ['class'] }));
  sync();
})();
