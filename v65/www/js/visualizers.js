let hqVisualizer = null;

class HQVisualizer {
    constructor() {
        this.canvas = document.getElementById('hqPixelCanvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        // Low resolution for blocky retro feel
        this.canvas.width = 400;
        this.canvas.height = 120;
        
        this.frame = 0;
        this.floatingTexts = [];
        this.lastMoney = state.money;
        
        // Character states
        this.kateSmile = 0;
        this.jirkaDrink = 0;
        
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
    }
    
    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        // Scale click coordinates to internal 400x120 space
        const x = (e.clientX - rect.left) / rect.width * this.canvas.width;
        const y = (e.clientY - rect.top) / rect.height * this.canvas.height;
        
        // Kateřina's desk is roughly at x: 35-75, y: 40-90
        if (x >= 35 && x <= 75 && y >= 40 && y <= 90) {
            this.kateSmile = 60; // Smile for 60 frames (1 second)
            if (state.money >= 5000) {
                addMoney(-5000);
                this.addFloatingText("+💖 Kateřina", x, y - 10, "#f72585");
                notify("KATEŘINA", "Účetní Kateřina má radost z čokolády!", "pink");
            } else {
                this.addFloatingText("Chybí peníze!", x, y - 10, "var(--red)");
            }
        }
        // Jirka's desk is at x: 90-130, y: 40-90
        else if (x >= 90 && x <= 130 && y >= 40 && y <= 90) {
            this.jirkaDrink = 60; // Drink animation
            if (state.money >= 5000) {
                addMoney(-5000);
                this.addFloatingText("☕ Káva", x, y - 10, "var(--blue)");
                if (state.staff.dispatcher.active) {
                    gainDispatcherXP(20);
                    notify("JIRKA", "Dispečer Jirka dostal čerstvou kávu! (+20 XP)", "success");
                } else {
                    notify("JIRKA", "Jirka dostal kávu, ale momentálně pro tebe nepracuje.", "warning");
                }
            } else {
                this.addFloatingText("Chybí peníze!", x, y - 10, "var(--red)");
            }
        }
    }
    
    addFloatingText(text, x, y, color) {
        this.floatingTexts.push({ text, x, y, color, life: 1.0 });
    }
    
    update() {
        this.frame++;
        
        // Check if money changed to spawn floating text
        if (Math.abs(state.money - this.lastMoney) > 1) {
            const diff = state.money - this.lastMoney;
            const text = (diff > 0 ? "+" : "") + Math.floor(diff).toLocaleString() + " Kč";
            const color = diff > 0 ? "var(--green)" : "var(--red)";
            this.addFloatingText(text, 150 + Math.random() * 40, 50, color);
            this.lastMoney = state.money;
        }
        
        // Update floating texts
        this.floatingTexts.forEach(t => {
            t.y -= 0.4;
            t.life -= 0.015;
        });
        this.floatingTexts = this.floatingTexts.filter(t => t.life > 0);
        
        if (this.kateSmile > 0) this.kateSmile--;
        if (this.jirkaDrink > 0) this.jirkaDrink--;
        
        this.draw();
    }
    
    draw() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        
        ctx.fillStyle = '#060913';
        ctx.fillRect(0, 0, w, h);
        
        const floorY = 95;
        
        // Draw sky / cityscape outside building windows
        ctx.fillStyle = '#0b0f19';
        ctx.fillRect(0, 0, w, floorY);
        
        // Cyberpunk city background (simple pixel skyline)
        ctx.fillStyle = '#0e1424';
        const skyline = [25, 45, 20, 35, 55, 30, 40, 15, 50, 20];
        for (let i = 0; i < skyline.length; i++) {
            ctx.fillRect(i * 45, floorY - skyline[i], 32, skyline[i]);
        }
        
        // Blinking windows on background buildings
        ctx.fillStyle = 'rgba(0, 212, 255, 0.4)';
        for (let i = 0; i < skyline.length; i++) {
            if (this.frame % 40 < 20 && i % 2 === 0) {
                ctx.fillRect(i * 45 + 6, floorY - skyline[i] + 6, 3, 3);
                ctx.fillRect(i * 45 + 16, floorY - skyline[i] + 16, 3, 3);
            }
        }
        
        // --- DRAW OFFICE ROOM (x: 10 to 160) ---
        const officeL = 10;
        const officeR = 160;
        const officeW = officeR - officeL;
        const ceilingY = 20;
        
        // Floor and walls
        ctx.fillStyle = '#1c2438'; // Office walls
        ctx.fillRect(officeL, ceilingY, officeW, floorY - ceilingY);
        ctx.fillStyle = '#2c3e50'; // Office carpet
        ctx.fillRect(officeL, floorY, officeW, 10);
        
        // Windows
        ctx.fillStyle = '#060913';
        ctx.fillRect(officeL + 15, ceilingY + 15, 35, 25);
        ctx.fillRect(officeL + 85, ceilingY + 15, 35, 25);
        
        // Posters / Decorations
        ctx.fillStyle = 'var(--orange)';
        ctx.fillRect(officeL + 65, ceilingY + 12, 10, 12);
        ctx.fillStyle = 'white'; ctx.font = '700 5px Inter';
        ctx.fillText("CEO", officeL + 67, ceilingY + 20);
        
        // CFO Desk (Kateřina, x: 45)
        ctx.fillStyle = '#8e44ad'; // Chair back
        ctx.fillRect(officeL + 35, floorY - 24, 6, 12);
        
        // Kateřina character (Pink hair blocky head)
        ctx.fillStyle = '#e0a899'; // Skin
        ctx.fillRect(officeL + 36, floorY - 30, 8, 8); // Head
        ctx.fillStyle = this.kateSmile > 0 ? '#ff2a55' : '#f72585'; // Hair becomes pinker when smiling
        ctx.fillRect(officeL + 34, floorY - 32, 12, 4); // Hair top
        ctx.fillRect(officeL + 34, floorY - 28, 3, 6); // Hair left side
        ctx.fillRect(officeL + 43, floorY - 28, 3, 6); // Hair right side
        
        // Body (Kateřina)
        ctx.fillStyle = this.kateSmile > 0 ? '#ff5e97' : '#2b6cb0'; // Pink dress when smiling, else blue
        ctx.fillRect(officeL + 37, floorY - 22, 7, 10);
        
        // Table
        ctx.fillStyle = '#653815'; // Table legs
        ctx.fillRect(officeL + 30, floorY - 14, 2, 14);
        ctx.fillRect(officeL + 63, floorY - 14, 2, 14);
        ctx.fillStyle = '#8c5225'; // Tabletop
        ctx.fillRect(officeL + 28, floorY - 16, 40, 4);
        
        // Computer on desk
        ctx.fillStyle = '#bdc3c7'; // Base
        ctx.fillRect(officeL + 48, floorY - 24, 10, 8);
        ctx.fillStyle = '#34495e'; // Screen
        ctx.fillRect(officeL + 49, floorY - 23, 8, 6);
        ctx.fillStyle = 'var(--pink)'; // Blinking screen light
        if (this.frame % 30 < 15) ctx.fillRect(officeL + 51, floorY - 21, 4, 3);
        
        // CFO Details (Folder)
        ctx.fillStyle = 'var(--gold)';
        ctx.fillRect(officeL + 31, floorY - 20, 4, 4);
        
        // Dispatcher Desk (Jirka, x: 105)
        ctx.fillStyle = '#2c3e50'; // Chair
        ctx.fillRect(officeL + 95, floorY - 24, 6, 12);
        
        // Jirka character
        ctx.fillStyle = '#e0a899'; // Skin
        ctx.fillRect(officeL + 96, floorY - 30, 8, 8);
        ctx.fillStyle = '#4e3629'; // Hair
        ctx.fillRect(officeL + 96, floorY - 32, 8, 3);
        ctx.fillStyle = this.jirkaDrink > 0 ? '#ff9d00' : '#00f260'; // Orange shirt when drinking
        ctx.fillRect(officeL + 97, floorY - 22, 7, 10);
        
        // Headset on Jirka
        ctx.fillStyle = 'white';
        ctx.fillRect(officeL + 95, floorY - 28, 1, 3); // Mic
        ctx.fillStyle = 'black';
        ctx.fillRect(officeL + 99, floorY - 31, 3, 1); // Headband
        
        // Jirka's Table
        ctx.fillStyle = '#653815';
        ctx.fillRect(officeL + 90, floorY - 14, 2, 14);
        ctx.fillRect(officeL + 123, floorY - 14, 2, 14);
        ctx.fillStyle = '#8c5225';
        ctx.fillRect(officeL + 88, floorY - 16, 40, 4);
        
        // Multi-monitor setup for dispatcher
        ctx.fillStyle = '#222';
        ctx.fillRect(officeL + 104, floorY - 25, 20, 9); // Monitor housing
        ctx.fillStyle = '#111';
        ctx.fillRect(officeL + 105, floorY - 24, 18, 7);
        ctx.fillStyle = 'rgba(0, 242, 96, 0.8)';
        ctx.fillRect(officeL + 107, floorY - 22, 6, 4);
        ctx.fillStyle = 'rgba(255, 42, 87, 0.8)';
        ctx.fillRect(officeL + 115, floorY - 21, 5, 2);
        
        // Coffee Cup Steam animation
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        const steamY = floorY - 18 - (this.frame % 10) * 0.5;
        ctx.fillRect(officeL + 120, steamY, 1, 2);
        ctx.fillStyle = '#fff';
        ctx.fillRect(officeL + 119, floorY - 18, 3, 2); // Mug
        
        // --- DRAW GARAGE ROOM (x: 170 to 390) ---
        const garL = 170;
        const garR = 390;
        const garW = garR - garL;
        
        ctx.fillStyle = '#222630';
        ctx.fillRect(garL, ceilingY, garW, floorY - ceilingY);
        ctx.fillStyle = '#171a21'; // Darker gaps
        ctx.fillRect(garL + 8, ceilingY + 5, garW - 16, floorY - ceilingY - 10);
        
        ctx.fillStyle = '#3a4150'; // Columns
        ctx.fillRect(garL, ceilingY, 8, floorY - ceilingY);
        ctx.fillRect(garR - 8, ceilingY, 8, floorY - ceilingY);
        
        // Stripe pattern on floor
        ctx.fillStyle = '#111';
        ctx.fillRect(garL, floorY, garW, 12);
        ctx.fillStyle = 'var(--orange)';
        for (let x = garL + 10; x < garR; x += 30) {
            ctx.beginPath();
            ctx.moveTo(x, floorY);
            ctx.lineTo(x + 5, floorY + 12);
            ctx.lineTo(x + 10, floorY + 12);
            ctx.lineTo(x + 5, floorY);
            ctx.closePath();
            ctx.fill();
        }
        
        // Dynamic Garages based on HQ Garage Upgrade
        const garageLvl = state.hq.garage || 1;
        const maxBays = Math.min(4, 1 + garageLvl);
        
        const bayW = 45;
        const startX = garL + 12;
        const gap = 6;
        
        for (let i = 0; i < maxBays; i++) {
            const bx = startX + i * (bayW + gap);
            
            // Draw garage bay frame
            ctx.fillStyle = '#444';
            ctx.fillRect(bx, ceilingY + 15, bayW, floorY - ceilingY - 15);
            ctx.fillStyle = '#0c0e14'; // Inside bay
            ctx.fillRect(bx + 2, ceilingY + 17, bayW - 4, floorY - ceilingY - 17);
            
            // Find an idle truck to render inside
            const idleTrucks = state.vehicles.filter(v => !v.job);
            const truck = idleTrucks[i];
            
            if (truck) {
const tx = bx + 5;
                const ty = floorY - 2;
                
                // Wheels
                ctx.fillStyle = '#111';
                ctx.beginPath(); ctx.arc(tx + 8, ty, 5, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(tx + 24, ty, 5, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#7f8c8d'; // Hubcaps
                ctx.beginPath(); ctx.arc(tx + 8, ty, 2, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(tx + 24, ty, 2, 0, Math.PI*2); ctx.fill();
                
                // Cabin Color
                let cabColor = 'var(--blue)';
                if (truck.model.includes('Scania')) cabColor = 'var(--red)';
                else if (truck.model.includes('Volvo')) cabColor = 'var(--teal)';
                else if (truck.model.includes('MAN')) cabColor = 'var(--orange)';
                
                ctx.fillStyle = cabColor;
                ctx.fillRect(tx + 2, ty - 22, 10, 16); // Cabin top
                ctx.fillRect(tx, ty - 14, 18, 12);    // Cabin body
                
                // Windshield
                ctx.fillStyle = '#111';
                ctx.fillRect(tx + 11, ty - 20, 6, 5);
                ctx.fillStyle = 'rgba(255,255,255,0.4)'; // Glare
                ctx.fillRect(tx + 14, ty - 20, 2, 5);
                
                // Truck Body / Chassis back
                ctx.fillStyle = '#333';
                ctx.fillRect(tx + 18, ty - 10, 14, 6);
                
                // Trailer box
                if (truck.trailer) {
                    ctx.fillStyle = 'var(--gold)';
                    ctx.fillRect(tx + 18, ty - 24, 14, 18);
                    ctx.strokeStyle = '#95a5a6'; ctx.lineWidth = 1;
                    ctx.strokeRect(tx + 18, ty - 24, 14, 18);
                }
            } else {
                // Shutter door rolled up
                ctx.fillStyle = '#222';
                ctx.fillRect(bx + 2, ceilingY + 17, bayW - 4, 8);
                ctx.fillStyle = '#333';
                for (let y = ceilingY + 17; y < ceilingY + 25; y += 2) {
                    ctx.fillRect(bx + 2, y, bayW - 4, 1);
                }
            }
        }
        
        // Ceiling ambient occlusion shadow
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.fillRect(0, 0, w, 10);
        
        // Render Floating texts
        ctx.font = '700 7px Rajdhani';
        ctx.textAlign = 'center';
        this.floatingTexts.forEach(t => {
            ctx.fillStyle = 'rgba(0,0,0,0.8)';
            ctx.fillText(t.text, t.x + 0.5, t.y + 0.5);
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, t.x, t.y);
        });
        ctx.textAlign = 'left';
    }
}


let towerVisualizer = null;
class TowerVisualizer {
    constructor() {}
    update() {}
    draw() {}
}
function initTowerVisualizer() {}

let megaHqVisualizer = null;

class MegaHqVisualizer {
    constructor() {
        this.canvas = document.getElementById('megaHqCanvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = 240;
        this.canvas.height = 480;
        
        this.frame = 0;
        this.sparks = [];
        this.elevatorY = 430;
        this.elevatorTargetY = 430;
        
        this.kateSmile = 0;
        this.jirkaDrink = 0;
        
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
    }
    
    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width * this.canvas.width;
        const y = (e.clientY - rect.top) / rect.height * this.canvas.height;
        
        if (y >= 410) {
            state.selectedHqFloor = 'garage_workshop';
        } else if (y >= 340 && y < 410) {
            state.selectedHqFloor = 'office';
            if (x >= 40 && x <= 70) {
                this.kateSmile = 60;
                if (state.money >= 5000) {
                    addMoney(-5000);
                    notify("KATEŘINA", "Účetní Kateřina dostala čokoládu!", "pink");
                }
            } else if (x >= 90 && x <= 120) {
                this.jirkaDrink = 60;
                buyCoffeeJirkaSilent();
            }
        } else if (y >= 60 && y < 340) {
            let idx = Math.floor((340 - y) / 35);
            if (idx >= 0 && idx < TOWER_FLOORS_DB.length) {
                let floor = TOWER_FLOORS_DB[idx];
                state.selectedHqFloor = 'tower_' + floor.id;
            }
        }
        
        renderHqFloorDetails();
        this.draw();
    }
    
    update() {
        if (!this.canvas || !this.ctx) return;
        this.frame++;
        this.draw();
    }
    
    draw() {
        if (!this.canvas || !this.ctx) return;
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        ctx.clearRect(0, 0, w, h);
        
        let skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#010510');
        skyGrad.addColorStop(0.5, '#030c24');
        skyGrad.addColorStop(1, '#0a1738');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);
        
        for (let i = 0; i < 20; i++) {
            let sx = (Math.sin(i * 432.12) * 0.5 + 0.5) * w;
            let sy = (Math.cos(i * 123.45) * 0.5 + 0.5) * (h - 40);
            let alpha = Math.abs(Math.sin((this.frame + i * 20) * 0.04));
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.fillRect(sx, sy, 1.5, 1.5);
        }
        
        // 3. City Horizon Silhouettes
        ctx.fillStyle = '#060f24';
        for (let i = 0; i < 7; i++) {
            let bh = 30 + (Math.sin(i * 90) * 0.5 + 0.5) * 50;
            let bw = 35;
            let bx = i * 35 - 5;
            ctx.fillRect(bx, h - bh, bw, bh);
            // Draw window dots in buildings
            ctx.fillStyle = 'rgba(255, 255, 0, 0.15)';
            for (let wy = h - bh + 5; wy < h - 5; wy += 8) {
                for (let wx = bx + 4; wx < bx + bw - 4; wx += 6) {
                    if ((wx + wy + this.frame) % 18 < 15) {
                        ctx.fillRect(wx, wy, 2, 2);
                    }
                }
            }
            ctx.fillStyle = '#060f24';
        }
        
        // Ground line
        ctx.fillStyle = '#0a1a36';
        ctx.fillRect(0, h - 15, w, 15);
        ctx.fillStyle = '#00ff66';
        ctx.fillRect(0, h - 15, w, 2);
        
        // 4. Jirstan Tower
        const towerX = w / 2 - 20; // Width of tower is 40
        const baseFloorY = h - 25; // Starts here
        const floorHeight = 35;
        
        // Base / Foundation
        ctx.fillStyle = '#09152b';
        ctx.fillRect(towerX - 10, baseFloorY, 60, 10);
        ctx.strokeStyle = '#00ff66';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(towerX - 10, baseFloorY, 60, 10);
        ctx.fillStyle = '#00ff66';
        ctx.font = '700 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText("BASE HUB", w / 2, baseFloorY + 8);
        
        // Draw Unlocked Floors (ordered bottom-to-top)
        let currentHeightY = baseFloorY;
        TOWER_FLOORS_DB.forEach(floor => {
            if (state.tower.floors.includes(floor.id)) {
                currentHeightY -= floorHeight;
                this.drawFloorBlock(towerX, currentHeightY, floor, false);
            }
        });
        
        // Draw Construction floor (if active)
        let constructY = null;
        if (state.tower.underConstruction) {
            constructY = currentHeightY - floorHeight;
            let buildFloor = TOWER_FLOORS_DB.find(f => f.id === state.tower.underConstruction.floorId);
            if (buildFloor) {
                this.drawFloorBlock(towerX, constructY, buildFloor, true);
                currentHeightY = constructY; // Increase height
            }
        }
        
        // 5. Elevator Cab and shaft
        let maxTowerY = currentHeightY;
        if (constructY !== null) maxTowerY = constructY;
        
        if (this.frame % 300 === 0) {
            let possibleFloors = [baseFloorY];
            let tempY = baseFloorY;
            TOWER_FLOORS_DB.forEach(floor => {
                if (state.tower.floors.includes(floor.id)) {
                    tempY -= floorHeight;
                    possibleFloors.push(tempY);
                }
            });
            this.elevatorTargetY = possibleFloors[Math.floor(Math.random() * possibleFloors.length)] + 10;
        }
        
        let diff = this.elevatorTargetY - this.elevatorY;
        if (Math.abs(diff) > 1) {
            this.elevatorY += Math.sign(diff) * 1.5;
        } else {
            this.elevatorY = this.elevatorTargetY;
        }
        
        this.elevatorY = Math.max(maxTowerY + 10, Math.min(baseFloorY - 12, this.elevatorY));
        
        // Shaft lines
        ctx.strokeStyle = 'rgba(0, 255, 102, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(towerX + 45, baseFloorY);
        ctx.lineTo(towerX + 45, maxTowerY);
        ctx.stroke();
        
        // Elevator Cab
        ctx.fillStyle = '#00ff66';
        ctx.fillRect(towerX + 43, this.elevatorY, 5, 8);
        ctx.fillStyle = 'rgba(0, 255, 102, 0.4)';
        ctx.fillRect(towerX + 44, this.elevatorY + 2, 3, 3);
        
        // 6. Construction Crane on top
        let craneY = currentHeightY - 20;
        ctx.strokeStyle = '#ff9d00';
        ctx.lineWidth = 2;
        
        // Crane Vertical Mast
        ctx.beginPath();
        ctx.moveTo(w / 2, currentHeightY);
        ctx.lineTo(w / 2, craneY);
        ctx.stroke();
        
        // Crane Arm Rotation swing
        let armLength = 40;
        let rotationAngle = Math.sin(this.frame * 0.02) * 0.4;
        let jibEndX = w / 2 + Math.cos(rotationAngle) * armLength;
        let jibEndY = craneY + Math.sin(rotationAngle) * armLength;
        
        ctx.strokeStyle = state.tower.underConstruction ? '#ff9d00' : '#888';
        ctx.beginPath();
        ctx.moveTo(w / 2 - 15, craneY - 3);
        ctx.lineTo(jibEndX, jibEndY);
        ctx.stroke();
        
        // Crane Counterweight
        ctx.beginPath();
        ctx.moveTo(w / 2, craneY);
        ctx.lineTo(w / 2 - 15, craneY - 3);
        ctx.stroke();
        
        // Crane Cable
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(jibEndX, jibEndY);
        ctx.lineTo(jibEndX, jibEndY + 15);
        ctx.stroke();
        
        // Hook / Cargo box
        ctx.fillStyle = state.tower.underConstruction ? '#ff9d00' : '#555';
        ctx.fillRect(jibEndX - 2, jibEndY + 15, 4, 4);
    }
    
    drawFloorBlock(x, y, floor, isBuilding) {
        const ctx = this.ctx;
        const w = 40;
        const h = 30;
        
        if (isBuilding) {
            // Scaffold frame
            ctx.fillStyle = 'rgba(255, 157, 0, 0.1)';
            ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = '#ff9d00';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, w, h);
            
            // Scaffolding diagonals
            ctx.strokeStyle = 'rgba(255, 157, 0, 0.3)';
            ctx.beginPath();
            ctx.moveTo(x, y); ctx.lineTo(x + w, y + h);
            ctx.moveTo(x + w, y); ctx.lineTo(x, y + h);
            ctx.stroke();
            
            ctx.fillStyle = '#ff9d00';
            ctx.font = '7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${Math.floor(state.tower.underConstruction.progress)}%`, x + w / 2, y + h / 2 + 3);
            
            // Spark emission
            if (this.frame % 3 === 0) {
                let sx = x + Math.random() * w;
                let sy = y + Math.random() * h;
                for (let i = 0; i < 4; i++) {
                    this.sparks.push({
                        x: sx,
                        y: sy,
                        vx: (Math.random() - 0.5) * 3,
                        vy: (Math.random() - 1.2) * 2,
                        life: 12 + Math.random() * 8
                    });
                }
            }
            
            // Draw sparks
            this.sparks = this.sparks.filter(s => {
                s.x += s.vx;
                s.y += s.vy;
                s.vy += 0.08; // gravity
                s.life--;
                ctx.fillStyle = `rgba(255, 180, 0, ${s.life / 20})`;
                ctx.fillRect(s.x, s.y, 1.5, 1.5);
                return s.life > 0;
            });
            
        } else {
            // Unlocked floor
            ctx.fillStyle = '#06132b';
            ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = '#00ff66';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x, y, w, h);
            
            // Middle deck line
            ctx.strokeStyle = 'rgba(0, 255, 102, 0.3)';
            ctx.beginPath();
            ctx.moveTo(x, y + h / 2);
            ctx.lineTo(x + w, y + h / 2);
            ctx.stroke();
            
            // Glowing window animations
            ctx.fillStyle = '#00ff66';
            if (this.frame % 100 < 50) {
                ctx.fillRect(x + 5, y + 4, 4, 6);
                ctx.fillRect(x + 15, y + 4, 4, 6);
            } else {
                ctx.fillRect(x + 5, y + 4, 4, 6);
                ctx.fillRect(x + 31, y + 4, 4, 6);
            }
            if (this.frame % 80 < 40) {
                ctx.fillRect(x + 21, y + 18, 4, 6);
                ctx.fillRect(x + 31, y + 18, 4, 6);
            } else {
                ctx.fillRect(x + 5, y + 18, 4, 6);
                ctx.fillRect(x + 21, y + 18, 4, 6);
            }
            
            // Badge icon
            ctx.fillStyle = 'rgba(0, 255, 102, 0.15)';
            ctx.fillRect(x + w - 14, y + 2, 12, 10);
            ctx.fillStyle = '#00ff66';
            ctx.font = '7px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(floor.icon, x + w - 8, y + 9);
        }
    }
}

function initMegaHqVisualizer() {
    if (!megaHqVisualizer) {
        megaHqVisualizer = new MegaHqVisualizer();
    }
    
    function animLoop() {
        if (megaHqVisualizer && megaHqVisualizer.canvas && document.getElementById('tab-dispatch').classList.contains('active')) {
            megaHqVisualizer.update();
        }
        requestAnimationFrame(animLoop);
    }
    requestAnimationFrame(animLoop);
}

