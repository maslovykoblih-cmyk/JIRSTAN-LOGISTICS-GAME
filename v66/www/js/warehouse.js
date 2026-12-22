function buyCommodity(type, amount) {
    if (!state.warehouse) return;
    state.cityPrices = state.cityPrices || {};
    if (!state.cityPrices["Zájezd"]) {
        state.cityPrices["Zájezd"] = { food: 150, parts: 400, electronics: 1200 };
    }
    let localPrice = state.cityPrices["Zájezd"][type] || state.marketPrices[type] || 200;
    let total = localPrice * amount;
    if (state.money < total) return notify('Sklad', 'Nemáš dost peněz na nákup.', 'danger');
    let space = state.warehouse.capacity - ((state.warehouse.stock.electronics || 0) + (state.warehouse.stock.food || 0) + (state.warehouse.stock.parts || 0) + (state.warehouse.stock.fresh_food || 0));
    if (space < amount) return notify('Sklad', 'Není dost místa ve skladu.', 'warning');
    addMoney(-total);
    state.warehouse.stock[type] = (state.warehouse.stock[type] || 0) + amount;
    state.stats.totalSpent += total;
    notify('Sklad', `Nakoupeno ${amount} ks za ${total.toLocaleString()} Kč (místní cena Zájezd).`, 'success');
    SysLog('SKLAD', `🛒 Nakoupeno ${amount} ks komodity ${type} za -${total.toLocaleString()} Kč.`);
    renderWarehouse(); renderAll(); saveGame();
}

function sellCommodity(type, amount) {
    if (!state.warehouse) return;
    state.warehouse.stock[type] = state.warehouse.stock[type] || 0;
    if (amount === 'all') amount = state.warehouse.stock[type];
    if (state.warehouse.stock[type] < amount || amount <= 0) return notify('Sklad', 'Není dost zásob k prodeji.', 'warning');
    state.cityPrices = state.cityPrices || {};
    if (!state.cityPrices["Zájezd"]) {
        state.cityPrices["Zájezd"] = { food: 150, parts: 400, electronics: 1200 };
    }
    let localPrice = state.cityPrices["Zájezd"][type] || state.marketPrices[type] || 200;
    let total = localPrice * amount;
    state.warehouse.stock[type] -= amount;
    addMoney(total);
    state.stats.totalEarned += total;
    notify('Sklad', `Prodáno ${amount} ks za ${total.toLocaleString()} Kč (místní cena Zájezd).`, 'success');
    SysLog('SKLAD', `💰 Prodáno ${amount} ks komodity ${type} za +${total.toLocaleString()} Kč.`);
    renderWarehouse(); renderAll(); saveGame();
}

function upgradeWarehouse() {
    state.warehouse = state.warehouse || { stock: {}, capacity: 1000, level: 1, cold_storage: 0 };
    const cost = 500000 * (state.warehouse.level || 1);
    if (state.money < cost) return notify('Sklad', 'Nemáš peníze na rozšíření skladu.', 'danger');
    addMoney(-cost);
    state.warehouse.level = (state.warehouse.level || 1) + 1;
    state.warehouse.capacity += 500;
    notify('Sklad', `Velkosklad zvýšen na úroveň ${state.warehouse.level}. Kapacita: ${state.warehouse.capacity}.`, 'success');
    SysLog('SKLAD', `🏗️ Rozšíření skladu na Level ${state.warehouse.level} (Kapacita: ${state.warehouse.capacity}).`);
    renderWarehouse(); renderAll(); saveGame();
}

function upgradeColdStorage() {
    state.warehouse = state.warehouse || { stock: {}, capacity: 1000, level: 1, cold_storage: 0 };
    if (state.warehouse.cold_storage >= 3) return notify('Sklad', 'Chladicí systém je na maximu.', 'info');
    const cost = 2000000;
    if (state.money < cost) return notify('Sklad', `Potřebuješ ${cost.toLocaleString()} Kč na upgrade chladicího boxu.`, 'warning');
    addMoney(-cost);
    state.warehouse.cold_storage = (state.warehouse.cold_storage || 0) + 1;
    notify('Sklad', `Chladicí úroveň zvýšena na ${state.warehouse.cold_storage}. Zkažení čerstvého jídla klesá.`, 'success');
    SysLog('SKLAD', `❄️ Upgrade chladicího boxu na úroveň ${state.warehouse.cold_storage}.`);
    renderWarehouse(); renderAll(); saveGame();
}

function renderWarehouse() {
    const m = document.getElementById('warehouse-market');
    const s = document.getElementById('warehouse-storage');
    if (!m || !s) return;

    state.cityPrices = state.cityPrices || {};
    if (!state.cityPrices["Zájezd"]) {
        state.cityPrices["Zájezd"] = { food: 150, parts: 400, electronics: 1200 };
    }

    // 1. City prices table rows
    let cityRowsHtml = Object.keys(CITIES).map(cityName => {
        let prices = state.cityPrices[cityName] || { food: 150, parts: 400, electronics: 1200 };
        return `
        <tr style="border-bottom:1px solid rgba(255,255,255,0.05)">
            <td style="padding:6px; font-weight:bold; color:white">${cityName}</td>
            <td style="padding:6px; text-align:right; color:var(--orange)">${(prices.food || 0).toLocaleString()}</td>
            <td style="padding:6px; text-align:right; color:var(--blue)">${(prices.parts || 0).toLocaleString()}</td>
            <td style="padding:6px; text-align:right; color:var(--gold)">${(prices.electronics || 0).toLocaleString()}</td>
        </tr>`;
    }).join('');

    let localPr = state.cityPrices["Zájezd"];
    m.innerHTML = `
        <h3 style="margin-top:0; color:var(--gold); font-family:'Rajdhani',sans-serif; letter-spacing:1px">Místní nákupní & prodejní ceny (Zájezd)</h3>
        <div style="background:rgba(16,20,28,0.7); padding:12px 14px; border-radius:12px; margin-bottom:15px; border:1px solid rgba(255,255,255,0.08); border-top:1px solid rgba(255,255,255,0.15)">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px"><span>🌾 Obilí:</span><b style="color:var(--orange); font-family:'Orbitron',sans-serif">${localPr.food} Kč</b></div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px"><span>🔩 Ocel:</span><b style="color:var(--blue); font-family:'Orbitron',sans-serif">${localPr.parts} Kč</b></div>
            <div style="display:flex; justify-content:space-between"><span>💻 Elektronika:</span><b style="color:var(--gold); font-family:'Orbitron',sans-serif">${localPr.electronics} Kč</b></div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:18px">
            <button class="btn btn-sm btn-green" onclick="buyCommodity('food', 10)">+10 Obilí</button>
            <button class="btn btn-sm btn-dark" onclick="sellCommodity('food', 10)">-10 Obilí</button>
            <button class="btn btn-sm btn-blue" onclick="buyCommodity('parts', 10)">+10 Ocel</button>
            <button class="btn btn-sm btn-dark" onclick="sellCommodity('parts', 10)">-10 Ocel</button>
            <button class="btn btn-sm btn-orange" onclick="buyCommodity('electronics', 10)">+10 Elektronika</button>
            <button class="btn btn-sm btn-dark" onclick="sellCommodity('electronics', 10)">-10 Elektronika</button>
        </div>
        
        <h3 style="margin-top:15px; color:var(--cyan); font-family:'Rajdhani',sans-serif; letter-spacing:1px">🔍 PROSPEKTOR LOKÁLNÍCH CEN</h3>
        <div style="max-height:160px; overflow-y:auto; border:1px solid rgba(255,255,255,0.08); border-radius:10px; background:rgba(12,16,24,0.7); backdrop-filter:blur(10px)">
            <table style="width:100%; border-collapse:collapse; font-size:12px">
                <thead>
                    <tr style="background:rgba(255,255,255,0.05); color:var(--text-muted)">
                        <th style="padding:6px; text-align:left">Město</th>
                        <th style="padding:6px; text-align:right">🌾 Obilí</th>
                        <th style="padding:6px; text-align:right">🔩 Ocel</th>
                        <th style="padding:6px; text-align:right">💻 El.</th>
                    </tr>
                </thead>
                <tbody>
                    ${cityRowsHtml}
                </tbody>
            </table>
        </div>
    `;

    // 2. Storage information
    let totalStock = (state.warehouse.stock.electronics || 0) + (state.warehouse.stock.food || 0) + (state.warehouse.stock.parts || 0) + (state.warehouse.stock.fresh_food || 0);
    let pct = Math.min(100, Math.round(totalStock / state.warehouse.capacity * 100));

    let freeVehicles = state.vehicles.filter(v => !v.job);
    let vehicleSelectOptions = state.vehicles.map(v => {
        let cap = v.type === 'van' ? 30 : v.type === 'solo' ? 80 : 200;
        let statusTag = v.job ? `(Na trase -> ${v.job.dest})` : `(Volné v depu)`;
        return `<option value="${v.id}">${v.model} [${v.type.toUpperCase()}, Max ${cap} ks] ${statusTag}</option>`;
    }).join('');
    if (!vehicleSelectOptions) {
        vehicleSelectOptions = `<option value="" disabled>Nemáš žádná vozidla ve flotile</option>`;
    }

    let citySelectOptions = Object.keys(CITIES).filter(c => c !== "Zájezd").map(c => {
        let p = state.cityPrices[c] || { food: 150, parts: 400, electronics: 1200 };
        return `<option value="${c}">${c} (Obilí: ${p.food || 150} Kč, Ocel: ${p.parts || 400} Kč)</option>`;
    }).join('');

    s.innerHTML = `
        <h3 style="margin-top:0; font-family:'Rajdhani',sans-serif; letter-spacing:1px">Tvůj sklad (${totalStock}/${state.warehouse.capacity})</h3>
        <div style="height:14px; background: rgba(0,0,0,0.6); border-radius:8px; overflow:hidden; margin-bottom:18px; border: 1px solid rgba(255,255,255,0.08); box-shadow: inset 0 2px 5px rgba(0,0,0,0.5)">
           <div style="height:100%; width:${pct}%; background: linear-gradient(90deg, var(--blue), var(--orange)); transition: width 0.3s ease; box-shadow: 0 0 10px rgba(0,212,255,0.5)"></div>
        </div>
        
        <!-- Přímé akce naložení pro každou komoditu -->
        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:18px">
            <div class="warehouse-comm-card">
                <div>
                    <div style="font-weight:700; font-size:14px; color:#ffffff;">🌾 Obilí (Pytle / Volně)</div>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px">Skladem: <b class="stock-val-food">${state.warehouse.stock.food || 0} ks</b></div>
                </div>
                <button class="btn btn-sm btn-orange" onclick="openLoadCommodityModal('food')" ${(state.warehouse.stock.food || 0) <= 0 ? 'disabled' : ''}>📦 NALOŽIT DO VOZIDLA</button>
            </div>
            
            <div class="warehouse-comm-card">
                <div>
                    <div style="font-weight:700; font-size:14px; color:#ffffff;">🔩 Ocel & Náhradní díly</div>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px">Skladem: <b class="stock-val-parts">${state.warehouse.stock.parts || 0} ks</b></div>
                </div>
                <button class="btn btn-sm btn-blue" onclick="openLoadCommodityModal('parts')" ${(state.warehouse.stock.parts || 0) <= 0 ? 'disabled' : ''}>📦 NALOŽIT DO VOZIDLA</button>
            </div>
            
            <div class="warehouse-comm-card">
                <div>
                    <div style="font-weight:700; font-size:14px; color:#ffffff;">💻 High-Tech Elektronika</div>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px">Skladem: <b class="stock-val-electronics">${state.warehouse.stock.electronics || 0} ks</b></div>
                </div>
                <button class="btn btn-sm btn-gold" onclick="openLoadCommodityModal('electronics')" ${(state.warehouse.stock.electronics || 0) <= 0 ? 'disabled' : ''}>📦 NALOŽIT DO VOZIDLA</button>
            </div>

            <div class="warehouse-comm-card">
                <div>
                    <div style="font-weight:700; font-size:14px; color:#ffffff;">🍎 Čerstvé potraviny (Chlazeno)</div>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:2px">Skladem: <b class="stock-val-fresh">${state.warehouse.stock.fresh_food || 0} ks</b></div>
                </div>
                <button class="btn btn-sm btn-teal" onclick="openLoadCommodityModal('fresh_food')" ${(state.warehouse.stock.fresh_food || 0) <= 0 ? 'disabled' : ''}>📦 NALOŽIT DO VOZIDLA</button>
            </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:15px">
            <button class="btn btn-sm btn-teal" onclick="upgradeColdStorage()" ${state.warehouse.cold_storage >= 3 ? 'disabled' : ''}>Upgradovat chladění (2M)</button>
            <button class="btn btn-sm btn-orange" onclick="upgradeWarehouse()">Zvětšit sklad (+500) za ${(500000 * state.warehouse.level).toLocaleString()} Kč</button>
        </div>
        
        <h3 style="margin-top:15px; color:var(--orange)">🚚 RYCHLÁ EXPEDICE ZE SKLADU</h3>
        <div style="background:rgba(0,0,0,0.3); padding:12px; border-radius:10px; border:1px solid rgba(255,255,255,0.08); font-size:12px">
            <div style="margin-bottom:8px">
                <label>Zvolit komoditu:</label>
                <select id="exp-comm" style="width:100%; background:rgba(6,12,24,0.9); border:1px solid var(--border-light); color:white; padding:6px; border-radius:6px; margin-top:2px">
                    <option value="food">Obilí (Máš: ${state.warehouse.stock.food || 0})</option>
                    <option value="parts">Ocel (Máš: ${state.warehouse.stock.parts || 0})</option>
                    <option value="electronics">Elektronika (Máš: ${state.warehouse.stock.electronics || 0})</option>
                    <option value="fresh_food">Čerstvé jídlo (Máš: ${state.warehouse.stock.fresh_food || 0})</option>
                </select>
            </div>
            <div style="margin-bottom:8px">
                <label>Cílové město prodejce:</label>
                <select id="exp-dest" style="width:100%; background:rgba(6,12,24,0.9); border:1px solid var(--border-light); color:white; padding:6px; border-radius:6px; margin-top:2px">
                    ${citySelectOptions}
                </select>
            </div>
            <div style="margin-bottom:8px">
                <label>Vybrat vozidlo z flotily:</label>
                <select id="exp-vehicle" style="width:100%; background:rgba(6,12,24,0.9); border:1px solid var(--border-light); color:white; padding:6px; border-radius:6px; margin-top:2px">
                    ${vehicleSelectOptions}
                </select>
            </div>
            <div style="margin-bottom:12px">
                <label>Množství k naložení (ks):</label>
                <input type="number" id="exp-qty" class="form-input" style="background:rgba(0,0,0,0.5); border:1px solid var(--border-light); color:white; padding:6px; border-radius:6px; width:100%; margin-top:2px" placeholder="Počet kusů (např. 30)">
            </div>
            <button class="btn btn-orange" style="width:100%; padding:10px; font-weight:700;" onclick="dispatchCustomCommodity()">🚀 NALOŽIT A EXPEDOVAT</button>
        </div>
        
        <h3 style="margin-top:20px; color:var(--blue);">🚢 ZÁSOBOVÁNÍ SÍTĚ</h3>
        <div id="warehouse-supply-network"></div>
        
        <h3 style="margin-top:20px; color:var(--gold)">🏢 KORPORÁTNÍ POPTÁVKA</h3>
        <div id="warehouse-b2b-list"></div>
    `;

    // 3. Render supply network and B2B list
    const supplyEl = document.getElementById('warehouse-supply-network');
    if (supplyEl) {
        const shipCargo = state.warehouse.shipCargo || [];
        if (shipCargo.length === 0) {
            supplyEl.innerHTML = '<div style="color:#555; font-size:13px">Žádný náklad z lodí. Lodě mohou ukládat náklad do skladu pro synergické rozvody.</div>';
        } else {
            supplyEl.innerHTML = shipCargo.map((cargo, idx) => {
                const daysStored = state.day - cargo.storedDay;
                const isExpired = daysStored > 7;
                const hasStations = !!state.gasNetwork && state.gasNetwork.level > 0;
                const hasDiner = !!state.gasNetwork && !!state.gasNetwork.hasDiner;
                const canDistribute = !isExpired && hasStations && hasDiner;
                return `
                <div class="card" style="margin-bottom:10px; border-left:4px solid ${isExpired ? 'var(--red)' : 'var(--blue)'}">
                    <div class="card-body">
                        <h4 style="margin:0;color:${isExpired ? 'var(--red)' : 'var(--blue)'}">📦 ${cargo.name}</h4>
                        <p style="font-size:12px; color:var(--text-muted); margin:8px 0">Hodnota: ${cargo.value.toLocaleString()} Kč | Uloženo: ${daysStored} dní</p>
                        <p style="font-size:12px; color:${canDistribute ? 'var(--green)' : 'var(--red)'}">
                            Vlastní čerpačky: ${hasStations ? '✅' : '❌'} | Motorest: ${hasDiner ? '✅' : '❌'}
                        </p>
                        <button class="btn ${canDistribute ? 'btn-blue' : 'btn-disabled'} btn-sm" ${canDistribute ? `onclick="distributeCargo(${idx})"` : 'disabled'}>
                            ${isExpired ? 'ZKAŽENO' : canDistribute ? 'ROZVÉST DO SÍTĚ (+30% příjem 48h)' : 'K rozvozu chybí vlastní čerpačky s motorestem'}
                        </button>
                        <button class="btn btn-green btn-sm" onclick="sellStoredCargo(${idx})">💰 PRODAT (${getStoredCargoPrice(cargo).toLocaleString()} Kč)</button>
                    </div>
                </div>`;
            }).join('');
        }
    }

    const b2bEl = document.getElementById('warehouse-b2b-list');
    if (b2bEl) {
        const contracts = (state.warehouse.b2bContracts || []).filter(c => c.expiresDay >= state.day);
        if (contracts.length === 0) {
            b2bEl.innerHTML = '<div style="color:#555; font-size:13px">Žádné B2B požadavky. Vrací se každé 3 dny.</div>';
        } else {
            b2bEl.innerHTML = contracts.map((c, idx) => {
                let stock = state.warehouse.stock[c.itemType] || 0;
                let label = c.itemType === 'fresh_food' ? 'Čerstvé jídlo' : c.itemType.charAt(0).toUpperCase()+c.itemType.slice(1);
                let canDo = stock >= c.qty;
                let reward = Math.floor(c.qty * (state.marketPrices[c.itemType] || 0) * c.multiplier);
                return `<div class="card" style="margin-bottom:10px; border-left:4px solid var(--cyan)"><div class="card-body"><h4 style="margin:0;color:var(--cyan)">${c.company} potřebuje ${c.qty} ${label}</h4><p style="font-size:12px; color:var(--text-muted); margin:8px 0">Odměna: <b>${reward.toLocaleString()} Kč</b> (x${c.multiplier}) | Platí do dne: ${c.expiresDay}</p><p style="font-size:12px; color:${canDo ? 'var(--green)' : 'var(--red)'}">Sklad: ${stock} / ${c.qty}</p><button class="btn ${canDo ? 'btn-green' : 'btn-disabled'} btn-sm" ${canDo ? `onclick="fulfillB2BContract(${idx})"` : 'disabled'}>${canDo ? 'SPLNIT KONTRAKT' : 'Nedostatek zásob'}</button></div></div>`;
            }).join('');
        }
    }
    drawWarehouseChart();
}

function openLoadCommodityModal(commType) {
    let stock = (state.warehouse && state.warehouse.stock) ? (state.warehouse.stock[commType] || 0) : 0;
    let label = commType === 'food' ? 'Obilí (v pytlích)' : (commType === 'parts' ? 'Ocel & Náhradní díly' : (commType === 'fresh_food' ? 'Čerstvé potraviny' : 'Elektronika'));
    
    if (stock <= 0) {
        return notify("SKLAD", `Nemáš žádné ${label} na skladě k naložení.`, "warning");
    }

    let cityOpts = Object.keys(CITIES).filter(c => c !== "Zájezd").map(c => {
        let p = (state.cityPrices && state.cityPrices[c]) ? state.cityPrices[c][commType] : 150;
        return `<option value="${c}">${c} — Výkupní cena: ${p || 150} Kč/ks</option>`;
    }).join('');

    let vehicleCards = state.vehicles.map(v => {
        let cap = v.type === 'van' ? 30 : (v.type === 'solo' ? 80 : 200);
        let typeDesc = v.type === 'van' ? 'Dodávka (Pytle/balíky max 30 ks)' : (v.type === 'solo' ? 'Sólo náklaďák (Palety max 80 ks)' : 'Tahač (Volně ložené max 200 ks)');
        let dr = state.drivers.find(d => d.id == v.driverId);
        let drName = dr ? `👤 ${dr.name}` : '<span style="color:var(--orange)">⚠️ Bez řidiče (Bude automaticky přiřazen)</span>';
        let isFree = !v.job;
        let qtyToLoad = Math.min(stock, cap);

        return `
        <div class="card" style="background:rgba(45,55,70,0.55); border:1px solid rgba(255,255,255,0.15); border-radius:12px; padding:12px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
            <div style="flex:1">
                <div style="display:flex; align-items:center; gap:8px;">
                    <b style="color:var(--blue); font-size:15px">${v.model}</b>
                    <span class="vcard-type-tag" style="position:static; padding:2px 6px; border-radius:4px; font-size:9px;">${v.type.toUpperCase()}</span>
                </div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${typeDesc}</div>
                <div style="font-size:12px; margin-top:4px;">Řidič: ${drName}</div>
                <div style="font-size:11px; color:${isFree ? 'var(--green)' : 'var(--gold)'}; margin-top:2px;">
                    ${isFree ? '✅ Volné v depu Zájezd (Připraveno okamžitě)' : `⏳ Na trase (${v.job.dest}) — Bude zařazeno do fronty`}
                </div>
            </div>
            <div style="text-align:right;">
                <button class="btn btn-green btn-sm" style="font-weight:700; padding:8px 14px;" onclick="dispatchCustomCommodity(${v.id}, '${commType}', document.getElementById('modal-load-dest').value, ${qtyToLoad})">
                    📦 NALOŽIT ${qtyToLoad} KS
                </button>
            </div>
        </div>
        `;
    }).join('');

    let html = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-light); padding-bottom:10px; margin-bottom:15px">
            <h2 style="color:var(--orange); margin:0">📦 NALOŽIT DO VOZIDLA: ${label}</h2>
            <button class="btn btn-sm btn-dark" onclick="closeModal()" style="font-size:16px; padding:4px 10px; cursor:pointer;">&times;</button>
        </div>
        <div style="background:rgba(0,0,0,0.35); padding:10px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.08); margin-bottom:15px; display:flex; justify-content:space-between; align-items:center;">
            <span>Dostupné zásoby ve skladu: <b style="color:var(--orange); font-size:16px;">${stock} ks</b></span>
            <div style="display:flex; align-items:center; gap:8px;">
                <label style="font-size:12px;">Cíl výkupu:</label>
                <select id="modal-load-dest" style="background:#0c121c; color:#fff; border:1px solid var(--border-light); padding:4px 8px; border-radius:6px; font-size:12px;">
                    ${cityOpts}
                </select>
            </div>
        </div>
        <div style="max-height:55vh; overflow-y:auto; padding-right:5px">
            ${vehicleCards || '<div style="color:var(--text-muted); text-align:center; padding:20px;">Nemáš žádná vozidla. Kup si nejprve dodávku nebo kamion.</div>'}
        </div>
    `;
    showModal(html);
}

function renderWholesale() { 
    renderWarehouse(); 
}

function assignWarehouseJob(comm) { 
    openLoadCommodityModal(comm || 'food'); 
}

function dispatchCustomCommodity(explicitVid, explicitComm, explicitDest, explicitQty) {
    let vid = (explicitVid !== undefined) ? explicitVid : parseInt(document.getElementById('exp-vehicle')?.value);
    let dest = explicitDest || document.getElementById('exp-dest')?.value;
    let comm = explicitComm || document.getElementById('exp-comm')?.value;
    let qty = (explicitQty !== undefined) ? explicitQty : parseInt(document.getElementById('exp-qty')?.value);
    
    if (isNaN(vid)) return notify("EXPEDICE", "Vyber platné vozidlo.", "warning");
    if (!dest) return notify("EXPEDICE", "Vyber cílové město.", "warning");
    if (!comm) return notify("EXPEDICE", "Vyber komoditu.", "warning");
    
    let v = state.vehicles.find(x => x.id === vid);
    if (!v) return notify("EXPEDICE", "Vozidlo nenalezeno.", "danger");
    
    let stock = state.warehouse.stock[comm] || 0;
    if (stock <= 0) return notify("EXPEDICE", "Nedostatek zásob ve skladu.", "danger");
    
    let capacity = v.type === 'van' ? 30 : (v.type === 'solo' ? 80 : 200);
    if (isNaN(qty) || qty <= 0) qty = Math.min(stock, capacity);
    qty = Math.min(qty, stock, capacity);
    
    // Auto-Pair driver if missing so vehicle never freezes
    if (!v.driverId) {
        let freeDriver = state.drivers.find(d => !state.vehicles.some(veh => veh.driverId === d.id));
        if (freeDriver) {
            v.driverId = freeDriver.id;
        } else if (state.drivers.length > 0) {
            v.driverId = state.drivers[0].id;
        } else {
            let newId = Date.now();
            let newD = { id: newId, name: "Řidič Skladu", level: 1, xp: 0, req: 100, skills: { spd: 0 }, energy: 100, morale: 100, tacho: 0, restUntil: 0, lic: ['express', 'stehovani', 'sypky'], bio: "Specialista na velkoobchodní závozy.", trait: 'safe', deliveries: 0 };
            state.drivers.push(newD);
            v.driverId = newId;
        }
    }

    // Deduct stock from warehouse
    state.warehouse.stock[comm] -= qty;
    
    // Create custom job
    let label = comm === 'food' ? 'Obilí' : (comm === 'parts' ? 'Ocel' : (comm === 'fresh_food' ? 'Čerstvé jídlo' : 'Elektronika'));
    let customJob = {
        id: Date.now(),
        dest: dest,
        from: "Zájezd",
        pay: 0,
        cargo: `EXPEDICE: ${label} (${qty} ks)`,
        type: v.type,
        isCustomCommodity: true,
        isManualWarehouseJob: true,
        commodityType: comm,
        qty: qty,
        dist: Math.floor(Math.random() * 400) + 200
    };
    
    if (!v.job) {
        v.job = customJob;
        v.progress = 0;
    } else {
        v.queue = v.queue || [];
        v.queue.unshift(customJob);
    }
    v.newlyAssigned = true;
    
    if (typeof closeModal === 'function') closeModal();
    notify("EXPEDICE SPUŠTĚNA", `Vozidlo ${v.model} veze ${qty} ks ${label} do ${dest}.`, "success");
    pushToTicker(`<b>EXPEDICE:</b> Odeslána dodávka ${label} do ${dest} vozem ${v.model}.`, "info");
    SysLog('SKLAD', `🚚 Vlastní expedice: ${v.model} veze ${qty} ks ${label} do ${dest}.`);
    
    renderWarehouse();
    renderOverview();
    renderDispatch();
    renderAll();
    saveGame();
}

function fulfillB2BContract(idx) {
    const contracts = (state.warehouse.b2bContracts || []).filter(c => c.expiresDay >= state.day);
    const contract = contracts[idx];
    if (!contract) return notify('B2B', 'Kontrakt nenalezen.', 'warning');
    let stock = state.warehouse.stock[contract.itemType] || 0;
    if (stock < contract.qty) return notify('B2B', 'Nemáš dostatečné zásoby.', 'warning');
    state.warehouse.stock[contract.itemType] -= contract.qty;
    let reward = Math.floor(contract.qty * (state.marketPrices[contract.itemType] || 0) * contract.multiplier);
    addMoney(reward);
    pushToTicker(`<b>B2B:</b> Splněno ${contract.company} - +${reward.toLocaleString()} Kč`, 'success');
    SysLog('SKLAD', `🏢 B2B kontrakt pro ${contract.company} splněn (+${reward.toLocaleString()} Kč).`);
    state.warehouse.b2bContracts = (state.warehouse.b2bContracts || []).filter(c => c.id !== contract.id);
    notify('B2B', `Kontrakt ${contract.company} úspěšně splněn!`, 'success');
    saveGame();
    renderWarehouse();
    renderAll();
}

// Prodej uloženého nákladu: čerstvý za 85 % hodnoty, po 7 dnech už jen za 20 %
function getStoredCargoPrice(cargo) {
    const isExpired = state.day - cargo.storedDay > 7;
    return Math.floor((cargo.value || 0) * (isExpired ? 0.20 : 0.85));
}

function sellStoredCargo(idx) {
    const shipCargo = state.warehouse.shipCargo || [];
    const cargo = shipCargo[idx];
    if (!cargo) return;
    const price = getStoredCargoPrice(cargo);
    shipCargo.splice(idx, 1);
    addMoney(price);
    state.stats.totalEarned += price;
    notify('SKLAD', `Náklad ${cargo.name} prodán ze skladu za ${price.toLocaleString()} Kč.`, 'success');
    renderWarehouse();
    saveGame();
}

// INTERMODALNÍ SYNERGIE: Rozvody nákladu z lodí do sítě motorest/čerpaček
function distributeCargo(idx) {
    const shipCargo = state.warehouse.shipCargo || [];
    if (!shipCargo[idx]) return;
    
    const cargo = shipCargo[idx];
    const daysStored = state.day - cargo.storedDay;
    if (daysStored > 7) return notify('ZÁSOBOVÁNÍ', 'Náklad se zkazil.', 'danger');
    
    // K rozvozu je potřeba vlastní síť čerpaček s motorestem (kupuje se v záložce Benzínky)
    if (!state.gasNetwork || !(state.gasNetwork.level > 0) || !state.gasNetwork.hasDiner) {
        return notify('ZÁSOBOVÁNÍ', 'K rozvozu potřebuješ vlastní čerpačky s motorestem.', 'warning');
    }
    
    // Přidat synergický bonus na 48 hodin
    state.synergyBonus = {
        active: true,
        endDay: state.day + 2, // 48 hodin = 2 dny
        multiplier: 1.3 // 30% bonus
    };
    
    // Odstranit náklad ze skladu
    state.warehouse.shipCargo.splice(idx, 1);
    
    notify('SYNERGIE AKTIVNÍ', `Náklad ${cargo.name} rozvezen do sítě! +30% příjem na 48 hodin.`, 'gold');
    renderWarehouse();
    renderAll();
    saveGame();
}

