// Pravidla sídla a věže: nákupy budov a pater, denní akce, tým. Seznamy a okna kreslí vez.js.
// Objednaná stavba je v state.hqBuild[id] = herní minuta, kdy bude hotová. Do té doby platí stará úroveň.
function upgradeHQ(id) {
    const def = HQ_DB.find(h => h.id === id); if (!def) return;
    const lvl = state.hq[id] || 0, cost = def.baseCost * (lvl + 1), name = noEmoji(def.n);
    if (lvl >= def.maxLvl) return notify("VĚŽ", "Tahle budova už má nejvyšší úroveň.", "info");
    state.hqBuild = state.hqBuild || {};
    if (state.hqBuild[id]) return notify("VĚŽ", `${name}: stavba už běží, ${getBuildEnd(id)}.`, "info");
    const need = getHqNeed(id, lvl + 1); if (need) return notify("VĚŽ", `${need.why} ${getNeedText(need)}.`, "info");
    if (state.money < cost) return notify("FINANCE", "Na tuhle budovu zatím není dost peněz.", "warning");
    addMoney(-cost, 'asset'); state.hqBuild[id] = getGameMinute() + hqBuildMinutes(lvl + 1);
    notify("VĚŽ", `${name}: stavba začala, ${getBuildEnd(id)}.`, "success");
    renderTower(); saveGame();
}
function finishHQ(id) {
    const lvl = (state.hq[id] || 0) + 1, name = noEmoji(HQ_DB.find(h => h.id === id).n), step = HQ_STEPS[id] && HQ_STEPS[id][lvl - 1];
    delete state.hqBuild[id]; state.hq[id] = lvl;
    if (id === 'garage') state.garageCapacity = numOr(state.garageCapacity, 5) + 2;
    notify("VĚŽ", `${name}: hotovo.${step ? ` Nově: ${step}.` : ''}`, "success");
    if (id === 'fuel_depot') updateFuelUI();
    const redraw = { buses: renderBuses, overseas: renderOverseas, workshop: renderServis, auction: renderAuction, tower: renderTower }[getActiveTab()]; if (redraw) redraw();
    refreshHqModal(id); updateUI(); saveGame();
}
function tickHqBuild() { const now = getGameMinute(); for (const id in state.hqBuild || {}) if (now >= state.hqBuild[id]) finishHQ(id); }
// „hotovo v 10:45“ se během stavby nemění, takže se kvůli němu nic nepřekresluje
function doneAt(minute) { const day = Math.floor(minute / 1440) - state.day; return `hotovo ${day === 1 ? 'zítra ' : ''}v ${Math.floor(minute % 1440 / 60)}:${pad(Math.round(minute % 60))}`; }
const getBuildEnd = id => doneAt(state.hqBuild[id]);
const getNeedText = n => `Nejdřív potřebuje: ${n.id === 'warehouse' ? 'Velkosklad' : noEmoji(HQ_DB.find(h => h.id === n.id).n)}, úroveň ${n.level}`;

// ============================================================
// JIRSTAN TOWER — TYCOON 8-BIT CUTAWAY & CENTRAL COMMAND
// ============================================================

let tycoonCanvasEngine = null;

const HQ_FROM_START = ['garage', 'office', 'workshop', 'fuel_depot']; // stojí od prvního dne, dají se jen vylepšit

function openTab(id) { switchTab(id, document.querySelector(`.nav-btn[onclick*="'${id}'"]`)); }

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
            // Executive Penthouse (Stanislav & Jirka)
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

            // CEO Stanislav Srnka (Pixel Figure)
            this.drawPixelPerson(ctx, x + leftW - 35, y + fh - 8, 'suit', 'Stanislav');

            // Executive Boardroom Table on Right
            ctx.fillStyle = '#451a03';
            ctx.fillRect(rightX + 25, y + fh - 18, 55, 10);
            // Laptop on table
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(rightX + 45, y + fh - 24, 12, 6);

            // CTO Jirka Silák
            this.drawPixelPerson(ctx, rightX + rightW - 30, y + fh - 8, 'tech', 'Jirka');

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
        SysLog('VĚŽ', `🏗️ Zahájena výstavba patra ${floorId}: ${floor.name} (-${floor.cost.toLocaleString('cs-CZ')} Kč).`);
        saveGame();
        renderTower();
    } else {
        notify("FINANCE", "Nemáš dostatek financí na stavbu tohoto patra!", "warning");
    }
}

function upgradeTowerFloor(floorId, cost) {
    if ((state.tower.levels[floorId] || 1) >= 5) return notify('VĚŽ', 'Patro už má nejvyšší úroveň.', 'info');
    if (state.money >= cost) {
        addMoney(-cost, 'asset');
        state.tower.levels[floorId] = (state.tower.levels[floorId] || 1) + 1;
        notify("VĚŽ", `${floorId}. patro má teď úroveň ${state.tower.levels[floorId]}.`, "gold");
        SysLog('VĚŽ', `⬆️ Upgrade patra ${floorId} na Level ${state.tower.levels[floorId]} (-${cost.toLocaleString('cs-CZ')} Kč).`);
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
        case 2: addMoney(y(TOWER_DAILY[2])); notify("VĚŽ", `Optimalizace tras přinesla ${kc(y(TOWER_DAILY[2]))}.`, "success"); break;
        case 3: state.drivers.forEach(d => d.xp += y(50)); notify("ŠKOLENÍ", `Řidiči získali +${y(50)} zkušeností.`, "success"); break;
        case 4: addReputation(y(2), 'reklamní studio ve věži'); notify("PR KAMPAŇ", `Reputace zvýšena o +${y(2)}!`, "success"); break;
        case 5: notify("BEZPEČNOST", `Flotila je dnes pod satelitní ochranou, riziko škod −${Math.round(getPatrolProtection() * 100)} %.`, "info"); break;
        case 6: state.tower.happiness = Math.min(100, state.tower.happiness + 10 * lvl); state.drivers.forEach(d => { d.morale = Math.min(100, numOr(d.morale, 100) + 10 * lvl); }); notify("VĚŽ", `Spokojenost týmu a morálka řidičů +${10 * lvl} %.`, "pink"); break;
        case 7: addResearchPoints(y(100)); break;
        case 8: addMoney(y(TOWER_DAILY[8])); notify("VĚŽ", `Let pro hosty přinesl ${kc(y(TOWER_DAILY[8]))}.`, "gold"); break;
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
        notify("VÝZKUM", `Výzkum ${r.n} poskočil o ${points} bodů.`, "cyan");
    } else {
        state.tower.researchPoints = numOr(state.tower.researchPoints, 0) + points;
        notify("VÝZKUM", `Nastřádáno ${state.tower.researchPoints} bodů, použijí se na příští výzkum.`, "cyan");
    }
}

function interactTowerStat(type, cost) {
    state.tower = state.tower || { floors: [], levels: {}, happiness: 80, energy: 80 };
    if (state.money >= cost) {
        addMoney(-cost);
        if (type === 'coffee') {
            state.tower.energy = Math.min(100, state.tower.energy + 30);
            notify("VĚŽ", "Káva dodala týmu 30 % energie.", "success");
            SysLog('VĚŽ', `☕ Nákup espressa pro tým (+30% energie, -${cost.toLocaleString('cs-CZ')} Kč).`);
        } else if (type === 'relax') {
            state.tower.happiness = Math.min(100, state.tower.happiness + 30);
            notify("VĚŽ", "Tým si odpočinul, nálada stoupla o 30 %.", "pink");
            SysLog('VĚŽ', `💆 Wellness program pro zaměstnance (+30% spokojenost, -${cost.toLocaleString('cs-CZ')} Kč).`);
        }
        saveGame();
        renderTower();
    } else {
        notify("FINANCE", "Nemáš dostatek financí na tuto akci!", "warning");
    }
}
