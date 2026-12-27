// HQ
function renderHQ() {
    const el = document.getElementById('hq-grid'); if(!el) return;
    el.innerHTML = HQ_DB.map(h => {
        let lvl = state.hq[h.id] || 0; let cost = h.baseCost * (lvl + 1); let isMax = lvl >= h.maxLvl;
        return `<div class="hq-building ${isMax?'hq-maxed':''}" onclick="showHqModal('${h.id}')"><div style="font-size:32px;margin-bottom:10px">${h.icon}</div><h3 style="margin:0">${h.n}</h3><div style="font-size:12px;color:var(--text-muted);margin:5px 0">${h.desc}</div><div style="font-size:11px;color:var(--teal);margin-bottom:10px">${h.bonus}</div><div style="display:flex;justify-content:space-between;align-items:center"><b>Level ${lvl}/${h.maxLvl}</b> ${isMax?'<span style="color:var(--green)">MAX</span>':`<span style="color:var(--orange)">${cost.toLocaleString()} Kč</span>`}</div><div class="hq-lvl-bar"><div class="hq-lvl-fill" style="width:${(lvl/h.maxLvl)*100}%"></div></div></div>`;
    }).join('');
}

function upgradeHQ(id, cost) {
    const def = HQ_DB.find(h => h.id === id);
    const lvl = state.hq[id] || 0;
    if (def) {
        if (lvl >= def.maxLvl) return notify("HQ", "Tahle budova už má nejvyšší úroveň.", "info");
        cost = def.baseCost * (lvl + 1);
    }
    if(state.money >= cost) {
        addMoney(-cost, 'asset');
        state.hq[id] = lvl + 1;
        if (id === 'garage') state.garageCapacity = numOr(state.garageCapacity, 5) + 2;
        notify("HQ", "Infrastruktura vylepšena!", "success");
        if (id === 'fuel_depot') updateFuelUI();
        renderHQ();
        renderTower();
        saveGame();
    } else {
        notify("FINANCE", "Nemáš peníze na vylepšení HQ!", "warning");
    }
}

// ============================================================
// JIRSTAN TOWER — TYCOON 8-BIT CUTAWAY & CENTRAL COMMAND
// ============================================================

let tycoonCanvasEngine = null;

// Kam patří která budova: záložka, kde se její přínos používá
const HQ_TABS = { workshop: ['workshop', '🔧 Přejít do autoservisu'], logistics_center: ['auction', '📦 Přejít na burzu zakázek'], office: ['auction', '📋 Přejít na burzu zakázek'], relax_zone: ['hr', '☕ Přejít k řidičům'], port_hub: ['overseas', '🚢 Přejít do Zámoří'], airport_hangar: ['overseas', '✈️ Přejít do Zámoří'], bus_terminal: ['buses', '🚌 Přejít k autobusům'], garage: ['fleet', '🚛 Přejít k vozům'], fuel_depot: ['bank', '⛽ Koupit naftu do nádrže'] };

const HQ_FROM_START = ['garage', 'office', 'workshop', 'fuel_depot']; // stojí od prvního dne, dají se jen vylepšit

function openTab(id) { switchTab(id, document.querySelector(`.nav-btn[onclick*="'${id}'"]`)); }

// Okno jedné budovy sídla: co dělá, na jaké je úrovni a kolik stojí další
function showHqModal(id) {
    const def = HQ_DB.find(h => h.id === id);
    if (!def) return;
    const lvl = numOr(state.hq[id], 0), isMax = lvl >= def.maxLvl, cost = def.baseCost * (lvl + 1), tab = HQ_TABS[id], stands = lvl > 0 || HQ_FROM_START.includes(id);
    document.getElementById('modal-content').innerHTML = `
        <h2 style="color:var(--gold); margin-top:0">${def.n}</h2>
        <p style="color:var(--text-muted)">${def.desc}</p>
        <div style="background:rgba(0,0,0,0.3); padding:15px; border-radius:8px; border:1px solid var(--border-light); margin-bottom:20px; font-size:13px; line-height:1.6">
            <div>Úroveň: <b>${lvl} / ${def.maxLvl}</b>${stands ? '' : ' (zatím nepostaveno)'}</div>
            ${def.bonus ? `<div>${def.bonus}</div>` : ''}
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px">
            ${isMax ? '<div style="color:var(--green); font-weight:bold">✅ Nejvyšší úroveň</div>'
                : `<button class="btn btn-green" ${state.money >= cost ? '' : 'disabled'} onclick="upgradeHQ('${id}'); showHqModal('${id}')">${stands ? '⬆️ VYLEPŠIT' : '🏗️ POSTAVIT'} (${kc(cost)})</button>`}
            ${tab ? `<button class="btn btn-blue" onclick="closeModal(); openTab('${tab[0]}')">${tab[1]}</button>` : ''}
        </div>
        <button class="btn btn-dark" onclick="closeModal()">Zavřít</button>`;
    document.getElementById('modal-overlay').style.display = 'flex';
}

function renderTower() {
    const container = document.getElementById('shelter-tower-container');
    if (!container) return;

    state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80, underConstruction: null };
    state.tower.floors = state.tower.floors || [2, 3];
    state.tower.levels = state.tower.levels || {};
    if (state.tower.happiness === undefined) state.tower.happiness = 85;
    if (state.tower.energy === undefined) state.tower.energy = 90;

    const totalVehicles = state.vehicles.length + (state.ships || []).length + (state.planes || []).length + (state.buses || []).length;
    const activeRoutes = Math.max(12, Object.keys(CITIES).length * 8);

    // Calculate Tycoon Level & Exp
    const tycoonLevel = Math.max(1, Math.min(100, Math.floor(Math.sqrt(Math.max(10000, state.totalEarned || state.money) / 50000)) + (state.tower.floors.length * 3)));
    const expPercent = Math.min(99, Math.floor((state.totalEarned % 500000) / 5000) || 84);
    const rankTitle = tycoonLevel > 50 ? 'LOGISTICS TYCOON SUPREME' : (tycoonLevel > 30 ? 'LOGISTICS KING' : (tycoonLevel > 15 ? 'REGIONAL MAGNATE' : 'RISING OPERATOR'));

    const layoutHtml = `
    <!-- Top Tycoon Bar -->
    <div class="tycoon-top-hud">
        <div class="tycoon-rank-badge">
            <div class="tycoon-rank-title">
                <span>LEVEL ${tycoonLevel}</span>
                <span style="color:var(--text-muted)">|</span>
                <span>EXP: ${expPercent}%</span>
                <span style="color:var(--gold); font-size:10px">(${rankTitle})</span>
            </div>
            <div class="tycoon-exp-track">
                <div class="tycoon-exp-fill" style="width:${expPercent}%"></div>
            </div>
        </div>

        <div class="tycoon-currency-group">
            <div class="tycoon-currency-item">
                <span style="font-size:13px; color:var(--text-muted)">CASH:</span>
                <span class="tycoon-currency-cash">${state.money.toLocaleString()} Kč</span>
            </div>
            <div class="tycoon-currency-item">
                <span style="font-size:13px; color:var(--text-muted)">GEMS:</span>
                <span class="tycoon-currency-gems">💎 ${state.jirmanCoins || 750}</span>
            </div>
        </div>

        <div class="tycoon-profile-badge">
            <div class="tycoon-profile-avatar">👨‍💼</div>
            <div>
                <div style="font-weight:800; font-size:13px; color:#fff; font-family:'Orbitron'">Radim Hradil</div>
                <div style="font-size:10px; color:var(--cyan); letter-spacing:1px">CEO & TYCOON OWNER</div>
            </div>
        </div>
    </div>

    <!-- Vitals Status Bar -->
    <div class="vault-hud-bar" style="margin-bottom:20px">
        <div>
            <span style="color:var(--cyan); font-size:11px; text-transform:uppercase; letter-spacing:2px; font-weight:700">🏢 Jirstan Tower</span>
            <div style="font-size:22px; font-weight:900; color:white; font-family:'Orbitron'">${(state.tower.floors.length + 4) * 12} m <span style="font-size:12px; color:var(--text-muted); font-weight:normal">(${state.tower.floors.length + 4} pater celkem)</span></div>
        </div>
        <div class="vault-meter-box">
            <div class="vault-meter-label">
                <span style="color:var(--cyan)">⚡ Energie systémů</span>
                <span style="color:white">${Math.floor(state.tower.energy)}%</span>
            </div>
            <div class="vault-meter-track">
                <div class="vault-meter-fill-energy" style="width:${state.tower.energy}%;"></div>
            </div>
        </div>
        <div class="vault-meter-box">
            <div class="vault-meter-label">
                <span style="color:var(--gold)">😊 Morálka týmu</span>
                <span style="color:white">${Math.floor(state.tower.happiness)}%</span>
            </div>
            <div class="vault-meter-track">
                <div class="vault-meter-fill-morale" style="width:${state.tower.happiness}%;"></div>
            </div>
        </div>
        <div style="display:flex; gap:8px;">
            <button class="btn btn-sm btn-orange" style="margin:0; font-family:'Rajdhani'; font-weight:700; letter-spacing:1px" onclick="interactTowerStat('coffee', 10000); renderTower();">Káva (10 tisíc)</button>
            <button class="btn btn-sm btn-blue" style="margin:0; font-family:'Rajdhani'; font-weight:700; letter-spacing:1px" onclick="interactTowerStat('relax', 15000); renderTower();">Relax (15 tisíc)</button>
        </div>
    </div>

    <!-- Interactive Tower & Headquarters Cards Grid -->
    <div class="tower-cards-grid">
        
        <!-- PŘÍZEMÍ: Garáž & Servisní dílna -->
        <div class="tower-interactive-card" onclick="showGarageModal()">
            <div class="tower-card-hero-wrap">
                <img src="fleet_base.jpg" class="tower-card-hero-img" alt="Garáž & Dílna">
                <span class="tower-card-tag">🚛 PŘÍZEMÍ</span>
                <span class="tower-card-status-badge" style="background:rgba(0,255,136,0.15); color:var(--green); border:1px solid #00ff88">
                    LEVEL ${state.hq.garage || 1}
                </span>
            </div>
            <div class="tower-card-body">
                <h3 class="tower-card-title" style="color:#00ff88;">Servisní dílna a depo flotily</h3>
                <p class="tower-card-desc">Správa parkovacích stání, heverů, servisních boxů a zásobníků nafty.</p>
                <div class="tower-card-stats">
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">Kapacita garáže:</span>
                        <b style="color:#fff">${getHomeFleetCount()} / ${state.garageCapacity || 5} vozidel</b>
                    </div>
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">Servisní dílna:</span>
                        <b style="color:var(--teal)">Level ${state.hq.workshop || 0} (Sleva ${getHqBonus('workshop')}%)</b>
                    </div>
                </div>
                <button class="btn btn-sm btn-green tower-card-btn">
                    🔧 SPRÁVA GARÁŽE & ROZŠÍŘENÍ STÁNÍ
                </button>
            </div>
        </div>

        <!-- 1. PATRO: Hlavní kancelář vedení -->
        <div class="tower-interactive-card" onclick="showOfficeModal()">
            <div class="tower-card-hero-wrap">
                <img src="hq_building.jpg" class="tower-card-hero-img" alt="Kancelář vedení">
                <span class="tower-card-tag">🏢 1. PATRO</span>
                <span class="tower-card-status-badge" style="background:rgba(255,195,0,0.15); color:var(--gold); border:1px solid #ffc300">
                    CEO & VEDENÍ
                </span>
            </div>
            <div class="tower-card-body">
                <h3 class="tower-card-title" style="color:#ffc300;">Hlavní kancelář vedení</h3>
                <p class="tower-card-desc">Centrála vedení společnosti JIRSTAN: CEO Radim, COO Vojtěch a CFO Simona.</p>
                <div class="tower-card-stats">
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">Reputace firmy:</span>
                        <b style="color:#ffc300">${Math.floor(numOr(state.reputation, 100))}%</b>
                    </div>
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">Bonus kanceláře:</span>
                        <b style="color:#00ff88">+${getHqBonus('logistics_center')}% odměny za zakázky</b>
                    </div>
                </div>
                <button class="btn btn-sm btn-gold tower-card-btn">
                    👑 OVLÁDÁNÍ KANCELÁŘE & AUDIT
                </button>
            </div>
        </div>

        <!-- 2. PATRO: Centrální AI Dispečink & Datacentrum -->
        <div class="tower-interactive-card" onclick="showTowerFloorModal(2)">
            <div class="tower-card-hero-wrap">
                <img src="mach_server.jpg" class="tower-card-hero-img" alt="AI Dispečink">
                <span class="tower-card-tag">🖥️ 2. PATRO</span>
                <span class="tower-card-status-badge" style="background:rgba(0,212,255,0.15); color:var(--cyan); border:1px solid #00d4ff">
                    LEVEL ${state.tower.levels[2] || 1} / 5
                </span>
            </div>
            <div class="tower-card-body">
                <h3 class="tower-card-title" style="color:#00d4ff;">CENTRÁLNÍ AI DISPEČINK & DATACENTRUM</h3>
                <p class="tower-card-desc">AI dispečerské algoritmy, satelitní telemetrie a těžba kryptoměny JirstanCoin.</p>
                <div class="tower-card-stats">
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">Krypto farma:</span>
                        <b style="color:var(--cyan)">${getFarmCount() ? `${getRunningServers()} z ${getFarmCount()} serverů běží` : 'zatím žádný server'}</b>
                    </div>
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">AI Telemetrie:</span>
                        <b style="color:#00ff88">${activeRoutes} sledovaných tras</b>
                    </div>
                </div>
                <button class="btn btn-sm btn-cyan tower-card-btn">
                    ⚡ AI OPTIMALIZACE & VYLEPŠENÍ PATRA
                </button>
            </div>
        </div>

        <!-- SUTERÉN -1: Krypto Serverovna & Trezor -->
        <div class="tower-interactive-card" onclick="showCryptoModal()">
            <div class="tower-card-hero-wrap">
                <img src="mach_mining.jpg" class="tower-card-hero-img" alt="Krypto Serverovna">
                <span class="tower-card-tag">🪙 SUTERÉN -1</span>
                <span class="tower-card-status-badge" style="background:rgba(181,23,158,0.15); color:#e056fd; border:1px solid #e056fd">
                    TREZOR
                </span>
            </div>
            <div class="tower-card-body">
                <h3 class="tower-card-title" style="color:#e056fd;">Krypto serverovna a hlavní trezor</h3>
                <p class="tower-card-desc">Podzemní těžební rigy, zabezpečený depozitář a burzovní terminál impéria.</p>
                <div class="tower-card-stats">
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">Držený Bitcoin:</span>
                        <b style="color:var(--gold)">${(state.investments?.bitcoin || 0).toLocaleString(undefined, {maximumFractionDigits: 4})} BTC</b>
                    </div>
                    <div style="display:flex; justify-content:space-between">
                        <span style="color:#94a3b8">JirstanCoin:</span>
                        <b style="color:var(--cyan)">${(state.investments?.crypto || 0).toLocaleString(undefined, {maximumFractionDigits: 2})} JC</b>
                    </div>
                </div>
                <button class="btn btn-sm btn-purple tower-card-btn">
                    🏦 PŘEJÍT NA BURZU & DO TREZORU
                </button>
            </div>
        </div>

        <!-- Dynamická patra mrakodrapu TOWER_FLOORS_DB -->
        ${TOWER_FLOORS_DB.filter(f => f.id >= 3).map(floor => {
            const isUnlocked = state.tower.floors.includes(floor.id);
            const lvl = state.tower.levels[floor.id] || 1;
            const isBuilding = state.tower.underConstruction && state.tower.underConstruction.floorId === floor.id;
            
            let floorImg = 'mach_loader.jpg';
            if (floor.id === 4) floorImg = 'billboard.jpg';
            if (floor.id === 5) floorImg = 'security_dog.jpg';
            if (floor.id === 6) floorImg = 'cfo.jpg';
            if (floor.id === 7) floorImg = 'mach_excavator.jpg';
            if (floor.id === 8) floorImg = 'coo.jpg';

            const statusColor = isUnlocked ? 'var(--green)' : (isBuilding ? 'var(--gold)' : 'var(--red)');
            const statusText = isUnlocked ? `LEVEL ${lvl} / 5` : (isBuilding ? `STAVBA (${Math.floor(state.tower.underConstruction.progress)}%)` : 'UZAMČENO');
            const statusBg = isUnlocked ? 'rgba(0,255,136,0.15)' : (isBuilding ? 'rgba(255,195,0,0.15)' : 'rgba(255,50,50,0.15)');
            const statusBorder = isUnlocked ? '#00ff88' : (isBuilding ? '#ffc300' : '#ff3333');

            return `
                <div class="tower-interactive-card" onclick="showTowerFloorModal(${floor.id})">
                    <div class="tower-card-hero-wrap">
                        <img src="${floorImg}" class="tower-card-hero-img" alt="${floor.name}">
                        <span class="tower-card-tag">${floor.icon} PATRO ${floor.id}</span>
                        <span class="tower-card-status-badge" style="background:${statusBg}; color:${statusColor}; border:1px solid ${statusBorder}">
                            ${statusText}
                        </span>
                    </div>
                    <div class="tower-card-body">
                        <h3 class="tower-card-title" style="color:${isUnlocked ? '#fff' : '#94a3b8'};">${floor.name.toUpperCase()}</h3>
                        <p class="tower-card-desc">${floor.bonus}</p>
                        <div class="tower-card-stats">
                            <div style="display:flex; justify-content:space-between">
                                <span style="color:#94a3b8">Stav patra:</span>
                                <b style="color:${statusColor}">${isUnlocked ? 'Aktivní provoz' : (isBuilding ? 'Probíhá výstavba' : `Cena: ${floor.cost.toLocaleString()} Kč`)}</b>
                            </div>
                            <div style="display:flex; justify-content:space-between">
                                <span style="color:#94a3b8">Bonus impéria:</span>
                                <b style="color:var(--cyan)">${isUnlocked ? `x${lvl} násobek` : 'Neaktivní'}</b>
                            </div>
                        </div>
                        <button class="btn btn-sm ${isUnlocked ? 'btn-green' : 'btn-gold'} tower-card-btn">
                            ${isUnlocked ? '⚡ OTEVŘÍT SPRÁVU & VYLEPŠENÍ' : (isBuilding ? '🏗️ SLEDOVAT VÝSTAVBU' : `🔓 POSTAVIT PATRO (${floor.cost.toLocaleString()} Kč)`)}
                        </button>
                    </div>
                </div>
            `;
        }).join('')}

    </div>`;

    container.innerHTML = layoutHtml;
    if (typeof renderBase3d === 'function') renderBase3d();
}

// ============================================================
// TYCOON PIXEL-ART CUTAWAY CANVAS ENGINE
// ============================================================
class TycoonCanvasEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.animationId = null;
        this.tick = 0;
        this.hoveredRoom = null;
        this.mousePos = { x: -1, y: -1 };
        
        // Stars
        this.stars = [];
        for (let i = 0; i < 45; i++) {
            this.stars.push({
                x: Math.random(),
                y: Math.random() * 0.45,
                size: Math.random() > 0.8 ? 2 : 1,
                twinkleSpeed: 0.02 + Math.random() * 0.05,
                phase: Math.random() * Math.PI * 2
            });
        }

        // Animated particles (dust in quarry, cold vapor in server room, lightning)
        this.particles = [];
        for (let i = 0; i < 30; i++) {
            this.particles.push({
                x: Math.random(),
                y: Math.random(),
                vx: (Math.random() - 0.5) * 0.001,
                vy: (Math.random() - 0.5) * 0.001,
                alpha: Math.random(),
                type: i % 3 === 0 ? 'server' : (i % 3 === 1 ? 'quarry' : 'spark')
            });
        }

        this.setupEvents();
        this.resize();
    }

    setupEvents() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mousePos.x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
            this.mousePos.y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.mousePos.x = -1;
            this.mousePos.y = -1;
            this.hoveredRoom = null;
        });

        this.canvas.addEventListener('click', () => {
            if (this.hoveredRoom) {
                this.handleRoomClick(this.hoveredRoom);
            }
        });

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.width = Math.max(600, rect.width || 750);
        this.height = 640;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }

    start() {
        if (this.animationId) cancelAnimationFrame(this.animationId);
        const loop = () => {
            this.tick++;
            this.render();
            this.animationId = requestAnimationFrame(loop);
        };
        loop();
    }

    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    render() {
        const ctx = this.ctx;
        const w = this.width;
        const h = this.height;
        ctx.clearRect(0, 0, w, h);

        // 1. Draw Sky, Stars & Prague Night Skyline
        this.drawSkyAndPragueSkyline(ctx, w, h);

        // 2. Draw Cobblestone Ground & Victorian Street Lamps
        this.drawGroundAndStreet(ctx, w, h);

        // 3. Draw Cutaway Tycoon Building (Floors & Underground)
        this.drawBuildingCutaway(ctx, w, h);

        // 4. Draw Central Core & Lightning Conduit & Elevator
        this.drawElevatorAndCore(ctx, w, h);

        // 5. Draw Hover Highlights & Tooltip
        this.drawHoverAndTooltip(ctx, w, h);
    }

    drawSkyAndPragueSkyline(ctx, w, h) {
        // Night Sky Gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
        skyGrad.addColorStop(0, '#060a14');
        skyGrad.addColorStop(0.6, '#0c1629');
        skyGrad.addColorStop(1, '#152540');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h * 0.55);

        // Soft Moon
        ctx.save();
        ctx.fillStyle = '#fffae6';
        ctx.shadowColor = 'rgba(255, 250, 230, 0.4)';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(w - 70, 45, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Stars
        ctx.fillStyle = '#ffffff';
        this.stars.forEach(star => {
            const alpha = 0.3 + 0.7 * Math.abs(Math.sin(this.tick * star.twinkleSpeed + star.phase));
            ctx.globalAlpha = alpha;
            ctx.fillRect(star.x * w, star.y * h, star.size, star.size);
        });
        ctx.globalAlpha = 1.0;

        // Distant Prague Skyline Silhouettes (Gothic Spires & Old Town Rooftops)
        ctx.fillStyle = '#08101e';
        const groundY = h * 0.44;

        // Left Skyline
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(0, groundY - 50);
        ctx.lineTo(25, groundY - 55);
        ctx.lineTo(35, groundY - 80); // Spire 1
        ctx.lineTo(45, groundY - 55);
        ctx.lineTo(70, groundY - 60);
        ctx.lineTo(85, groundY - 100); // Church Tower
        ctx.lineTo(95, groundY - 100);
        ctx.lineTo(100, groundY - 120); // Cross tip
        ctx.lineTo(105, groundY - 100);
        ctx.lineTo(120, groundY - 65);
        ctx.lineTo(150, groundY - 70);
        ctx.lineTo(170, groundY);
        ctx.closePath();
        ctx.fill();

        // Right Skyline
        ctx.beginPath();
        ctx.moveTo(w, groundY);
        ctx.lineTo(w, groundY - 45);
        ctx.lineTo(w - 30, groundY - 50);
        ctx.lineTo(w - 45, groundY - 90); // Right spire
        ctx.lineTo(w - 60, groundY - 50);
        ctx.lineTo(w - 90, groundY - 60);
        ctx.lineTo(w - 110, groundY - 110); // Cathedral peak
        ctx.lineTo(w - 120, groundY - 60);
        ctx.lineTo(w - 160, groundY - 70);
        ctx.lineTo(w - 180, groundY);
        ctx.closePath();
        ctx.fill();

        // Tiny illuminated warm windows on background houses
        ctx.fillStyle = 'rgba(255, 195, 0, 0.7)';
        ctx.fillRect(15, groundY - 35, 4, 6);
        ctx.fillRect(55, groundY - 40, 4, 6);
        ctx.fillRect(88, groundY - 75, 5, 8);
        ctx.fillRect(w - 40, groundY - 35, 4, 6);
        ctx.fillRect(w - 80, groundY - 45, 4, 6);
        ctx.fillRect(w - 105, groundY - 80, 5, 8);
    }

    drawGroundAndStreet(ctx, w, h) {
        const groundY = h * 0.44;
        const streetH = 18;

        // Cobblestone ground pavement
        ctx.fillStyle = '#1c2430';
        ctx.fillRect(0, groundY, w, streetH);

        // Cobblestone lines
        ctx.strokeStyle = '#0f1520';
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 12) {
            ctx.beginPath();
            ctx.moveTo(x, groundY);
            ctx.lineTo(x, groundY + streetH);
            ctx.stroke();
        }

        // 2 Victorian Street Lamps (Left & Right of Building)
        this.drawStreetLamp(ctx, 40, groundY);
        this.drawStreetLamp(ctx, w - 45, groundY);
    }

    drawStreetLamp(ctx, x, y) {
        // Lamp Post
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(x - 2, y - 40, 4, 40);
        ctx.fillRect(x - 6, y - 2, 12, 3);
        ctx.fillRect(x - 4, y - 44, 8, 4);

        // Warm glowing lantern
        ctx.save();
        ctx.fillStyle = '#ffc300';
        ctx.shadowColor = '#ffc300';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(x, y - 42, 5, 0, Math.PI * 2);
        ctx.fill();

        // Light cone on ground
        ctx.fillStyle = 'rgba(255, 195, 0, 0.12)';
        ctx.beginPath();
        ctx.moveTo(x, y - 40);
        ctx.lineTo(x - 30, y + 16);
        ctx.lineTo(x + 30, y + 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    drawBuildingCutaway(ctx, w, h) {
        const bX = Math.floor(w * 0.12);
        const bW = Math.floor(w * 0.76);
        const groundY = Math.floor(h * 0.44);

        // Building Dimensions
        const aboveFloors = [
            { id: 'roof', name: 'Střešní Helipad & Satelitní Radar', h: 42, icon: '🚁', y: groundY - 210, w: bW * 0.68, x: bX + bW * 0.16 },
            { id: 'floor_4', name: 'Prezidentský Penthouse (Boardroom)', h: 54, icon: '👔', y: groundY - 168, w: bW * 0.82, x: bX + bW * 0.09 },
            { id: 'floor_3', name: 'Centrála Dispečinku (Control Room)', h: 56, icon: '🖥️', y: groundY - 114, w: bW * 0.94, x: bX + bW * 0.03 },
            { id: 'floor_2', name: 'Logistika & Odpočinková zóna', h: 56, icon: '☕', y: groundY - 58, w: bW, x: bX },
            { id: 'floor_1', name: 'Vstupní Recepce & Bezpečnost', h: 58, icon: '🏢', y: groundY - 2, w: bW, x: bX }
        ];

        const underFloors = [
            { id: 'u1', name: 'U1: Podzemní Garáž Tahačů (Fleet Bay)', h: 68, icon: '🚛', y: groundY + 56, w: bW, x: bX },
            { id: 'u2', name: 'U2: Těžká Technika & Kamenolom (Quarry)', h: 68, icon: '🚜', y: groundY + 124, w: bW, x: bX },
            { id: 'u3', name: 'U3: Kvantová AI Serverovna & Krypto Trezor', h: 68, icon: '💾', y: groundY + 192, w: bW, x: bX }
        ];

        this.roomBounds = [];

        // --- DRAW ABOVE GROUND FLOORS ---
        aboveFloors.forEach(f => {
            this.drawAboveFloor(ctx, f, w, h);
            this.roomBounds.push(f);
        });

        // --- DRAW SUBTERRANEAN ROCK BEDROCK CASING ---
        const uTop = groundY + 56;
        const uH = 204;
        
        // Bedrock Background (Layered rock strata)
        ctx.fillStyle = '#140c06';
        ctx.fillRect(bX - 8, uTop, bW + 16, uH);

        // Bedrock Outer Jagged Borders
        ctx.fillStyle = '#261408';
        ctx.fillRect(bX - 14, uTop, 6, uH);
        ctx.fillRect(bX + bW + 8, uTop, 6, uH);

        // --- DRAW UNDERGROUND FLOORS (U1, U2, U3) ---
        underFloors.forEach(f => {
            this.drawUndergroundFloor(ctx, f, w, h);
            this.roomBounds.push(f);
        });

        // Bedrock Foundation Base
        ctx.fillStyle = '#0a0502';
        ctx.fillRect(bX - 14, uTop + uH, bW + 28, 20);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.strokeRect(bX - 14, uTop + uH, bW + 28, 20);
    }

    drawAboveFloor(ctx, f, w, h) {
        const { x, y, w: fw, h: fh, id } = f;

        // Outer Structural Wall & Bevel
        ctx.fillStyle = '#090e18';
        ctx.fillRect(x, y, fw, fh);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, fw, fh);

        // Split in two wings (Left / Right of Central Elevator)
        const midX = w / 2;
        const coreW = 44;
        const leftW = (midX - coreW / 2) - x;
        const rightX = midX + coreW / 2;
        const rightW = (x + fw) - rightX;

        // Inside Backgrounds
        if (id === 'roof') {
            // Helipad & Radar
            ctx.fillStyle = '#0c1424';
            ctx.fillRect(x, y, fw, fh);
            
            // Painted Helipad 'H'
            const heliX = x + fw * 0.72;
            const heliY = y + fh * 0.55;
            ctx.strokeStyle = '#ffc300';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(heliX, heliY, 14, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#ffc300';
            ctx.font = '900 13px Orbitron, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('H', heliX, heliY);

            // Rotating Radar Mast on Left
            const radarX = x + fw * 0.22;
            const radarY = y + fh * 0.45;
            ctx.fillStyle = '#64748b';
            ctx.fillRect(radarX - 2, radarY, 4, 18);

            // Radar Dish (Animated Rotation)
            const angle = this.tick * 0.05;
            const dishW = Math.cos(angle) * 12;
            ctx.strokeStyle = '#00d4ff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(radarX, radarY, Math.abs(dishW) + 2, 6, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Blinking Beacon
            const beaconOn = (this.tick % 40) < 20;
            ctx.fillStyle = beaconOn ? '#ef4444' : '#7f1d1d';
            ctx.beginPath();
            ctx.arc(radarX, radarY - 4, 3, 0, Math.PI * 2);
            ctx.fill();

            // VIP Helicopter hovering / landed
            this.drawPixelHelicopter(ctx, heliX, heliY - 2);

        } else if (id === 'floor_4') {
            // Executive Penthouse (Radim & Vojtěch)
            const bgGrad = ctx.createLinearGradient(x, y, x + fw, y + fh);
            bgGrad.addColorStop(0, '#1a0b2e');
            bgGrad.addColorStop(1, '#0c0517');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(x, y, fw, fh);

            // Panoramic Windows
            ctx.fillStyle = 'rgba(0, 212, 255, 0.08)';
            ctx.fillRect(x + 10, y + 8, leftW - 20, fh - 16);
            ctx.fillRect(rightX + 10, y + 8, rightW - 20, fh - 16);

            // Holographic World Map Screen on Left Wall
            ctx.fillStyle = 'rgba(0, 212, 255, 0.2)';
            ctx.fillRect(x + 16, y + 12, 60, 24);
            ctx.strokeStyle = '#00d4ff';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 16, y + 12, 60, 24);

            // Blinking Trade Routes on Map
            ctx.fillStyle = '#00ff88';
            ctx.fillRect(x + 28, y + 20, 4, 4);
            ctx.fillRect(x + 52, y + 18, 4, 4);
            ctx.fillRect(x + 64, y + 26, 4, 4);

            // CEO Radim Hradil (Pixel Figure)
            this.drawPixelPerson(ctx, x + leftW - 35, y + fh - 8, 'suit', 'Radim');

            // Executive Boardroom Table on Right
            ctx.fillStyle = '#451a03';
            ctx.fillRect(rightX + 25, y + fh - 18, 55, 10);
            // Laptop on table
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(rightX + 45, y + fh - 24, 12, 6);

            // CTO Vojtěch Lipan
            this.drawPixelPerson(ctx, rightX + rightW - 30, y + fh - 8, 'tech', 'Vojtěch');

        } else if (id === 'floor_3') {
            // Central Dispatch Control Room
            ctx.fillStyle = '#091829';
            ctx.fillRect(x, y, fw, fh);

            // 4 Multi-Monitor Workstations
            const wsLeft1 = x + 15;
            const wsLeft2 = x + leftW - 45;
            const wsRight1 = rightX + 15;
            const wsRight2 = rightX + rightW - 45;

            [wsLeft1, wsLeft2, wsRight1, wsRight2].forEach((wsX, idx) => {
                // Desk
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(wsX - 6, y + fh - 16, 28, 8);
                
                // Monitor (Glow screen)
                const screenColor = (idx % 2 === 0) ? '#00d4ff' : '#00ff88';
                ctx.fillStyle = screenColor;
                ctx.fillRect(wsX - 4, y + fh - 28, 14, 10);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(wsX + 2, y + fh - 18, 4, 3); // Stand

                // Dispatcher Person
                this.drawPixelPerson(ctx, wsX + 12, y + fh - 8, 'dispatcher', `Disp ${idx+1}`);
            });

            // Wall Telemetry Graphs
            ctx.fillStyle = 'rgba(0, 255, 136, 0.3)';
            ctx.fillRect(x + leftW * 0.45, y + 8, 35, 15);
            ctx.fillRect(rightX + rightW * 0.35, y + 8, 35, 15);

        } else if (id === 'floor_2') {
            // Logistics & Lounge Floor
            ctx.fillStyle = '#111d33';
            ctx.fillRect(x, y, fw, fh);

            // Left: Logistics Whiteboard & Desk
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x + 20, y + 10, 40, 22);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(x + 25, y + 16, 12, 2);
            ctx.fillStyle = '#3b82f6';
            ctx.fillRect(x + 25, y + 22, 18, 2);

            this.drawPixelPerson(ctx, x + leftW - 40, y + fh - 8, 'casual', 'Logistik');

            // Right: Lounge Couch & Coffee Machine
            ctx.fillStyle = '#7c2d12';
            ctx.fillRect(rightX + 20, y + fh - 18, 35, 10); // Sofa
            ctx.fillStyle = '#ea580c';
            ctx.fillRect(rightX + rightW - 25, y + fh - 24, 10, 16); // Coffee Machine

            // Walking Employee (Animated back & forth)
            const walkOffset = (Math.sin(this.tick * 0.03) * 0.5 + 0.5) * 40;
            this.drawPixelPerson(ctx, rightX + 65 + walkOffset, y + fh - 8, 'casual', 'Pauza');

        } else if (id === 'floor_1') {
            // Reception Lobby
            ctx.fillStyle = '#0d2229';
            ctx.fillRect(x, y, fw, fh);

            // Automatic Glass Doors
            ctx.fillStyle = 'rgba(0, 212, 255, 0.25)';
            ctx.fillRect(x + 15, y + 8, 30, fh - 16);
            ctx.fillRect(rightX + rightW - 45, y + 8, 30, fh - 16);

            // Reception Desk & Receptionist
            ctx.fillStyle = '#0f766e';
            ctx.fillRect(x + leftW - 55, y + fh - 20, 35, 12);
            this.drawPixelPerson(ctx, x + leftW - 40, y + fh - 10, 'reception', 'Recepce');

            // Corporate JIRSTAN Wall Logo
            ctx.fillStyle = '#00ff88';
            ctx.font = '700 9px Orbitron, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('JIRSTAN HQ', rightX + rightW * 0.45, y + 20);

            // Security Turnstiles
            ctx.fillStyle = '#475569';
            ctx.fillRect(rightX + 25, y + fh - 18, 6, 10);
            ctx.fillRect(rightX + 38, y + fh - 18, 6, 10);
            ctx.fillStyle = '#00ff88';
            ctx.fillRect(rightX + 27, y + fh - 14, 2, 2);
            ctx.fillRect(rightX + 40, y + fh - 14, 2, 2);
        }

        // Room Level / Label Tag
        ctx.fillStyle = '#64748b';
        ctx.font = '700 9px Orbitron, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(f.name.split(' (')[0].toUpperCase(), x + 8, y + 4);
    }

    drawUndergroundFloor(ctx, f, w, h) {
        const { x, y, w: fw, h: fh, id } = f;

        // Subterranean Concrete Chamber
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(x, y, fw, fh);
        ctx.strokeStyle = '#2d1808';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, fw, fh);

        const midX = w / 2;
        const coreW = 44;
        const leftW = (midX - coreW / 2) - x;
        const rightX = midX + coreW / 2;
        const rightW = (x + fw) - rightX;

        if (id === 'u1') {
            // U1: Fleet Bay / Garage with 4 Detailed Pixel Trucks
            ctx.fillStyle = '#181e28';
            ctx.fillRect(x, y, fw, fh);

            // Yellow Hazard Stripes on Floor
            ctx.fillStyle = '#eab308';
            for (let hx = x; hx < x + fw; hx += 16) {
                ctx.fillRect(hx, y + fh - 4, 8, 4);
            }

            // Truck 1 (Left Bay 1: Scania Semi Hauler - Blue/Cyan)
            this.drawPixelTruck(ctx, x + 25, y + fh - 10, '#00d4ff', '#1e293b', 'Scania');

            // Truck 2 (Left Bay 2: Volvo Hauler - Gold/Orange)
            this.drawPixelTruck(ctx, x + leftW - 65, y + fh - 10, '#f59e0b', '#78350f', 'Volvo');

            // Truck 3 (Right Bay 1: Heavy Tipper - Green)
            this.drawPixelTruck(ctx, rightX + 25, y + fh - 10, '#10b981', '#064e3b', 'Tipper');

            // Truck 4 (Right Bay 2: Chrome Fuel Tanker)
            this.drawPixelTruck(ctx, rightX + rightW - 65, y + fh - 10, '#94a3b8', '#334155', 'Tanker');

            // Mechanic with Wrench
            this.drawPixelPerson(ctx, rightX + rightW * 0.45, y + fh - 8, 'mechanic', 'Mechanik');

        } else if (id === 'u2') {
            // U2: Heavy Machinery & Quarry Cavern
            ctx.fillStyle = '#1c130b';
            ctx.fillRect(x, y, fw, fh);

            // Rock Strata & Jagged Cavern Wall Texture
            ctx.fillStyle = '#2d1e11';
            ctx.fillRect(x + 10, y + 6, 80, 18);
            ctx.fillRect(x + leftW - 70, y + 10, 60, 16);
            ctx.fillRect(rightX + 20, y + 8, 70, 18);
            ctx.fillRect(rightX + rightW - 80, y + 6, 70, 20);

            // Heavy CAT Excavator on Left
            this.drawPixelExcavator(ctx, x + 35, y + fh - 10);

            // Heavy Mining Bulldozer
            this.drawPixelDozer(ctx, x + leftW - 55, y + fh - 10);

            // Heavy Spider Mining Rover on Right
            this.drawPixelSpiderBot(ctx, rightX + 35, y + fh - 10);

            // Heavy Articulated Dumper on Far Right
            this.drawPixelExcavator(ctx, rightX + rightW - 55, y + fh - 10, true);

            // Dust Particles floating
            ctx.fillStyle = 'rgba(217, 119, 6, 0.4)';
            this.particles.forEach(p => {
                if (p.type === 'quarry') {
                    ctx.fillRect(x + p.x * fw, y + p.y * fh, 2, 2);
                }
            });

        } else if (id === 'u3') {
            // U3: Quantum AI Server Farm & Krypto Vault
            ctx.fillStyle = '#031412';
            ctx.fillRect(x, y, fw, fh);

            // Cybernetic Floor Grid Lines
            ctx.strokeStyle = 'rgba(0, 255, 136, 0.15)';
            ctx.lineWidth = 1;
            for (let gx = x; gx < x + fw; gx += 20) {
                ctx.beginPath();
                ctx.moveTo(gx, y);
                ctx.lineTo(gx, y + fh);
                ctx.stroke();
            }

            // 6 High-Density Server Racks with Pulsing LEDs
            const rackXs = [x + 20, x + 65, x + leftW - 50, rightX + 20, rightX + 65, rightX + rightW - 85];
            rackXs.forEach((rx, idx) => {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(rx, y + 10, 32, fh - 20);
                ctx.strokeStyle = '#00ff88';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(rx, y + 10, 32, fh - 20);

                // LED Matrix Array
                for (let row = 0; row < 5; row++) {
                    for (let col = 0; col < 3; col++) {
                        const ledBlink = ((this.tick + idx * 7 + row * 3 + col * 5) % 30) < 18;
                        ctx.fillStyle = ledBlink ? '#00ff88' : '#00d4ff';
                        ctx.fillRect(rx + 5 + col * 8, y + 16 + row * 8, 4, 3);
                    }
                }
            });

            // Titanium Vault Door on Far Right
            const vaultX = rightX + rightW - 32;
            const vaultY = y + fh * 0.5;
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.arc(vaultX, vaultY, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Vault Wheel
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(vaultX, vaultY, 8, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Underground Floor Badge Tag (U1, U2, U3)
        ctx.fillStyle = '#00ff88';
        ctx.font = '900 11px Orbitron, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(f.name.split(':')[0], x + 8, y + 6);
    }

    drawElevatorAndCore(ctx, w, h) {
        const midX = w / 2;
        const coreW = 40;
        const groundY = Math.floor(h * 0.44);
        const topY = groundY - 210;
        const botY = groundY + 260;

        // Central Vertical Shaft Column
        ctx.fillStyle = '#03060d';
        ctx.fillRect(midX - coreW / 2, topY, coreW, botY - topY);
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(midX - coreW / 2, topY, coreW, botY - topY);

        // Crackling High-Voltage Electric Beam (Center Line)
        const beamGlow = ctx.createLinearGradient(0, topY, 0, botY);
        beamGlow.addColorStop(0, '#00d4ff');
        beamGlow.addColorStop(0.5, '#00ff88');
        beamGlow.addColorStop(1, '#00d4ff');

        ctx.strokeStyle = beamGlow;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(midX, topY);
        // Small lightning jitter
        for (let ly = topY; ly < botY; ly += 25) {
            const jitter = (Math.random() - 0.5) * 3;
            ctx.lineTo(midX + jitter, ly);
        }
        ctx.lineTo(midX, botY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Animated Glass Elevator Cabin Travelling
        const shaftH = (botY - topY) - 50;
        const elevProgress = (Math.sin(this.tick * 0.02) * 0.5 + 0.5);
        const elevY = topY + 15 + elevProgress * shaftH;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(midX - 16, elevY, 32, 36);
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2;
        ctx.strokeRect(midX - 16, elevY, 32, 36);

        // Warm internal light & Passenger
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(midX - 12, elevY + 4, 24, 20);
        this.drawPixelPerson(ctx, midX, elevY + 30, 'suit', '');

        // Central "VS / JIRSTAN" Glowing Badge at Ground Level
        ctx.save();
        const badgeY = groundY - 2;
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(midX, badgeY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = 14;
        ctx.stroke();

        ctx.fillStyle = '#00ff88';
        ctx.font = '900 11px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('VS', midX, badgeY);
        ctx.restore();
    }

    drawPixelPerson(ctx, x, y, style, label) {
        ctx.save();
        // Head
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(x - 3, y - 18, 6, 6);

        // Hair
        ctx.fillStyle = style === 'suit' ? '#1e293b' : (style === 'tech' ? '#b45309' : '#0f172a');
        ctx.fillRect(x - 3, y - 20, 6, 3);

        // Body / Suit / Uniform
        if (style === 'suit') {
            ctx.fillStyle = '#1e293b'; // Navy Suit
            ctx.fillRect(x - 4, y - 12, 8, 8);
            ctx.fillStyle = '#ef4444'; // Red Tie
            ctx.fillRect(x - 1, y - 11, 2, 4);
        } else if (style === 'tech') {
            ctx.fillStyle = '#0284c7'; // Blue polo
            ctx.fillRect(x - 4, y - 12, 8, 8);
        } else if (style === 'mechanic') {
            ctx.fillStyle = '#ea580c'; // Orange Overalls
            ctx.fillRect(x - 4, y - 12, 8, 8);
        } else {
            ctx.fillStyle = '#0d9488'; // Teal Dispatcher
            ctx.fillRect(x - 4, y - 12, 8, 8);
        }

        // Legs
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x - 3, y - 4, 3, 4);
        ctx.fillRect(x + 1, y - 4, 3, 4);

        ctx.restore();
    }

    drawPixelTruck(ctx, x, y, cabColor, trailerColor, label) {
        ctx.save();
        // Trailer Body
        ctx.fillStyle = trailerColor;
        ctx.fillRect(x, y - 24, 42, 18);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y - 24, 42, 18);

        // Tractor Cab
        ctx.fillStyle = cabColor;
        ctx.fillRect(x + 42, y - 22, 18, 16);
        // Windshield
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 50, y - 20, 8, 7);

        // Wheels
        ctx.fillStyle = '#0f172a';
        [x + 6, x + 20, x + 34, x + 52].forEach(wx => {
            ctx.beginPath();
            ctx.arc(wx, y - 3, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(wx - 1, y - 4, 2, 2);
            ctx.fillStyle = '#0f172a';
        });

        // Headlight Beams (Glowing on asphalt)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.moveTo(x + 60, y - 12);
        ctx.lineTo(x + 78, y - 16);
        ctx.lineTo(x + 78, y - 2);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    drawPixelExcavator(ctx, x, y, isDumper = false) {
        ctx.save();
        if (isDumper) {
            // Articulated Dumper
            ctx.fillStyle = '#ca8a04';
            ctx.fillRect(x, y - 20, 36, 14);
            ctx.fillStyle = '#eab308';
            ctx.fillRect(x + 36, y - 18, 14, 12);
            // Wheels
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x + 4, y - 6, 8, 6);
            ctx.fillRect(x + 22, y - 6, 8, 6);
            ctx.fillRect(x + 40, y - 6, 8, 6);
        } else {
            // Excavator Tracks
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x, y - 8, 38, 8);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(x + 2, y - 6, 34, 4);

            // Cab
            ctx.fillStyle = '#eab308';
            ctx.fillRect(x + 8, y - 24, 20, 16);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(x + 20, y - 22, 6, 8);

            // Boom & Bucket
            ctx.strokeStyle = '#ca8a04';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(x + 22, y - 20);
            ctx.lineTo(x + 40, y - 32);
            ctx.lineTo(x + 50, y - 14);
            ctx.stroke();

            // Bucket
            ctx.fillStyle = '#475569';
            ctx.fillRect(x + 46, y - 14, 8, 8);
        }
        ctx.restore();
    }

    drawPixelDozer(ctx, x, y) {
        ctx.save();
        // Tracks
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y - 8, 34, 8);

        // Cab
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x + 6, y - 22, 18, 14);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 16, y - 20, 6, 6);

        // Blade
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 34, y - 18, 4, 16);
        ctx.restore();
    }

    drawPixelSpiderBot(ctx, x, y) {
        ctx.save();
        // Spider Mech Body
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 10, y - 20, 18, 12);
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 10, y - 20, 18, 12);

        // Glowing Eye
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 17, y - 16, 4, 3);

        // 4 Articulated Legs
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        // Leg 1
        ctx.beginPath(); ctx.moveTo(x + 10, y - 14); ctx.lineTo(x + 2, y - 22); ctx.lineTo(x, y - 2); ctx.stroke();
        // Leg 2
        ctx.beginPath(); ctx.moveTo(x + 28, y - 14); ctx.lineTo(x + 36, y - 22); ctx.lineTo(x + 38, y - 2); ctx.stroke();
        ctx.restore();
    }

    drawPixelHelicopter(ctx, x, y) {
        ctx.save();
        // Cabin
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(x - 14, y - 12, 28, 12);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 4, y - 10, 8, 6);

        // Tail Boom
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(x - 26, y - 8, 14, 4);
        ctx.fillRect(x - 28, y - 14, 3, 10);

        // Landing Skids
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x - 12, y + 2, 24, 2);
        ctx.fillRect(x - 8, y, 2, 2);
        ctx.fillRect(x + 6, y, 2, 2);

        // Spinning Rotor Blade
        const rotorSpan = Math.sin(this.tick * 0.4) * 26;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - rotorSpan, y - 15);
        ctx.lineTo(x + rotorSpan, y - 15);
        ctx.stroke();

        ctx.restore();
    }

    drawHoverAndTooltip(ctx, w, h) {
        const mx = this.mousePos.x;
        const my = this.mousePos.y;
        if (mx < 0 || my < 0) {
            this.hoveredRoom = null;
            this.canvas.style.cursor = 'default';
            return;
        }

        let found = null;
        for (const r of this.roomBounds) {
            if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
                found = r;
                break;
            }
        }

        this.hoveredRoom = found;
        if (found) {
            this.canvas.style.cursor = 'pointer';

            // Glowing neon hover border
            ctx.save();
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#00ff88';
            ctx.shadowBlur = 15;
            ctx.strokeRect(found.x - 2, found.y - 2, found.w + 4, found.h + 4);
            ctx.restore();

            // Draw HUD Tooltip Card near cursor
            const cardW = 220;
            const cardH = 65;
            let cardX = mx + 15;
            let cardY = my - 30;
            if (cardX + cardW > w - 10) cardX = mx - cardW - 15;
            if (cardY + cardH > h - 10) cardY = h - cardH - 10;
            if (cardY < 10) cardY = 10;

            ctx.save();
            ctx.fillStyle = 'rgba(10, 15, 28, 0.95)';
            ctx.strokeStyle = '#00d4ff';
            ctx.lineWidth = 1.5;
            ctx.shadowColor = 'rgba(0, 212, 255, 0.4)';
            ctx.shadowBlur = 10;
            ctx.fillRect(cardX, cardY, cardW, cardH);
            ctx.strokeRect(cardX, cardY, cardW, cardH);

            ctx.fillStyle = '#00ff88';
            ctx.font = '800 12px Orbitron, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(`${found.icon} ${found.name.split(' (')[0]}`, cardX + 10, cardY + 10);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 11px Rajdhani, sans-serif';
            ctx.fillText('Stav: Plně v provozu • Klikni pro správu', cardX + 10, cardY + 28);

            ctx.fillStyle = '#00d4ff';
            ctx.font = '700 11px Orbitron, sans-serif';
            ctx.fillText('⚡ KLIKNI PRO OVLÁDÁNÍ', cardX + 10, cardY + 44);

            ctx.restore();
        } else {
            this.canvas.style.cursor = 'default';
        }
    }

    handleRoomClick(room) {
        if (!room) return;
        switch(room.id) {
            case 'roof':
                showTowerFloorModal(8);
                break;
            case 'floor_4':
                showTowerFloorModal(8);
                break;
            case 'floor_3':
                showTowerFloorModal(2);
                break;
            case 'floor_2':
                showTowerFloorModal(3);
                break;
            case 'floor_1':
                showOfficeModal();
                break;
            case 'u1':
                showGarageModal();
                break;
            case 'u2':
                switchTab('machines');
                break;
            case 'u3':
                showCryptoModal();
                break;
            default:
                showOfficeModal();
                break;
        }
    }
}

function initTycoonTowerCanvas() {
    const canvas = document.getElementById('tycoonTowerCanvas');
    if (!canvas) return;

    if (tycoonCanvasEngine) {
        tycoonCanvasEngine.stop();
        tycoonCanvasEngine = null;
    }

    tycoonCanvasEngine = new TycoonCanvasEngine(canvas);
    tycoonCanvasEngine.start();
}

function showTowerFloorModal(floorId) {
    const floor = TOWER_FLOORS_DB.find(f => f.id === floorId);
    if (!floor) return;
    
    state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80, underConstruction: null };
    state.tower.floors = state.tower.floors || [];
    state.tower.levels = state.tower.levels || {};
    
    const isUnlocked = state.tower.floors.includes(floor.id);
    const lvl = state.tower.levels[floor.id] || 1;
    const isBuilding = state.tower.underConstruction && state.tower.underConstruction.floorId === floor.id;
    const upgradeCost = Math.floor(floor.cost * lvl * 0.5);
    const canBuy = !isUnlocked && !state.tower.underConstruction && state.money >= floor.cost;
    
    let actionBtn = '';
    if (isUnlocked) {
        if (isTowerFloorUsedToday(floor.id)) {
            actionBtn = `<button class="btn btn-dark" disabled>✅ Dnes využito, znovu zítra</button>`;
        } else if (state.tower.energy >= 10) {
            const y = base => getTowerYield(floor.id, base);
            switch(floor.id) {
                case 2: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">⚡ AI OPTIMALIZACE (+${y(TOWER_DAILY[2]).toLocaleString()} Kč | 10 E)</button>`; break;
                case 3: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">🎓 INTENZIVNÍ ŠKOLENÍ (+${y(50)} XP řidičům | 10 E)</button>`; break;
                case 4: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">📢 PR KAMPAŇ (+${y(2)} Reputace | 10 E)</button>`; break;
                case 5: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">🛡️ SATELITNÍ PATROLA (dnes −${40 + 10 * lvl} % riziko škod | 10 E)</button>`; break;
                case 6: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">🍸 VIP RECEPCE (+${10 * lvl} % spokojenost týmu a morálka řidičů | 10 E)</button>`; break;
                case 7: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">🔬 R&D VÝZKUM (+${y(100)} bodů výzkumu | 10 E)</button>`; break;
                case 8: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">🚁 PREZIDENTSKÝ LET (+${y(TOWER_DAILY[8]).toLocaleString()} Kč VIP zisk | 10 E)</button>`; break;
                default: actionBtn = `<button class="btn btn-green" onclick="useTowerFloor(${floor.id}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">⚡ Aktivovat funkci patra (10 E)</button>`; break;
            }
        } else {
            actionBtn = `<span style="color:var(--red); font-weight:bold; font-size:12px;">Zaměstnanci jsou vyčerpaní! Kup jim kávu nebo relax v záhlaví věže.</span>`;
        }
    }
    
    let html = `
        <h2 style="color:var(--gold); margin-top:0; font-family:'Orbitron'">${floor.icon} ${floor.id}. PATRO: ${floor.name.toUpperCase()}</h2>
        <p style="color:var(--text-muted)">Speciální sekce mrakodrapu. Poskytuje permanentní bonusy pro firmu.</p>
        
        <div style="background:rgba(0,0,0,0.3); padding:15px; border-radius:8px; border:1px solid var(--border-light); margin-bottom:20px; font-size:13px; line-height:1.6">
            <div>Status: <b style="color:${isUnlocked ? 'var(--green)' : (isBuilding ? 'var(--gold)' : 'var(--red)')}">${isUnlocked ? 'Odemčeno a Aktivní' : (isBuilding ? 'Probíhá výstavba' : 'Uzamčeno')}</b></div>
            <div>Permanentní bonus: <b style="color:var(--cyan)">${floor.bonus}</b></div>
            <div>Aktuální úroveň: <b>Level ${lvl} / 5</b></div>
        </div>
        
        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px">
            ${isUnlocked ? `
                ${actionBtn}
                ${lvl < 5 ? `<button class="btn btn-orange" onclick="upgradeTowerFloor(${floor.id}, ${upgradeCost}); setTimeout(() => showTowerFloorModal(${floorId}), 100);">⭐ VYLEPŠIT ÚROVEŇ PATRA (${upgradeCost.toLocaleString()} Kč)</button>` : '<span style="color:var(--gold); font-weight:bold; font-size:12px; text-align:center;">Patro je na nejvyšší úrovni (5)</span>'}
            ` : isBuilding ? `
                <div style="background:rgba(255, 157, 0, 0.1); border:1px dashed #ff9d00; padding:15px; border-radius:6px; text-align:center;">
                    <span style="color:var(--gold); font-weight:bold;">🏗️ PROBÍHÁ VÝSTAVBA (${Math.floor(state.tower.underConstruction.progress)}%)</span>
                </div>
            ` : `
                ${getLock('veci', 'patra') ? `<p class="ch-note">${getLockText(getLock('veci', 'patra'))}.</p>` : ''}
                <button class="btn btn-green" ${canBuy && !getLock('veci', 'patra') ? '' : 'disabled'} onclick="buyTowerFloor(${floor.id}); closeModal(); renderTower();">
                    🔓 POSTAVIT PATRO (${floor.cost.toLocaleString()} Kč)
                </button>
            `}
        </div>
        <button class="btn btn-dark" onclick="closeModal()">Zavřít</button>
    `;
    
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-overlay').style.display = 'flex';
}

function buyTowerFloor(floorId) {
    const floor = TOWER_FLOORS_DB.find(f => f.id === floorId);
    if (!floor || state.tower.floors.includes(floorId)) return;
    const lock = getLock('veci', 'patra'); if (lock) return notify('KARIÉRA', getLockText(lock) + '.', 'info');
    if (state.tower.underConstruction) return notify("VĚŽ", "Jeřáb má práci. Další patro začne, až bude tohle hotové.", "warning");
    if (state.money >= floor.cost) {
        addMoney(-floor.cost, 'asset');
        state.tower.underConstruction = { floorId: floorId, progress: 0 };
        notify("VÝSTAVBA PATRA", `Začala stavba: ${floor.name}. Hotovo bude za ${TOWER_BUILD_MINUTES} herních minut.`, "success");
        pushToTicker(`<b>JIRSTAN TOWER:</b> Jeřáb začal stavět patro ${floor.name}.`, "info");
        SysLog('VĚŽ', `🏗️ Zahájena výstavba patra ${floorId}: ${floor.name} (-${floor.cost.toLocaleString()} Kč).`);
        saveGame();
        renderTower();
    } else {
        notify("FINANCE", "Nemáš dostatek financí na stavbu tohoto patra!", "warning");
    }
}

function upgradeTowerFloor(floorId, cost) {
    if (state.money >= cost) {
        addMoney(-cost, 'asset');
        state.tower.levels[floorId] = (state.tower.levels[floorId] || 1) + 1;
        notify("UPGRADE PATRA", `Patro ${floorId} povýšeno na Level ${state.tower.levels[floorId]}!`, "gold");
        SysLog('VĚŽ', `⬆️ Upgrade patra ${floorId} na Level ${state.tower.levels[floorId]} (-${cost.toLocaleString()} Kč).`);
        saveGame();
        renderTower();
    } else {
        notify("FINANCE", "Nemáš peníze na vylepšení patra!", "warning");
    }
}

function isTowerFloorUsedToday(floorId) {
    return !!(state.tower && state.tower.usedDay && state.tower.usedDay[floorId] === state.day);
}

// Výnos denní akce patra podle jeho úrovně a nálady týmu ve věži
function getTowerYield(floorId, base) {
    return Math.round(base * (state.tower.levels[floorId] || 1) * getTowerMood());
}

function useTowerFloor(floorId) {
    state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80 };
    state.tower.levels = state.tower.levels || {};
    if (isTowerFloorUsedToday(floorId)) {
        notify("VĚŽ", "Schopnost tohoto patra už dnes byla využitá. Další den půjde znovu.", "warning");
        return;
    }
    if (state.tower.energy < 10) {
        notify("ENERGIE", "Zaměstnanci potřebují kávu nebo odpočinek!", "warning");
        return;
    }
    state.tower.energy -= 10;
    state.tower.usedDay = state.tower.usedDay || {};
    state.tower.usedDay[floorId] = state.day;
    const lvl = state.tower.levels[floorId] || 1;
    const y = base => getTowerYield(floorId, base);
    switch(floorId) {
        case 2: addMoney(y(TOWER_DAILY[2])); notify("AI OPTIMALIZACE", `Získáno +${y(TOWER_DAILY[2]).toLocaleString()} Kč!`, "success"); break;
        case 3: state.drivers.forEach(d => d.xp += y(50)); notify("ŠKOLENÍ", `Řidiči získali +${y(50)} XP!`, "success"); break;
        case 4: addReputation(y(2)); notify("PR KAMPAŇ", `Reputace zvýšena o +${y(2)}!`, "success"); break;
        case 5: notify("BEZPEČNOST", `Flotila je dnes pod satelitní ochranou, riziko škod −${Math.round(getPatrolProtection() * 100)} %.`, "info"); break;
        case 6: state.tower.happiness = Math.min(100, state.tower.happiness + 10 * lvl); state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + 10 * lvl); }); notify("VIP LOUNGE", `Spokojenost týmu a morálka řidičů +${10 * lvl} %.`, "pink"); break;
        case 7: addResearchPoints(y(100)); break;
        case 8: addMoney(y(TOWER_DAILY[8])); notify("PREZIDENTSKÝ PENTHOUSE", `Získáno +${y(TOWER_DAILY[8]).toLocaleString()} Kč!`, "gold"); break;
    }
    SysLog('VĚŽ', `⚡ Použita schopnost patra ${floorId} (Spotřebováno 10% energie týmu).`);
    saveGame();
    renderTower();
}

// Body z laboratoře posunou běžící výzkum. Když žádný neběží, počkají na další.
function addResearchPoints(points) {
    const r = state.researching;
    if (r) {
        r.progress = Math.min(r.duration, r.progress + points);
        notify("R&D LAB", `Výzkum ${r.n} poskočil o ${points} bodů.`, "cyan");
    } else {
        state.tower.researchPoints = numOr(state.tower.researchPoints, 0) + points;
        notify("R&D LAB", `Nastřádáno ${state.tower.researchPoints} bodů, použijí se na příští výzkum.`, "cyan");
    }
}

function interactTowerStat(type, cost) {
    state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80 };
    if (state.money >= cost) {
        addMoney(-cost);
        if (type === 'coffee') {
            state.tower.energy = Math.min(100, state.tower.energy + 30);
            notify("KÁVA PRO TÝM", "Čerstvé espresso dodalo týmu +30% energie!", "success");
            SysLog('VĚŽ', `☕ Nákup espressa pro tým (+30% energie, -${cost.toLocaleString()} Kč).`);
        } else if (type === 'relax') {
            state.tower.happiness = Math.min(100, state.tower.happiness + 30);
            notify("WELLNESS", "Wellness víkend zvýšil morálku týmu o +30%!", "pink");
            SysLog('VĚŽ', `💆 Wellness program pro zaměstnance (+30% spokojenost, -${cost.toLocaleString()} Kč).`);
        }
        saveGame();
        renderTower();
    } else {
        notify("FINANCE", "Nemáš dostatek financí na tuto akci!", "warning");
    }
}

function showOfficeModal() {
    let h = `
        <h2 style="color:var(--green); margin-top:0; font-family:'Orbitron'">🏢 Hlavní kancelář vedení (1. patro)</h2>
        <p style="color:var(--text-muted)">Centrála vedení společnosti JIRSTAN LOGISTICS.</p>
        <div style="background:rgba(0,0,0,0.3); padding:15px; border-radius:8px; border:1px solid var(--border-light); margin-bottom:20px; font-size:13px; line-height:1.6">
            <div>👑 <b>Jirstan (Majitel)</b> (CEO & Zakladatel) — Hlavní vizionář a stratég</div>
            <div>⚡ <b>Vojtěch Lipan</b> (COO & Spoluzakladatel) — Technický a operativní ředitel flotily</div>
            <div>💼 <b>Simona Vránová</b> (CFO & Hlavní Účetní) — Železná pěst firemních financí</div>
        </div>
        <div style="display:flex; gap:10px; margin-bottom:20px; flex-wrap:wrap">
            <button class="btn btn-orange" onclick="buyCoffeeVojta(); closeModal();">☕ Koupit kávu pro dispečera (5 000 Kč / +20 XP)</button>
            <button class="btn btn-green" onclick="showHqModal('office')">📋 Vylepšit kancelář</button>
            <button class="btn btn-pink" onclick="buyChocolate(); renderTower();">🍫 Čokoláda pro Simonu (5 000 Kč / +${CHOCOLATE_MOOD} % spokojenost týmu)</button>
        </div>
        <button class="btn btn-dark" onclick="closeModal()">Zavřít</button>
    `;
    document.getElementById('modal-content').innerHTML = h;
    document.getElementById('modal-overlay').style.display = 'flex';
}

function showGarageModal() {
    const fuelLvl = (state.hq && state.hq.fuel_depot !== undefined) ? state.hq.fuel_depot : 0;
    const fuelUpgrade = HQ_DB.find(x => x.id === 'fuel_depot') || { baseCost: 120000 };
    const fuelCost = fuelUpgrade.baseCost * (fuelLvl + 1);
    const fuelCap = typeof getFuelTankCapacity === 'function' ? getFuelTankCapacity() : (fuelLvl === 1 ? 10000 : (fuelLvl === 2 ? 25000 : (fuelLvl >= 3 ? 50000 : 5000)));

    const garageDef = HQ_DB.find(x => x.id === 'garage');
    const garageLvl = state.hq.garage || 0;

    let h = `
        <h2 style="color:var(--orange); margin-top:0; font-family:'Orbitron'">🚛 Servisní dílna a depo flotily (přízemí)</h2>
        <p style="color:var(--text-muted)">Správa servisních stání, heverů a kapacity firemní nádrže nafty.</p>
        <div style="background:rgba(0,0,0,0.3); padding:15px; border-radius:8px; border:1px solid var(--border-light); margin-bottom:20px; font-size:13px; line-height:1.6">
            <div>Aktuální kapacita garáže: <b style="color:white">${getHomeFleetCount()} / ${state.garageCapacity || 5} vozidel</b></div>
            <div>Úroveň dílny: <b style="color:var(--gold)">Level ${state.hq.workshop || 0} (Sleva ${getHqBonus('workshop')}%)</b></div>
            <div>Kapacita firemní nádrže: <b style="color:var(--cyan)">${fuelCap.toLocaleString()} L (Level ${fuelLvl}/5)</b></div>
        </div>
        <div style="display:flex; gap:10px; margin-bottom:20px; flex-wrap:wrap">
            <button class="btn btn-green" onclick="buyGarageSlot(); setTimeout(showGarageModal, 100);">➕ Přikoupit stání (+1 místo / ${getGarageSlotCost().toLocaleString()} Kč)</button>
            <button class="btn btn-green" onclick="upgradeHQ('garage'); setTimeout(showGarageModal, 100);" ${garageLvl >= garageDef.maxLvl ? 'disabled' : ''}>🏗️ Vyšší úroveň garáže (+2 místa / ${(garageDef.baseCost * (garageLvl + 1)).toLocaleString()} Kč)</button>
            <button class="btn btn-orange" onclick="upgradeHQ('fuel_depot', ${fuelCost}); updateFuelUI(); setTimeout(showGarageModal, 100);" ${fuelLvl >= 5 ? 'disabled' : ''}>⛽ Vylepšit nádrž (${fuelCost.toLocaleString()} Kč)</button>
            <button class="btn btn-blue" onclick="closeModal(); switchTab('workshop');">🔧 Přejít do autoservisu</button>
        </div>
        <button class="btn btn-dark" onclick="closeModal()">Zavřít</button>
    `;
    document.getElementById('modal-content').innerHTML = h;
    document.getElementById('modal-overlay').style.display = 'flex';
}

function showCryptoModal() {
    let h = `
        <h2 style="color:var(--purple); margin-top:0; font-family:'Orbitron'">🪙 Krypto serverovna a hlavní trezor (suterén -1)</h2>
        <p style="color:var(--text-muted)">Podzemní serverová farma a bezpečný trezor.</p>
        <div style="background:rgba(0,0,0,0.3); padding:15px; border-radius:8px; border:1px solid var(--border-light); margin-bottom:20px; font-size:13px; line-height:1.6">
            <div>JirstanCoin: <b style="color:var(--gold)">${(state.market.crypto?.price || 50).toLocaleString(undefined, {maximumFractionDigits: 2})} Kč</b> | vlastníš <b style="color:var(--cyan)">${(state.investments.crypto || 0).toLocaleString(undefined, {maximumFractionDigits: 2})} JC</b></div>
            <div>Bitcoin: <b style="color:var(--gold)">${(state.market.bitcoin?.price || 0).toLocaleString(undefined, {maximumFractionDigits: 0})} Kč</b> | vlastníš <b style="color:var(--cyan)">${(state.investments.bitcoin || 0).toLocaleString(undefined, {maximumFractionDigits: 4})} BTC</b></div>
            <hr style="border:0; border-top:1px solid var(--border-light); margin:10px 0">
            ${renderFarmSummary()}
        </div>
        <div style="display:flex; gap:10px; margin-bottom:20px; flex-wrap:wrap">
            <button class="btn btn-purple" onclick="closeModal(); openFinance('investice');">🏦 Prodat mince na burze</button>
            <button class="btn btn-orange" onclick="closeModal(); switchTab('machines');">🖥️ Koupit další server</button>
        </div>
        <button class="btn btn-dark" onclick="closeModal()">Zavřít</button>
    `;
    document.getElementById('modal-content').innerHTML = h;
    document.getElementById('modal-overlay').style.display = 'flex';
}

