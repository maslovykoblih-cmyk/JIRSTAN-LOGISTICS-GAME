function genUsedCars() {
    state.usedCars = [];
    let numCars = Math.floor(Math.random() * 3) + 2; 
    for(let i=0; i<numCars; i++) {
        let baseCar = CAR_DB[Math.floor(Math.random() * CAR_DB.length)];
        let cond = 25 + Math.floor(Math.random() * 60); 
        
        let superDiscount = Math.random() < 0.20;
        let discountMultiplier = superDiscount ? 0.35 : 0.60;
        let price = Math.floor(baseCar.price * (discountMultiplier + Math.random() * 0.15));
        
        let deviation = superDiscount ? 25 : 15;
        let estimatedCond = Math.max(5, Math.min(95, cond + Math.floor((Math.random() - 0.5) * deviation * 2)));
        
        state.usedCars.push({
            id: Date.now() + i,
            baseId: baseCar.model,
            model: baseCar.model + " (Ojetina)",
            cat: baseCar.cat,
            price: price,
            spd: baseCar.spd * (0.85 + (Math.random()*0.1)), 
            cond: cond,
            estimatedCond: estimatedCond,
            deviation: deviation,
            superDiscount: superDiscount,
            img: baseCar.img
        });
    }
}

function generateBazaarMarket() {
    let count = 3 + Math.floor(Math.random() * 2);
    state.bazaarMarket = [];
    for (let i = 0; i < count; i++) {
        let isVeteran = Math.random() < 0.05;
        let base = FLIP_CAR_DB[Math.floor(Math.random() * FLIP_CAR_DB.length)];
        let condition = isVeteran ? 5 : (20 + Math.floor(Math.random() * 61)); // 5 pro veterán
        let cleanliness = isVeteran ? 10 : (10 + Math.floor(Math.random() * 51));
        let discount = isVeteran ? 0.10 : (0.45 + Math.random() * 0.25); // veterán extra levný
        let modelName = isVeteran ? `Zrezivělý Veterán ${base.n}` : base.n;
        
        let superDiscount = Math.random() < 0.20;
        let discountMultiplier = superDiscount ? 0.40 : 0.65;
        let discountVal = isVeteran ? 0.10 : (discountMultiplier + Math.random() * 0.15);
        
        let buyPrice = Math.max(5000, Math.floor(base.basePrice * discountVal));
        
        let deviation = superDiscount ? 25 : 15;
        let estimateDelta = Math.floor((Math.random() - 0.5) * deviation * 2);
        let estimatedCondition = Math.max(5, Math.min(95, condition + estimateDelta));
        
        state.bazaarMarket.push({
            id: `${Date.now()}_${i}_${Math.floor(Math.random()*10000)}`,
            baseId: base.id,
            model: modelName,
            cat: 'car',
            img: base.img,
            basePrice: base.basePrice,
            condition: condition,
            estimatedCondition: estimatedCondition,
            cleanliness: cleanliness,
            buyPrice: buyPrice,
            mods: [],
            isListed: false,
            offers: [],
            isVeteran: isVeteran,
            superDiscount: superDiscount,
            deviation: deviation
        });
    }
    saveGame();
    renderBazaar();
}

// Hodnota auta v bazaru. Stejný výpočet používá rychlý prodej, nabídky zákazníků i testovací jízda.
function getBazaarCarValue(car) {
    const base = car.basePrice || car.buyPrice || 10000;
    let k = 0.25 + (numOr(car.condition, 50) / 100) * 0.55 + (numOr(car.cleanliness, 50) / 100) * 0.06;
    if (car.partQuality === 'cheap') k *= 0.80;   // Penalizace za nekvalitní díly
    if (car.partQuality === 'premium') k *= 1.08; // Prémiový bonus
    if (car.mods && car.mods.includes('PRÉMIOVÝ LAK')) k *= 1.05;
    if (car.mods && car.mods.includes('ALU KOLA')) k *= 1.04;
    return Math.floor(base * k);
}

// Auto, které jsi od koupě neopravil, se neprodá dráž, než za kolik jsi ho koupil.
function capUnimprovedPrice(car, price) {
    if (car.boughtCondition === undefined || !car.buyPrice) return price;
    if (numOr(car.condition, 0) > car.boughtCondition) return price;
    return Math.min(price, Math.floor(car.buyPrice * 0.95));
}

function getBazaarSellPrice(car) {
    if (car.isVeteran && car.condition >= 100) return Math.floor(car.basePrice * 1.75); // Veterán max 1.75x
    return capUnimprovedPrice(car, getBazaarCarValue(car));
}

function buyBazaarCar(idx) {
    let car = state.bazaarMarket[idx];
    if (!car) { notify('CHYBA', 'Neplatné auto k zakoupení.', 'danger'); return; }
    if (state.money < car.buyPrice) { notify('CHYBA', 'Nemáš dost peněz na koupi auta.', 'danger'); return; }

    addMoney(-car.buyPrice, 'asset');
    
    let est = car.estimatedCondition !== undefined ? car.estimatedCondition : car.condition;
    let actual = car.condition;
    let difference = actual - est;
    let diffText = difference > 0 
        ? `v lepším stavu (+${difference}%) než se zdálo!` 
        : (difference < 0 ? `v horším stavu (${difference}%) kvůli skryté vadě!` : `přesně v očekávaném stavu (${actual}%).`);

    state.bazaarInventory.push({ ...car, boughtCondition: car.condition, mods: [], isListed: false, offers: [] });
    state.bazaarMarket.splice(idx, 1);

    notify('KOUPI OJETINY', `Koupili jste ${car.model}. Po důkladné prohlídce na zvedáku je auto ${diffText}`, difference >= 0 ? 'success' : 'warning');
    pushToTicker(`<b>AUTOBAZAR:</b> Zakoupen ${car.model} za ${car.buyPrice.toLocaleString('cs-CZ')} Kč. Skutečný stav: ${actual}% (odhad byl ${est}%).`, difference >= 0 ? 'success' : 'warning');
    saveGame();
    renderBazaar();
    updateUI();
}

function tuneBazaarCar(idx, type) {
    let car = state.bazaarInventory[idx];
    if (!car) { notify('CHYBA', 'Auto nenalezeno v garáži.', 'warning'); return; }

    let cost = 0;
    if (type === 'repair') {
        cost = Math.max(10000, Math.floor((100 - car.condition) * 2000));
        if (state.money < cost) return notify('CHYBA', 'Nemáš dost peněz na opravu.', 'danger');
        addMoney(-cost); car.condition = 100;
        notify('DÍLNA', `Auto opraveno za ${cost.toLocaleString('cs-CZ')} Kč.`, 'success');
    } else if (type === 'wash') {
        cost = 5000;
        if (state.money < cost) return notify('CHYBA', 'Nemáš dost peněz na mytí.', 'danger');
        addMoney(-cost); car.cleanliness = 100;
        notify('DÍLNA', `Auto vyleštěno za ${cost.toLocaleString('cs-CZ')} Kč.`, 'success');
    } else if (type === 'chip') {
        cost = 80000;
        if (state.money < cost) return notify('CHYBA', 'Nemáš dost peněz na CHIPTUNING.', 'danger');
        addMoney(-cost);
        if (!car.mods.includes('CHIPTUNING')) car.mods.push('CHIPTUNING');
        car.condition = Math.max(0, car.condition - 15);
        notify('DÍLNA', 'CHIPTUNING aplikován. Výkon roste, stav mírně klesá.', 'info');
    } else if (type === 'paint') {
        cost = 120000;
        if (state.money < cost) return notify('CHYBA', 'Nemáš dost peněz na lakování.', 'danger');
        addMoney(-cost);
        if (!car.mods.includes('PRÉMIOVÝ LAK')) car.mods.push('PRÉMIOVÝ LAK');
        notify('DÍLNA', 'Prémiový lak byl aplikován. Auta vypadá jako nové.', 'success');
    } else if (type === 'alu') {
        cost = 95000;
        if (state.money < cost) return notify('CHYBA', 'Nemáš dost peněz na Alu kola.', 'danger');
        addMoney(-cost);
        if (!car.mods.includes('ALU KOLA')) car.mods.push('ALU KOLA');
        notify('DÍLNA', 'Alu kola instalována. Auto má vyšší přitažlivost.', 'success');
    } else {
        notify('CHYBA', 'Neznámý typ servisu.', 'danger');
        return;
    }

    saveGame();
    renderBazaar();
}

function repairBazaarCar(idx) {
    let car = state.bazaarInventory[idx];
    if (!car) { notify('CHYBA', 'Auto nenalezeno v inventáři.', 'warning'); return; }
    
    let baseCost = Math.max(8000, Math.floor((100 - car.condition) * 1500));
    let cheapCost = Math.floor(baseCost * 0.5);
    let premiumCost = Math.floor(baseCost * 1.5);
    
    let html = `
        <h2 style="color:var(--purple); margin-top:0; font-family:'Orbitron'">🛠️ Volba náhradních dílů</h2>
        <p style="color:var(--text-muted)">Vyber kvalitu náhradních dílů pro opravu vozu <b>${car.model}</b> (stávající stav: ${car.condition}%).</p>
        
        <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:20px;">
            <div style="background:rgba(255, 42, 85, 0.05); border:1px solid rgba(255, 42, 85, 0.2); padding:12px; border-radius:6px; cursor:pointer;" onclick="executeBazaarRepair(${idx}, 'cheap', ${cheapCost})">
                <div style="display:flex; justify-content:space-between; font-weight:bold; color:var(--red);">
                    <span>🔴 Levné díly (druhovýroba)</span>
                    <span>${cheapCost.toLocaleString('cs-CZ')} Kč</span>
                </div>
                <div style="font-size:11px; color:#aaa; margin-top:4px;">${fxSentence(PART_FX.cheap)}, snižuje morálku řidiče. <b>Riziko poruchy 25 % při prodeji (PR katastrofa)!</b></div>
            </div>
            
            <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-light); padding:12px; border-radius:6px; cursor:pointer;" onclick="executeBazaarRepair(${idx}, 'standard', ${baseCost})">
                <div style="display:flex; justify-content:space-between; font-weight:bold; color:white;">
                    <span>⚪ STANDARDNÍ (OEM KVALITA)</span>
                    <span>${baseCost.toLocaleString('cs-CZ')} Kč</span>
                </div>
                <div style="font-size:11px; color:#aaa; margin-top:4px;">Standardní vlastnosti a spolehlivost. Bez rizik a bonusů.</div>
            </div>
            
            <div style="background:rgba(0, 255, 102, 0.05); border:1px solid rgba(0, 255, 102, 0.2); padding:12px; border-radius:6px; cursor:pointer;" onclick="executeBazaarRepair(${idx}, 'premium', ${premiumCost})">
                <div style="display:flex; justify-content:space-between; font-weight:bold; color:var(--green);">
                    <span>🟢 Prémiové díly</span>
                    <span>${premiumCost.toLocaleString('cs-CZ')} Kč</span>
                </div>
                <div style="font-size:11px; color:#aaa; margin-top:4px;">${fxSentence(PART_FX.premium)}, zvyšuje morálku řidiče. <b>+5 reputace při prodeji (Spokojený zákazník)!</b></div>
            </div>
        </div>
        
        <button class="btn btn-dark" style="width:100%" onclick="closeModal()">Zrušit</button>
    `;
    showModal(html);
}

function executeBazaarRepair(idx, quality, cost) {
    let car = state.bazaarInventory[idx];
    if (!car) return;
    if (state.money < cost) { notify('FINANCE', 'Nemáš dost peněz na tuto opravu!', 'danger'); return; }
    
    addMoney(-cost);
    if (quality === 'cheap') {
        car.condition = 75; // Levná druhovýroba dosáhne max 75% stavu
        car.partQuality = 'cheap';
    } else if (quality === 'premium') {
        car.condition = 100;
        car.partQuality = 'premium';
    } else {
        car.condition = 95;
        car.partQuality = 'standard';
    }
    
    notify('DÍLNA', `Vůz ${car.model} byl opraven (${quality === 'cheap' ? 'Levné díly - max 75%' : (quality === 'premium' ? 'Prémiové díly - 100%' : 'Standardní OEM - 95%')}).`, 'success');
    closeModal();
    saveGame();
    renderBazaar();
    updateUI();
}

function transferBazaarCarToFleet(idx) {
    let car = state.bazaarInventory[idx];
    if (!car) { notify('CHYBA', 'Auto nenalezeno v inventáři.', 'danger'); return; }
    if (car.condition < 90) { notify('DÍLNA', 'Auto musí být opraveno aspoň na 90 % stavu před převodem do flotily!', 'warning'); return; }
    if (getHomeFleetCount() >= (state.garageCapacity || 5)) { notify('GARÁŽ', 'Tvá garáž je plná! Přikup nová stání.', 'warning'); return; }
    
    let base = CAR_DB.find(x => x.model === car.model.replace(" (Ojetina)", "")) || CAR_DB[0];
    
    state.vehicles.push({
        id: Date.now(),
        type: car.cat || 'car',
        model: car.model.replace(" (Ojetina)", ""),
        driverId: null,
        loc: 'Jirstanov',
        job: null,
        queue: [],
        progress: 0,
        cond: car.condition,
        wear: 0,
        fuel: 100,
        spd: car.spd || base.spd || 1.0,
        upgrades: (car.mods || []).map(m => m === 'CHIPTUNING' ? 'chip' : m), // chip z bazaru platí i ve flotile
        trailer: null,
        cleanliness: numOr(car.cleanliness, 100),
        partQuality: car.partQuality || 'standard',
        buyPrice: car.buyPrice
    });
    
    state.bazaarInventory.splice(idx, 1);
    notify('FLOTILA', `${car.model} byl úspěšně zařazen do aktivní flotily.`, 'success');
    pushToTicker(`<b>FLOTILA:</b> Zařazeno auto ${car.model} z vlastního autobazaru.`, 'success');
    closeModal();
    saveGame();
    renderBazaar();
    renderFleet();
    updateUI();
}

function checkBazaarSalePR(car) {
    if (car.partQuality === 'cheap' && Math.random() < 0.25) {
        addReputation(-15, 'levné díly v prodaném autě');
        notify('PR KATASTROFA!', `Zákazník reklamoval vůz ${car.model}! Levné druhovýrobové díly selhaly hned druhý den. Ztráta 15 reputace!`, 'danger');
        pushToTicker(`<b>REKLAMACE BAZARU:</b> Vůz ${car.model} s levnými díly se rozbil. Zákazník požaduje penále. Ztráta 15 reputace.`, 'danger');
    } else if (car.partQuality === 'premium') {
        addReputation(5, 'poctivě opravené auto z bazaru');
        notify('SPOKOJENÝ ZÁKAZNÍK', `Zákazník oceňuje prémiové náhradní díly a doporučuje tvůj bazar dále. +5 reputace!`, 'success');
        pushToTicker(`<b>BOP BONUS:</b> Vynikající pověst bazaru díky prémiové opravě vozu ${car.model}. +5 reputace.`, 'success');
    }
}

function washBazaarCar(idx) {
    let car = state.bazaarInventory[idx];
    if (!car) { notify('CHYBA', 'Auto nenalezeno v inventáři.', 'warning'); return; }
    let cost = 4000;
    if (state.money < cost) return notify('CHYBA', 'Nemáš dost peněz na mytí.', 'danger');
    addMoney(-cost);
    car.cleanliness = 100;
    notify('AUTOBÁZAR', `${car.model} umyté za ${cost.toLocaleString('cs-CZ')} Kč.`, 'success');
    saveGame();
    renderBazaar();
    updateUI();
}

function sellBazaarCar(idx) {
    let car = state.bazaarInventory[idx];
    if (!car) { notify('CHYBA', 'Auto nenalezeno v inventáři.', 'warning'); return; }
    if (car.isVeteran && car.condition >= 100) {
        let sellPrice = getBazaarSellPrice(car);
        addMoney(sellPrice, 'asset');
        checkBazaarSalePR(car);
        state.bazaarInventory.splice(idx, 1);
        notify('PRODEJ', `${car.model} (Veterán) prodáno za ${sellPrice.toLocaleString('cs-CZ')} Kč!`, 'success');
        pushToTicker(`<b>AUTOBAZAR:</b> Prodán veterán ${car.model} za ${sellPrice.toLocaleString('cs-CZ')} Kč.`, 'success');
        saveGame(); renderBazaar(); updateUI(); return;
    }
    
    // Rychlý prodej je jistý, zákazníci z nabídek obvykle dají víc
    let sellPrice = getBazaarSellPrice(car);
    addMoney(sellPrice, 'asset');
    checkBazaarSalePR(car);
    state.bazaarInventory.splice(idx, 1);
    notify('PRODEJ', `${car.model} prodáno za ${sellPrice.toLocaleString('cs-CZ')} Kč.`, 'success');
    pushToTicker(`<b>AUTOBAZAR:</b> Prodáno ${car.model} za ${sellPrice.toLocaleString('cs-CZ')} Kč.`, 'success');
    saveGame();
    renderBazaar();
    updateUI();
}

function listBazaarCar(idx) {
    let car = state.bazaarInventory[idx];
    if (!car) { notify('CHYBA', 'Auto nenalezeno v garáži.', 'warning'); return; }
    if (car.isListed) { notify('INFO', 'Auto již je v showroomu.', 'info'); return; }
    car.isListed = true;
    car.offers = [];
    car.testDriveUsed = false;
    notify('AUTOBÁZAR', `${car.model} je nyní vystaven k prodeji.`, 'success');
    saveGame();
    renderBazaar();
}

function testDriveBazaarCar(idx) {
    let car = state.bazaarInventory[idx];
    if (!car) { notify('CHYBA', 'Auto nenalezeno.', 'warning'); return; }
    if (!car.isListed) return notify('AUTOBAZAR', 'Auto musí být vystavené.', 'warning');
    if (car.testDriveUsed) return notify('AUTOBAZAR', 'Testovací jízda již byla použita.', 'info');

    car.testDriveUsed = true;
    if (Math.random() < 0.8) {
        let bestOffer = (car.offers || []).reduce((acc, o) => o.amount > (acc?.amount||0) ? o : acc, null);
        let offerPrice = bestOffer ? bestOffer.amount : getBazaarCarValue(car);
        let finalPrice = capUnimprovedPrice(car, Math.floor(offerPrice * 1.10));
        addMoney(finalPrice, 'asset');
        state.bazaarInventory.splice(idx, 1);
        notify('TESTOVACÍ JÍZDA', `${car.model} byl prodán po testovací jízdě za ${finalPrice.toLocaleString('cs-CZ')} Kč!`, 'success');
        pushToTicker(`<b>AUTOBAZAR:</b> Testovací jízda měla úspěch. ${car.model} prodán.`, 'success');
    } else {
        car.offers = [];
        car.condition = Math.max(0, numOr(car.condition, 100) - 15);
        notify('TESTOVACÍ JÍZDA', `Zákazník odřel auto. Kondice -15%, nabídky odstraněny.`, 'warning');
    }
    saveGame();
    renderBazaar();
    updateUI();
}

function generateBazaarOffers() {
    if (!state.bazaarInventory || state.bazaarInventory.length === 0) return;
    state.bazaarInventory.forEach(car => {
        if (!car.isListed) { car.offers = []; return; }
        let offerCount = Math.floor(Math.random() * 3); // 0-2
        car.offers = [];
        for (let i = 0; i < offerCount; i++) {
            let randomNoise = 1.00 + (Math.random() * 0.20); // zákazník dá o 0 až 20 % víc než rychlý prodej
            let amount = capUnimprovedPrice(car, Math.floor(getBazaarCarValue(car) * randomNoise));
            car.offers.push({ id: `${car.id}_${i}_${Math.floor(Math.random()*10000)}`, name: `Zákazník ${NAMES_F[Math.floor(Math.random()*NAMES_F.length)]}`, amount: amount });
        }
    });
    saveGame();
    renderBazaar();
}

function acceptBazaarOffer(carIdx, offerId) {
    let car = state.bazaarInventory[carIdx];
    if (!car) return notify('CHYBA', 'Auto nenalezeno.', 'danger');
    let offerIndex = car.offers.findIndex(o => o.id === offerId);
    if (offerIndex === -1) return notify('CHYBA', 'Nabídka neexistuje.', 'danger');
    let offer = car.offers[offerIndex];

    addMoney(offer.amount, 'asset');
    checkBazaarSalePR(car);
    state.bazaarInventory.splice(carIdx, 1);
    pushToTicker(`<b>AUTOBAZAR:</b> Auto ${car.model} prodáno za ${offer.amount.toLocaleString('cs-CZ')} Kč.`, 'success');
    notify('PRODEJ', `Auto prodáno za ${offer.amount.toLocaleString('cs-CZ')} Kč!`, 'success');
    saveGame();
    renderBazaar();
}

// --- Stránka Autobazar: dražba, trh ojetin a vlastní garáž (bazaar.css, dražba je v auction.js) ---
let bazaarView = 'auction';
const BAZAAR_VIEWS = [['auction', 'Aukce'], ['market', 'Trh ojetin'], ['garage', 'Moje garáž']];
function setBazaarView(view) { bazaarView = view; renderBazaar(); }
function renderBazaar() {
    const tabs = document.getElementById('baz-tabs'), market = document.getElementById('baz-market'), garage = document.getElementById('baz-inventory'); if (!tabs || !market || !garage) return;
    const count = { auction: '', market: ` (${state.bazaarMarket.length})`, garage: ` (${state.bazaarInventory.length})` };
    if (!tabs.children.length) BAZAAR_VIEWS.forEach(([id]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'filter-btn'; b.dataset.view = id; b.onclick = () => setBazaarView(id); tabs.append(b); });
    BAZAAR_VIEWS.forEach(([id, name], i) => { const b = tabs.children[i], on = id === bazaarView; b.textContent = name + count[id]; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    document.getElementById('baz-auction').hidden = bazaarView !== 'auction'; market.hidden = bazaarView !== 'market'; garage.hidden = bazaarView !== 'garage';
    renderLiveAuction();
    const tone = n => n > 65 ? 'good' : n > 35 ? 'mid' : 'bad', photo = c => c.img ? `<img src="${txt(c.img)}" alt="">` : '<i class="bz-none" aria-hidden="true">🚗</i>', bar = n => `<span class="bz-bar ${tone(n)}"><i style="width:${n}%"></i></span>`, full = n => Math.max(0, Math.min(100, Math.round(numOr(n, 0))));
    const parts = { cheap: 'levné díly', premium: 'prémiové díly' };
    market.innerHTML = state.bazaarMarket.length ? state.bazaarMarket.map((c, i) => {
        if (c.estimatedCondition === undefined) c.estimatedCondition = c.condition;
        if (c.deviation === undefined) c.deviation = 15;
        const n = full(c.estimatedCondition), look = n > 70 ? 'vypadá dobře' : n > 45 ? 'běžně ojeté' : 'může mít skryté vady', tag = c.isVeteran ? 'Veterán' : c.superDiscount ? 'Výhodně, ale s rizikem' : '';
        return `<article class="bz-car">${photo(c)}${tag ? `<em>${tag}</em>` : ''}<h3>${txt(c.model)}</h3><p>Stav asi ${n} % (±${c.deviation} %), ${look}. Čistota ${c.cleanliness} %.</p>${bar(n)}<footer><strong>${kc(c.buyPrice)}</strong><button type="button" class="btn btn-gold" onclick="buyBazaarCar(${i})">Koupit</button></footer></article>`;
    }).join('') : '<p class="bz-empty">Trh je teď prázdný. Nová auta přijedou každé tři dny.</p>';
    garage.innerHTML = state.bazaarInventory.length ? state.bazaarInventory.map((c, i) => {
        const n = full(c.condition), extra = [parts[c.partQuality], ...(c.mods || []).map(m => m.toLowerCase())].filter(Boolean).join(', ');
        return `<article class="bz-car">${photo(c)}${c.isListed ? '<em>Vystavené k prodeji</em>' : ''}<h3>${txt(c.model)}</h3><p>Stav ${n} %, čistota ${c.cleanliness} %${extra ? `, ${txt(extra)}` : ''}.</p>${bar(n)}
            <div class="bz-do"><button type="button" class="btn btn-dark" onclick="repairBazaarCar(${i})">Opravit</button><button type="button" class="btn btn-dark" onclick="washBazaarCar(${i})">Umýt</button>${c.isListed ? `<button type="button" class="btn btn-dark" onclick="testDriveBazaarCar(${i})" ${c.testDriveUsed ? 'disabled' : ''}>Testovací jízda</button>` : `<button type="button" class="btn btn-dark" onclick="listBazaarCar(${i})">Vystavit</button>`}${n >= 90 ? `<button type="button" class="btn btn-dark" onclick="transferBazaarCarToFleet(${i})">Do flotily</button>` : ''}</div>
            <footer><strong>${kc(getBazaarSellPrice(c))}</strong><button type="button" class="btn btn-gold" onclick="sellBazaarCar(${i})">Prodat hned</button></footer></article>`;
    }).join('') : '<div class="bz-empty"><b>Garáž je prázdná</b><p>Kup auto na trhu. Tady ho umyješ, opravíš a prodáš.</p><button type="button" class="btn btn-gold" onclick="setBazaarView(\'market\')">Na trh ojetin</button></div>';
}
