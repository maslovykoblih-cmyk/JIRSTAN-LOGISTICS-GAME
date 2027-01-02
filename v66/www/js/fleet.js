// --- VYKRESLOVACÍ FUNKCE A AKCE ---

function renderOverview() { 
    const container = document.getElementById('overview-body'); 
    const containerOv = document.getElementById('overview-overseas-body');
    if(!container || !containerOv) return; 
    
    container.innerHTML = state.vehicles.map(v => { 
        const d = (state.drivers && Array.isArray(state.drivers)) ? state.drivers.find(x => x.id == v.driverId) : null; 
        
        let prog = (typeof v.progress === 'number' && !isNaN(v.progress)) ? Math.floor(Math.max(0, Math.min(100, v.progress))) : 0;
        let fuelVal = (typeof v.fuel === 'number' && !isNaN(v.fuel)) ? Math.floor(Math.max(0, Math.min(100, v.fuel))) : 100;
        let energyVal = d ? ((typeof d.energy === 'number' && !isNaN(d.energy)) ? Math.floor(Math.max(0, Math.min(100, d.energy))) : 100) : 0;
        let moraleVal = d ? ((typeof d.morale === 'number' && !isNaN(d.morale)) ? Math.floor(Math.max(0, Math.min(100, d.morale))) : 100) : 0;

        let acts = ''; 
        if (d && !v.job) acts += `<button class="vcard-btn vcard-btn-sleep" onclick="forceRest(${d.id})">Odpočinout</button>`; 
        if (d && !v.job && d.energy < 100) acts += `<button class="vcard-btn vcard-btn-coffee" onclick="giveCoffee(${d.id})">Káva (5 tisíc)</button>`;
        if (v.queue && v.queue.length > 0) acts += `<button class="vcard-btn vcard-btn-cancel" onclick="clearQueue(${v.id}, 'truck')">Zrušit frontu</button>`;

        let dTitle = "";
        if(d) {
            if(d.level >= 20) dTitle = '<span class="driver-badge badge-master">Mistr</span>';
            else if (d.level >= 10) dTitle = '<span class="driver-badge badge-elite">Elita</span>';
            else dTitle = `<span class="driver-badge badge-lvl">Úroveň ${d.level}</span>`;
        }

        let typeLabel = (v.type || 'van').toUpperCase();
        let dbCar = (typeof CAR_DB !== 'undefined') ? (CAR_DB.find(x => x.model === v.model) || CAR_DB.find(x => x.cat === v.type)) : null;
        let fallbackImg = v.type === 'semi' ? 'semi_scania.jpg' : (v.type === 'solo' ? 'solo_iveco.jpg' : 'van_fiat.jpg');
        let imgSrc = getCarImage(v);

        let isAutoDisp = isDispatched(v);
        let autoDispBtn = `<button class="${isAutoDisp ? 'vcard-btn-disp-on' : 'vcard-btn-disp-off'}" onclick="toggleVehicleAutoDispatch(${v.id})" title="Kdo autu vybírá zakázky">${isAutoDisp ? 'Vybírá dispečer' : 'Vybíráš ty'}</button>`; if (!isDispatcherOn()) autoDispBtn = '';

        return `
        <div class="vehicle-glass-card">
          <!-- 1. LEVÁ ČÁST: Obrázek, model, řidič, auto-disp toggle -->
          <div class="vcard-left">
            <div class="vcard-img-wrap">
              <img src="${imgSrc}" class="vehicle-img" onerror="this.onerror=null; this.src='${fallbackImg}';">
              <span class="vcard-type-tag">${typeLabel}${v.trailer ? ' + návěs' : ''}</span>
            </div>
            <div class="vcard-identity">
              <div class="vcard-model">${jit('auto', v.id, v.model)}</div>
              <div class="vcard-driver">
                ${d ? `<img class="driver-face" src="${txt(getDriverPortrait(d))}" alt="" onerror="imgFallback(this)">` : '<span class="driver-icon">👤</span>'}
                ${d ? `<span class="driver-name">${jit('ridic', d.id, d.name)}</span> ${dTitle}` : '<span class="no-driver-alert">Bez řidiče</span>'}
              </div>
              ${autoDispBtn}
            </div>
          </div>

          <!-- 2. STŘEDNÍ ČÁST: Trasa a Masivní zaoblený Progress Bar -->
          <div class="vcard-center">
            <div class="vcard-route-header">
              ${v.job ? `
                <div class="route-path">
                  <span class="route-city">🚩 ${v.job.from || getTripStart(v)}</span>
                  <span class="route-arrow">➔</span>
                  <span class="route-city dest">🏁 ${jit('jizda', v.id, v.job.dest)}</span>
                </div>
                <div class="route-details">
                  <span class="route-cargo">${v.job.isBlackMarket ? '☠️ Tajný náklad' : '📦 ' + (v.job.cargo || 'Zakázka')}</span>
                  <span class="route-reward">+${getExpectedPay(v).toLocaleString('cs-CZ')} Kč</span>
                </div>
                ${renderDeadline(v)}
              ` : `
                <div class="route-idle">
                  <span class="pulse-dot-green"></span>
                  <span class="idle-text">Čeká v depu na zakázku (${v.loc || getHomeCity(v)})</span>
                </div>
              `}
            </div>

            <!-- Masivní zakulacený Progress bar -->
            <div class="vcard-progress-box">
              <div class="vcard-progress-bar">
                <div class="vcard-progress-fill ${v.job ? (v.job.isBlackMarket ? 'fill-bm' : 'fill-route') : 'fill-empty'}" style="width:${prog}%">
                  ${v.job ? '<span class="progress-tip-glow"></span>' : ''}
                </div>
              </div>
              <div class="vcard-progress-meta">
                <span>${v.job ? 'Postup přepravy' : 'Status vozu: Volné'}</span>
                <b>${prog}%</b>
              </div>
            </div>

            <div class="sp-row">${(v.queue && v.queue.length > 0) ? `
              <div class="vcard-queue-badge">
                <span>📋 Ve frontě: <b>${v.queue.length} zakáz${v.queue.length === 1 ? 'ka' : v.queue.length < 5 ? 'ky' : 'ek'}</b></span>
              </div>
            ` : ''}${getCarKeys(v)}</div>
          </div>

          <!-- 3. PRAVÁ ČÁST: Kompaktní pill-bary (Nádrž, Energie, Morálka) -->
          <div class="vcard-right">
            <!-- Nádrž -->
            <div class="stat-pill-item">
              <div class="pill-title-row">
                <span class="pill-label">Nádrž</span>
                <span class="pill-val">${fuelVal}%</span>
              </div>
              <div class="pill-track">
                <div class="pill-fill fill-fuel" style="width:${fuelVal}%"></div>
              </div>
            </div>

            <!-- Energie -->
            <div class="stat-pill-item">
              <div class="pill-title-row">
                <span class="pill-label">Energie</span>
                <span class="pill-val" style="color:${d && energyVal > 50 ? 'var(--green)' : 'var(--red)'}">${d ? energyVal + '%' : '-'}</span>
              </div>
              <div class="pill-track">
                <div class="pill-fill ${energyVal > 50 ? 'fill-energy' : 'fill-danger'}" style="width:${d ? energyVal : 0}%"></div>
              </div>
            </div>

            <!-- Morálka -->
            <div class="stat-pill-item">
              <div class="pill-title-row">
                <span class="pill-label">Nálada</span>
                <span class="pill-val">${d ? moraleVal + '%' : '-'}</span>
              </div>
              <div class="pill-track">
                <div class="pill-fill fill-morale" style="width:${d ? moraleVal : 0}%"></div>
              </div>
            </div>
          </div>

          <!-- 4. KRAJNÍ PRAVÁ ČÁST: Akce -->
          <div class="vcard-actions">
            ${acts || '<div class="vcard-status-badge">Pracuje</div>'}
          </div>
        </div>
        `;
    }).join(''); 
    
    // ZÁMOŘÍ V OVERVIEW
    let ovHtml = '';
    const renderOvCard = (v, isShip) => {
        let prog = (typeof v.progress === 'number' && !isNaN(v.progress)) ? Math.floor(Math.max(0, Math.min(100, v.progress))) : 0;
        let fuelVal = (typeof v.fuel === 'number' && !isNaN(v.fuel)) ? Math.floor(Math.max(0, Math.min(100, v.fuel))) : 100;
        let condVal = (typeof v.cond === 'number' && !isNaN(v.cond)) ? Math.floor(Math.max(0, Math.min(100, v.cond))) : 100;
        
        let dbShip = (typeof SHIP_DB !== 'undefined') ? SHIP_DB.find(x => x.model === v.model) : null;
        let dbPlane = (typeof PLANE_DB !== 'undefined') ? PLANE_DB.find(x => x.model === v.model) : null;
        let fallbackOvImg = isShip ? 'ship_container.jpg' : 'plane_747.jpg';
        let ovImg = v.img || (isShip ? (dbShip ? dbShip.img : fallbackOvImg) : (dbPlane ? dbPlane.img : fallbackOvImg));

        let acts = (v.queue && v.queue.length > 0) ? `<button class="vcard-btn vcard-btn-cancel" onclick="clearQueue(${v.id}, '${isShip?'ship':'plane'}')">Zrušit frontu</button>` : '';
        if (isShip && v.job && v.awaitingUnload) acts = `<button class="btn btn-green btn-sm" onclick="showShipUnloadModal('${v.id}')">Vyložit náklad</button>` + acts;
        
        return `
        <div class="vehicle-glass-card overseas-glass-card">
          <!-- 1. LEVÁ ČÁST -->
          <div class="vcard-left">
            <div class="vcard-img-wrap">
              <img src="${ovImg}" class="vehicle-img" onerror="this.onerror=null; this.src='${fallbackOvImg}';">
              <span class="vcard-type-tag" style="background:rgba(0,212,255,0.7); color:#ffffff">${isShip ? 'Loď' : 'Letadlo'}</span>
            </div>
            <div class="vcard-identity">
              <div class="vcard-model" style="color:${isShip ? '#00d4ff' : '#ffffff'}">${v.model}</div>
              <div class="vcard-driver">
                <span class="driver-name" style="color:var(--text-muted)">🛡️ Automatická Posádka</span>
              </div>
            </div>
          </div>

          <!-- 2. STŘEDNÍ ČÁST -->
          <div class="vcard-center">
            <div class="vcard-route-header">
              ${v.job ? `
                <div class="route-path">
                  <span class="route-city">🚩 ${v.job.from || (isShip ? 'Rotterdam' : 'Praha')}</span>
                  <span class="route-arrow">➔</span>
                  <span class="route-city dest">🏁 ${jit('jizda', v.id, v.job.dest)}</span>
                </div>
                <div class="route-details">
                  <span class="route-cargo">📦 ${v.job.cargo || (isShip ? 'Zámořský kontejner' : 'Expresní letecký náklad')}</span>
                  <span class="route-reward" style="color:var(--cyan)">+${getExpectedPay(v).toLocaleString('cs-CZ')} Kč</span>
                </div>
                ${renderDeadline(v)}
              ` : `
                <div class="route-idle">
                  <span class="pulse-dot-cyan"></span>
                  <span class="idle-text">${v.isBroken ? 'Porucha, čeká na servis' : v.handlingUntil > getGameMinute() ? `Příprava na další cestu, ještě ${Math.ceil((v.handlingUntil - getGameMinute()) / 60)} h` : `V ${isShip ? 'přístavu' : 'hangáru'} připraven k plavbě/letu`}</span>
                </div>
              `}
            </div>

            <!-- Masivní zaoblený Progress Bar -->
            <div class="vcard-progress-box">
              <div class="vcard-progress-bar">
                <div class="vcard-progress-fill ${v.job ? 'fill-overseas' : 'fill-empty'}" style="width:${prog}%">
                  ${v.job ? '<span class="progress-tip-glow" style="background:#00e5ff; box-shadow:0 0 10px #00e5ff"></span>' : ''}
                </div>
              </div>
              <div class="vcard-progress-meta">
                <span>${v.job ? (isShip ? 'Průběh plavby' : 'Průběh letu') : 'Status: Kotví / V hangáru'}</span>
                <b>${prog}%</b>
              </div>
            </div>
          </div>

          <!-- 3. PRAVÁ ČÁST -->
          <div class="vcard-right">
            <div class="stat-pill-item">
              <div class="pill-title-row">
                <span class="pill-label">Palivo</span>
                <span class="pill-val">${fuelVal}%</span>
              </div>
              <div class="pill-track">
                <div class="pill-fill fill-fuel" style="width:${fuelVal}%"></div>
              </div>
            </div>

            <div class="stat-pill-item">
              <div class="pill-title-row">
                <span class="pill-label">Stav</span>
                <span class="pill-val" style="color:${condVal < 50 ? 'var(--red)' : 'var(--green)'}">${condVal}%</span>
              </div>
              <div class="pill-track">
                <div class="pill-fill ${condVal > 50 ? 'fill-morale' : 'fill-danger'}" style="width:${condVal}%"></div>
              </div>
            </div>
          </div>

          <!-- 4. KRAJNÍ PRAVÁ ČÁST -->
          <div class="vcard-actions">
            ${acts || '<div class="vcard-status-badge">Plavba nebo let</div>'}
          </div>
        </div>
        `;
    };
    state.ships.forEach(s => ovHtml += renderOvCard(s, true));
    state.planes.forEach(p => ovHtml += renderOvCard(p, false));
    containerOv.innerHTML = ovHtml || '<div style="text-align:center; padding:30px; color:var(--text-muted); font-style:italic; background:rgba(30,35,45,0.4); border-radius:16px; border:1px solid rgba(255,255,255,0.06)">Zámořská divize zatím nevlastní žádné lodě ani letadla.</div>';
}

function clearQueue(vid, type) {
    let arr = state.vehicles;
    if(type === 'ship') arr = state.ships;
    if(type === 'plane') arr = state.planes;
    
    const v = arr.find(x => x.id == vid);
    if (v && v.queue && v.queue.length > 0) {
        state.offers.push(...v.queue.filter(j => !releaseRide(j))); // zboží se vrátí do skladu, objednávky k zákazníkům a smlouvám, zbytek na burzu (freight.js)
        v.queue = [];
        notify("PLÁNOVAČ", `Fronta pro ${v.model} byla zrušena. Zakázky zase čekají tam, kde byly, zboží je ve skladu.`, "info");
        renderOverview(); renderDispatch(); renderAuction(); renderCustomers(); saveGame();
    }
}

function forceRest(did) { const d = state.drivers.find(x=>x.id==did); if(d) { const absTime = state.day * 1440 + state.hour * 60 + state.minute; const hours = getSleepHours(8, getDriverCar(d)); d.restUntil = absTime + (hours * 60); d.energy = 100; notify("ODPOČINEK", `${d.name} ${bySex(d, 'poslán', 'poslána')} spát na ${hours} hodin.`, "info"); renderOverview(); renderHR(); saveGame(); } }

function giveCoffee(did) {
    if(state.money >= 5000) {
        addMoney(-5000);
        let d = state.drivers.find(x=>x.id==did);
        if(d) {
            d.energy = Math.min(100, d.energy + 30);
            notify("KÁVA", `${d.name} ${bySex(d, 'doplnil', 'doplnila')} energii energetickým drinkem!`, "info");
            renderOverview(); renderHR(); saveGame();
        }
    } else {
        notify("CHYBA", "Na kávu chybí peníze.", "warning");
    }
}

function renderDispatch() { 
    const el = document.getElementById('dispatch-grid'); if (!el) return; renderNow();
    let active = [];
    state.vehicles.forEach(v => { if(v.job) active.push({...v, vCat: 'truck'}) });
    state.ships.forEach(s => { if(s.job) active.push({...s, vCat: 'ship'}) });
    state.planes.forEach(p => { if(p.job) active.push({...p, vCat: 'plane'}) });
    
    const crew = v => v.vCat === 'ship' ? 'Lodní posádka' : v.vCat === 'plane' ? 'Piloti a obsluha' : (state.drivers.find(x => String(x.id) === String(v.driverId)) || { name: 'Bez řidiče' }).name;
    const part = v => Math.floor(Math.max(0, Math.min(100, numOr(v.progress, 0)))), rows = active.map(v => {
        const rest = (v.queue || []).length, then = rest ? ` · potom ${v.queue[0].dest}${rest > 1 ? ` a ještě ${rest - 1}×` : ''}` : '', bad = v.isBroken ? 'Stojí s poruchou' : v.job.isBlackMarket ? 'Nelegální náklad' : '';
        return getRow({ tab: v.vCat === 'truck' ? 'fleet' : 'overseas', img: v.vCat === 'truck' ? getCarImage(v) : '', t: v.model, s: `→ ${v.job.dest}, ${bad ? bad.toLowerCase() : String(v.job.cargo || 'zboží').replace('⭐ VIP ', '★ VIP ')}${then}`, cls: `on-map${bad ? ' zle' : ''}`, attr: `title="${txt(crew(v))}. Ukázat na mapě" data-ride="${v.vCat}:${txt(v.id)}" onclick="showOnMap('${v.vCat}', '${txt(v.id)}')"`, more: '<span class="ms-line"><i></i></span>', end: '<span class="ms-proc"></span>' });
    });
    const html = rows.length ? `<div class="radky">${rows.join('')}</div>` : '<div class="ms-none"><b>Teď nikdo nejede.</b> Vyber autu zakázku a uvidíš ho tady i na mapě.<br><button type="button" class="btn btn-green" onclick="openTab(\'auction\'); showMyOffers()">Najít zakázku</button></div>';
    if (el.dataset.html !== html) { // jede se dál, řádky zůstanou stát a mění se jen čísla, takže klepnutí nikdy nemine
        const on = el.contains(document.activeElement) && document.activeElement.dataset.ride; el.dataset.html = html; el.innerHTML = html;
        if (on) { const b = [...el.querySelectorAll('.on-map')].find(x => x.dataset.ride === on); if (b) b.focus({ preventScroll: true }); }
    }
    el.querySelectorAll('.on-map').forEach((b, i) => { const p = part(active[i]) + ' %'; if (b.dataset.p === p) return; b.dataset.p = p; b.querySelector('.ms-proc').textContent = p; b.querySelector('.ms-line i').style.width = part(active[i]) + '%'; });
}

function renderFleet() {
    const el = document.getElementById('fleet-grid');
    if (!el) return;
    const sorted = sortByNet(state.vehicles);
    el.innerHTML = state.vehicles.map(v => {
        const drOpts = state.drivers.map(dr => `<option value="${dr.id}" ${dr.id == v.driverId ? 'selected' : ''}>${dr.name}</option>`).join('');
        
        let wearColor = v.wear > 80 ? 'var(--red)' : (v.wear > 50 ? 'var(--orange)' : 'var(--green)');
        let wearText = `Opotřebení: <b style="color:${wearColor}">${Math.floor(v.wear)}%</b>`;
        
        let cleanliness = v.cleanliness !== undefined ? v.cleanliness : 100;
        let cleanlinessColor = cleanliness > 65 ? 'var(--green)' : (cleanliness > 35 ? 'var(--orange)' : 'var(--red)');
        let cleanlinessText = `Čistota: <b style="color:${cleanlinessColor}">${Math.floor(cleanliness)}%</b>`;
        
        let partsText = v.partQuality === 'cheap' ? '<span style="color:var(--red)">Levné (Druhovýroba)</span>' : (v.partQuality === 'premium' ? '<span style="color:var(--green)">Prémiové</span>' : 'Standardní');
        
        let statusHtml = '';
        if (v.isBroken) {
            statusHtml = `<div style="color:var(--red); font-weight:bold; margin-bottom:10px; animation:blink 1.5s infinite">Stojí s poruchou</div>
                          <button class="btn btn-red btn-sm" onclick="towToZajezd(${v.id})" style="width:100%; margin-bottom:10px; font-family:'Orbitron'">Odtáhnout do Jirstanova (${getTowPrice().toLocaleString('cs-CZ')} Kč)</button>`;
        }
        
        let washBtn = `<button class="btn btn-sm btn-teal btn-wash-action" data-id="${v.id}" style="margin-top:10px; width:100%;">Umýt (${getWashPrice().toLocaleString('cs-CZ')} Kč)</button>`;
        
        const dbCar = { img: getCarImage(v) };
        const imgHtml = dbCar.img ? `<img src="${dbCar.img}" class="card-img" onerror="imgFallback(this)">` : `<div class="card-img" style="background:#111; display:flex; align-items:center; justify-content:center; color:#555;">🚗 Bez obrázku</div>`;
        
        const book = getCarBook(v), order = carSort.on ? sorted.indexOf(v) : 0;
        return `<div class="card" style="${v.isBroken ? 'border: 2px solid var(--red);' : ''}${order ? `order:${order};` : ''}">
                    ${imgHtml}
                    <div class="card-body">
                        <h3 style="margin:0; color:var(--blue)">${v.model}</h3>${getCarColorTag(v)}
                        <div class="fl-dup" style="font-size:12px; color:var(--text-muted); margin-bottom:6px; margin-top:5px">${{ van: 'Dodávka', solo: 'Nákladní auto', semi: 'Tahač' }[v.type] || 'Auto'}</div>
                        <div style="font-size:12px; margin-bottom:6px"><span class="fl-dup">${cleanlinessText} | </span>Díly: <b>${partsText}</b></div>
                        ${v.job ? `<div style="font-size:12px; margin-bottom:6px">📦 ${v.job.cargo || 'Náklad'} → <b>${v.job.dest}</b> (${Math.floor(v.progress || 0)} %)${renderDeadline(v)}</div>` : ''}
                        <div class="fl-dup" style="font-size:12px; margin-bottom:10px">${wearText}</div>
                        <div class="mz-card"><b>${!book.hours ? 'Výdělek se začíná počítat' : book.net < 0 ? `Za týden chybí ${kc(-book.net)}` : `Za týden zbylo ${kc(book.net)}`}</b>${getBookBar(book)}<small>${getBookNote(book)}</small></div>
                        ${statusHtml}
                        <label class="fl-kdo">Kdo v něm jezdí</label><select style="width:100%; padding:10px; background:rgba(0,0,0,0.5); color:white; border:1px solid var(--border-light); border-radius:6px; font-family:'Inter'; margin-bottom:10px;" onchange="assignDriver(${v.id}, this.value)" ${v.isBroken ? 'disabled' : ''}>
                            <option value="">- Vyber řidiče -</option>
                            ${drOpts}
                        </select>
                        ${washBtn}
                        <button class="btn btn-red" style="margin-top:10px; width:100%;" onclick="sellCar(${v.id})" ${v.job || v.isBroken || getSellBlockReason(v) ? 'disabled' : ''}>${getSellBlockReason(v) ? getSellBlockReason(v) : `PRODAT DO BAZARU (${getVehicleSellPrice(v).toLocaleString('cs-CZ')} Kč)`}</button>${v.job ? `<button class="btn btn-dark" style="margin-top:8px; width:100%;" onclick="setStayHome('${v.id}', ${!v.stayHome})">${v.stayHome ? 'Po návratu zůstane doma. Zrušit' : 'Po návratu nechat doma'}</button>` : ''}
                    </div>
                </div>`;
    }).join('');
}

// Cena nového vozu podle modelu (ceník, aukce, bazar osobních aut)
function getVehicleBasePrice(v) {
    const inCatalog = CAR_DB.find(x => x.model === v.model) || LUXURY_AUCTION_VEHICLES.find(x => x.model === v.model);
    if (inCatalog) return inCatalog.price;
    const flip = FLIP_CAR_DB.find(x => String(v.model).endsWith(x.n));
    if (flip) return flip.basePrice;
    return v.price || v.buyPrice || 250000;
}

// Výkupní cena: nejvýš 60 % ceníku, míň za špatný stav a opotřebení a vždy pod cenou, za kterou jsi vůz koupil
function getVehicleSellPrice(v) {
    const cond = Math.max(0, Math.min(100, numOr(v.cond, 100))) / 100;
    const wear = Math.max(0, Math.min(100, numOr(v.wear, 0))) / 100;
    let price = getVehicleBasePrice(v) * 0.60 * (0.30 + 0.70 * cond) * (1 - 0.30 * wear);
    if (v.buyPrice > 0) price = Math.min(price, v.buyPrice * 0.90);
    return Math.max(5000, Math.floor(price));
}

// Proč vůz prodat nejde (prázdný text = jde)
function getSellBlockReason(v) {
    if (state.vehicles.length <= 1) return 'Poslední vůz nejde prodat';
    const loans = (state.loans && state.loans.dev) || [];
    if (loans.some(l => String(l.collateralVehicleId) === String(v.id))) return 'Vůz ručí za úvěr';
    return '';
}

function assignDriver(vid, did) { const v = state.vehicles.find(x => String(x.id) === String(vid)); if(v) v.driverId = did ? parseInt(did) : null; saveGame(); renderOverview(); renderFleet(); }
// Auto po návratu zůstane doma, aby šlo vyměnit řidiče nebo ho prodat. Co má slíbené ve frontě, to nejdřív doveze.
function setStayHome(vid, on) { const v = state.vehicles.find(x => String(x.id) === String(vid)); if (!v) return; if (on) v.stayHome = true; else delete v.stayHome; saveGame(); renderFleet(); }
function sellCar(vid) { const v = state.vehicles.find(x => String(x.id) === String(vid)); if (!v) return; if (v.job) return notify("CHYBA", "Auto je na cestě!", "warning"); const blocked = getSellBlockReason(v); if (blocked) return notify("PRODEJ", blocked === 'Vůz ručí za úvěr' ? "Vůz ručí za rozvojový úvěr. Nejdřív úvěr splať." : "Poslední vůz flotily prodat nejde, firma by neměla čím jezdit.", "warning"); const price = getVehicleSellPrice(v); state.vehicles = state.vehicles.filter(x => String(x.id) !== String(vid)); addMoney(price, 'asset'); notify("PRODEJ", `${v.model} prodán do bazaru za ${price.toLocaleString('cs-CZ')} Kč.`, "success"); SysLog('FLOTILA', `💰 Prodán vůz ${v.model} za ${price.toLocaleString('cs-CZ')} Kč.`); renderAll(); saveGame(); }

function towToZajezd(vid) {
    let v = state.vehicles.find(x => x.id == vid);
    if (!v) return;
    
    const cost = getTowPrice();
    if (state.money >= cost) {
        addMoney(-cost); addBook(v, 'r', cost);
        if (v.job) complain(REP_CONTRACT_FAIL, 'náklad z porouchaného auta nedorazil'); // Nedoručená zakázka kvůli poruše
        v.isBroken = false;
        v.wear = 0;
        v.cond = 30; // low cond, must be repaired in Workshop
        v.loc = getHomeCity(v);
        v.job = null;
        v.progress = 0;
        dropFarRides(v);
        notify("ODTAHOVKA", `Vozidlo ${v.model} odtaženo do Autodílny Jirstanov. Opotřebení resetováno. Proveď opravu stavu!`, "success");
        pushToTicker(`<b>ODTAHOVKA:</b> ${v.model} odtaženo do Jirstanova (-${cost.toLocaleString('cs-CZ')} Kč).`, "success");
        renderFleet();
        renderWorkshop();
        saveGame();
    } else {
        notify("FINANCE", `Nemáš ${cost.toLocaleString('cs-CZ')} Kč na odtahovou službu!`, "warning");
    }
}

// --- ZÁMOŘÍ RENDERING (V4.0) ---
function renderOverseas() {
    const elMy = document.getElementById('overseas-my-grid');
    const elShop = document.getElementById('overseas-shop-grid');
    if (!elMy || !elShop) return;
    renderBranch();

    elMy.innerHTML = [
        ...state.ships.map(s => `<div class="card" style="border-top:3px solid #0072ff"><div class="card-body"><h3 style="color:#0072ff;margin-top:0">🚢 ${s.model}</h3>${s.job && s.awaitingUnload ? `<button class="btn btn-green" style="width:100%; margin-bottom:10px" onclick="showShipUnloadModal('${s.id}')">Čeká na vyložení (${getShipOffer(s).pay.toLocaleString('cs-CZ')} Kč)</button>` : ''}<div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Stav: ${Math.floor(s.cond)}% | Palivo: ${Math.floor(s.fuel)}%${s.isBroken ? ' | <b style="color:var(--red)">Porucha</b>' : ''}${s.job ? `<br>📦 → <b>${s.job.dest}</b> (${Math.floor(s.progress || 0)} %)${renderDeadline(s)}` : ''}</div><div class="xp-bar-bg" style="margin-bottom:10px"><div class="xp-bar-fill" style="width:${s.cond}%;background:${s.cond<50?'red':'green'}"></div></div></div></div>`),
        ...state.planes.map(p => `<div class="card" style="border-top:3px solid #ffffff"><div class="card-body"><h3 style="color:white;margin-top:0">✈️ ${p.model}</h3><div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Stav: ${Math.floor(p.cond)}% | Palivo: ${Math.floor(p.fuel)}%${p.isBroken ? ' | <b style="color:var(--red)">Porucha</b>' : ''}${p.job ? `<br>📦 → <b>${p.job.dest}</b> (${Math.floor(p.progress || 0)} %)${renderDeadline(p)}` : ''}</div><div class="xp-bar-bg" style="margin-bottom:10px"><div class="xp-bar-fill" style="width:${p.cond}%;background:${p.cond<50?'red':'green'}"></div></div></div></div>`)
    ].join('') || '<div style="color:var(--text-muted); grid-column: span 3;">Zatím nevlastníš žádné zámořské stroje. Vylepši HQ a zakup je v sekci níže.</div>';

    elShop.innerHTML = [
        ...SHIP_DB.map((s,i) => `<div class="card"><img src="${s.img}" loading="lazy" class="card-img" onerror="imgFallback(this)"><div class="card-body"><h3 style="margin-top:0">🚢 ${s.model}</h3><div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Nosnost ×${s.load.toLocaleString('cs-CZ')} (odměna za zakázku ×${s.load.toLocaleString('cs-CZ')})<br>Rychlost: ${cs(Math.round(BASE_KMH.ship * s.spd))} km/h | Spotřeba: ${(s.fuelReq / 10).toLocaleString('cs-CZ')} l/km</div><b style="color:var(--orange);font-size:18px">${getBuyPrice(s.price).toLocaleString('cs-CZ')} Kč</b><button class="btn btn-blue" onclick="buyOverseas('ship', ${i})">Koupit</button></div></div>`),
        ...PLANE_DB.map((p,i) => `<div class="card"><img src="${p.img}" loading="lazy" class="card-img" onerror="imgFallback(this)"><div class="card-body"><h3 style="margin-top:0">✈️ ${p.model}</h3><div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Nosnost ×${p.load.toLocaleString('cs-CZ')} (odměna za zakázku ×${p.load.toLocaleString('cs-CZ')})<br>Rychlost: ${cs(Math.round(BASE_KMH.plane * p.spd))} km/h | Spotřeba: ${(p.fuelReq / 10).toLocaleString('cs-CZ')} l/km</div><b style="color:var(--orange);font-size:18px">${getBuyPrice(p.price).toLocaleString('cs-CZ')} Kč</b><button class="btn btn-dark" onclick="buyOverseas('plane', ${i})">Koupit</button></div></div>`)
    ].join('');
}

function buyOverseas(type, idx) {
    let db = type === 'ship' ? SHIP_DB : PLANE_DB;
    let item = db[idx];
    let reqLvl = getOverseasCapacity(type);
    let amt = type === 'ship' ? state.ships.length : state.planes.length;

    if (reqLvl <= amt) return notify("KAPACITA", `Všechna místa jsou obsazená. Vylepši v sídle ${type==='ship'?'přístav':'hangár'}, nebo rozšiř pobočku v Americe.`, "warning");
    const price = getBuyPrice(item.price);
    if (state.money < price) return notify("FINANCE", "Nemáš dostatek peněz!", "warning");

    addMoney(-price, 'asset');
    let newItem = {...item, type: item.cat, id: Date.now(), progress: 0, fuel: 100, cond: 100, job: null, queue: []};
    if(type === 'ship') state.ships.push(newItem); else state.planes.push(newItem);
    notify("NÁKUP", `Zakoupen ${item.model}`, "success");
    renderOverseas(); saveGame();
}

function renderTrailers() {
    if (typeof renderTrailerCenter === 'function') return renderTrailerCenter(); // centrum návěsů (navesy.js), karty níže jsou záloha bez něj
    const my = document.getElementById('trailers-my');
    const shop = document.getElementById('trailers-shop');
    if(!my || !shop) return;
    my.innerHTML = state.trailers.map((t,i) => {
        let opts = state.vehicles.filter(v=>v.type!=='van').map(v=>`<option value="${v.id}" ${v.trailer&&v.trailer.id===t.id?'selected':''}>${v.model}</option>`).join('');
        return `<div class="card"><div class="card-body"><h3>🔗 ${trailerName(t)}</h3><div style="color:var(--green); margin-bottom:15px">Bonus k výdělku: +${Math.round((t.bonus-1)*100)}%</div><select class="btn-dark" style="width:100%;padding:8px" onchange="assignTrailer(${i}, this.value)"><option value="">-- Bez tahače --</option>${opts}</select></div></div>`;
    }).join('') || '<div style="color:#555">Nemáš žádné návěsy.</div>';
    
    shop.innerHTML = TRAILERS_DB.map((t,i) => `<div class="card"><img src="${t.img}" class="card-img" onerror="this.style.display='none'"><div class="card-body"><h3>${trailerName(t)}</h3><div style="font-size:12px;margin-bottom:10px">+${Math.round((t.bonus-1)*100)}% k výdělku</div><b style="color:var(--orange)">${getBuyPrice(t.price).toLocaleString('cs-CZ')} Kč</b><button class="btn btn-teal" onclick="buyTrailer(${i})">Koupit</button></div></div>`).join('');
}

function buyTrailer(idx) {
    let t = TRAILERS_DB[idx];
    const price = getBuyPrice(t.price);
    if(state.money >= price) { addMoney(-price, 'asset'); state.trailers.push({...t, id: Date.now()}); notify("NÁKUP", `Koupený návěs: ${trailerName(t)}.`, "success"); renderTrailers(); saveGame(); }
    else notify("FINANCE", "Nemáš dost peněz!", "warning");
}

function assignTrailer(tIdx, vId) {
    let t = state.trailers[tIdx];
    state.vehicles.forEach(v => { if(v.trailer && v.trailer.id===t.id) v.trailer = null; });
    if(vId) { let v = state.vehicles.find(x=>x.id==vId); if(v) v.trailer = t; }
    notify("LOGISTIKA", "Návěs přiřazen.", "info"); renderTrailers(); renderOverview(); saveGame();
}

// BURZA A SMLOUVY
function filterAuction(type, btn) {
    state.auctionFilter = type; state.auctionOwn = !!btn; // btn = vybral si to hráč, takový výběr hra sama nemění
    renderAuction();
}
// Svítí vždycky to tlačítko, podle kterého je seznam opravdu vybraný
function markAuctionFilter() { document.querySelectorAll('#tab-auction .filter-btn').forEach(b => { const on = b.getAttribute('onclick').includes(`'${state.auctionFilter}'`); b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); }); }

const findCity = (name) => {
    if (!name || typeof CITIES === 'undefined') return null;
    if (CITIES[name]) return CITIES[name];
    const key = Object.keys(CITIES).find(k => k.toLowerCase() === String(name).trim().toLowerCase());
    return key ? CITIES[key] : null;
};

const getEligibility = (vehicle, offer) => {
    // 1. Vehicle category matching
    if (offer.type === 'van' && vehicle.type !== 'van') return { eligible: false, reason: 'Tuto zakázku může vzít jen dodávka.' };
    if (offer.type === 'solo' && vehicle.type !== 'solo') return { eligible: false, reason: 'Tuto zakázku může vzít jen sólo náklaďák.' };
    if (offer.type === 'semi' && vehicle.type !== 'semi') return { eligible: false, reason: 'Tuto zakázku může vzít jen kamion (tahač).' };
    if (offer.type === 'ship' && vehicle.type !== 'ship') return { eligible: false, reason: 'Tuto zámořskou zakázku může vézt pouze nákladní loď.' };
    if (offer.type === 'plane' && vehicle.type !== 'plane') return { eligible: false, reason: 'Tuto expresní zakázku může přepravit pouze letadlo.' };

    const destCity = findCity(offer.dest);
    let startCity = findCity(vehicle.loc) || findCity('Jirstanov') || { isOverseas: false, continent: 'Europe' };

    // Automatická repatriace pozemního vozidla do Evropy, pokud má v datech omylem zámořské město
    if (vehicle.type !== 'ship' && vehicle.type !== 'plane' && startCity.isOverseas && vehicle.base !== 'usa') {
        vehicle.loc = 'Jirstanov';
        startCity = findCity('Jirstanov');
    }

    // 2. Geographic & Infrastructure Checks
    if (vehicle.type === 'ship') {
        if (destCity && !destCity.isPort) {
            return { eligible: false, reason: 'Cílové město nemá námořní přístav.' };
        }
    } else if (vehicle.type === 'plane') {
        if (destCity && !destCity.isAirport) {
            return { eligible: false, reason: 'Cílové město nemá letiště pro nákladní letadla.' };
        }
    } else {
        // Pozemní vozidla (van, solo, semi)
        if (vehicle.moveTo) return { eligible: false, reason: 'Auto je objednané k převozu přes oceán.' };
        if (vehicle.depot) return { eligible: false, reason: `Dodávka má domov v překladišti (${vehicle.depot}) a rozváží tam.` };
        if (vehicle.base === 'usa' && vehicle.handlingUntil > getGameMinute()) return { eligible: false, reason: 'Auto právě pluje do Ameriky.' };
        if (vehicle.handlingUntil > getGameMinute()) return { eligible: false, reason: 'Auto se právě vrací z Ameriky.' };
        if (offer.region === 'usa' && vehicle.base !== 'usa') return { eligible: false, reason: 'Zakázka je v Americe, auto je v Evropě.' };
        if (vehicle.base === 'usa' && offer.region !== 'usa') return { eligible: false, reason: 'Auto jezdí v Americe, zakázka je v Evropě.' };
        if (destCity && destCity.isOverseas && vehicle.base !== 'usa') {
            return { eligible: false, reason: 'Pozemní vozidla nemohou přes oceán (vyžaduje loď nebo letadlo).' };
        }

        const driver = state.drivers.find(d => d.id === vehicle.driverId);
        if (!driver) return { eligible: false, reason: 'Vozidlo nemá přiřazeného řidiče.' };

        // License check (Běžný náklad a dodávky bez specifické licence jsou vždy volné)
        if (offer.reqLic && offer.reqLic !== 'none') {
            const hasLic = driver.lic && Array.isArray(driver.lic) && driver.lic.includes(offer.reqLic);
            if (!hasLic) {
                const licenseName = (typeof LICENSES !== 'undefined' ? LICENSES.find(l => l.id === offer.reqLic)?.n : null) || offer.reqLic.toUpperCase();
                return { eligible: false, reason: `Řidič nemá licenci: ${licenseName}.` };
            }
        }

        // Trailer check for semi
        if (vehicle.type === 'semi' && offer.type === 'semi') {
            if (!vehicle.trailer) {
                return { eligible: false, reason: 'Kamion musí mít připojený návěs.' };
            }
        }
    }

    return { eligible: true, reason: '' };
};

function toggleVehicleAutoDispatch(vid) {
    let v = state.vehicles.find(x => x.id == vid);
    if (!v) return;
    if (!setDispatched(vid, !isDispatched(v))) return;
    notify("DISPEČER", v.autoDispatch ? `${v.model}: zakázky teď vybírá dispečer.` : `${v.model}: zakázky teď vybíráš ty.`, v.autoDispatch ? "success" : "info");
    SysLog('DISPEČINK', `⚙️ Auto-dispečink pro ${v.model} nastaven na: ${v.autoDispatch ? 'ZAP' : 'VYP'}.`);
    renderOverview();
    saveGame();
}

function genOffers(force = false) {
    if (!force) {
        if (state.money < 5000) {
            notify("BURZA", "Dispečer nemůže obnovit burzu zakázek (rezerva pod 5 000 Kč).", "warning");
            return;
        }
        addMoney(-500);
    }
    const known = getKnownOffers(); // kdo si o firmu řekl sám, počká (povest.js)
    state.offers = [];
    let num = 15 + Math.floor(state.reputation / 10) + (state.hq.office * 2);
    const dests = Object.keys(CITIES);
    const homeDeal = (state.contracts || []).some(c => c.dest === 'Jirstanov'); // smlouva ze starší hry musí jít dokončit
    const partnerPay = getGlobalFx().partnerPay;
    const branchOffers = getBranchLevel() * BRANCH_OFFERS;

    const siteOffers = hasQuarry() ? QUARRY_OFFERS : 0;
    const startOffers = getDeliveries() < START_DELIVERIES ? START_OFFERS : 0; // začínající firma
    const first = num + branchOffers + siteOffers, own = [...new Set(state.vehicles.filter(v => !isBranchVehicle(v)).map(v => v.type))];
    const cityKm = k => getRouteKm('Jirstanov', k), any = list => list[Math.floor(Math.random() * list.length)];

    for (let i = 0; i < first + startOffers; i++) {
        let type;
        const usa = i >= num && i < num + branchOffers; // zakázky americké pobočky jdou navíc
        const start = i >= first;                       // blízké a líp placené zakázky do začátku
        const site = i >= num + branchOffers && !start; // stavební zakázky pro toho, kdo má vlastní těžbu
        const wantsShip = Math.random() < 0.3 && (state.hq.port_hub > 0 || state.ships.length > 0);
        const wantsPlane = Math.random() < 0.3 && (state.hq.airport_hangar > 0 || state.planes.length > 0);

        if (start) {
            type = any(own) || 'van';
        } else if (usa) {
            type = Math.random() < 0.7 ? 'semi' : 'solo';
        } else if (site) {
            type = Math.random() < 0.5 ? 'semi' : 'solo';
        } else if (wantsShip && wantsPlane) {
            type = Math.random() < 0.5 ? 'ship' : 'plane';
        } else if (wantsShip) {
            type = 'ship';
        } else if (wantsPlane) {
            type = 'plane';
        } else {
            type = (Math.random() < 0.5 ? 'semi' : (Math.random() < 0.5 ? 'solo' : 'van'));
        }

        let dList = [...dests];
        if (usa) {
            dList = dests.filter(k => CITIES[k].isOverseas && k !== BRANCH_HOME); // z domova domů se nevozí
        } else if (type === 'ship') {
            dList = dests.filter(k => CITIES[k].isPort);
        } else if (type === 'plane') {
            dList = dests.filter(k => CITIES[k].isAirport);
        } else {
            // Pozemní vozidla (van, solo, semi) operují na evropském kontinentu
            dList = dests.filter(k => !CITIES[k].isOverseas && (k !== 'Jirstanov' || homeDeal) && (CITIES[k].continent === 'Europe' || CITIES[k].region === 'Europe'));
        }

        if (dList.length === 0) continue;
        if (start) dList = dList.filter(k => cityKm(k) <= getStartKm());
        let dest = any(dList);
        if (!usa && !start) for (let n = 1; n < (OFFER_NEAREST[type] || 1); n++) { const other = any(dList); if (cityKm(other) < cityKm(dest)) dest = other; } // malá auta častěji blíž
        
        // Reálný výpočet vzdálenosti (km) z centrály do cílového města
        let baseCity = (usa && CITIES[BRANCH_HOME]) || CITIES['Jirstanov'] || CITIES['Praha'] || { lat: 50.08, lng: 14.43 };
        let destCity = CITIES[dest] || { lat: 50.08, lng: 14.43 };
        let dist = 350;
        if (destCity && baseCity && typeof destCity.lat === 'number' && typeof baseCity.lat === 'number') {
            let dLat = (destCity.lat - baseCity.lat) * 111.0;
            let dLng = (destCity.lng - baseCity.lng) * (usa ? 85.0 : 71.0); // blíž k rovníku je stupeň delší
            let directKm = Math.sqrt(dLat * dLat + dLng * dLng);
            dist = Math.max(60, Math.floor(directKm * 1.3)); // 1.3 silniční faktor
        }
        if (type === 'ship') dist = Math.max(1200, dist);
        if (type === 'plane') dist = Math.max(1500, dist);

        // Reálné sazby za kilometr (Kč/km) a základní paušál (+15% balanc pro plynulejší grind)
        let baseFee = 1400;
        let ratePerKm = 14;

        if (type === 'van') {
            baseFee = 1200 + Math.floor(Math.random() * 900);
            ratePerKm = 12 + Math.floor(Math.random() * 3); // 12 - 15 Kč/km
        } else if (type === 'solo') {
            baseFee = 3200 + Math.floor(Math.random() * 1600);
            ratePerKm = 24 + Math.floor(Math.random() * 5); // 24 - 28 Kč/km
        } else if (type === 'semi') {
            baseFee = 4700 + Math.floor(Math.random() * 2300);
            ratePerKm = 30 + Math.floor(Math.random() * 7); // 30 - 36 Kč/km
        } else if (type === 'ship') {
            baseFee = 90000 + Math.floor(Math.random() * 40000);
            ratePerKm = 290 + Math.floor(Math.random() * 61); // 290 - 350 Kč/km (nejmenší loď, větší uveze víc)
        } else if (type === 'plane') {
            baseFee = 110000 + Math.floor(Math.random() * 30000);
            ratePerKm = 60 + Math.floor(Math.random() * 16); // 60 - 75 Kč/km (nejmenší letadlo, větší uveze víc)
        }

        let pay = Math.floor((baseFee + (dist * ratePerKm)) * (usa ? BRANCH_PAY : 1));

        let reqLic = null;
        let cargo;
        const why = usa ? [['usa', BRANCH_PAY - 1]] : []; // důvody ceny pro hráče (freight.js)
        let isBM = false, special = false;

        if (start) {
            cargo = any(getCommonCargo());
            pay = Math.floor(pay * START_PAY); why.push(['start', START_PAY - 1]);
        } else if (!site && LOAD_PIECES[type] && CITY_SPECIALS[dest] && Math.random() < OFFER_CITY) {
            cargo = CITY_SPECIALS[dest];
            special = true;
            pay = Math.floor(pay * CITY_PAY); why.push(['special', CITY_PAY - 1]);
        } else if (type === 'ship' || type === 'plane') {
            const cargoKey = type === 'ship' ? 'sea' : 'air';
            const cList = CARGO_TYPES[cargoKey];
            cargo = cList[Math.floor(Math.random() * cList.length)];
        } else if (type === 'van') {
            // Dodávky: 70% běžný náklad bez licence (Early game přístupnost), 30% lehký expres
            if (Math.random() < OFFER_FREE.van) {
                const commonList = CARGO_TYPES['none'] ? getCommonCargo() : ['Palety papíru', 'Minerální voda', 'Elektronika', 'Díly pro Škoda Auto', 'Hračky'];
                cargo = commonList[Math.floor(Math.random() * commonList.length)];
                reqLic = null;
            } else {
                const vanLicList = ['express', 'stehovani'];
                const chosenLic = vanLicList[Math.floor(Math.random() * vanLicList.length)];
                const vList = CARGO_TYPES[chosenLic];
                cargo = vList[Math.floor(Math.random() * vList.length)];
                reqLic = chosenLic;
                pay = Math.floor(pay * 1.15); why.push(['lic', 0.15]);
            }
        } else if (site) {
            cargo = QUARRY_CARGO[Math.floor(Math.random() * QUARRY_CARGO.length)];
            reqLic = 'sypky';
            pay = Math.floor(pay * 1.15); why.push(['lic', 0.15]);
        } else {
            isBM = state.tech.includes('darkweb') && Math.random() < 0.1;
            if (isBM) {
                cargo = BLACK_MARKET_CARGO[Math.floor(Math.random() * BLACK_MARKET_CARGO.length)];
                pay = Math.floor(pay * 1.4); why.push(['black', 0.4]); // +40% za černej trh
            } else {
                cargo = Math.random() < OFFER_FREE[type] ? any(getCommonCargo()) : any(licensedCargoes);
                reqLic = cargoToLicenseMap[cargo] || null;
                if (reqLic) { pay = Math.floor(pay * 1.15); why.push(['lic', 0.15]); } // +15% za specializovanou licenci
            }
        }
        
        // Jirstan dumping
        if (state.jirstanPressure && state.jirstanPressure.eventType === 'dumping' && dest === state.jirstanPressure.targetCity) {
            pay = Math.floor(pay * 0.75); why.push(['dump', -0.25]);
        }
        
        // Sezónní náklad: místo běžného zboží bez licence, platí o něco líp
        const seasonal = LOAD_PIECES[type] && !reqLic && !special && !isBM && Math.random() < SEASON_SHARE;
        if (seasonal) { cargo = any(getSeason().goods); pay = Math.floor(pay * SEASON_PAY); why.push(['season', SEASON_PAY - 1]); }

        let isVIP = false;
        if (!start && state.reputation >= 100 && Math.random() < 0.20) {
            isVIP = true;
            pay = Math.floor(pay * 1.25); why.push(['vip', 0.25]); // +25% za VIP
            cargo = `⭐ VIP ${cargo}`;
        }
        
        const factionId = isBM ? null : getPartnerFor(cargo, reqLic);
        if (factionId) { pay = Math.floor(pay * partnerPay); why.push(['partner', partnerPay - 1]); }
        if (!usa) pay = priceRide(pay, type, dist, cargo, dest, why); // dnešní nafta a cena zboží v cíli
        
        const series = !start && !site && !isBM && LOAD_PIECES[type] && Math.random() < OFFER_SERIES;
        state.offers.push({ id: Date.now() + i, type, dest, pay, cargo, reqLic, isBlackMarket: isBM, isVIP, dist, factionId, why, ...(usa ? { region: 'usa' } : {}), ...(start ? { starter: true } : {}), ...(special ? { special: true } : {}), ...(seasonal ? { season: getSeason().id } : {}), ...(series ? { series: SERIES_RIDES } : {}) });
    }

    state.offers.unshift(...known);
    renderAuction();
    saveGame();
}

function renderAuction() {
    const el = document.getElementById('auction-list'); if(!el) return;
    renderFreightToday(); markAuctionFilter(); if (el.offsetParent && isDispatcherOn()) getDispatcher().seenDay = state.day; // burza je otevřená, lepší zakázky už dnes přehled nepřipomíná
    let offers = state.offers.filter(o => state.auctionFilter === 'all' || o.type === state.auctionFilter || (state.auctionFilter==='blackmarket' && o.isBlackMarket) || (state.auctionFilter==='usa' && o.region==='usa') || (state.auctionFilter==='mine' && canTakeOffer(o)) || o.factionId === state.auctionFilter);
    const partner = FACTIONS_DB[state.auctionFilter], town = getTownOffersHtml(state.auctionFilter); if (town && el.offsetParent) seenTownOrders(); // přání z Jirstanova (mestecko-zakazky.js)
    const only = town + (partner ? `<div class="offer-only"><span>Jen zakázky od ${partner.n}</span><button type="button" class="btn" onclick="filterAuction('all', document.querySelector('.filter-btn'))">Ukázat všechny</button></div>` : '');
    const mine = new Set(offers.filter(canTakeOffer).map(o => o.id)), kinds = { van: 'Dodávka', solo: 'Sólo náklaďák', semi: 'Kamion s návěsem', ship: 'Loď', plane: 'Letadlo' };
    if (state.auctionFilter === 'all') offers = [...offers].sort((a, b) => !!b.keptTo - !!a.keptTo || !!b.starter - !!a.starter || !!b.known - !!a.known || (a.starter && b.starter && getDeliveries() < START_NEAR[0][0] ? a.dist - b.dist : 0) || mine.has(b.id) - mine.has(a.id) || getRideRate(b) - getRideRate(a)); // nahoře to, co můžeš vzít hned a co vydělá nejvíc za čas
    const top = new Set(['van', 'solo', 'semi'].map(t => offers.filter(o => o.type === t && mine.has(o.id)).sort((a, b) => getRideRate(b) - getRideRate(a))).filter(l => l.length > 2).map(l => l[0].id)); // nejvýhodnější jízda pro každý druh auta
    
    if (offers.length === 0) {
        let msg = '<div style="color:var(--text-muted); text-align:center; padding: 40px 0;">Teď tu nic není. Zkus nahoře nové náklady.</div>';
        if (state.auctionFilter === 'ship') {
            if (state.hq.port_hub === 0) {
                msg = '<div style="color:var(--text-muted); text-align:center; padding: 40px 0;">' + ((state.hqBuild || {}).port_hub ? `Přístav se staví, ${getBuildEnd('port_hub')}.` : 'Lodní zakázky potřebují <b>přístav</b>.') + `<br><button class="btn btn-sm btn-green" style="margin-top:12px" onclick="showHqModal('port_hub')">${(state.hqBuild || {}).port_hub ? 'Ukázat stavbu' : 'Postavit přístav'}</button></div>`;
            } else {
                msg = '<div style="color:var(--text-muted); text-align:center; padding: 40px 0;">Momentálně žádné lodní zakázky. Zkus obnovit nabídku.</div>';
            }
        }
        if (state.auctionFilter === 'plane') {
             if (state.hq.airport_hangar === 0) {
                msg = '<div style="color:var(--text-muted); text-align:center; padding: 40px 0;">' + ((state.hqBuild || {}).airport_hangar ? `Letiště se staví, ${getBuildEnd('airport_hangar')}.` : 'Letecké zakázky potřebují <b>letiště</b>.') + `<br><button class="btn btn-sm btn-green" style="margin-top:12px" onclick="showHqModal('airport_hangar')">${(state.hqBuild || {}).airport_hangar ? 'Ukázat stavbu' : 'Postavit hangár'}</button></div>`;
            } else {
                msg = '<div style="color:var(--text-muted); text-align:center; padding: 40px 0;">Momentálně žádné letecké zakázky. Zkus obnovit nabídku.</div>';
            }
        }
        el.innerHTML = partner ? only + '<div style="color:var(--text-muted); text-align:center; padding: 40px 0;">Teď od nich nic není. Nová nabídka chodí každý den.</div>' : town + msg;
    } else {
        el.innerHTML = only + offers.map(o => {
            let cardClass = o.isBlackMarket ? 'bm-card' : (o.isVIP ? 'vip-card' : '');
            let titleColor = o.isBlackMarket ? 'var(--red)' : (o.isVIP ? 'var(--gold)' : 'var(--orange)');
            let extra = (top.has(o.id) ? '<span class="lic-badge offer-best">Nejvíc vydělá za čas</span>' : '') + (o.keptTo ? '<span class="lic-badge offer-special">Nechal ti dispečer</span>' : '') + (KNOWN[o.known] ? `<span class="lic-badge offer-known">${KNOWN[o.known].n}</span>` : '') + (o.starter ? '<span class="lic-badge offer-start">Do začátku</span>' : '') + (o.special ? '<span class="lic-badge offer-special">Zvláštní zakázka</span>' : '') + (o.season ? `<span class="lic-badge offer-season">${(SEASONS.find(s => s.id === o.season) || getSeason()).i} Sezóna</span>` : '') + (o.series > 1 ? `<span class="lic-badge offer-series">${o.series}× za sebou, na konci navíc ${getSeriesBonus(o).toLocaleString('cs-CZ')} Kč</span>` : '');
            let badgeHtml = extra + (o.isVIP ? '<span class="lic-badge" style="background:var(--gold);color:black">VIP zakázka</span>' : (o.reqLic ? '<span class="lic-badge">'+LICENSES.find(l=>l.id===o.reqLic).n+'</span>' : (extra ? '' : '<span style="color:var(--text-muted); font-size:11px;">📦 Běžný náklad</span>')));
            let borderStyle = o.isVIP ? 'border-top: 3px solid var(--gold);' : (o.isBlackMarket ? 'border-left: 3px solid var(--red);' : '');
            let distKm = o.dist || Math.floor(Math.random() * 400 + 200);

            return `
            <div class="card ${cardClass}${mine.has(o.id) ? '' : ' offer-far'}" style="${borderStyle}; animation: slideIn .3s ease-out;">
                <div class="card-body" style="display:flex; flex-direction:column; gap:12px; padding:18px;">
                    <span class="offer-kind ${o.type}">${kinds[o.type] || o.type}</span>
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <div style="font-size:10px; color:var(--text-muted); font-family:'Rajdhani'; letter-spacing:1.5px; font-weight:700;">Cíl</div>
                            <h3 style="margin:2px 0 0 0; color:${titleColor}; font-size:17px; display:flex; align-items:center; gap:6px;">${o.region === 'usa' ? '🇺🇸' : '🏁'} ${o.dest}</h3>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:10px; color:var(--text-muted); font-family:'Rajdhani'; letter-spacing:1px; font-weight:700;">Odměna</div>
                            <div style="color:var(--green); font-family:'Orbitron'; font-size:16px; font-weight:800; text-shadow:0 0 10px rgba(0,242,96,0.3);">+${o.pay.toLocaleString('cs-CZ')} Kč</div>
                        </div>
                    </div>
                    
                    <div style="background:rgba(0,0,0,0.35); border:1px solid rgba(255,255,255,0.06); border-radius:10px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; font-size:12px;">
                        <span style="color:#e2e8f0; font-weight:600;">📦 ${o.cargo || 'Zboží'}</span>
                        <span style="color:var(--blue); font-family:'Rajdhani'; font-weight:700;">🛣️ ~${cs(distKm)} km${getRoundTrip(o)}</span>
                    </div>
                    ${renderSiteTag(o)}${renderWhy(o)}${o.region === 'usa' ? '' : getBackNote(o.type, o.dest)}

                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto;">
                        <div>${badgeHtml}${o.factionId && FACTIONS_DB[o.factionId] ? ` <span class="lic-badge" style="background:${FACTIONS_DB[o.factionId].color};color:#000">🤝 ${FACTIONS_DB[o.factionId].n}</span>` : ''}</div>
                    </div>

                    <button class="btn btn-blue" style="width:100%; border-radius:8px; font-size:12px; font-weight:700; padding:9px; letter-spacing:1px;" onclick="takeJobModal(${o.id})">Vzít zakázku</button>
                </div>
            </div>`;
        }).join('');
    }
}

function takeJobModal(offerId) {
    const o = findOffer(offerId); // z burzy, od stálého zákazníka nebo ze smlouvy (freight.js)
    if (!o) return;

    const availableVehicles = getOfferCars(o), block = getLoadBlock(o), sea = !!(CITIES[o.dest] || {}).isOverseas && o.region !== 'usa';

    let html = `<h2 style="color:var(--orange)">Vyber, co pojede</h2>
                <p style="font-size:14px;color:var(--text-muted)">${o.from ? `Trasa: <b>${o.from} → ${o.dest}</b>` : `Cíl: <b>${o.dest}</b>`} | ${o.any ? '' : `Odměna: <b>${o.pay.toLocaleString('cs-CZ')} Kč</b> | `}Náklad: <b>${o.item ? `${GOODS[o.item].n} ze skladu (${cs(o.qty)} ks)` : o.cargo}</b><br>${o.lead ? `Cestou do města ${o.lead.dest} auto odveze běžný náklad, takže se zaplatí celá trasa.<br>` : ''}${sea && o.any ? '' : `Lhůta: <b>${Math.floor(getJobLimitHours(o.dist, ['ship', 'plane'].includes(o.type) ? o.type : 'truck') * (o.slow || 1))} h</b> od výjezdu${['ship', 'plane'].includes(o.type) ? ' (pro nejpomalejší stroj)' : ''}. `} Pozdní doručení: −${pct(LATE_PAY_CUT)} odměny a −${REP_LATE} reputace.</p>${renderWhy(o)}${block ? `<p class="offer-block">${block}</p>` : ''}${o.any || !LOAD_PIECES[o.type] || o.region === 'usa' ? '' : getBackNote(o.type, o.dest)}${LOAD_PIECES[o.type || 'van'] && !sea && o.region !== 'usa' ? renderBackPick() : ''}
                <div style="display:flex;flex-direction:column;gap:10px; max-height: 60vh; overflow-y: auto; padding-right: 10px;">`;

    let suitableVehicles = availableVehicles.filter(v => {
        if (o.any) return true;
        if (o.type === 'van') return v.type === 'van';
        if (o.type === 'solo') return v.type === 'solo';
        if (o.type === 'semi') return v.type === 'semi';
        if (o.type === 'ship') return v.type === 'ship';
        if (o.type === 'plane') return v.type === 'plane';
        return false;
    });

    if (suitableVehicles.length === 0) {
        html += `<div style="color:var(--red); text-align: center; padding: 20px 0;">${o.any ? 'Do tohohle města jede jen loď nebo letadlo a firma zatím žádné nemá.' : `Pro tento typ zakázky (${o.type.toUpperCase()}) nevlastníš žádné vozidlo.`}</div>`;
    } else {
        suitableVehicles = [...suitableVehicles].sort((a, b) => getBusyHours(a) - getBusyHours(b)); // nahoře auto, které se uvolní první
        const free = getBusyHours(suitableVehicles[0]);
        if (free > 24) html += `<p class="tk-busy">Všechna auta mají práci na dlouho dopředu, první se uvolní asi za ${daysText(Math.round(free / 24))}. Nech na burze klidně i dobrou zakázku, zítra bude další.</p>`;
        suitableVehicles.forEach(v => {
            const ride = getOfferFor(o, v), check = getEligibility(v, ride), eligibility = block && check.eligible ? { eligible: false, reason: block } : check;
            let dName = 'Automatická posádka';
            if (v.driverId) {
                const driver = state.drivers.find(d => d.id === v.driverId);
                if (driver) dName = driver.name;
            }

            if (eligibility.eligible) {
                html += `<button class="btn btn-dark" style="text-align:left; justify-content:space-between" onclick="assignJobToVehicle(${v.id}, '${o.id}', '${v.type}')">
                            <span>
                                <b>${v.model}</b> 
                                <span style="font-size:11px;color:#888">(${dName})</span>
                                ${v.trailer ? `<span style="font-size:11px; color:var(--gold)"> + ${trailerName(v.trailer)}</span>` : ''}
                            </span>
                            <span style="color:var(--blue); text-align:right; white-space:nowrap">≈ ${(ride.item ? ride.pay : getExpectedPay(v, ride) + (ride.lead ? getExpectedPay(v, ride.lead) : 0)).toLocaleString('cs-CZ')} Kč<br>${!v.job ? 'Připraven' : v.type === 'ship' || v.type === 'plane' ? 'Fronta: ' + (v.queue?.length || 0) : 'volno ' + getBusyText(v)}${isNightArrival(v, ride) ? '<br>🌙 dojede v noci' : ''}</span>
                         </button>`;
            } else {
                html += `<div class="btn btn-dark" style="text-align:left; justify-content:space-between; opacity:0.5; cursor:not-allowed;">
                            <span>
                                <b>${v.model}</b>
                                <span style="font-size:11px;color:#888">(${dName})</span>
                                ${v.trailer ? `<span style="font-size:11px; color:var(--gold)"> + ${trailerName(v.trailer)}</span>` : ''}
                            </span>
                            <span style="color:var(--red); font-size:11px;">${eligibility.reason}</span>
                         </div>`;
            }
        });
    }

    html += `</div><button class="btn btn-dark" style="margin-top:20px" onclick="closeModal()">Zavřít</button>`;
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-overlay').style.display = 'flex';
}

function assignJobToVehicle(vid, offerId, type) {
    const found = findOffer(offerId);
    if (!found) { closeModal(); renderAuction(); return notify("BURZA", "Tuhle zakázku mezitím vzal někdo jiný.", "warning"); }

    let v;
    if (type === 'ship') v = state.ships.find(x => x.id === vid);
    else if (type === 'plane') v = state.planes.find(x => x.id === vid);
    else v = state.vehicles.find(x => x.id === vid);

    if (!v) return;

    const o = getOfferFor(found, v), eligibility = getEligibility(v, o), block = getLoadBlock(o);
    if (block) return notify('SKLAD', block, 'warning');
    if (!eligibility.eligible) {
        notify("CHYBA PŘIŘAZENÍ", eligibility.reason, "danger");
        return;
    }
    
    delete v.stayHome;
    const { first, now, back } = loadRide(v, o);
    state.offers = state.offers.filter(x => String(x.id) !== String(offerId));
    if (now && type !== 'ship' && type !== 'plane') notify('ZAKÁZKA', `${v.model} nakládá a jede do města ${first.dest}.${back ? ` Zpátky přiveze: ${back.cargo} (+${back.pay.toLocaleString('cs-CZ')} Kč).` : ''}${getRideButton(v)}`, 'success');
    
    closeModal(); renderAuction(); renderCustomers(); renderTown(); renderOverview(); renderDispatch(); doStartSteps(); doChapters(); saveGame();
}

// Stejná cesta víckrát za sebou: další jízdy čekají ve frontě vozu, u poslední je prémie
function getSeriesBonus(o) { return Math.floor(o.pay * SERIES_BONUS); }
function addSeriesRides(v, o) {
    if (!(o.series > 1)) return;
    const { series, ...ride } = o;
    delete o.series; // vůz už má jízdy ve frontě, další by se nepřidávaly znovu
    for (let n = 2; n <= series; n++) v.queue.push({ ...ride, id: o.id + n / 10, pay: ride.pay + (n === series ? getSeriesBonus(ride) : 0) });
}

