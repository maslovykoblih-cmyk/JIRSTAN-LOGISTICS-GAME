// ============================================================
// PŘEHLEDNĚJŠÍ SEZNAMY
// Vozy a Dílna: pás aut drží nahoře a pod ním je jen vybrané auto. Přehled: filtr a sbalené karty. Dlouhé seznamy se rozbalí na klepnutí.
// Stav hry nemění a původní vykreslování nepřepisuje, jen schovává a ukazuje to, co nakreslilo. Načíst po vozy.js.
// ============================================================
(function () {
  const $ = id => document.getElementById(id), malo = matchMedia('(max-width:768px)');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cislo = (x, jinak) => typeof x === 'number' && !isNaN(x) ? x : jinak;
  const otevrena = id => $('tab-' + id).classList.contains('active');
  // Kdykoli se seznam překreslí, uspořádá se znovu
  const hlidej = (el, fn) => { if (el) { new MutationObserver(fn).observe(el, { childList: true }); fn(); } };
  const tlacitko = (trida, text, klik) => { const b = document.createElement('button'); b.type = 'button'; b.className = trida; b.textContent = text; b.onclick = klik; return b; };

  // --- Pás aut se šipkami. Vybrané auto je společné pro Vozy i Dílnu ---
  function pas(kam, pred, zaklad) {
    const box = document.createElement('div'); box.className = 'pv-pas';
    box.innerHTML = '<button type="button" class="pv-sip" data-o="-1" aria-label="Předchozí auto">‹</button><div class="pv-rada"></div><button type="button" class="pv-sip" data-o="1" aria-label="Další auto">›</button><p class="pv-kolik"></p>';
    kam.insertBefore(box, pred);
    const rada = box.querySelector('.pv-rada'); let bylo = '', stred = null;
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const L = state.vehicles, i = L.findIndex(v => v.id === vybraneAuto());
      if (b.dataset.o) vyberAuto(L[(i + +b.dataset.o + L.length) % L.length].id); else if (b.dataset.id) vyberAuto(L.find(v => String(v.id) === b.dataset.id).id);
      const obsah = document.querySelector('.content');
      if (obsah && box.dataset.drzi) obsah.scrollTop += zaklad().getBoundingClientRect().top - box.getBoundingClientRect().bottom - 10; // nové auto se ukáže od začátku
    });
    return function kresli() {
      const L = state.vehicles || [], id = vybraneAuto(), i = L.findIndex(v => v.id === id);
      const html = L.map(v => { const znak = v.isBroken ? 'zle' : isCalling(v) || cislo(v.cond, 100) < 50 ? 'pozor' : v.job ? 'jede' : ''; return `<button type="button" data-id="${v.id}" aria-pressed="${v.id === id}" title="${esc(v.model)}"><img src="${esc(obrazekAuta(v))}" alt="">${znak ? `<i class="${znak}"></i>` : ''}<span>${esc(v.model)}</span></button>`; }).join('');
      if (html !== bylo) { const x = rada.scrollLeft; rada.innerHTML = bylo = html; rada.scrollLeft = x; box.querySelector('.pv-kolik').textContent = L.length ? `${i + 1} z ${L.length}` : ''; box.hidden = L.length < 2; }
      const b = rada.children[i]; if (b && stred !== id && rada.clientWidth) { stred = id; rada.scrollTo({ left: b.offsetLeft - (rada.clientWidth - b.offsetWidth) / 2, behavior: 'auto' }); }
      const obsah = document.querySelector('.content'); if (obsah) box.dataset.drzi = obsah.scrollTop > 60 ? '1' : '';
    };
  }

  // Ze seznamu, kde první karty jsou auta v pořadí jako ve flotile, nechá jen kartu vybraného auta
  function jenVybrane(el, stav) { const i = state.vehicles.findIndex(v => v.id === vybraneAuto()), n = state.vehicles.length; [...el.children].forEach((k, j) => k.classList.toggle('pv-skryte', !stav.vse && j < n && j !== i)); el.classList.toggle('pv-jedna', !stav.vse); }
  const casti = [];
  function sekce(tab, grid, pred, zaklad) {
    const el = $(grid), stav = { vse: false }, pane = $('tab-' + tab), kresli = pas(pane, pred(pane), () => zaklad() || el);
    const vse = tlacitko('pv-vse', '', () => { stav.vse = !stav.vse; uprav(); }); el.after(vse);
    const radit = tlacitko('pv-vse pv-radit', '', () => { carSort.on = !carSort.on; if (carSort.on) stav.vse = true; renderFleet(); uprav(); if (carSort.on) el.scrollIntoView({ block: 'start' }); }); vse.after(radit); // pořadí podle knihy aut (mzdy.js)
    const uprav = () => { radit.textContent = carSort.on ? 'Seřadit zase podle místa' : 'Seřadit podle toho, co zbylo'; radit.setAttribute('aria-pressed', carSort.on); radit.hidden = state.vehicles.length < 2; jenVybrane(el, stav); vse.textContent = stav.vse ? 'Ukázat jen vybrané auto' : 'Karty všech aut pod sebou'; vse.hidden = state.vehicles.length < 2; kresli(); };
    hlidej(el, uprav); casti.push([tab, uprav, kresli, stav]);
  }
  sekce('fleet', 'fleet-grid', () => $('vozy-hero'), () => $('vozy-hero'));
  window.addEventListener('vybrane-auto', () => casti.forEach(([, uprav]) => uprav()));
  setInterval(() => { if (!document.hidden) casti.forEach(([tab, , kresli]) => { if (otevrena(tab)) kresli(); }); }, 1000);
  // Tažením po fotce se přejde na další auto
  let od = null; const hero = $('vozy-hero');
  hero.addEventListener('touchstart', e => { od = e.target.closest('.vz-foto') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  hero.addEventListener('touchend', e => { if (!od) return; const dx = e.changedTouches[0].clientX - od[0], dy = e.changedTouches[0].clientY - od[1], L = state.vehicles, i = L.findIndex(v => v.id === vybraneAuto()); od = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) vyberAuto(L[(i + (dx < 0 ? 1 : -1) + L.length) % L.length].id); });

  // --- Přehled: filtr a sbalené karty, průběh cesty se hýbe i bez překreslení ---
  const prehled = $('overview-body'), otevrene = new Set(), FILTR = [['vse', 'Všechna', () => true], ['jede', 'Na cestě', v => v.job && !v.isBroken], ['volne', 'Volná', v => !v.job && !v.isBroken], ['resit', 'Potřebují tě', v => v.isBroken || isCalling(v) || !v.driverId || cislo(v.fuel, 100) < 15 || cislo(v.cond, 100) < 50]];
  let filtr = 'vse'; const lista = document.createElement('div'); lista.className = 'pv-filtr'; prehled.before(lista);
  const prazdno = document.createElement('p'); prazdno.className = 'pv-nic'; prazdno.textContent = 'Tady teď žádné auto není.'; prehled.after(prazdno);
  function srovnejPrehled() {
    const plati = FILTR.find(f => f[0] === filtr)[2]; let videt = 0;
    const html = FILTR.map(([id, n, f]) => `<button type="button" data-f="${id}" aria-pressed="${id === filtr}">${n} <b>${state.vehicles.filter(f).length}</b></button>`).join(''); if (lista.dataset.h !== html) { lista.innerHTML = html; lista.dataset.h = html; }
    [...prehled.children].forEach((k, i) => {
      const v = state.vehicles[i]; if (!v) return; const ano = !!plati(v); if (ano) videt++; k.classList.toggle('pv-skryte', !ano); k.classList.toggle('pv-otevrena', otevrene.has(v.id));
      if (!k.querySelector('.pv-vic')) { const b = tlacitko('pv-vic', 'Víc', () => { otevrene.has(v.id) ? otevrene.delete(v.id) : otevrene.add(v.id); srovnejPrehled(); }); k.append(b); }
      const b = k.querySelector('.pv-vic'), o = otevrene.has(v.id); b.textContent = o ? 'Míň' : 'Víc'; b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', `${o ? 'Sbalit' : 'Rozbalit'} ${v.model}`);
      const p = Math.floor(Math.max(0, Math.min(100, cislo(v.progress, 0)))), cara = k.querySelector('.vcard-progress-fill'), pct = k.querySelector('.vcard-progress-meta b'); if (cara) cara.style.width = p + '%'; if (pct && pct.textContent !== p + '%') pct.textContent = p + '%';
    });
    prazdno.hidden = videt > 0 || !state.vehicles.length;
  }
  lista.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { filtr = b.dataset.f; srovnejPrehled(); } });
  hlidej(prehled, srovnejPrehled);
  // Kdo dostal zakázku nebo dojel, tomu se karta překreslí celá, jinak jen průběh
  let otisk = ''; setInterval(() => { if (document.hidden || !otevrena('overview')) return; const o = state.vehicles.map(v => [v.id, v.driverId, v.isBroken, v.job && v.job.id, v.queue && v.queue.length]).join('|'); if (otisk && o !== otisk) renderOverview(); else srovnejPrehled(); otisk = o; }, 1000);

  // Sekce si pamatuje poslední záložku. Druhé klepnutí na otevřenou sekci vrátí na její začátek, ať se přehled neztratí za autosalonem
  document.addEventListener('click', e => {
    const b = e.target.closest('.rail-btn'); if (!b || b.getAttribute('aria-current') !== 'page') return;
    const prvni = document.querySelector('.subgroup.on .nav-btn'); if (!prvni) return;
    e.stopPropagation(); prvni.click(); document.querySelector('.content').scrollTo(0, 0);
  }, true);

  // --- Dlouhé seznamy: nejdřív jen začátek, zbytek na klepnutí ---
  function zkrat(id, mobil, stul) {
    const el = $(id); if (!el) return; let vse = false; const b = tlacitko('pv-vse', '', () => { vse = !vse; uprav(); if (!vse) el.scrollIntoView({ block: 'start' }); }); el.after(b);
    const uprav = () => { const L = [...el.children], n = malo.matches ? mobil : stul, navic = L.length - n; L.forEach((k, i) => k.classList.toggle('pv-skryte', !vse && navic > 1 && i >= n)); b.hidden = navic <= 1; b.textContent = vse ? 'Ukázat míň' : `Ukázat další (${navic})`; };
    malo.addEventListener('change', uprav); hlidej(el, uprav);
  }
  zkrat('auction-list', 6, 12); zkrat('trailers-shop', 4, 9); zkrat('overview-overseas-body', 3, 6); zkrat('overseas-shop-grid', 4, 9);
})();
