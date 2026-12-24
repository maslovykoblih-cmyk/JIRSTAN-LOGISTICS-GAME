function buyCommodity(type, amount) {
    if (!state.warehouse) return;
    ensureCityPrices();
    let localPrice = state.cityPrices["Zájezd"][type] || state.marketPrices[type] || 200; // cena u nás
    let total = localPrice * amount;
    if (state.money < total) return notify('Sklad', 'Nemáš dost peněz na nákup.', 'danger');
    let space = getWarehouseCapacity() - ((state.warehouse.stock.electronics || 0) + (state.warehouse.stock.food || 0) + (state.warehouse.stock.parts || 0) + (state.warehouse.stock.fresh_food || 0));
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
    ensureCityPrices();
    let localPrice = state.cityPrices["Zájezd"][type] || state.marketPrices[type] || 200; // cena u nás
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
    addMoney(-cost, 'asset');
    state.warehouse.level = (state.warehouse.level || 1) + 1;
    state.warehouse.capacity += 500;
    notify('Sklad', `Velkosklad zvýšen na úroveň ${state.warehouse.level}. Kapacita: ${getWarehouseCapacity()}.`, 'success');
    SysLog('SKLAD', `🏗️ Rozšíření skladu na Level ${state.warehouse.level} (Kapacita: ${state.warehouse.capacity}).`);
    renderWarehouse(); renderAll(); saveGame();
}

function upgradeColdStorage() {
    state.warehouse = state.warehouse || { stock: {}, capacity: 1000, level: 1, cold_storage: 0 };
    if (state.warehouse.cold_storage >= 3) return notify('Sklad', 'Chladicí systém je na maximu.', 'info');
    const cost = 2000000;
    if (state.money < cost) return notify('Sklad', `Potřebuješ ${cost.toLocaleString()} Kč na upgrade chladicího boxu.`, 'warning');
    addMoney(-cost, 'asset');
    state.warehouse.cold_storage = (state.warehouse.cold_storage || 0) + 1;
    notify('Sklad', `Chladicí úroveň zvýšena na ${state.warehouse.cold_storage}. Zkažení čerstvého jídla klesá.`, 'success');
    SysLog('SKLAD', `❄️ Upgrade chladicího boxu na úroveň ${state.warehouse.cold_storage}.`);
    renderWarehouse(); renderAll(); saveGame();
}

function renderWarehouse() {
    const m = document.getElementById('warehouse-market');
    const s = document.getElementById('warehouse-storage');
    if (!m || !s) return;

    ensureCityPrices();

    renderTradeToday(); // co se dnes vyplatí, kdo co shání a firmy, které si přijedou samy (trade.js)

    // 1. Ceny v městech, kam se dá zboží dovézt. Nejvýhodnější jsou nahoře.
    const home = state.cityPrices["Zájezd"], gain = c => Math.max(...Object.keys(GOODS).map(k => state.cityPrices[c][k] / home[k]));
    const cityRowsHtml = getTradeCities().sort((a, b) => gain(b) - gain(a)).map(c => `<tr><th scope="row">${c}</th>${Object.keys(GOODS).map(k => { const p = state.cityPrices[c][k], r = p / home[k]; return `<td class="${r >= 1.15 ? 'good' : r < 1 ? 'low' : ''}">${p.toLocaleString('cs-CZ')}</td>`; }).join('')}</tr>`).join('');
    m.innerHTML = `
        <h3>Kolik kde za zboží dají</h3>
        <p class="trade-note">Za kus v Kč. U nás v Zájezdu je to ${Object.keys(GOODS).map(k => `${GOODS[k].icon} ${home[k].toLocaleString('cs-CZ')}`).join(' · ')}. Zeleně je aspoň o 15 % víc.</p>
        <div class="trade-prices"><table><thead><tr><th scope="col">Město</th>${Object.keys(GOODS).map(k => `<th scope="col">${GOODS[k].icon} <span>${GOODS[k].n}</span></th>`).join('')}</tr></thead><tbody>${cityRowsHtml}</tbody></table></div>
    `;

    // 2. Storage information
    let totalStock = (state.warehouse.stock.electronics || 0) + (state.warehouse.stock.food || 0) + (state.warehouse.stock.parts || 0) + (state.warehouse.stock.fresh_food || 0);
    let pct = Math.min(100, Math.round(totalStock / getWarehouseCapacity() * 100));

    let vehicleSelectOptions = state.vehicles.filter(v => !isBranchVehicle(v)).map(v => `<option value="${v.id}">${v.model} (uveze ${getLoadPieces(v)} ks)${v.job ? `, teď jede do ${v.job.dest}` : ''}</option>`).join('');
    if (!vehicleSelectOptions) vehicleSelectOptions = `<option value="" disabled>Nemáš žádná vozidla ve flotile</option>`;
    let citySelectOptions = getTradeCities().sort((a, b) => a.localeCompare(b, 'cs')).map(c => `<option value="${c}">${c}</option>`).join('');

    s.innerHTML = `
        <h3 style="margin-top:0; font-family:'Rajdhani',sans-serif; letter-spacing:1px">Tvůj sklad (${totalStock}/${getWarehouseCapacity()})</h3>
        <div style="height:14px; background: rgba(0,0,0,0.6); border-radius:8px; overflow:hidden; margin-bottom:18px; border: 1px solid rgba(255,255,255,0.08); box-shadow: inset 0 2px 5px rgba(0,0,0,0.5)">
           <div style="height:100%; width:${pct}%; background: linear-gradient(90deg, var(--blue), var(--orange)); transition: width 0.3s ease; box-shadow: 0 0 10px rgba(0,212,255,0.5)"></div>
        </div>
        
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:15px">
            <button class="btn btn-sm btn-teal" onclick="upgradeColdStorage()" ${state.warehouse.cold_storage >= 3 ? 'disabled' : ''}>Lepší chlazení za 2 000 000 Kč</button>
            <button class="btn btn-sm btn-orange" onclick="upgradeWarehouse()">Zvětšit sklad (+500) za ${(500000 * state.warehouse.level).toLocaleString()} Kč</button>
        </div>
        
        ${renderQuarry()}
        <details class="trade-exact"><summary>Naložit přesný počet kusů</summary>
        <div style="background:rgba(0,0,0,0.3); padding:12px; border-radius:10px; border:1px solid rgba(255,255,255,0.08); font-size:12px">
            <div style="margin-bottom:8px">
                <label>Zvolit komoditu:</label>
                <select id="exp-comm" style="width:100%; background:rgba(6,12,24,0.9); border:1px solid var(--border-light); color:white; padding:6px; border-radius:6px; margin-top:2px">
                    <option value="food">${GOODS.food.n} (máš ${state.warehouse.stock.food || 0})</option>
                    <option value="parts">${GOODS.parts.n} (máš ${state.warehouse.stock.parts || 0})</option>
                    <option value="electronics">${GOODS.electronics.n} (máš ${state.warehouse.stock.electronics || 0})</option>
                    <option value="fresh_food">${GOODS.fresh_food.n} (máš ${state.warehouse.stock.fresh_food || 0})</option>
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
        </div></details>
        
        <h3 style="margin-top:20px; color:var(--blue);">🚢 ZÁSOBOVÁNÍ SÍTĚ</h3>
        <div id="warehouse-supply-network"></div>
        
    `;

    // 3. Zásobování vlastní sítě stanic
    const supplyEl = document.getElementById('warehouse-supply-network');
    if (supplyEl) {
        const shipCargo = state.warehouse.shipCargo || [];
        if (shipCargo.length === 0) {
            supplyEl.innerHTML = '<p class="trade-note">Zatím tu není žádný náklad z lodí. Až budeš mít loď, můžeš si její náklad uložit sem.</p>';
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

    drawWarehouseChart();
}

function renderWholesale() { 
    renderWarehouse(); 
}

function assignWarehouseJob(comm) { 
    openLoadCommodityModal(comm || 'food'); 
}

function dispatchCustomCommodity(explicitVid, explicitComm, explicitDest, explicitQty, demandId) {
    let vid = (explicitVid !== undefined) ? explicitVid : parseInt(document.getElementById('exp-vehicle')?.value);
    let dest = explicitDest || document.getElementById('exp-dest')?.value;
    let comm = explicitComm || document.getElementById('exp-comm')?.value;
    let qty = (explicitQty !== undefined) ? explicitQty : parseInt(document.getElementById('exp-qty')?.value);
    
    if (isNaN(vid)) return notify("EXPEDICE", "Vyber platné vozidlo.", "warning");
    if (!dest) return notify("EXPEDICE", "Vyber cílové město.", "warning");
    if (!comm) return notify("EXPEDICE", "Vyber komoditu.", "warning");
    
    let v = state.vehicles.find(x => String(x.id) === String(vid));
    if (!v) return notify("EXPEDICE", "Vozidlo nenalezeno.", "danger");
    if (isBranchVehicle(v) || (CITIES[dest] && CITIES[dest].isOverseas)) return notify("EXPEDICE", "Zboží ze skladu v Zájezdu vozí jen evropská auta a jen po Evropě.", "warning");
    
    let stock = state.warehouse.stock[comm] || 0;
    if (stock <= 0) return notify("EXPEDICE", "Nedostatek zásob ve skladu.", "danger");
    
    const demand = getDemand().find(d => String(d.id) === String(demandId) && d.city === dest && d.item === comm);
    let capacity = Math.min(getLoadPieces(v), demand ? demand.qty : Infinity);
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
    let label = GOODS[comm].n;
    let customJob = {
        id: Date.now(),
        dest: dest,
        from: "Zájezd",
        pay: 0,
        cargo: `Ze skladu: ${label} (${qty} ks)`,
        type: v.type,
        isCustomCommodity: true,
        isManualWarehouseJob: true,
        commodityType: comm,
        qty: qty,
        freight: getGoodsFreight(v.type, dest, qty),
        dist: getRouteKm('Zájezd', dest)
    };
    if (demand) { // město si zboží objednalo: cena je domluvená, i kdyby se trh pohnul
        customJob.unitPrice = demand.price;
        customJob.demand = { ...demand };
        demand.qty -= qty;
        state.warehouse.demand = getDemand().filter(d => d.qty > 0);
    }
    state.warehouse.sent = numOr(state.warehouse.sent, 0) + 1;
    
    if (!v.job) {
        v.job = customJob;
        v.progress = 0;
    } else {
        v.queue = v.queue || [];
        v.queue.unshift(customJob);
    }
    v.newlyAssigned = true;
    
    if (typeof closeModal === 'function') closeModal();
    notify("SKLAD", `${v.model} veze do ${dest} ${qty} ks (${label}).${v.job === customJob ? getRideButton(v) : ''}`, "success");
    pushToTicker(`<b>SKLAD:</b> ${v.model} veze ${qty} ks (${label}) do ${dest}.`, "info");
    SysLog('SKLAD', `🚚 Vlastní expedice: ${v.model} veze ${qty} ks ${label} do ${dest}.`);
    
    renderWarehouse();
    renderOverview();
    renderDispatch();
    renderAll();
    doStartSteps(); doChapters();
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

