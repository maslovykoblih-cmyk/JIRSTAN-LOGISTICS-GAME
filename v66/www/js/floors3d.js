// ============================================================
// PATRA VĚŽE A BUDOVY ZEVNITŘ
// Klepnutí na hotové patro ho otevře jako domeček pro panenky: vršek věže odjede nahoru a uvnitř jsou lidi při práci.
// Stejně se otevírají budovy na dvoře. Co v nich je, má houses3d.js.
// Klidná část hry: stav hry se tu jen čte, nic se nedá pokazit ani zmeškat. Scénu a kameru drží base3d.js.
// Kdo chce patro přidělat: ROOMS dole. Nábytek má v Room.*, lidi se přidávají přes r.who().
// ============================================================

const ROOM_Y = 0.42, ROOM_LOW = 0.7, ROOM_CELL = 0.4, ROOM_LIFT = 24; // výška podlahy, nízká zeď, políčko pro chůzi, o kolik odjede vršek

// --- Místnost: nábytek, místa pro lidi a cesty mezi nimi ---

class Room {
    constructor(T, half, high, color, deep = half) { // half = polovina šířky, deep = polovina hloubky
        Object.assign(this, { T, half, deep, high, color, k: new BaseKit(T), walls: [0, 1, 2, 3].map(() => new BaseKit(T)), signs: [], blocks: [], spots: [], people: [], screens: [], live: [], extra: [], o: [0, 0, 0] });
    }
    // Další kus nábytku: místo a natočení. Kdo ho používá, je na jeho straně +z.
    set(x, z, ry = 0) { this.o = [x, z, ry]; return this.k.at(x, ROOM_Y, z, ry); }
    to(x, z) { const [ox, oz, a] = this.o, c = Math.cos(a), s = Math.sin(a); return [ox + x * c + z * s, oz - x * s + z * c]; }
    block(w, d, x = 0, z = 0) { this.blocks.push([...this.to(x, z), w / 2, d / 2, this.o[2]]); }
    // Místo pro člověka. from = odkud se k němu dá přijít (první volné platí), sit = sedí se tu.
    spot(act, x, z, turn = Math.PI, o = {}) {
        const [px, pz] = this.to(x, z), s = { act, x: px, z: pz, a: this.o[2] + turn, ...o, from: (o.from || [[0, 0]]).map(([dx, dz]) => this.to(x + dx, z + dz)) };
        this.spots.push(s); return s;
    }
    isFree(x, z, body = 0.26) { // body = kolik místa kolem sebe člověk potřebuje
        if (Math.abs(x) > this.half - 0.3 || Math.abs(z) > this.deep - 0.3) return false;
        return !this.blocks.some(([bx, bz, w, d, a]) => { const c = Math.cos(a), s = Math.sin(a), dx = x - bx, dz = z - bz; return Math.abs(dx * c - dz * s) < w + body && Math.abs(dx * s + dz * c) < d + body; });
    }
    clear(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06); for (let i = 0; i <= n; i++) if (!this.isFree(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; }
    finish() {
        this.n = Math.floor(this.half * 2 / ROOM_CELL) + 1; this.m = Math.floor(this.deep * 2 / ROOM_CELL) + 1; this.grid = new Uint8Array(this.n * this.m);
        for (let i = 0; i < this.grid.length; i++) this.grid[i] = this.isFree(...this.cell(i)) ? 1 : 0;
        this.spots.forEach(s => { s.door = s.from.find(p => this.isFree(...p) && this.near(p) >= 0) || this.cell(this.near(s.from[0], 1e9)); });
    }
    cell(i) { return [(i % this.n - (this.n - 1) / 2) * ROOM_CELL, (Math.floor(i / this.n) - (this.m - 1) / 2) * ROOM_CELL]; }
    near(p, far = 0.5) { let best = -1, d = far * far; for (let i = 0; i < this.grid.length; i++) if (this.grid[i]) { const c = this.cell(i), q = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2; if (q < d) { d = q; best = i; } } return best; }
    // Nejkratší cesta mezi nábytkem, vyhlazená do rovných úseků
    path(a, b) {
        const n = this.n, from = this.near(a, 1e9), to = this.near(b, 1e9), dist = new Float32Array(this.grid.length).fill(1e9), prev = new Int32Array(this.grid.length).fill(-1), open = [from], [ex, ez] = this.cell(to), rest = i => { const c = this.cell(i); return Math.hypot(c[0] - ex, c[1] - ez) / ROOM_CELL; };
        dist[from] = 0;
        while (open.length) {
            let m = 0; for (let j = 1; j < open.length; j++) if (dist[open[j]] + rest(open[j]) < dist[open[m]] + rest(open[m])) m = j;
            const i = open.splice(m, 1)[0]; if (i === to) break;
            const x = i % n, z = Math.floor(i / n), ok = (u, v) => u >= 0 && v >= 0 && u < n && v < this.m && this.grid[v * n + u];
            for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) {
                if ((!u && !v) || !ok(x + u, z + v) || !ok(x + u, z) || !ok(x, z + v)) continue;
                const j = (z + v) * n + x + u, d = dist[i] + Math.hypot(u, v);
                if (d < dist[j] - 1e-6) { if (dist[j] === 1e9) open.push(j); dist[j] = d; prev[j] = i; }
            }
        }
        if (from !== to && prev[to] < 0) return null;
        const all = [b]; for (let i = to; i >= 0; i = prev[i]) all.unshift(this.cell(i)); all.unshift(a);
        const out = [a]; for (let i = 0; i < all.length - 1;) { let j = all.length - 1; while (j > i + 1 && !this.clear(all[i], all[j])) j--; out.push(all[j]); i = j; }
        return out;
    }
    who(name, look, home, lines, o = {}) { if (home) home.owner = true; this.people.push({ name, look, home, lines, ...o }); }

    // --- Stěny. Číslo: 0 přední, 1 pravá, 2 zadní, 3 levá. x podél stěny, y od nízké zdi, z dovnitř. ---
    // Plán má 6 znaků: w okno, s plná zeď.
    panels(i, plan, wall) {
        const k = this.walls[i], P = BASE_PAL, L = (i % 2 ? this.deep : this.half) * 2 + 0.3, H = this.high - ROOM_Y - ROOM_LOW, s = L / 6;
        [...plan].forEach((c, j) => { const x = -L / 2 + s * (j + 0.5); if (c === 's') k.box('solid', wall, s + 0.01, H, 0.16, x, 0, 0); else k.box('pane', '#ffffff', s - 0.1, H - 0.2, 0.05, x, 0, 0).box('solid', P.white, 0.12, H, 0.18, x - s / 2, 0, 0).box('solid', P.white, 0.12, H, 0.18, x + s / 2, 0, 0); });
        k.box('solid', P.white, L + 0.2, 0.2, 0.26, 0, H - 0.2, 0).box('neon', this.color, L + 0.24, 0.09, 0.3, 0, H - 0.3, 0).box('solid', P.white, 0.5, H, 0.5, -L / 2, 0, 0);
    }
    // Obrazovka s živým obsahem. Bez stěny (i = null) stojí na místě posledního nábytku.
    screen(kind, w, h, i, x, y, z) {
        const s = { kind, w, h, i, x, y, z, o: this.o }, P = BASE_PAL; this.screens.push(s);
        if (i === null) this.k.box('solid', P.black, w + 0.16, h + 0.16, 0.1, x, y - h / 2 - 0.08, z - 0.07); else this.walls[i].box('solid', P.black, w + 0.18, h + 0.18, 0.08, x, y - h / 2 - 0.09, 0.12);
    }

    // --- Nábytek ---
    chair(c = '#2f3a5c', x = 0, z = 0, turn = 0) {
        const k = this.k, s = turn ? -1 : 1; // opěradlo je za zády: +z, otočená židle −z
        k.box('solid', c, 0.54, 0.09, 0.52, x, 0.34, z).box('solid', c, 0.5, 0.58, 0.08, x, 0.46, z + s * 0.28).box('solid', '#8a93ab', 0.08, 0.3, 0.08, x, 0.06, z).box('solid', '#5b6380', 0.5, 0.06, 0.08, x, 0, z).box('solid', '#5b6380', 0.08, 0.06, 0.5, x, 0, z);
        this.block(0.56, 0.56, x, z);
    }
    desk(x, z, ry, o = {}) {
        const k = this.set(x, z, ry), w = o.w || 2, top = o.top || '#c99a62', side = o.side || '#eef1f7', scr = o.screen || '#7cc7ff';
        k.box('solid', top, w, 0.07, 0.95, 0, 0.8, 0).box('solid', side, 0.07, 0.8, 0.86, -w / 2 + 0.06, 0, 0).box('solid', side, 0.07, 0.8, 0.86, w / 2 - 0.06, 0, 0).box('solid', side, w - 0.2, 0.46, 0.05, 0, 0.3, -0.36);
        const n = o.mon === undefined ? 1 : o.mon;
        for (let i = 0; i < n; i++) { const mx = (i - (n - 1) / 2) * 0.82, t = -(i - (n - 1) / 2) * 0.28; k.box('solid', '#5b6380', 0.26, 0.03, 0.2, mx, 0.87, -0.2).box('solid', '#5b6380', 0.06, 0.2, 0.05, mx, 0.88, -0.22).box('solid', BASE_PAL.black, 0.78, 0.5, 0.05, mx, 1.02, -0.2, t).box('neon', scr, 0.7, 0.42, 0.02, mx, 1.06, -0.168, t).box('neon', '#ffffff', 0.3, 0.04, 0.01, mx - 0.12, 1.36, -0.15, t).box('neon', '#24407f', 0.42, 0.16, 0.01, mx + 0.06, 1.14, -0.15, t); }
        if (n) k.box('solid', '#d8dde8', 0.52, 0.03, 0.17, 0, 0.87, 0.16);
        k.box('solid', '#ffffff', 0.26, 0.02, 0.34, w / 2 - 0.3, 0.87, 0.1, 0.2).cyl('solid', o.mug || '#ff8f3a', 0.05, 0.045, 0.11, -w / 2 + 0.24, 0.87, 0.2, 10);
        this.block(w, 0.95); this.chair(o.chair, 0, 0.95);
        return this.spot(o.act || 'type', 0, 0.9, Math.PI, { sit: 1, from: [[0.72, 0.1], [-0.72, 0.1], [0, 0.95]] });
    }
    // Stůl se židlemi po obou dlouhých stranách. Vrací místa k sezení.
    table(x, z, ry, w, d, n, top = '#8a5a3a', c) {
        const k = this.set(x, z, ry), seats = []; k.box('solid', top, w, 0.09, d, 0, 0.78, 0).box('solid', '#2a3040', w * 0.6, 0.78, 0.16, 0, 0, 0).box('solid', '#2a3040', w * 0.7, 0.05, d * 0.6, 0, 0, 0); this.block(w, d);
        for (let i = 0; i < n; i++) { const side = i % 2 ? -1 : 1, m = Math.ceil((n - (i % 2)) / 2), cx = (Math.floor(i / 2) - (m - 1) / 2) * w / Math.max(m, 1), cz = side * (d / 2 + 0.36); this.chair(c, cx, cz, side < 0); k.box('solid', '#ffffff', 0.3, 0.015, 0.22, cx, 0.87, side * (d / 2 - 0.28)); seats.push(this.spot('meet', cx, cz - side * 0.04, side > 0 ? Math.PI : 0, { sit: 1, from: [[0, side * 0.86], [0.66, 0], [-0.66, 0]] })); }
        return seats;
    }
    sofa(x, z, ry, w = 2.2, c = '#7a5cc4') {
        const k = this.set(x, z, ry); k.box('solid', c, w, 0.34, 0.9, 0, 0.04, 0).box('solid', c, w, 0.62, 0.24, 0, 0.3, -0.42).box('solid', c, 0.24, 0.6, 0.95, -w / 2, 0.04, 0).box('solid', c, 0.24, 0.6, 0.95, w / 2, 0.04, 0);
        const n = Math.max(1, Math.round((w - 0.4) / 0.85)), out = []; for (let i = 0; i < n; i++) { const sx = (i - (n - 1) / 2) * 0.86; k.box('solid', '#ffffff', 0.78, 0.05, 0.62, sx, 0.36, 0.08).box('solid', c, 0.74, 0.03, 0.58, sx, 0.39, 0.08); out.push(this.spot('rest', sx, 0.12, 0, { sit: 1, from: [[0, 0.82]] })); }
        this.block(w + 0.24, 0.95); return out;
    }
    plant(x, z, s = 1) { const k = this.set(x, z); k.cyl('solid', '#eef1f7', 0.26 * s, 0.2 * s, 0.46 * s, 0, 0, 0, 10).ball('solid', '#3f8a57', 0.42 * s, 0, 0.92 * s, 0).ball('solid', '#57a56b', 0.32 * s, 0.2 * s, 1.24 * s, 0.1).ball('solid', '#2f7549', 0.28 * s, -0.22 * s, 1.1 * s, -0.05); this.block(0.5 * s, 0.5 * s); }
    shelf(x, z, ry, w = 2, h = 2.1, c = '#8a5a3a') {
        const k = this.set(x, z, ry), col = ['#c8452f', '#2f66b8', '#e0a21c', '#2f8f6b', '#dfe4ee', '#7a4fc0']; k.box('solid', c, w, h, 0.08, 0, 0, -0.16).box('solid', c, 0.07, h, 0.42, -w / 2, 0, 0).box('solid', c, 0.07, h, 0.42, w / 2, 0, 0);
        for (let y = 0.1, r = 0; y < h; y += 0.5, r++) { k.box('solid', c, w, 0.06, 0.42, 0, y - 0.06, 0); if (y + 0.4 < h) for (let i = 0, bx = -w / 2 + 0.14; bx < w / 2 - 0.12; i++, bx += 0.115) if ((i * 7 + r * 5) % 9 > 1) k.box('solid', col[(i * 5 + r * 3) % 6], 0.09, 0.3 + ((i + r) % 3) * 0.04, 0.26, bx, y, 0); }
        this.block(w, 0.44); return this.spot('look', 0, 0.75);
    }
    coffee(x, z, ry) {
        const k = this.set(x, z, ry); k.box('solid', '#eef1f7', 1.6, 0.88, 0.6, 0, 0, 0).box('solid', '#8a5a3a', 1.7, 0.07, 0.68, 0, 0.88, 0).box('solid', '#2a3040', 0.52, 0.6, 0.42, -0.4, 0.95, -0.04).box('neon', '#62e08a', 0.12, 0.05, 0.01, -0.4, 1.4, 0.175).box('solid', '#8a93ab', 0.3, 0.05, 0.2, -0.4, 0.97, 0.2);
        for (let i = 0; i < 4; i++) k.cyl('solid', ['#ff8f3a', '#38bdf8', '#ffd166', '#ff6bb5'][i], 0.05, 0.045, 0.11, 0.12 + i * 0.15, 0.95, 0.05 + (i % 2) * 0.1, 10);
        this.block(1.7, 0.68); this.spot('coffee', -0.35, 0.85); this.spot('coffee', 0.55, 0.85, Math.PI - 0.5);
    }
    board(x, z, ry, w = 2.4, sketch = 0) {
        const k = this.set(x, z, ry); k.box('solid', '#8a93ab', 0.07, 2, 0.07, -w / 2, 0, 0).box('solid', '#8a93ab', 0.07, 2, 0.07, w / 2, 0, 0).box('solid', '#ffffff', w, 1.15, 0.06, 0, 0.8, 0).box('solid', '#8a93ab', w, 0.05, 0.14, 0, 0.76, 0.04);
        const c = ['#c8452f', '#2f66b8', '#2f8f6b']; for (let i = 0; i < 6; i++) k.box('solid', c[(i + sketch) % 3], 0.3 + ((i * 3 + sketch) % 4) * 0.13, 0.045, 0.01, -w / 2 + 0.55 + (i % 2) * 1.05, 1.68 - Math.floor(i / 2) * 0.26, 0.035);
        this.block(w + 0.1, 0.3); return this.spot('write', 0.35, 0.72);
    }
    rack(x, z, ry, i = 0) {
        const k = this.set(x, z, ry); k.box('solid', '#1f2740', 0.86, 2.25, 0.9, 0, 0, 0).box('solid', '#2c3654', 0.74, 2.08, 0.03, 0, 0.08, 0.45);
        for (let y = 0; y < 7; y++) { k.box('solid', '#141a2c', 0.68, 0.2, 0.03, 0, 0.16 + y * 0.28, 0.465); for (let j = 0; j < 3; j++) k.box('neon', ['#62e08a', '#38bdf8', '#ffc21a'][(y * 2 + j + i) % 4 > 2 ? 2 : (y + j + i) % 2], 0.06, 0.05, 0.02, -0.24 + j * 0.12, 0.24 + y * 0.28, 0.485); }
        this.block(0.86, 0.9);
    }
    rug(x, z, w, d, c, y = 0) { this.set(x, z).box('solid', c, w, 0.025, d, 0, y, 0); }
    softbox(x, z, ry) { const k = this.set(x, z, ry); k.box('solid', '#2a3040', 0.06, 1.9, 0.06, 0, 0, 0).box('solid', '#2a3040', 0.6, 0.04, 0.06, 0, 0, 0).box('solid', '#2a3040', 0.06, 0.04, 0.6, 0, 0, 0).box('solid', '#2a3040', 0.9, 0.7, 0.2, 0, 1.75, 0.05, 0, 0.3).box('neon', '#fff6df', 0.8, 0.6, 0.03, 0, 1.79, 0.17, 0, 0.3); this.block(0.5, 0.5); }
    // Model auta v místnosti: v = jako u vozů na dvoře, whole = i s návěsem
    truck(v, x, z, ry, scale = 1, y = 0, whole = false) {
        const k = new BaseKit(this.T); BASE_BUILD.truck(k, { trailer: '', ...v }, 'cab'); if (whole) BASE_BUILD.truck(k, v, 'trailer');
        for (const g of Object.values(k.parts)) for (let i = 2; i < g.pos.length; i += 3) g.pos[i] -= v.type === 'semi' && !whole ? 4.6 : 0;
        const o = { kit: k, x, z, ry, scale, y: ROOM_Y + y }; this.extra.push(o); this.set(x, z, ry); return o;
    }
    // Samostatný kousek, který se hýbe: draw(kit) ho postaví, tick(objekt, čas, dt) s ním hýbe
    piece(draw, x, y, z, tick) { const k = new BaseKit(this.T), [wx, wz] = this.to(x, z); draw(k); this.extra.push({ kit: k, x: wx, z: wz, ry: this.o[2], scale: 1, y: ROOM_Y + y, tick }); }
}

// --- Co je na velkých obrazovkách. Všechno jsou skutečné údaje ze hry. ---

const roomOnRoad = () => (state.vehicles || []).filter(v => v.job && !v.isBroken);
const roomCars = n => n === 1 ? '1 vůz' : n > 1 && n < 5 ? `${n} vozy` : `${n} vozů`;
const roomMap = { bg: null, asked: false };
const ROOM_SCREENS = {
    // Mapa Evropy s vozy, které právě jedou. Obrysy států jsou stejné jako na mapě v dispečinku.
    map: { every: 1, size: 768, draw(c, w, h) {
        const merc = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)), y0 = merc(58.5), sc = h / (y0 - merc(38)), at = (la, ln) => [w / 2 + (ln - 14) * Math.PI / 180 * sc, (y0 - merc(la)) * sc];
        if (window.JIRSTAN_MAPA && !roomMap.bg) {
            const b = roomMap.bg = document.createElement('canvas'), { arcs, land } = window.JIRSTAN_MAPA, x = b.getContext('2d'); b.width = w; b.height = h;
            const pts = arcs.map(a => { const p = []; for (let i = 0, u = 0, v = 0; i < a.length; i += 2) p.push(at((v += a[i + 1]) / 100, (u += a[i]) / 100)); return p; });
            x.fillStyle = '#0b1536'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a3a7c'; x.strokeStyle = '#6f82d6'; x.lineWidth = 1.2;
            land.forEach(p => { x.beginPath(); p.forEach(ring => { let first = true; ring.forEach(i => (i < 0 ? pts[~i].slice().reverse() : pts[i]).forEach(q => { first ? x.moveTo(q[0], q[1]) : x.lineTo(q[0], q[1]); first = false; })); x.closePath(); }); x.fill(); x.stroke(); });
        }
        if (roomMap.bg) c.drawImage(roomMap.bg, 0, 0, w, h); else { c.fillStyle = '#0b1536'; c.fillRect(0, 0, w, h); }
        if (!window.JIRSTAN_MAPA && !roomMap.asked) { roomMap.asked = true; const s = document.createElement('script'); s.src = 'lib/mapa.js'; document.head.appendChild(s); }
        const home = findCity('Zájezd'), all = roomOnRoad();
        all.forEach(v => {
            const a = findCity(getTripStart(v)) || home, b = findCity(v.job.dest) || home, p = Math.max(0, Math.min(1, numOr(v.progress, 0) / 100)), A = at(a.lat, a.lng), B = at(b.lat, b.lng);
            c.strokeStyle = '#ffab4a99'; c.lineWidth = 3; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); c.setLineDash([]);
            c.fillStyle = '#ffffff'; c.beginPath(); c.arc(...B, 5, 0, 7); c.fill(); c.fillStyle = '#ffc21a'; c.beginPath(); c.arc(A[0] + (B[0] - A[0]) * p, A[1] + (B[1] - A[1]) * p, 10, 0, 7); c.fill();
        });
        const H = at(home.lat, home.lng); c.fillStyle = '#62e08a'; c.fillRect(H[0] - 8, H[1] - 8, 16, 16);
        roomText(c, all.length ? `Na cestě: ${roomCars(all.length)}` : 'Všechny vozy jsou doma', 22, 44, 34);
    } },
    list: { every: 1, size: 384, draw(c, w, h) { roomPaper(c, w, h, 'JÍZDY'); const all = roomOnRoad().slice(0, 4); if (!all.length) roomText(c, 'Volno', 24, 130, 30, '#c9d2ea'); all.forEach((v, i) => roomBar(c, w, 84 + i * (h - 90) / 4, v.model, numOr(v.progress, 0), '#ffc21a')); } },
    service: { every: 2, size: 512, draw(c, w, h) { roomPaper(c, w, h, 'TECHNICKÝ STAV'); (state.vehicles || []).slice().sort((a, b) => numOr(b.wear, 0) - numOr(a.wear, 0)).slice(0, 4).forEach((v, i) => { const p = 100 - numOr(v.wear, 0); roomBar(c, w, 84 + i * (h - 90) / 4, v.isBroken ? v.model + ', porucha' : v.model, p, v.isBroken ? '#ff8f4a' : p > 50 ? '#62e08a' : '#ffc21a'); }); } },
    chart: { every: 2, size: 512, draw(c, w, h) {
        roomPaper(c, w, h, 'BURZA'); const m = state.market && state.market.stock || { history: [] }, a = (m.history || []).slice(-24), lo = Math.min(...a, m.price || 1), hi = Math.max(...a, m.price || 1, lo + 1);
        c.strokeStyle = '#ffffff22'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(20, 90 + i * (h - 120) / 3); c.lineTo(w - 20, 90 + i * (h - 120) / 3); c.stroke(); }
        c.strokeStyle = '#62e08a'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); (a.length > 1 ? a : [lo, lo]).forEach((v, i, l) => c.lineTo(24 + i * (w - 48) / (l.length - 1), h - 34 - (v - lo) / (hi - lo) * (h - 130))); c.stroke();
    } },
    company: { every: 2, size: 512, draw(c, w, h) { roomPaper(c, w, h, 'NAŠE FIRMA'); [['Doručené zakázky', numOr(state.stats && state.stats.deliveries, 0)], ['Vozy', (state.vehicles || []).length], ['Řidiči', (state.drivers || []).length], ['Reputace', Math.round(numOr(state.reputation, 0))]].forEach(([n, v], i) => { const y = 92 + i * (h - 96) / 4; roomText(c, n, 24, y + 22, 26, '#c9d2ea'); c.textAlign = 'right'; roomText(c, v.toLocaleString('cs-CZ'), w - 24, y + 24, 34, '#ffc21a'); c.textAlign = 'left'; }); } },
    // Jízda v trenažéru
    road: { every: 0.07, size: 384, draw(c, w, h, t) {
        const H = h * 0.42, bend = Math.sin(t * 0.25) * w * 0.16, mid = q => w / 2 + bend * (1 - q) * (1 - q), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4f93e0'); g.addColorStop(1, '#cfe5fa'); c.fillStyle = g; c.fillRect(0, 0, w, H + 1); c.fillStyle = getSeason().id === 'winter' ? '#dfe8f2' : getSeason().look.grass; c.fillRect(0, H, w, h - H);
        for (let y = Math.floor(H); y < h; y += 3) { const q = (y - H) / (h - H), rw = w * (0.03 + q * 0.52), z = 1 / (q + 0.06) + t * 1.6; c.fillStyle = '#474d66'; c.fillRect(mid(q) - rw, y, rw * 2, 3); c.fillStyle = '#eef1f7'; c.fillRect(mid(q) - rw, y, rw * 0.06, 3); c.fillRect(mid(q) + rw * 0.94, y, rw * 0.06, 3); if (z % 1.6 < 0.8) c.fillRect(mid(q) - rw * 0.03, y, rw * 0.06, 3); }
        c.fillStyle = '#15171f'; c.fillRect(0, h * 0.9, w, h * 0.1);
    } },
    radar: { every: 0.07, size: 256, draw(c, w, h, t) {
        const x = w / 2, y = h / 2, R = Math.min(w, h) * 0.45, a = t * 0.7 % (Math.PI * 2); c.fillStyle = '#04150d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f7a4a'; c.lineWidth = 2; for (const q of [0.33, 0.66, 1]) { c.beginPath(); c.arc(x, y, R * q, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x - R, y); c.lineTo(x + R, y); c.moveTo(x, y - R); c.lineTo(x, y + R); c.stroke();
        for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(98,224,138,${0.5 * (1 - i / 26)})`; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - i * 0.03) * R, y + Math.sin(a - i * 0.03) * R); c.stroke(); }
        (state.vehicles || []).slice(0, 14).forEach((v, i) => { const b = baseHash(v.id) * 0.7 + i, q = v.job ? 0.35 + numOr(v.progress, 0) / 170 : 0.14; c.fillStyle = v.job ? '#ffc21a' : '#62e08a'; c.beginPath(); c.arc(x + Math.cos(b) * R * q, y + Math.sin(b) * R * q, 5, 0, 7); c.fill(); });
    } },
    // Reklama, která se zrovna točí
    brand: { every: 0.1, size: 512, draw(c, w, h, t) {
        const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff4fa3'); g.addColorStop(1, '#7a3fd0'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.textAlign = 'center'; roomText(c, 'JIRSTAN LOGISTICS', w / 2, h * 0.36, 44); roomText(c, `Reputace ${Math.round(numOr(state.reputation, 0)).toLocaleString('cs-CZ')}`, w / 2, h * 0.56, 26, '#ffe3f2'); c.textAlign = 'left';
        const x = (t * 34) % (w + 220) - 200, y = h * 0.72; c.fillStyle = '#2a1650'; c.fillRect(0, y + 44, w, 4); c.fillStyle = '#ffffff'; c.fillRect(x, y, 120, 40); c.fillStyle = '#ffc21a'; c.fillRect(x, y + 24, 120, 7); c.fillRect(x + 126, y + 6, 36, 34); c.fillStyle = '#15171f'; for (const u of [20, 40, 108, 146]) { c.beginPath(); c.arc(x + u, y + 42, 8, 0, 7); c.fill(); }
    } },
    research: { every: 1, size: 512, draw(c, w, h) { const r = state.researching; roomPaper(c, w, h, 'VÝZKUM'); if (r) roomBar(c, w, 110, r.n, numOr(r.progress, 0) / Math.max(1, r.duration) * 100, '#6ee7c8'); else roomText(c, 'Čekáme na zadání', 24, 136, 30, '#c9d2ea'); roomText(c, `Hotovo: ${(state.tech || []).length} z ${TECH_DB.length}`, 24, h - 30, 28, '#c9d2ea'); } },
    gatecam: { every: 0.4, size: 480, live: true }
};
function roomText(c, text, x, y, s, col = '#ffffff') { c.fillStyle = col; c.font = `700 ${s}px Inter, Arial, sans-serif`; c.textBaseline = 'alphabetic'; c.fillText(text, x, y); }
function roomPaper(c, w, h, title) { c.fillStyle = '#101a3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc21a'; c.fillRect(24, 54, 60, 5); roomText(c, title, 24, 42, 30); }
function roomBar(c, w, y, name, p, col) { p = Math.max(0, Math.min(100, p)); let t = String(name); c.font = '700 24px Inter, Arial, sans-serif'; while (t.length > 4 && c.measureText(t).width > w - 48) t = t.slice(0, -2) + '…'; roomText(c, t, 24, y + 20, 24, '#e8ecf8'); c.fillStyle = '#ffffff22'; c.fillRect(24, y + 30, w - 48, 12); c.fillStyle = col; c.fillRect(24, y + 30, (w - 48) * p / 100, 12); }

// --- Lidi ---

const ROOM_SKIN = ['#e8b58c', '#f1c9a5', '#c98d62', '#8d5a3b'], ROOM_HAIR = ['#3a2a20', '#7a4a26', '#1b1b22', '#c79a55', '#a8442f', '#b9bcc6'];
// Vzhled: h střih, c barva vlasů, s pleť, t vršek, p kalhoty. K tomu navíc tie kravata, coat plášť, vest vesta, cap čepice, helmet přilba, glasses brýle.
const roomLook = (h, c, s, t, p = '#2a3350', o = {}) => ({ h, hair: ROOM_HAIR[c], skin: ROOM_SKIN[s], top: t, pants: p, ...o });
const roomDriver = i => { const d = (state.drivers || [])[i]; return d ? { n: d.name, lines: [`Jsem ve škole. Zatím mám úroveň ${numOr(d.level, 1)}.`, 'Učím se couvat s návěsem.', 'Dneska je to dobrá hodina.'] } : null; };
const roomWeather = () => ({ rain: 'Venku prší, řidiči jedou opatrně.', storm: 'Venku je bouřka. Řidiči zpomalili.', snow: 'Venku sněží. Jede se pomalu.', fog: 'Venku je mlha. Jede se pomalu.' }[state.weather] || 'Venku je hezky a silnice jsou suché.');

// Co je na kterém patře. L = úroveň patra 1 až 5: s vyšší úrovní přibývá vybavení a lidí.
const ROOMS = {
    0: { floor: '#8f96a8', wall: '#dfe4ee', plan: ['wwwwww', 'wwwwww', 'ssssss', 'swwwws'], note: () => { const n = (state.vehicles || []).filter(v => v.isBroken).length; return n ? `Na opravu čeká ${roomCars(n)}.` : 'Všechny vozy jsou v pořádku.'; }, build(r, L) {
        for (const x of [-6, -0.7, 5.2]) r.rug(x, 0.6, 0.14, 8.4, '#ffc21a');
        const lift = r.truck({ type: 'van', model: 'Servis 1' }, -3.4, 0.4, 0, 1, 0.1); lift.moves = true; r.block(2.6, 5.8);
        r.piece(k => { for (const s of [-1, 1]) k.box('solid', '#e07a1f', 0.36, 3.4, 0.5, s * 1.65, 0, 0).box('solid', '#8a5a14', 0.6, 0.12, 1, s * 1.65, 0, 0); }, 0, 0, 0);
        r.piece(k => { for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) k.box('solid', '#ffb347', 0.8, 0.12, 0.16, s * 1.2, 0, z); }, 0, 0.32, 0, (o, t) => { const y = r.liftAt(t); o.position.y = ROOM_Y + 0.32 + y; if (lift.obj) lift.obj.position.y = ROOM_Y + 0.1 + y; });
        r.liftAt = t => { const p = t % 46; return 1.75 * (p < 5 ? p / 5 : p < 25 ? 1 : p < 30 ? (30 - p) / 5 : 0); }; // nahoru, chvíli stojí, zase dolů
        r.truck({ type: 'semi', model: 'Depo tahač' }, 2.3, 0.2, 0); r.block(2.9, 6);
        const k = r.set(-2, -6.05); k.box('solid', '#2a3040', 5, 0.82, 0.9, 0, 0, 0).box('solid', '#c99a62', 5.1, 0.08, 1, 0, 0.82, 0).box('solid', '#3a4468', 5, 1.5, 0.06, 0, 1.2, -0.42); r.block(5.1, 1);
        for (let i = 0; i < 9; i++) k.box('solid', ['#c8452f', '#d8dde8', '#ffc21a'][i % 3], 0.09, 0.5 + (i % 3) * 0.14, 0.05, -2.1 + i * 0.5, 1.7, -0.36); k.box('solid', '#c8452f', 0.7, 0.36, 0.4, -1.6, 0.9, 0).tube('solid', '#8a93ab', 0.16, 0.5, 1.5, 1.1, 0, 'x', 10).box('solid', '#2f66b8', 0.3, 0.3, 0.3, 1.5, 0.9, 0);
        const bench = r.spot('wrench', -1, 0.95), bench2 = r.spot('wrench', 1.4, 0.95);
        const c = r.set(3.6, -6.1); c.box('solid', '#c8452f', 1.5, 1.5, 0.8, 0, 0, 0); for (let i = 0; i < 5; i++) c.box('solid', '#8f2c1c', 1.3, 0.05, 0.02, 0, 0.2 + i * 0.27, 0.41).box('solid', '#d8dde8', 0.4, 0.04, 0.04, 0, 0.3 + i * 0.27, 0.42); r.block(1.5, 0.8); r.spot('look', 0, 0.85);
        for (let i = 0; i < 2 + L; i++) { const t = r.set(5.9, -4.6 + Math.floor(i / 2) * 1.3); for (let j = 0; j < 4; j++) t.cyl('solid', j % 2 ? '#22252f' : '#2c303c', 0.48, 0.48, 0.26, 0, j * 0.28 + (i % 2) * 1.14, 0, 16); if (!(i % 2)) r.block(1, 1); }
        const b = r.set(-6, 4.6); for (let i = 0; i < 3; i++) b.cyl('solid', ['#2f66b8', '#e0a21c', '#2f8f6b'][i], 0.34, 0.34, 0.95, 0, 0, i * 0.75 - 0.75, 14); r.block(0.8, 2.3);
        r.screen('service', 3.4, 2, 3, -1.2, 1.5, 0.17); r.coffee(5.9, 3.6, -Math.PI / 2);
        const over = o => roomLook(o.h, o.c, o.s, '#e07a1f', '#2f4a8a', { vest: '#ffd166', ...o });
        r.set(-3.4, 0.4); const under = r.spot('fix', 0, 3.7); r.spot('look', 2.05, 0.6, -Math.PI / 2);
        r.set(2.3, 0.2); const nose = r.spot('wrench', 0, 3.8, Math.PI), door = r.spot('look', 2, 1.4, -Math.PI / 2); r.spot('look', -2.05, 1, Math.PI / 2);
        r.who('Standa · vedoucí dílny', over({ h: 'short', c: 5, s: 0, cap: '#2f4a8a' }), under, ['Dobrý den, vítej v depu!', 'Dodávka je na zvedáku. Kontroluju brzdy.', () => { const v = (state.vehicles || []).find(x => x.isBroken); return v ? `${v.model} má poruchu. Spravíme to.` : 'Nikdo nemá poruchu. To mám radost.'; }]);
        r.who('Marek · mechanik', over({ h: 'short', c: 0, s: 1 }), nose, ['Dolévám olej do tahače.', 'Motor běží jako hodinky.', () => `V nádrži je ${Math.round(numOr(state.fuelTank, 0)).toLocaleString('cs-CZ')} litrů nafty.`]);
        if (L > 1) r.who('Jitka · mechanička', over({ h: 'bun', c: 1, s: 0 }), bench, ['Čistím nářadí. Všechno má svoje místo.', 'Tenhle klíč je na velká kola.']);
        if (L > 2) r.who('Honza · pneumatiky', over({ h: 'curly', c: 3, s: 1 }), null, [`Kamion s návěsem má dvanáct kol.`, 'Nesu nové pneumatiky.']);
        if (L > 3) r.who('Pavel · elektrikář', over({ h: 'bald', c: 0, s: 2, helmet: '#ffd166' }), bench2, ['Opravuju světla. Už zase svítí.', 'Baterie je nabitá.']);
        if (L > 4) r.who('Eva · kontrola', roomLook('long', 4, 1, '#eef1f7', '#2a3350', { glasses: 1, vest: '#ffd166' }), door, ['Zapisuju, co je hotové.', 'Auto je zkontrolované a může jet.']);
    } },
    1: { floor: '#b98a5e', wall: '#f1e6d2', plan: ['wwwwww', 'wwwwww', 'wssssw', 'sssssw'], note: () => `Na účtu je ${kc(state.money)}.`, build(r, L) {
        r.rug(0, -4.2, 5, 3.6, '#8f2f3f'); r.rug(0, -4.2, 4.5, 3.1, '#b5485a', 0.01);
        const boss = r.desk(0, -4.2, Math.PI, { w: 2.8, top: '#6b3f22', side: '#7a4a2a', chair: '#15171f', acts: 1 }), v = r.desk(-4.7, -0.2, -Math.PI / 2, { mon: 2, chair: '#24407f' }), s = r.desk(4.6, -1, Math.PI, { mon: 1, top: '#e9d2b0', chair: '#c0456f', mug: '#ff6bb5' });
        r.set(4.6, -1, Math.PI).box('solid', '#6b3f22', 0.42, 0.05, 0.26, 0.62, 0.87, -0.1).box('solid', '#ff6bb5', 0.36, 0.02, 0.2, 0.62, 0.92, -0.1); // čokoláda
        r.shelf(-5.1, -6.25, 0, 2.2, 2.2, '#6b3f22'); r.board(5.2, -5.6, -0.25, 2.2, 1);
        r.screen('chart', 3, 1.7, 3, 3.5, 1.35, 0.17); r.signs.push([2, 'JIRSTAN LOGISTICS', 5.4, 0.78, 0, 1.75]);
        if (L > 1) r.screen('company', 3, 1.7, 3, -0.4, 1.35, 0.17);
        const seats = r.table(-2.3, 3.6, 0, 3.4, 1.25, L > 2 ? 6 : 4, '#8a5a3a', '#24407f');
        r.coffee(6, 3.4, -Math.PI / 2); r.plant(6.1, 1.4, 1.2); r.plant(-6, -4.6); if (L > 1) r.plant(-6, 5.9, 1.2);
        if (L > 1) { r.set(2.6, -5.7); r.k.cyl('solid', '#6b3f22', 0.1, 0.34, 0.7, 0, 0, 0, 12); r.block(0.7, 0.7); r.piece(k => k.ball('solid', '#2f7fc4', 0.4, 0, 0, 0).box('solid', '#57a56b', 0.36, 0.3, 0.12, 0.05, 0, 0.32).box('solid', '#57a56b', 0.12, 0.4, 0.3, -0.33, -0.2, 0), 0, 1.1, 0, (o, t, dt) => { o.rotation.y += dt * 0.35; }); }
        if (L > 2) r.aquarium(2.6, 1.2, 0);
        if (L > 3) { const k = r.set(-2.7, -6.25); k.box('solid', '#6b3f22', 1.5, 1, 0.5, 0, 0, 0); for (let i = 0; i < 3; i++) k.cyl('solid', BASE_PAL.gold, 0.13, 0.05, 0.22, -0.45 + i * 0.45, 1.16, 0, 10).box('solid', '#2a3040', 0.18, 0.14, 0.18, -0.45 + i * 0.45, 1, 0); r.block(1.5, 0.5); r.spot('look', 0, 0.8); }
        if (L > 2) r.sofa(3, 5.7, Math.PI, 2.6, '#24407f');
        r.who('Jirstan · majitel firmy', roomLook('short', 0, 0, '#1c2f63', '#1c2f63', { tie: '#ffc21a', shirt: '#ffffff' }), boss, ['Dobrý den, vítej u mě v kanceláři!', () => `Máme ${roomCars((state.vehicles || []).length)}. To je paráda.`, () => `Je den ${state.day}. Co dneska podnikneme?`]);
        r.who('Vojtěch Lipan · provoz', roomLook('short', 1, 1, '#38bdf8', '#2a3350', { glasses: 1 }), v, [() => { const n = roomOnRoad().length; return n ? `Na cestě: ${roomCars(n)}. Hlídám, ať dojedou včas.` : 'Všichni jsou doma. Hledám jim zakázky.'; }, 'Kafe mi dodá energii!', roomWeather]);
        r.who('Simona Vránová · finance', roomLook('long', 3, 1, '#c0456f', '#3a2a50'), s, [() => `Počítám faktury. Doručených zakázek máme ${numOr(state.stats && state.stats.deliveries, 0).toLocaleString('cs-CZ')}.`, 'Všechno sedí do poslední koruny.', 'Čokoláda pomáhá při počítání.']);
        if (L > 1) r.who('Klára · asistentka', roomLook('bun', 4, 0, '#62b08a', '#2a3350'), null, ['Nesu poštu.', 'Schůzka je dneska odpoledne.']);
        if (L > 2) r.who('Tomáš · obchod', roomLook('short', 2, 2, '#eef1f7', '#2a3040', { tie: '#c8452f' }), seats[0], ['Domlouvám novou zakázku.', 'Zákazník je spokojený.']);
        if (L > 3) r.who('Lenka · smlouvy', roomLook('long', 2, 0, '#ff8f3a', '#3a3040', { glasses: 1 }), seats[1], ['Čtu smlouvu. Je dlouhá, ale dobrá.']);
        if (L > 4) r.who('Petr · návštěva', roomLook('bald', 0, 0, '#7a5cc4', '#2a3040'), seats[2], ['Přijel jsem se podívat, jak to tu funguje.']);
    } },
    2: { floor: '#46527e', wall: '#cfe3f5', plan: ['wwwwww', 'wwwwww', 'ssssss', 'ssssss'], note: roomWeather, build(r, L) {
        r.rug(0.6, 2.7, 9.4, 6.6, '#56659c'); r.rug(-1.7, -4.6, 6.4, 1.8, '#56659c');
        r.screen('map', 6.6, 2.1, 2, -1.7, 1.2, 0.17); r.screen('list', 3, 2.1, 2, 3.5, 1.2, 0.17);
        for (let i = 0; i < 2 + L; i++) r.rack(-6.05, -5.2 + i * 1.0, Math.PI / 2, i);
        const at = [[-2.4, 0.6, 0], [0.8, 4.9, Math.PI], [2.8, 0.6, 0], [-2.4, 4.9, Math.PI], [0.2, 0.6, 0], [3.9, 4.9, Math.PI]].slice(0, 1 + L), seats = at.map(([x, z, a], i) => r.desk(x, z, a, { mon: 2, top: '#dfe5f2', screen: ['#7cc7ff', '#8be3c0'][i % 2], chair: '#38bdf8' }));
        r.coffee(6, -2.4, -Math.PI / 2); r.plant(6, -5.9, 1.2); r.plant(6, 6, 1.1);
        if (L > 2) { r.set(5.6, 1.6); r.k.cyl('solid', '#eef1f7', 0.5, 0.6, 0.5, 0, 0, 0, 16); r.block(1.2, 1.2); r.piece(k => k.box('solid', BASE_PAL.gold, 0.4, 0.5, 0.4, 0, -0.25, 0).box('solid', '#2f66b8', 1.1, 0.4, 0.04, 0.8, -0.2, 0).box('solid', '#2f66b8', 1.1, 0.4, 0.04, -0.8, -0.2, 0).add('solid', '#eef1f7', new r.T.ConeGeometry(0.3, 0.2, 14, 1), 0, 0.35, 0, Math.PI), 0, 1.5, 0, (o, t, dt) => { o.rotation.y += dt * 0.5; o.position.y = ROOM_Y + 1.5 + Math.sin(t * 0.8) * 0.08; }); }
        r.set(-1.7, -5.1); const chief = r.spot('point', 2.2, 0, 0.35); r.spot('look', -1.2, 0.5); r.spot('look', 0.6, 0.5); r.set(-4.4, -2.4, Math.PI / 2); r.spot('look', -0.4, 0);
        const drive = i => () => { const v = roomOnRoad()[i]; return v ? `${v.model} jede do cíle ${v.job.dest}. Zbývá ${Math.ceil(100 - numOr(v.progress, 0))} %.` : 'Teď mám volno. Čekám na další zakázku.'; }, n = [['Tereza', 'long', 1, 0, '#38bdf8'], ['Ondra', 'short', 3, 1, '#62b08a'], ['Bára', 'bun', 4, 0, '#ffb347'], ['Karim', 'curly', 2, 2, '#eef1f7'], ['Lucie', 'long', 3, 1, '#ff8fb8'], ['Jakub', 'short', 0, 0, '#7a5cc4']];
        r.who('Alena · hlavní dispečerka', roomLook('bun', 5, 0, '#1c2f63', '#2a3350', { glasses: 1 }), chief, ['Dobrý den, tady je dispečink!', () => { const k = roomOnRoad().length; return k ? `Na mapě vidíš ${roomCars(k)}. Žlutá tečka je auto.` : 'Na mapě teď nikdo není. Všichni jsou doma.'; }, roomWeather]);
        seats.forEach((s, i) => r.who(`${n[i][0]} · dispečink`, roomLook(n[i][1], n[i][2], n[i][3], n[i][4], '#2a3350', { headset: 1 }), s, [drive(i), 'Volám řidiči, jestli je všechno v pořádku.', 'Hledám nejkratší cestu.']));
    } },
    3: { floor: '#c79b64', wall: '#ffe9c9', plan: ['wwwwww', 'wwwwww', 'sssssw', 'swwwws'], note: () => `Učí se tu řidiči. Firma jich má ${(state.drivers || []).length}.`, build(r, L) {
        const seats = [[-4.8, -1.5], [-2.2, -1.5], [-4.8, 0.9], [-2.2, 0.9]].slice(0, Math.min(4, L)).map(([x, z]) => r.desk(x, z, 0, { w: 1.7, mon: 0, top: '#ffd9a0', chair: '#ff8f4a', act: 'read' }));
        r.board(-3.4, -5.7, 0, 3.4, 2); r.signs.push([2, 'AKADEMIE ŘIDIČŮ', 4, 0.62, 3.1, 1.9]); const teach = (r.set(-3.4, -5.7), r.spot('point', 2.4, 0.6, 0.2));
        // trenažér: kabina s volantem a velkou obrazovkou
        const k = r.set(4, -2.2); k.box('solid', '#2a3040', 3.6, 0.16, 3.6, 0, 0, 0).box('solid', '#ff8f4a', 3.6, 0.1, 0.2, 0, 0.1, 1.75).box('solid', '#1d2130', 2, 0.72, 0.5, 0, 0.16, -0.7).box('solid', '#2c3247', 2, 0.08, 0.7, 0, 0.86, -0.62).box('solid', '#c8452f', 0.16, 0.6, 2.2, -1, 0.16, 0).box('solid', '#c8452f', 0.16, 0.6, 2.2, 1, 0.16, 0).box('solid', '#15171f', 0.7, 0.3, 0.7, 0, 0.16, 0.5).box('solid', '#15171f', 0.64, 0.8, 0.14, 0, 0.44, 0.86);
        r.screen('road', 3.2, 1.7, null, 0, 1.75, -1.35); r.block(3.6, 3.6); r.piece(q => q.add('solid', '#10121b', new r.T.TorusGeometry(0.24, 0.035, 8, 20), 0, 0, 0, -0.5).box('solid', '#3a415a', 0.44, 0.04, 0.03, 0, -0.02, 0, 0, -0.5), 0, 1.06, -0.2, (o, t) => { o.children[0].rotation.z = Math.sin(t * 0.8) * 0.35; });
        const sim = r.spot('drive', 0, 0.42, Math.PI, { sit: 1, high: 0.14, from: [[0, 2.3], [2.2, 0.4]] }); r.spot('look', 1.3, 2.4, Math.PI + 0.4);
        // cvičná dráha, po které jezdí malý kamion
        r.rug(-0.8, 4.4, 6.6, 3, '#4f8f63'); r.set(-0.8, 4.4); const road = (w, d, c, y) => { for (const s of [-1, 1]) r.k.box('solid', c, w, 0.02, 0.5, 0, y, s * d / 2).box('solid', c, 0.5, 0.02, d, s * w / 2, y, 0); }; road(5.2, 1.8, '#474d66', 0.03);
        for (const [x, z, c] of [[-1.4, 0, '#ff8f3a'], [0, 0.2, '#ff8f3a'], [1.4, -0.1, '#ff8f3a']]) r.k.add('solid', c, new r.T.ConeGeometry(0.14, 0.4, 10), x, 0.24, z).box('solid', '#ffffff', 0.3, 0.03, 0.3, x, 0.03, z); r.k.cyl('solid', '#3f8a57', 0.05, 0.05, 0.3, 2, 0, 0.2, 5).ball('solid', '#3f8a57', 0.25, 2, 0.5, 0.2);
        r.block(6.6, 3); const toy = r.truck({ type: 'semi', model: 'Cvičný kamion', trailer: 'PLACHTA' }, -0.8, 4.4, 0, 0.1, 0.05, true);
        toy.tick = (o, t) => { const W = 2.6, D = 0.9, per = 4 * (W + D), s = t * 0.55 % per, c = (u, v, a) => { o.position.x = -0.8 + u; o.position.z = 4.4 + v; const d = baseWrap(a - o.rotation.y); o.rotation.y += d * (t ? 0.09 : 1); }; if (s < 2 * W) c(-W + s, D, Math.PI / 2); else if (s < 2 * W + 2 * D) c(W, D - (s - 2 * W), Math.PI); else if (s < 4 * W + 2 * D) c(W - (s - 2 * W - 2 * D), -D, -Math.PI / 2); else c(-W, -D + (s - 4 * W - 2 * D), 0); };
        r.set(-0.8, 4.4); const rc = r.spot('hold', 3.7, 0.4, -Math.PI / 2); r.spot('look', 0.8, -1.9, 0); r.spot('look', 3.7, -0.8, -Math.PI / 2);
        r.coffee(6, 3.9, -Math.PI / 2); r.plant(6, -5.9, 1.2); r.shelf(-6.2, 4, Math.PI / 2, 2); if (L > 2) r.sofa(-0.2, -5.9, 0, 1.4, '#ff8f4a');
        r.who('Dana · instruktorka', roomLook('long', 1, 0, '#ff8f4a', '#2a3350'), teach, ['Dobrý den, vítej v akademii!', 'Dneska se učíme bezpečně brzdit.', 'Nejdřív se rozhlédnout, potom couvat.']);
        const names = [0, 1, 2, 3, 4, 5].map(roomDriver).filter(Boolean), col = [['short', 0, 1, '#2f66b8'], ['curly', 3, 0, '#62b08a'], ['short', 5, 0, '#c8452f'], ['short', 2, 2, '#ffd166'], ['bald', 0, 1, '#7a5cc4'], ['short', 1, 0, '#eef1f7']], put = (i, seat, extra) => { const d = names[i]; if (d) r.who(`${d.n} · řidičský kurz`, roomLook(...col[i], '#2a3350', { vest: '#ffd166' }), seat, extra || d.lines); };
        put(0, sim, ['Jedu v trenažéru. Je to jako doopravdy!', 'Držím volant oběma rukama.', 'Za chvíli budu v cíli.']); seats.slice(0, 4).forEach((s, i) => put(i + 1, s)); if (L > 1) r.who('Vašek · pomocník', roomLook('curly', 4, 1, '#38bdf8', '#3a3040', { cap: '#c8452f' }), rc, ['Řídím malý kamion na dálkové ovládání.', 'Pozor na kužely!']);
    } },
    4: { floor: '#d3bfd2', wall: '#ffd9ee', clock: [3, -5.5], plan: ['wwwwww', 'wwwwww', 'ssssss', 'ssswws'], note: () => `Reputace firmy je ${Math.round(numOr(state.reputation, 0)).toLocaleString('cs-CZ')}.`, build(r, L) {
        // natáčení: růžové pozadí, točna s kamionem, kamera a světla
        const k = r.set(-3, -3.6); k.box('solid', '#ff7fbd', 6.4, 2.6, 0.1, 0, 0, -2.6).box('solid', '#ff9ccc', 6.4, 0.04, 4.6, 0, 0, -0.3).cyl('solid', '#ffffff', 2.15, 2.25, 0.16, 0, 0, -0.3, 36).cyl('neon', '#ff4fa3', 2.27, 2.27, 0.05, 0, 0.02, -0.3, 36); r.block(4.6, 4.6, 0, -0.3);
        const show = r.truck({ type: 'semi', model: 'Reklama 5', trailer: 'PLACHTA' }, -3, -3.9, 0.9, 0.25, 0.16, true); show.tick = (o, t, dt) => { o.rotation.y += dt * 0.22; };
        r.softbox(-6, 0, 2.6); r.softbox(0.3, -0.6, -2.7);
        const c = r.set(-2.6, 0.9); for (const a of [0, 2.1, 4.2]) c.box('solid', '#2a3040', 0.05, 1.3, 0.05, Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22, a, -0.22); c.box('solid', '#15171f', 0.4, 0.38, 0.7, 0, 1.3, 0).tube('solid', '#2a3040', 0.13, 0.3, 0, 1.49, -0.48, 'z', 12).box('neon', '#ff4355', 0.07, 0.07, 0.02, 0.12, 1.58, 0.36); r.block(0.7, 0.9); const cam = r.spot('film', 0, 0.75);
        r.set(-3, -3.6); const star = r.spot('talk', 3.2, 0.6, -0.2);
        const seats = [[4.4, -4.6, Math.PI], [4.8, -1.2, Math.PI], [4.8, 2.2, Math.PI], [1.4, 3, Math.PI]].slice(0, Math.max(1, L - 1)).map(([x, z, a], i) => r.desk(x, z, a, { mon: i % 2 ? 1 : 2, screen: ['#ff8fcf', '#ffd166', '#8be3c0', '#b48cff'][i], chair: '#ff4fa3', top: '#ffffff' }));
        r.screen('brand', 4, 2, 2, 4.2, 1.25, 0.17); const p = r.walls[3]; [['#ffc21a', -3.6], ['#38bdf8', -1.9], ['#62e08a', -0.2]].forEach(([q, x]) => p.box('solid', '#ffffff', 1.3, 1.7, 0.05, x, 0.4, 0.12).box('solid', q, 1.14, 1.54, 0.05, x, 0.48, 0.14).box('solid', '#1c2f63', 0.7, 0.3, 0.05, x - 0.1, 0.9, 0.16).box('solid', '#1c2f63', 0.2, 0.24, 0.05, x + 0.36, 0.9, 0.16));
        const sofa = r.sofa(-4.4, 5.6, Math.PI, 2.6, '#ff4fa3'); r.set(-4.4, 4.1).cyl('solid', '#ffffff', 0.45, 0.45, 0.06, 0, 0.42, 0, 18).cyl('solid', '#8a93ab', 0.06, 0.06, 0.42, 0, 0, 0, 8); r.block(0.8, 0.8); r.coffee(6, 5, -Math.PI / 2); r.plant(-6.1, 3, 1.2); r.plant(6.1, -6, 1); r.board(-0.9, 5.9, Math.PI, 2, 1);
        r.who('Nikola · reklama', roomLook('long', 4, 1, '#ffffff', '#ff4fa3'), star, ['Dobrý den, zrovna točíme reklamu!', 'Naše kamiony dojedou všude.', () => `Reputace je ${Math.round(numOr(state.reputation, 0)).toLocaleString('cs-CZ')}. Lidi nás znají.`]);
        r.who('Filip · kamera', roomLook('curly', 0, 0, '#2a3040', '#3a4468', { cap: '#15171f' }), cam, ['Kamera běží. Kamion se krásně otáčí.', 'Ještě jednou zblízka.']);
        const n = [['Adéla', 'bun', 3, 0, '#ffb347'], ['Michal', 'short', 1, 1, '#38bdf8'], ['Sofie', 'long', 2, 2, '#62b08a'], ['Vít', 'bald', 0, 0, '#7a5cc4']]; seats.forEach((s, i) => r.who(`${n[i][0]} · návrhy`, roomLook(n[i][1], n[i][2], n[i][3], n[i][4], '#2a3350', { glasses: i === 1 }), s, ['Kreslím nové polepy na návěsy.', 'Vybírám barvu. Možná modrou?', 'Píšu novinky na internet.']));
        if (L > 2) r.who('Iva · návštěva', roomLook('long', 5, 1, '#6ee7c8', '#3a3040'), sofa[0], ['Přišla jsem se podívat na natáčení.']);
    } },
    5: { floor: '#3d5a55', wall: '#cfe8dc', clock: [3, 5.6], plan: ['wwwwww', 'wwwwww', 'ssssss', 'sswwss'], note: () => isTowerFloorUsedToday(5) ? 'Dneska hlídkuje satelit.' : 'Všechno je v klidu.', build(r, L) {
        r.rug(0, -2.4, 9.4, 3.6, '#4c7068'); r.rug(-2.6, 2.6, 4.6, 4.6, '#4c7068');
        r.screen('gatecam', 4.4, 2.1, 2, 0, 1.25, 0.17); r.screen('radar', 2.2, 2.1, 2, -4.4, 1.25, 0.17); r.screen('list', 2.9, 2.1, 2, 4.4, 1.25, 0.17);
        const seats = [[0, -2.6, 0], [-3, -2.2, 0.25], [3, -2.2, -0.25]].slice(0, Math.min(3, 1 + Math.floor(L / 2))).map(([x, z, a]) => r.desk(x, z, a, { w: 2.3, mon: 2, top: '#2a3040', side: '#3a4468', screen: '#8be3a8', chair: '#2f8f5b' }));
        // stůl s radarem
        const k = r.set(-2.6, 2.6); k.cyl('solid', '#2a3040', 1, 0.8, 0.8, 0, 0, 0, 24).cyl('solid', '#eef1f7', 1.12, 1.12, 0.08, 0, 0.8, 0, 28).cyl('neon', '#0d3a24', 0.98, 0.98, 0.02, 0, 0.88, 0, 28); for (const q of [0.35, 0.68, 0.96]) k.add('neon', '#2fae6b', new r.T.RingGeometry(q - 0.02, q, 32), 0, 0.905, 0, -Math.PI / 2); for (let i = 0; i < 6; i++) k.cyl('neon', i % 3 ? '#62e08a' : '#ffc21a', 0.04, 0.04, 0.02, Math.cos(i * 2.2) * (0.3 + i * 0.1), 0.905, Math.sin(i * 2.2) * (0.3 + i * 0.1), 8); r.block(2, 2);
        r.piece(q => q.box('neon', '#a8ffc9', 0.94, 0.015, 0.04, 0.47, 0, 0), 0, 0.92, 0, (o, t, dt) => { o.rotation.y -= dt * 0.7; }); const table = r.spot('look', 0, 1.5); r.spot('look', 1.55, 0, -Math.PI / 2); r.spot('look', -1.55, 0, Math.PI / 2);
        const l = r.set(6.1, 1, -Math.PI / 2); for (let i = 0; i < 4; i++) l.box('solid', i % 2 ? '#2f8f5b' : '#37a068', 0.7, 2, 0.6, -1.05 + i * 0.7, 0, 0).box('solid', '#d8dde8', 0.05, 0.2, 0.03, -0.82 + i * 0.7, 1, 0.31); r.block(2.8, 0.6); r.spot('look', 0, 0.9);
        r.coffee(6, 4.6, -Math.PI / 2); r.plant(-6.1, 6, 1.1); r.plant(6, -5.9);
        r.dog(1.6, 4.9, -0.5);
        r.set(-6.1, 0.6, Math.PI / 2); r.spot('look', 0, 0.3); r.set(0, 5.9); r.spot('look', -0.8, 0, 0);
        const guard = (h, c, s) => roomLook(h, c, s, '#24407f', '#20263d', { cap: '#1c2f63', badge: 1 }), gateLine = () => `Na kameře je brána. ${getGate().open ? 'Je otevřená.' : 'Je zavřená.'}`;
        r.who('Radka · velín', guard('long', 1, 0), seats[0], ['Dobrý den, tady je bezpečnost!', gateLine, () => `Na vrátnici je ${getGate().guard}. Mává do kamery.`]);
        r.who('Igor · hlídka', guard('short', 5, 1), null, ['Obcházím patro. Všechno je v pořádku.', 'Dveře jsou zavřené, okna taky.']);
        if (L > 1) r.who('Zdeněk · radar', guard('bald', 0, 0), table, ['Zelené tečky jsou doma, žluté jsou na cestě.', () => { const n = roomOnRoad().length; return n ? `Na radaru vidím ${roomCars(n)} na cestě.` : 'Všichni jsou doma.'; }]);
        seats.slice(1).forEach((s, i) => r.who(['Marta · kamery', 'Aleš · satelit'][i], guard(['bun', 'short'][i], 3 - i, i), s, [gateLine, 'Satelit letí přímo nad námi.', roomWeather]));
        if (L > 4) r.who('Hana · hlídka', guard('bun', 2, 2), null, ['Jdu se podívat za psem.', 'Na dvoře svítí všechny lampy.']);
    } },
    6: { floor: '#5e3f2e', wall: '#f0dcc0', plan: ['wwwwww', 'wwwwww', 'wssssw', 'wwssww'], terrace: true, note: () => `Tým je spokojený na ${Math.round(numOr(state.tower && state.tower.happiness, 80))} %.`, build(r, L) {
        r.rug(-3.1, -2.2, 5.6, 6.6, '#8f6a2a'); const seats = r.table(-3.1, -2, Math.PI / 2, 4.6, 1.5, Math.min(8, 3 + L), '#3a2418', '#c9a24a');
        r.screen('company', 3.4, 1.9, 2, -3, 1.2, 0.17); r.set(-3.1, -5.5); const talk = r.spot('point', 1.9, 0, 0.3);
        // bar
        const k = r.set(5.4, -3, -Math.PI / 2); k.box('solid', '#6b3f22', 4.2, 1, 0.6, 0, 0, 0.55).box('solid', '#e9d2b0', 4.4, 0.08, 0.8, 0, 1, 0.55).box('neon', BASE_PAL.gold, 4.2, 0.05, 0.02, 0, 0.12, 0.86).box('solid', '#4a2c1a', 4.2, 2.1, 0.3, 0, 0, -1.1); r.block(4.4, 0.8, 0, 0.55); r.block(4.2, 0.4, 0, -1.1);
        for (let i = 0; i < 14; i++) k.cyl('solid', ['#62b08a', '#ffc21a', '#c8452f', '#7fdbe8', '#ff8fb8'][i % 5], 0.06, 0.07, 0.34, -1.8 + (i % 7) * 0.6, i < 7 ? 1.1 : 1.6, -0.9, 8); k.box('solid', '#8a5a3a', 4, 0.05, 0.3, 0, 1.05, -0.92).box('solid', '#8a5a3a', 4, 0.05, 0.3, 0, 1.55, -0.92);
        for (let i = 0; i < 4; i++) k.cyl('solid', '#c9a24a', 0.24, 0.24, 0.08, -1.5 + i, 0.6, 1.35, 14).cyl('solid', '#5b6380', 0.04, 0.2, 0.6, -1.5 + i, 0, 1.35, 10);
        const bar = r.spot('pour', 0, -0.25, 0, { from: [[2.5, -0.2], [-2.5, -0.2]] }); r.spot('coffee', -1, 1.75); r.spot('coffee', 1, 1.75);
        const sofa = r.sofa(3.9, 5.7, Math.PI, 2.8, '#c9a24a'); r.sofa(0.3, 3.6, Math.PI / 2, 2.2, '#c9a24a'); r.set(3, 3.6).cyl('solid', '#3a2418', 0.6, 0.6, 0.07, 0, 0.42, 0, 20).cyl('solid', '#3a2418', 0.08, 0.3, 0.42, 0, 0, 0, 10).cyl('solid', '#ffd166', 0.14, 0.1, 0.12, 0, 0.49, 0, 10); r.block(1.1, 1.1);
        r.plant(-6.1, 6, 1.3); r.plant(6.1, 1.4, 1.2); r.plant(-6.1, -6, 1.2); if (L > 1) r.aquarium(-3.4, 4.6, 0);
        let piano = null; if (L > 3) { const p = r.set(-5.6, 4.1, Math.PI / 2); p.box('solid', '#15171f', 1.7, 1.15, 0.6, 0, 0, 0).box('solid', '#15171f', 1.7, 0.1, 0.34, 0, 0.7, 0.42).box('solid', '#ffffff', 1.5, 0.03, 0.2, 0, 0.8, 0.46).box('solid', '#8a5a3a', 0.8, 0.36, 0.36, 0, 0, 1); r.block(1.7, 1); r.block(0.7, 0.3, 0, 1); piano = r.spot('play', 0, 1, Math.PI, { sit: 1, from: [[0.8, 0], [-0.8, 0], [0, 0.8]] }); }
        const suit = (h, c, s, tie) => roomLook(h, c, s, '#2a3040', '#2a3040', { tie, shirt: '#ffffff' });
        r.who('Robert · bar', roomLook('short', 0, 1, '#ffffff', '#15171f', { tie: '#15171f', apron: '#15171f' }), bar, ['Dobrý den! Dáš si limonádu, nebo kakao?', 'Leštím skleničky.']);
        r.who('Věra · porada', suit('bun', 1, 0, '#ffd166'), talk, ['Domlouváme novou spolupráci.', () => `Tým je spokojený na ${Math.round(numOr(state.tower && state.tower.happiness, 80))} %.`]);
        seats.slice(0, 1 + L).forEach((s, i) => r.who(['Jan · partner', 'Olga · partnerka', 'Max · přístav', 'Ella · letiště', 'Kryštof · porada', 'Nina · porada'][i], suit(['short', 'long', 'bald', 'bun', 'curly', 'long'][i], [5, 3, 0, 4, 2, 0][i], [0, 1, 1, 0, 2, 0][i], ['#c8452f', '#2f66b8', '#62b08a', '#ff8fb8', '#ffd166', '#7fdbe8'][i]), s, ['Poslouchám, co je nového.', 'S touhle firmou spolupracuju moc ráda.', 'Pošleme vám víc zakázek.'].filter((x, j) => j !== 1 || [1, 3, 5].includes(i))));
        r.who('Host · odpočinek', roomLook('long', 2, 3, '#62b08a', '#3a3040'), sofa[1], ['Tady se dobře odpočívá.', 'Mají tu výborné kakao.']);
        if (piano) r.who('Hugo · klavír', suit('curly', 5, 0, '#c8452f'), piano, ['Hraju potichu, ať neruším poradu.']);
    } },
    7: { floor: '#c3d3da', wall: '#c9f2e6', plan: ['wwwwww', 'wwwwww', 'ssssss', 'ssssss'], note: () => state.researching ? `Zkoumá se: ${state.researching.n}.` : 'Laboratoř čeká na další výzkum.', build(r, L) {
        const bench = (x, z, a, i) => { const k = r.set(x, z, a); k.box('solid', '#ffffff', 2.6, 0.86, 0.9, 0, 0, 0).box('solid', '#8fd9c6', 2.7, 0.07, 1, 0, 0.86, 0); for (let j = 0; j < 5; j++) k.cyl('neon', ['#6ee7c8', '#ff8fcf', '#ffd166', '#7cc7ff', '#b48cff'][(j + i) % 5], 0.09, 0.13, 0.22, -1 + j * 0.34, 0.93, -0.18 + (j % 2) * 0.2, 10).cyl('solid', '#ffffff', 0.05, 0.05, 0.12, -1 + j * 0.34, 1.15, -0.18 + (j % 2) * 0.2, 8); k.box('solid', '#2a3040', 0.24, 0.06, 0.3, 0.95, 0.93, 0).box('solid', '#eef1f7', 0.1, 0.4, 0.1, 0.95, 0.96, -0.1).tube('solid', '#2a3040', 0.06, 0.34, 0.95, 1.32, 0.02, 'z', 8); r.block(2.7, 1); return [r.spot('mix', -0.4, 0.85), r.spot('mix', 0.85, 0.85)]; };
        const a = bench(-3.8, 5.2, Math.PI, 0), b = L > 1 ? bench(-3.8, 1.9, Math.PI, 2) : [], q = r.desk(4.9, 4.9, Math.PI, { mon: 2, screen: '#8be3c0', top: '#ffffff', chair: '#2aa8c9' });
        // elektrický tahač a dvě robotické ruce
        const k = r.set(2, -2.2, Math.PI / 2); k.box('solid', '#b9c6d6', 4.4, 0.18, 7, 0, 0, 0).box('neon', '#6ee7c8', 4.44, 0.05, 7.04, 0, 0.05, 0); r.block(4.4, 7); r.truck({ type: 'semi', model: 'Elektro 1' }, 2.2, -2.2, Math.PI / 2, 0.86, 0.18); r.set(2, -2.2, Math.PI / 2);
        r.k.box('neon', '#6ee7c8', 0.9, 0.5, 0.06, 0, 0.9, 2.62);
        for (const s of [-1, 1]) r.piece(o => o.cyl('solid', '#ff8f3a', 0.26, 0.34, 0.4, 0, 0, 0, 14).box('solid', '#ff8f3a', 0.22, 1.5, 0.22, 0, 0.3, 0.3, 0, 0.35).box('solid', '#ffffff', 0.18, 0.2, 1.3, 0, 1.68, 0.05, 0, 0.12).box('solid', '#2a3040', 0.26, 0.26, 0.26, 0, 1.55, 0.6).cyl('neon', '#7cc7ff', 0.03, 0.05, 0.26, 0, 1.28, 0.62, 8), s * 1.85, 0.18, -1.6, (o, t) => { o.rotation.y = -s * Math.PI / 2 + Math.sin(t * 0.55 + s) * 0.55; });
        for (let i = 0; i < 2 + Math.floor(L / 2); i++) r.tube(-6.05, -5.4 + i * 1.55, i);
        r.screen('research', 4.2, 2, 2, -2.6, 1.25, 0.17); r.board(-3.6, -3.2, Math.PI / 2, 2.4, 2); r.plant(6.1, 1.5, 1.1); r.coffee(1, 5.9, Math.PI);
        r.set(2, -2.2, Math.PI / 2); const eng = r.spot('look', 0.4, 4, Math.PI), eng2 = r.spot('look', -2.75, 1.2, Math.PI / 2); r.spot('look', 2.75, 1, -Math.PI / 2);
        const coat = (h, c, s, o) => roomLook(h, c, s, '#7cc7ff', '#2a3350', { coat: '#ffffff', ...o });
        r.who('Doktorka Malá · vedení', coat('bun', 5, 0, { glasses: 1 }), eng, ['Dobrý den, vítej v laboratoři!', () => state.researching ? `Zkoumáme ${state.researching.n}. Hotovo je ${Math.floor(numOr(state.researching.progress, 0) / Math.max(1, state.researching.duration) * 100)} %.` : 'Čekáme, co máme zkoumat dál.', 'Tenhle tahač jezdí na elektřinu.']);
        r.who('Dominik · pokusy', coat('curly', 4, 1, { goggles: 1 }), a[0], ['Míchám nové palivo. Bublá, ale je to bezpečné.', 'Zelená znamená, že to funguje.']);
        r.who('Yuki · počítače', coat('long', 2, 1), q, ['Počítám, kolik nafty ušetříme.', 'Program běží bez chyby.']);
        if (b.length) r.who('Matěj · pokusy', coat('short', 1, 0, { goggles: 1 }), b[1], ['Zapisuju výsledky.', 'Tahle kapalina svítí i ve tmě.']);
        if (L > 2) r.who('Ingrid · roboti', coat('long', 3, 0, { helmet: '#ffffff' }), eng2, ['Robotická ruka svařuje kabinu.', 'Roboti nikdy nespěchají.']);
        if (L > 3) r.who('Samuel · baterie', coat('short', 2, 3, { glasses: 1 }), a[1], ['Baterie vydrží na šest set kilometrů.']);
        if (L > 4) r.who('Beáta · návštěva', coat('bun', 1, 2), null, ['Tady to vypadá jako v budoucnosti.']);
    } },
    8: { half: 4.6, floor: '#a87449', wall: '#efe6f7', plan: ['wwwwww', 'wwwwww', 'wssssw', 'ssssww'], terrace: true, note: () => `Je ${String(state.hour).padStart(2, '0')} hodin a je odsud vidět celá základna.`, build(r, L) {
        r.rug(0.6, 1.3, 4.6, 3.8, '#6a4bc4'); r.rug(0.6, 1.3, 4.2, 3.4, '#8f74dc', 0.01);
        const sofa = r.sofa(0.6, 3.6, Math.PI, 2.8, '#eef1f7'), one = r.sofa(3.4, 1.3, -Math.PI / 2, 1.4, '#eef1f7'); r.set(0.6, 1.5).box('solid', '#3a2418', 1.4, 0.07, 0.8, 0, 0.4, 0).box('solid', '#3a2418', 0.9, 0.4, 0.4, 0, 0, 0).cyl('solid', '#ff6bb5', 0.12, 0.08, 0.2, 0, 0.47, 0, 10); r.block(1.4, 0.8);
        // krb s klidným ohněm
        const k = r.set(-4.2, 0.6, Math.PI / 2); k.box('solid', '#d5dbe8', 2, 1.3, 0.5, 0, 0, 0).box('solid', '#15171f', 1.2, 0.8, 0.1, 0, 0.14, 0.24).box('solid', '#6b3f22', 2.2, 0.1, 0.62, 0, 1.3, 0).tube('solid', '#6b3f22', 0.08, 0.9, 0, 0.24, 0.32, 'x', 8); r.block(2.2, 0.6); r.spot('look', 0, 0.95);
        for (let i = 0; i < 3; i++) r.piece(o => o.rock('neon', ['#ff8f3a', '#ffc21a', '#ff6a3a'][i], 0.17, 0.5, 0, 0, 0, 7), -0.28 + i * 0.28, 0.28, 0.34, (o, t) => { o.scale.y = 1 + Math.sin(t * 1.3 + i * 2) * 0.18; });
        const boss = r.desk(1.2, -3, Math.PI, { w: 2.4, mon: 1, top: '#3a2418', side: '#4a2c1a', chair: '#6a4bc4' }); r.shelf(-3.3, -4.3, 0, 1.8, 2.1, '#3a2418'); r.signs.push([2, 'JIRSTAN', 3, 0.7, 0.9, 1.6]); r.screen('chart', 2.4, 1.4, 3, 2.7, 1.3, 0.17);
        r.coffee(4, -1.6, -Math.PI / 2); r.plant(4.1, 4.1, 1.1); r.plant(-4.1, 4.1, 1.2); r.plant(4.1, -4.1); const win = (r.set(-1.6, 4.1), r.spot('look', 0, 0, 0)); if (L > 2) r.aquarium(-2, -1, 0);
        // terasa: lehátka u bazénu a slunečník
        for (const [x, z, a] of [[5.9, 2.6, -Math.PI / 2], [5.9, 0.9, -Math.PI / 2], [-5.9, 1.6, Math.PI / 2]]) r.set(x, z, a).box('solid', '#ffffff', 0.72, 0.1, 1.2, 0, 0.26, 0.2).box('solid', '#b48cff', 0.66, 0.07, 1.14, 0, 0.36, 0.2).box('solid', '#b48cff', 0.66, 0.1, 0.7, 0, 0.42, -0.62, 0, 0.7).box('solid', '#8a93ab', 0.6, 0.26, 0.08, 0, 0, 0.6).box('solid', '#8a93ab', 0.6, 0.26, 0.08, 0, 0, -0.2);
        r.set(5.9, -0.6).cyl('solid', '#ffffff', 0.05, 0.05, 2.2, 0, 0, 0, 6).cyl('solid', '#b48cff', 0.05, 1.1, 0.5, 0, 2.1, 0, 10);
        r.who('Jirstan · majitel firmy', roomLook('short', 0, 0, '#6a4bc4', '#2a3040', { shirt: '#ffffff' }), boss, ['Vítej úplně nahoře!', () => `Firma je na světě ${state.day} dní.`, 'Odsud vidím každý kamion.']);
        r.who('Albert · majordomus', roomLook('bald', 5, 0, '#15171f', '#15171f', { tie: '#ffffff', shirt: '#ffffff' }), null, ['Přeje si někdo čaj?', 'Všechno je připravené.']);
        r.who('Laura · pilotka', roomLook('long', 1, 1, '#24407f', '#20263d', { badge: 1 }), sofa[0], ['Vrtulník je připravený na střeše.', roomWeather]);
        if (L > 1) r.who('Host · návštěva', roomLook('curly', 2, 2, '#ffb347', '#3a3040'), one[0], ['To je ale výhled!']); if (L > 3) r.who('Emil · účetní', roomLook('short', 5, 0, '#8a93ab', '#2a3040', { glasses: 1, tie: '#2f66b8' }), win, ['Počítám hvězdy. Peníze už mám spočítané.']);
    } }
};
// Větší kusy, které jsou na víc patrech
Room.prototype.aquarium = function (x, z, ry) {
    const k = this.set(x, z, ry); k.box('solid', '#3a2418', 1.9, 0.6, 0.66, 0, 0, 0).box('neon', '#2f8fc4', 1.76, 0.72, 0.5, 0, 0.62, 0).box('solid', '#3a2418', 1.9, 0.08, 0.66, 0, 1.34, 0).box('solid', '#e0c48a', 1.78, 0.08, 0.54, 0, 0.6, 0).box('neon', '#3fae6b', 0.05, 0.4, 0.05, -0.6, 0.66, 0.26).box('neon', '#3fae6b', 0.05, 0.3, 0.05, -0.5, 0.66, 0.26).box('neon', '#3fae6b', 0.05, 0.36, 0.05, 0.62, 0.66, 0.26);
    this.block(1.9, 0.66); this.spot('look', 0, 0.85);
    [['#ff8f3a', 0.86, 0.5], ['#ffd166', 1.02, 0.36], ['#ff6bb5', 1.16, 0.44]].forEach(([c, y, v], i) => this.piece(q => q.box('neon', c, 0.2, 0.11, 0.05, 0, 0, 0).box('neon', c, 0.08, 0.15, 0.03, -0.13, -0.02, 0), 0, y, 0.28, (o, t) => { const p = t * v + i * 2; if (!o.userData.x) o.userData.x = [o.position.x, o.position.z]; const u = Math.sin(p) * 0.66; o.position.x = o.userData.x[0] + Math.cos(ry) * u; o.position.z = o.userData.x[1] - Math.sin(ry) * u; o.rotation.y = ry + (Math.cos(p) > 0 ? 0 : Math.PI); }));
};
// Skleněný válec s bublinami
Room.prototype.tube = function (x, z, i) {
    const k = this.set(x, z, 0), c = ['#6ee7c8', '#7cc7ff', '#b48cff', '#ffd166'][i % 4]; k.cyl('solid', '#eef1f7', 0.5, 0.56, 0.3, 0, 0, 0, 18).cyl('pane', '#ffffff', 0.42, 0.42, 1.7, 0, 0.3, 0, 18).cyl('solid', '#eef1f7', 0.5, 0.5, 0.2, 0, 2, 0, 18).cyl('neon', c, 0.52, 0.52, 0.05, 0, 0.3, 0, 18); this.block(1.05, 1.05);
    for (let j = 0; j < 3; j++) this.piece(q => q.ball('neon', c, 0.09 + j * 0.03, 0, 0, 0), Math.cos(j * 2.1) * 0.18, 0.5, Math.sin(j * 2.1) * 0.18, (o, t) => { o.position.y = ROOM_Y + 0.45 + ((t * 0.22 + j * 0.37 + i * 0.2) % 1) * 1.4; });
};
// Hlídací pes na dece. Klepnutím štěkne a zavrtí ocasem.
Room.prototype.dog = function (x, z, ry) {
    const k = this.set(x, z, ry); k.cyl('solid', '#8f2f3f', 0.85, 0.9, 0.1, 0, 0, 0, 20).cyl('solid', '#c0566a', 0.7, 0.7, 0.03, 0, 0.1, 0, 20).cyl('solid', '#38bdf8', 0.2, 0.24, 0.12, 1.15, 0, 0.3, 12); this.block(1.6, 1.6);
    this.piece(q => { q.box('solid', '#b5763f', 0.46, 0.5, 0.95, 0, 0.1, 0).box('solid', '#f1dcc0', 0.48, 0.22, 0.36, 0, 0.1, 0.32).box('solid', '#b5763f', 0.42, 0.42, 0.44, 0, 0.58, 0.55).box('solid', '#8a5429', 0.24, 0.18, 0.24, 0, 0.6, 0.85).box('solid', '#1b1b22', 0.1, 0.08, 0.05, 0, 0.72, 0.98).box('solid', '#1b1b22', 0.05, 0.06, 0.02, -0.1, 0.84, 0.78).box('solid', '#1b1b22', 0.05, 0.06, 0.02, 0.1, 0.84, 0.78).box('solid', '#7a4a26', 0.12, 0.3, 0.16, -0.24, 0.66, 0.5).box('solid', '#7a4a26', 0.12, 0.3, 0.16, 0.24, 0.66, 0.5).box('solid', '#2f8f5b', 0.44, 0.08, 0.46, 0, 0.55, 0.5); for (const s of [-1, 1]) q.box('solid', '#a4683a', 0.15, 0.14, 0.4, s * 0.16, 0.04, 0.55); }, 0, 0.1, 0);
    this.piece(q => q.box('solid', '#b5763f', 0.1, 0.46, 0.1, 0, 0, 0, 0, -0.6), 0, 0.42, -0.46, (o, t) => { o.rotation.z = Math.sin(t * (this.bark > 0 ? 12 : 3)) * 0.45; });
    this.pet = this.spot('look', 0, 1.25); this.dogAt = this.to(0, 0);
};

// --- Postava: jedna síť s kostmi, takže celý člověk je jedno vykreslení ---

// Kosti: 0 celek, 1 trup, 2 hlava, 3 a 4 ruce, 5 a 6 stehna, 7 a 8 lýtka, 9 hrnek, 10 telefon, 11 nářadí, 12 papír
const ROOM_BONES = [[-1, 0, 0, 0], [0, 0, 0.84, 0], [1, 0, 1.6, 0], [1, -0.39, 1.48, 0], [1, 0.39, 1.48, 0], [0, -0.13, 0.84, 0], [0, 0.13, 0.84, 0], [5, -0.13, 0.44, 0], [6, 0.13, 0.44, 0], [3, -0.39, 0.74, 0], [4, 0.39, 0.74, 0], [3, -0.39, 0.74, 0], [3, -0.2, 0.74, 0]];
function roomPerson(T, look, material) {
    const k = new BaseKit(T), idx = [], { skin, hair, top, pants } = look, body = look.coat || top;
    const push = (i, draw) => { draw(); for (let n = k.parts.solid.pos.length / 3 - idx.length / 4; n > 0; n--) idx.push(i, 0, 0, 0); }, b = (c, w, h, d, x, y, z, ry, rx, rz) => k.box('solid', c, w, h, d, x, y, z, ry, rx, rz), ball = (c, r, x, y, z, sy = 1) => { const g = new T.SphereGeometry(r, 14, 10); g.scale(1, sy, 1); k.add('solid', c, g, x, y, z); };
    push(0, () => b(pants, 0.5, 0.18, 0.28, 0, 0.78, 0));
    push(1, () => {
        b(body, 0.54, 0.6, 0.32, 0, 0.94, 0); b(body, 0.64, 0.2, 0.33, 0, 1.36, 0); k.cyl('solid', skin, 0.09, 0.09, 0.12, 0, 1.54, 0, 8);
        if (look.coat) { b(body, 0.56, 0.4, 0.34, 0, 0.62, 0); b(top, 0.18, 0.5, 0.02, 0, 1.04, 0.165); }
        if (look.shirt) b(look.shirt, 0.2, 0.44, 0.02, 0, 1.12, 0.165); if (look.tie) b(look.tie, 0.08, 0.42, 0.03, 0, 1.1, 0.17);
        if (look.vest) { b(look.vest, 0.58, 0.5, 0.35, 0, 0.98, 0); b('#eef1f7', 0.59, 0.07, 0.36, 0, 1.14, 0); }
        if (look.apron) b(look.apron, 0.46, 0.6, 0.03, 0, 0.72, 0.17); if (look.badge) { b('#ffc21a', 0.1, 0.1, 0.02, 0.17, 1.32, 0.17); b('#ffc21a', 0.56, 0.05, 0.33, 0, 0.94, 0); }
    });
    push(2, () => {
        ball(skin, 0.27, 0, 1.86, 0); for (const s of [-1, 1]) { b('#1b1b22', 0.05, 0.07, 0.02, s * 0.1, 1.86, 0.25); b(skin, 0.05, 0.1, 0.08, s * 0.27, 1.82, 0); b('#a8443c', 0.045, 0.03, 0.02, s * 0.075, 1.735, 0.232); }
        b(skin, 0.06, 0.07, 0.06, 0, 1.79, 0.26); b('#a8443c', 0.12, 0.03, 0.02, 0, 1.715, 0.232);
        if (look.glasses) for (const s of [-1, 1]) { b('#15171f', 0.15, 0.025, 0.02, s * 0.1, 1.94, 0.265); b('#15171f', 0.15, 0.025, 0.02, s * 0.1, 1.84, 0.265); b('#15171f', 0.025, 0.12, 0.02, s * 0.17, 1.84, 0.262); b('#15171f', 0.03, 0.12, 0.02, s * 0.035, 1.84, 0.265); }
        if (look.goggles) b('#8be3c0', 0.36, 0.13, 0.06, 0, 1.96, 0.21, 0, -0.4);
        if (look.h !== 'bald') { const g = new T.SphereGeometry(0.295, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); g.rotateX(-0.42); k.add('solid', hair, g, 0, 1.88, -0.015); }
        if (look.h === 'long') { b(hair, 0.5, 0.5, 0.16, 0, 1.5, -0.2); for (const s of [-1, 1]) b(hair, 0.09, 0.44, 0.24, s * 0.26, 1.54, -0.09); }
        if (look.h === 'bun') ball(hair, 0.14, 0, 2.14, -0.14); if (look.h === 'curly') for (let i = 0; i < 9; i++) ball(hair, 0.11, Math.cos(i * 0.7) * 0.22, 2 + (i % 3) * 0.05, -0.03 + Math.sin(i * 0.7) * 0.2);
        if (look.h === 'bald' && !look.cap && !look.helmet) for (const s of [-1, 1]) b(hair, 0.05, 0.14, 0.26, s * 0.26, 1.82, -0.1);
        if (look.cap) { k.cyl('solid', look.cap, 0.27, 0.3, 0.17, 0, 1.99, -0.01, 16); b(look.cap, 0.36, 0.04, 0.24, 0, 1.99, 0.3); } if (look.helmet) { const g = new T.SphereGeometry(0.33, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); k.add('solid', look.helmet, g, 0, 1.94, 0); k.cyl('solid', look.helmet, 0.37, 0.37, 0.04, 0, 1.93, 0.03, 16); }
        if (look.headset) { b('#15171f', 0.06, 0.16, 0.14, 0.29, 1.78, 0); b('#15171f', 0.62, 0.05, 0.08, 0, 2.17, 0); b('#15171f', 0.03, 0.03, 0.26, 0.27, 1.72, 0.12); }
    });
    for (const [i, s] of [[3, -1], [4, 1]]) push(i, () => { b(body, 0.17, 0.36, 0.2, s * 0.4, 1.2, 0); b(look.coat || !look.vest ? body : top, 0.15, 0.28, 0.17, s * 0.4, 0.94, 0); b(skin, 0.13, 0.17, 0.14, s * 0.4, 0.78, 0); });
    for (const [i, s] of [[5, -1], [6, 1]]) push(i, () => b(pants, 0.22, 0.44, 0.24, s * 0.13, 0.42, 0));
    for (const [i, s] of [[7, -1], [8, 1]]) push(i, () => { b(pants, 0.19, 0.38, 0.2, s * 0.13, 0.08, 0); b('#15171f', 0.2, 0.1, 0.34, s * 0.13, 0, 0.05); });
    push(9, () => { k.cyl('solid', '#ff8f3a', 0.06, 0.05, 0.13, -0.4, 0.68, 0.1, 10); }); push(10, () => b('#15171f', 0.07, 0.3, 0.05, 0.4, 0.62, 0.02));
    push(11, () => { b('#c3cad9', 0.05, 0.05, 0.4, -0.4, 0.78, 0.2); b('#c3cad9', 0.13, 0.05, 0.1, -0.4, 0.78, 0.4); }); push(12, () => b('#ffffff', 0.34, 0.03, 0.26, -0.2, 0.72, 0.02));
    const g = k.geometry().solid, w = new Float32Array(idx.length); for (let i = 0; i < w.length; i += 4) w[i] = 1;
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4));
    const bones = ROOM_BONES.map(() => new T.Bone()); ROOM_BONES.forEach(([p, x, y, z], i) => { const q = p < 0 ? [0, 0, 0, 0] : ROOM_BONES[p]; bones[i].position.set(x - q[1], y - q[2], z - q[3]); if (p >= 0) bones[p].add(bones[i]); });
    const mesh = new T.SkinnedMesh(g, material); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); mesh.frustumCulled = false;
    return { mesh, bones };
}

// Co dělají ruce a hlava. la, ra = ruka dopředu, lz, rz = ruka do strany, hx, hy = hlava, up = předklon, prop = co drží
const ROOM_ACTS = {
    walk: () => ({}),
    look: t => ({ la: 0.12, ra: 0.12, hy: Math.sin(t * 0.5) * 0.45 }),
    type: t => ({ la: -1.3 + Math.sin(t * 8) * 0.05, ra: -1.3 + Math.sin(t * 9.4 + 1) * 0.05, hx: 0.1, hy: Math.sin(t * 0.37) * 0.2 }),
    call: t => ({ la: -2.45, lz: -0.25, ra: -1.2 + Math.sin(t * 1.1) * 0.12, hy: Math.sin(t * 0.6) * 0.2, prop: 10 }),
    read: t => ({ la: -1.15, ra: -1.15, hx: 0.28 + Math.sin(t * 0.7) * 0.04, prop: 12 }),
    coffee: t => { const s = Math.max(0, Math.sin(t * 0.9)); return { ra: -1.1 - s * s * 0.95, rz: -s * s * 0.2, hx: -s * s * 0.12, prop: 9 }; },
    write: t => ({ ra: -1.75 + Math.sin(t * 2.3) * 0.16, rz: Math.cos(t * 1.7) * 0.14, la: 0.1 }),
    talk: t => ({ ra: -0.85 + Math.sin(t * 1.7) * 0.35, la: -0.55 + Math.sin(t * 1.3 + 1) * 0.3, hy: Math.sin(t * 0.5) * 0.35 }),
    point: t => { const s = Math.sin(t * 0.45) > -0.2; return { rz: s ? -1.5 + Math.sin(t * 1.2) * 0.12 : 0, la: s ? 0 : -0.9 + Math.sin(t * 1.6) * 0.25, hy: s ? -0.5 : 0.1 }; },
    wrench: t => ({ ra: -1.35 + Math.sin(t * 2.6) * 0.22, la: -1.25, up: 0.14, hx: 0.2, prop: 11 }),
    fix: t => ({ ra: -2.5 + Math.sin(t * 2.2) * 0.14, la: -2.35, hx: -0.4, prop: 11 }),
    drive: t => ({ la: -1.35 + Math.sin(t * 0.8) * 0.2, ra: -1.35 - Math.sin(t * 0.8) * 0.2, hy: Math.sin(t * 0.8) * 0.15 }),
    hold: t => ({ la: -1.05, ra: -1.05, hx: 0.2, hy: Math.sin(t * 0.6) * 0.4, prop: 12 }),
    film: t => ({ la: -1.45, ra: -1.35, hx: 0.05, hy: Math.sin(t * 0.4) * 0.08, up: 0.06 }),
    meet: t => ({ la: -1.25, ra: -1.25 + Math.max(0, Math.sin(t * 0.5)) * Math.sin(t * 1.9) * 0.22, hy: Math.sin(t * 0.33) * 0.5 }),
    rest: t => ({ la: -0.7, ra: -0.7, hy: Math.sin(t * 0.3) * 0.5, up: -0.12 }),
    pour: t => ({ la: -1.2, ra: -1.25 + Math.sin(t * 1.2) * 0.12, rz: Math.cos(t * 1.2) * 0.15, hx: 0.15, hy: Math.sin(t * 0.4) * 0.3 }),
    mix: t => ({ la: -1.3, ra: -1.4 + Math.sin(t * 1.5) * 0.1, rz: Math.cos(t * 1.5) * 0.1, hx: 0.22 }),
    play: t => ({ la: -1.2, lz: Math.sin(t * 0.9) * 0.14, ra: -1.2, rz: Math.cos(t * 1.1) * 0.14, hx: 0.12, up: Math.sin(t * 0.6) * 0.05 })
};
const ROOM_AT_DESK = ['type', 'type', 'type', 'call', 'read']; // u stolu se práce střídá

// ============================================================
// Otevřené patro ve scéně
// ============================================================

function createFloors3d(X) {
    const { T, scene, picks, pickGeo, pickMat, drop, sign, host, cam, gl, things } = X, P = BASE_PAL, ease = t => t * t * (3 - 2 * t);
    const solid = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#fff0dc', emissiveIntensity: 0.1 });
    solid.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;'); }; // v noci se uvnitř svítí
    const skin = solid.clone(); skin.onBeforeCompile = solid.onBeforeCompile;
    const neon = new T.MeshBasicMaterial({ vertexColors: true }), mats = { solid, neon, lit: neon, glass: new T.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: '#9fc4ff' }), pane: new T.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }) };
    const shade = new T.MeshBasicMaterial({ color: '#0d0b1c', transparent: true, opacity: 0.24, depthWrite: false });
    const card = document.createElement('div'), say = document.createElement('p'); card.className = 'b3-ride b3-room'; card.hidden = true; say.className = 'b3-say'; say.hidden = true; say.setAttribute('aria-live', 'polite');
    card.innerHTML = '<div><b></b><span class="now"></span><span class="more"></span></div><div class="b3-ride-keys"><button type="button" data-p="prev" aria-label="O patro níž">↓</button><button type="button" data-p="next" aria-label="O patro výš">↑</button><button type="button" class="big" data-p="hi">Pozdravit</button><button type="button" data-p="open">Spravovat</button><button type="button" class="wide" data-p="in" aria-label="Přiblížit">+</button><button type="button" class="wide" data-p="out" aria-label="Oddálit">−</button><button type="button" data-p="end">Zpět</button></div>';
    host.append(say, card);
    let room = null, cur = null, clock = 0, eye = null, bye = 0, poll = 0, talker = 0, saying = null, seen = null, sig = '';

    const meshes = (geo, moves) => { const g = new T.Group(); for (const k in geo) { const m = new T.Mesh(geo[k], mats[k]); m.castShadow = k === 'solid' && !moves; m.receiveShadow = k === 'solid'; if (k === 'pane') m.renderOrder = 2; g.add(m); } return g; };
    const level = id => Math.max(1, Math.min(5, isHouse(id) ? HOUSES[id].level ? HOUSES[id].level(X.site(id)) : numOr(X.site(id) && X.site(id).level, 1) : id === 0 ? 1 + numOr(state.hq.workshop, 0) : id === 1 ? 1 + numOr(state.hq.office, 0) : numOr(state.tower.levels && state.tower.levels[id], 1)));
    // Patro má číslo, budova na dvoře jméno
    const isHouse = id => typeof id === 'string', defOf = id => isHouse(id) ? HOUSES[id] : ROOMS[id], thing = id => things.get(isHouse(id) ? id : 'floor' + id);
    const canOpen = id => isHouse(id) ? !!HOUSES[id] && !!X.site(id) && X.site(id).level > 0 : !!ROOMS[id] && (getTowerStack().find(f => f.id === id) || {}).status === 'built';
    const list = () => isHouse(cur) ? Object.keys(HOUSES).filter(canOpen) : getTowerStack().filter(f => f.status === 'built').map(f => f.id);
    const sizeOf = id => isHouse(id) ? HOUSES[id].size : [ROOMS[id].half || 6.6, ROOMS[id].half || 6.6];
    // Kde místnost stojí: x, výška, z
    function spotOf(id) { if (!isHouse(id)) return [BASE_PLACE.tower[0], 0, BASE_PLACE.tower[1]]; const d = HOUSES[id], [x, z] = BASE_PLACE[id], [dx, dz] = d.at || [0, 0]; return [x + dx, (d.y || 0) - (d.open ? ROOM_Y : 0), z + dz]; }
    const markOf = id => [id, level(id), isHouse(id) && HOUSES[id].mark ? HOUSES[id].mark() : ''].join();

    // --- Stavba místnosti ---
    function build(id) {
        const def = defOf(id), house = isHouse(id), high = def.high || (id ? BASE_FLOOR_H : BASE_GROUND_H), [half, deep] = sizeOf(id), L = level(id), r = new Room(T, half, high, def.color || BASE_COLORS[id], deep), g = new T.Group(), k = r.k, H = high - ROOM_Y - ROOM_LOW, W = half * 2, D = deep * 2, [sw, sd] = house ? [W + 0.7, D + 0.7] : [14.7, 14.7];
        if (!def.open) k.box('solid', P.white, sw, 0.4, sd, 0, 0, 0).box('solid', def.floor, W + 0.1, 0.03, D + 0.1, 0, ROOM_Y - 0.03, 0).box('neon', r.color, sw + 0.06, 0.08, sd + 0.06, 0, 0.16, 0);
        if (def.terrace) BASE_BUILD.terrace(k, id);
        if (!def.open) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, d = (i % 2 ? half : deep) + 0.1, w = i % 2 ? D : W; k.at(Math.sin(a) * d, ROOM_Y, Math.cos(a) * d, a).box('solid', P.white, w + 0.4, ROOM_LOW, 0.2, 0, 0, 0).box('solid', def.wall, w, ROOM_LOW - 0.08, 0.02, 0, 0, -0.11).box('neon', r.color, w + 0.42, 0.06, 0.22, 0, ROOM_LOW, 0); r.panels(i, def.plan[i], def.wall); }
        def.build(r, L, X); r.finish();
        const [cw, cx] = def.clock || [2, half - 0.62], cy = H - 0.72;
        if (!def.open) r.walls[cw].add('solid', '#2a3040', new T.CylinderGeometry(0.33, 0.33, 0.05, 24), cx, cy, 0.12, Math.PI / 2).add('solid', '#ffffff', new T.CylinderGeometry(0.29, 0.29, 0.06, 24), cx, cy, 0.125, Math.PI / 2);
        g.add(meshes(k.geometry()));
        const walls = def.open ? [] : r.walls.map((w, i) => { const q = new T.Group(), a = i * Math.PI / 2, d = (i % 2 ? half : deep) + 0.1; q.add(meshes(w.geometry())); q.position.set(Math.sin(a) * d, ROOM_Y + ROOM_LOW, Math.cos(a) * d); q.rotation.y = a + Math.PI; g.add(q); return { g: q, a, k: 1 }; });
        r.signs.forEach(([i, text, w, h, x, sy]) => { const m = sign(text, w, h, '#1c2f63', '#ffc21a'); m.position.set(x, sy, 0.13); walls[i].g.add(m); });
        const hands = def.open ? [] : [0.16, 0.24].map((len, i) => { const o = new T.Group(); o.add(new T.Mesh(new T.BoxGeometry(i ? 0.025 : 0.04, len, 0.012).translate(0, len / 2, 0), new T.MeshBasicMaterial({ color: '#1b1b22' }))); o.position.set(cx, cy, 0.165 + i * 0.01); walls[cw].g.add(o); return o; });
        const screens = r.screens.map(s => {
            const S = ROOM_SCREENS[s.kind], o = { S, last: -1e9 }, m = o.mesh = new T.Mesh(new T.PlaneGeometry(s.w, s.h), null), ph = Math.round(S.size * s.h / s.w);
            if (S.live) { o.rt = new T.WebGLRenderTarget(S.size, ph); o.eye = new T.PerspectiveCamera(46, s.w / s.h, 1, 200); o.eye.position.set(60, 9.5, 11.5); o.eye.lookAt(43, 2.2, 23.6); m.material = new T.MeshBasicMaterial({ map: o.rt.texture }); }
            else { const c = document.createElement('canvas'); c.width = S.size; c.height = ph; o.c = c.getContext('2d'); o.tex = new T.CanvasTexture(c); o.tex.colorSpace = T.SRGBColorSpace; o.tex.anisotropy = 4; m.material = new T.MeshBasicMaterial({ map: o.tex }); }
            if (s.i === null) { const a = s.o[2]; m.position.set(s.o[0] + s.x * Math.cos(a) + s.z * Math.sin(a), ROOM_Y + s.y, s.o[1] - s.x * Math.sin(a) + s.z * Math.cos(a)); m.rotation.y = a; g.add(m); } else { m.position.set(s.x, s.y, s.z); walls[s.i].g.add(m); }
            return o;
        });
        r.extra.forEach(o => { o.obj = meshes(o.kit.geometry(), o.tick || o.moves); o.obj.position.set(o.x, o.y, o.z); o.obj.rotation.y = o.ry; o.obj.scale.setScalar(o.scale); g.add(o.obj); });
        const people = r.people.map((spec, i) => {
            const b = roomPerson(T, spec.look, skin), at = spec.home || r.spots.filter(s => !s.owner && !s.busy && !s.sit)[i % 3] || r.spots[0], p = { ...spec, ...b, i, x: at.x, z: at.z, a: at.a, y: 0, spot: at, sit: at.sit ? 1 : 0, wait: 5 + (i * 7.3) % 17, act: 0, path: null, ph: i, wave: 0, line: 0, pose: { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0 } };
            at.busy = true; p.pick = new T.Mesh(pickGeo, pickMat); p.pick.scale.set(0.95, 2.2, 0.95); p.pick.userData = { id: 'who:' + i }; picks.add(p.pick); g.add(p.mesh); return p;
        });
        const blobs = new T.InstancedMesh(new T.CircleGeometry(0.36, 16).rotateX(-Math.PI / 2), shade, people.length); blobs.frustumCulled = false; blobs.renderOrder = 1; g.add(blobs);
        const vac = L > 1 && id && !house ? { obj: meshes((() => { const q = new BaseKit(T); q.cyl('solid', '#2a3040', 0.32, 0.34, 0.12, 0, 0.02, 0, 20).cyl('neon', '#62e08a', 0.09, 0.09, 0.02, 0, 0.14, 0, 12).box('solid', '#d8dde8', 0.34, 0.05, 0.05, 0, 0.09, 0.3); return q.geometry(); })(), true), path: null, x: 0, z: 0, a: 0, n: 3 } : null;
        if (vac) { const c = r.cell(r.near([1, half - 1], 1e9)); vac.x = c[0]; vac.z = c[1]; g.add(vac.obj); }
        if (r.pet) { r.petPick = new T.Mesh(pickGeo, pickMat); r.petPick.scale.set(1.7, 1.3, 1.7); r.petPick.userData = { id: 'who:dog' }; picks.add(r.petPick); }
        const at = spotOf(id); g.position.set(...at); scene.add(g);
        room = { id, def, at, r, g, walls, hands, screens, people, blobs, vac, half, deep, high, seed: (house ? baseHash(id) % 90 : id) * 97 + 13, L }; seen = null; sig = markOf(id);
        X.touch();
    }
    function clear() {
        if (!room) return;
        room.screens.forEach(o => { o.mesh.material.dispose(); if (o.tex) o.tex.dispose(); if (o.rt) o.rt.dispose(); });
        room.people.forEach(p => { picks.remove(p.pick); p.mesh.skeleton.dispose(); }); if (room.r.petPick) picks.remove(room.r.petPick);
        room.blobs.dispose(); room.hands.forEach(o => o.children[0].material.dispose()); drop(room.g); room = null; hush(); X.touch();
    }
    const base = id => { const t = !isHouse(id) && things.get('floor' + id); return t ? t.y0 : isHouse(id) && HOUSES[id].y || 0; };
    // Co má být vidět v obraze: střed, šířka, hloubka a výška. Vyhlídkové letadlo si kameru veze s sebou.
    function target() {
        const s = X.fleet.star; if (cur === 'airport_hangar' && s && s.t > s.run.marks.pushed) return { x: s.at.x, z: s.at.z, y: Math.max(0, s.at.y - 3), w: 27, d: 27, h: 10 };
        if (!isHouse(cur)) { const [w, d] = sizeOf(cur); return { x: BASE_PLACE.tower[0], z: BASE_PLACE.tower[1], y: base(cur), w: w * 2 + 0.6, d: d * 2 + 0.6, h: cur ? BASE_FLOOR_H : BASE_GROUND_H }; }
        const d = HOUSES[cur], [x, , z] = spotOf(cur); return d.show ? { ...d.show, y: 0 } : { x, z, y: base(cur), w: d.size[0] * 2 + 0.6, d: d.size[1] * 2 + 0.6, h: d.high || 4 };
    }

    function open(id) {
        const same = room && room.id === id, first = cur === null; if (!same) { clear(); build(id); }
        cur = id; if (first) eye = target(); bye = HOUSES[id] && HOUSES[id].open ? 1.2 : 0; talker = 0; card.hidden = false; fill(); room.hello = 1.1; return room;
    }
    function close() { if (cur === null) return; cur = null; card.hidden = true; hush(); if (room) { room.people.forEach(p => picks.remove(p.pick)); if (room.r.petPick) picks.remove(room.r.petPick); } }

    // --- Vršek věže nebo celá hala odjede nahoru a zase se vrátí ---
    const floorNo = id => id === 'roof' || id === 'crane' ? 99 : /^floor\d$/.test(id) ? +id.slice(5) : -1;
    const up = new Map();
    function lift(dt, still) {
        let moved = false, busy = false;
        things.forEach((t, id) => {
            const n = floorNo(id), house = HOUSES[id]; if (n < 0 && !house || !t.group) return;
            const to = cur === null ? 0 : house ? (id === cur && !house.open ? 1 : 0) : !isHouse(cur) && n > cur ? 1 : 0; let k = up.get(id) || 0; const was = k;
            if (k !== to) { k = still ? to : to > k ? Math.min(1, k + dt / 1.1) : Math.max(0, k - dt / 1.1); up.set(id, k); moved = true; }
            if (k) busy = true;
            t.group.position.y = t.y0 + ease(k) * (!house ? ROOM_LIFT : house.sink ? 0 : 11);
            // Hala se u toho zmenší, ať neletí kameře do očí. Vysoké kontejnery (sink) se jen složí k zemi.
            if (house && (k || was)) { const s = Math.max(0.001, 1 - ease(house.sink ? Math.min(1, k * 1.8) : Math.max(0, k - 0.35) / 0.65)); t.group.scale.set(house.sink ? 1 : s, s, house.sink ? 1 : s); }
            const show = k < 1 && !(room && room.id === n); if (t.group.visible !== show || was !== k) { t.group.visible = show; gl.shadowMap.needsUpdate = true; }
        });
        if (cur === null && room && !busy && (still || (bye -= dt) <= 0)) { clear(); lift(0, still); moved = true; }
        return moved;
    }

    // --- Lidé ---
    const rnd = () => { room.seed = (room.seed * 1103515245 + 12345) & 0x7fffffff; return room.seed / 0x7fffffff; };
    const tired = () => numOr(state.tower && state.tower.energy, 80) < 25;
    function goTo(p, s) {
        const from = p.spot.sit || p.spot.act === 'pour' ? p.spot.door : [p.x, p.z], way = room.r.path(from, s.door); if (!way) return false;
        if (p.spot !== s && !p.spot.keep) p.spot.busy = p.spot.owner ? p.spot.busy : false; p.path = [[p.x, p.z], ...way, [s.x, s.z]].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.02); p.step = 0; p.spot = s; s.busy = true; return true;
    }
    function decide(p) {
        const free = room.r.spots.filter(s => !s.owner && !s.busy && s !== p.spot), walking = room.people.filter(q => q.path).length, max = Math.max(1, Math.ceil(room.people.length / 3));
        if (p.home && p.spot !== p.home) { p.wait = 14 + rnd() * 24; p.act = Math.floor(rnd() * ROOM_AT_DESK.length); return goTo(p, p.home); }
        p.wait = p.home ? 6 + rnd() * 8 : 7 + rnd() * 9;
        const drink = free.filter(s => s.act === 'coffee'), pick = tired() && drink.length ? drink : free;
        if (walking >= max || !pick.length || !goTo(p, pick[Math.floor(rnd() * pick.length)])) { p.wait = 4 + rnd() * 6; p.act = Math.floor(rnd() * ROOM_AT_DESK.length); }
    }
    function movePerson(p, dt, still) {
        const B = p.bones, k = still ? 1 : 1 - Math.exp(-dt * 7), t = clock + p.i * 3.1; let act = p.spot.act, face = p.spot.a, seat = p.spot.sit ? 1 : 0;
        if (act === 'type') act = ROOM_AT_DESK[p.act % ROOM_AT_DESK.length];
        if (p.path) {
            act = 'walk'; const on = p.path[p.step + 1], last = p.step + 2 >= p.path.length; seat = 0;
            if (p.wave > 0) face = X.angle(); // kdo mává, na chvíli se zastaví
            else if (p.sit > 0.25) face = p.a;
            else {
                const dx = on[0] - p.x, dz = on[1] - p.z, d = Math.hypot(dx, dz), v = (tired() ? 0.95 : 1.3) * dt;
                if (d > 0.01) face = last && p.spot.sit ? p.a : Math.atan2(dx, dz);
                if (d <= v) { p.x = on[0]; p.z = on[1]; if (last) p.path = null; else p.step++; } else { p.x += dx / d * v; p.z += dz / d * v; } p.ph += dt * 6.4;
            }
        } else if (p.wave > 0 && !seat) face = X.angle(); else if (!still && (p.wait -= dt) < 0 && cur !== null) decide(p);
        p.a += baseWrap(face - p.a) * (still ? 1 : Math.min(1, dt * 7)); p.sit += ((p.path ? 0 : seat) - p.sit) * (still ? 1 : 1 - Math.exp(-dt * 6));
        const stride = p.path && !(p.wave > 0) && p.sit <= 0.25 ? 1 : 0; p.go = (p.go || 0) + (stride - (p.go || 0)) * k;
        const g = { la: 0, ra: 0, lz: 0, rz: 0, hx: 0, hy: 0, up: 0, ...ROOM_ACTS[act](t) }, q = p.pose;
        if (act === 'walk') { g.la = Math.sin(p.ph) * 0.5 * p.go; g.ra = -g.la; }
        if (p.wave > 0) { p.wave -= dt; g.ra = 0; g.rz = -2.55 + Math.sin(clock * 5) * 0.3; g.hy = seat ? Math.max(-1, Math.min(1, baseWrap(X.angle() - p.a))) : 0; g.hx = 0; g.prop = 0; if (p.cheer) { g.lz = 2.55 - Math.sin(clock * 5) * 0.3; g.la = 0; } } else p.cheer = false;
        for (const n in q) q[n] += (g[n] - q[n]) * k;
        const s = ease(Math.max(0, Math.min(1, p.sit))), w = Math.sin(p.ph) * 0.55 * p.go;
        p.y = -s * (0.38 - (p.spot.high || 0)) + Math.abs(Math.cos(p.ph)) * 0.03 * p.go; B[0].position.y = p.y; B[1].rotation.x = q.up + Math.sin(t * 1.4) * 0.008; B[2].rotation.set(q.hx, q.hy, 0);
        B[3].rotation.set(q.ra, 0, q.rz); B[4].rotation.set(q.la, 0, q.lz); B[5].rotation.x = -s * 1.52 + w; B[6].rotation.x = -s * 1.52 - w; B[7].rotation.x = s * 1.5 + Math.max(0, -w) * 0.9; B[8].rotation.x = s * 1.5 + Math.max(0, w) * 0.9;
        for (let i = 9; i < 13; i++) B[i].scale.setScalar(g.prop === i ? 1 : 0.0001); B[12].rotation.x = -q.ra - 0.5;
        p.mesh.position.set(p.x, ROOM_Y, p.z); p.mesh.rotation.y = p.a;
        p.pick.position.set(room.at[0] + p.x, room.g.position.y + ROOM_Y + 1.1 + p.y, room.at[2] + p.z); p.pick.updateMatrixWorld();
    }

    // --- Povídání: bublina nad tím, kdo mluví ---
    const evening = () => numOr(state.hour, 12) >= 18 || numOr(state.hour, 12) < 5;
    function speak(name, text, at, ms = 7, world = false) { if (evening()) text = text.replace(/^Dobrý den/, 'Dobrý večer'); const b = document.createElement('b'); b.textContent = name; say.replaceChildren(b, text); say.hidden = false; saying = { at, left: ms, world }; }
    function hush() { say.hidden = true; saying = null; }
    function talk(i) {
        if (!room || cur === null) return;
        if (i === 'dog') { room.r.bark = 2; const [x, z] = room.r.dogAt; return speak('Rex', 'Haf haf!', () => [x, 1.5, z], 4); }
        const p = room.people[i]; if (!p) return; const l = p.lines[p.line++ % p.lines.length]; p.wave = 2.6; talker = i + 1; speak(p.name, typeof l === 'function' ? l() : l, () => [p.x, 2.35 + p.y, p.z]);
    }
    const hello = () => room && talk(talker % room.people.length);
    function placeSay() {
        if (!saying || !room) return; const [x, h, z] = saying.at(), q = saying.world ? new T.Vector3(x, h, z) : new T.Vector3(room.g.position.x + x, room.g.position.y + ROOM_Y + h, room.g.position.z + z), v0 = q.distanceTo(cam.position), v = q.project(cam), w = host.clientWidth, hh = host.clientHeight, sw = say.offsetWidth, sh = say.offsetHeight;
        const hx = (v.x + 1) / 2 * w, hy = (1 - v.y) / 2 * hh, beside = hy - sh - 8 < 52, gap = 16 + 900 / v0; // když se nad hlavu nevejde, je bublina vedle
        const px = Math.max(8, Math.min(w - sw - 8, beside ? (hx + gap + sw < w - 8 ? hx + gap : hx - gap - sw) : hx - sw / 2)), py = Math.max(beside ? 8 : 52, Math.min(hh - sh - card.offsetHeight - 24, beside ? hy : hy - sh - 8)); say.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
    }

    function fill() {
        const house = isHouse(cur), f = house ? X.site(cur) : getTowerStack().find(q => q.id === cur); if (!f) return; const put = (s, text) => { const e = card.querySelector(s); if (e.textContent !== text) e.textContent = text; }, n = room.people.length, crew = `${n} ${n < 5 ? 'lidé' : 'lidí'}`;
        const go = card.querySelector('[data-p=hi]'), [before, after] = ['prev', 'next'].map(q => card.querySelector(`[data-p=${q}]`)), off = house && HOUSES[cur].hiOff ? HOUSES[cur].hiOff(X) : false;
        put('[data-p=hi]', house && HOUSES[cur].hi || 'Pozdravit'); go.disabled = off; if (before.textContent !== (house ? '‹' : '↓')) { before.textContent = house ? '‹' : '↓'; after.textContent = house ? '›' : '↑'; before.setAttribute('aria-label', house ? 'Předchozí budova' : 'O patro níž'); after.setAttribute('aria-label', house ? 'Další budova' : 'O patro výš'); }
        if (house) { put('b', f.n); put('.now', `${n === 1 ? '1 člověk' : crew} · ${f.note}`); put('.more', HOUSES[cur].note(X)); }
        else put('b', `${f.id ? f.id + '. patro' : 'Přízemí'} · ${f.n}`); if (!house) put('.now', `${crew} v práci · ${f.id ? `úroveň ${f.level}` : `dílna úroveň ${numOr(state.hq.workshop, 0)}`}`); if (!house) put('.more', tired() ? 'Tým je unavený. Pomůže mu káva.' : ROOMS[cur].note());
        const all = list(), i = all.indexOf(cur); card.querySelector('[data-p=prev]').disabled = i <= 0; card.querySelector('[data-p=next]').disabled = i < 0 || i === all.length - 1;
    }
    card.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || cur === null) return; const d = b.dataset.p, all = list(), i = all.indexOf(cur);
        if (d === 'end') return leave(); if (d === 'open') return openBaseItem(isHouse(cur) ? cur : 'floor' + cur); if (d === 'hi') return isHouse(cur) && HOUSES[cur].act ? HOUSES[cur].act(X, api) : hello(); if (d === 'in') return X.zoomBy(1.3); if (d === 'out') return X.zoomBy(1 / 1.3);
        const to = all[i + (d === 'next' ? 1 : -1)]; if (to !== undefined) X.openFloor(to);
    });

    const leave = () => X.setView(isHouse(cur) ? 'base' : 'tower'); // z patra zpátky k věži, z budovy na dvůr
    card.addEventListener('keydown', e => { if (e.key === 'Escape' && cur !== null) { e.stopPropagation(); leave(); } });

    // Jednou za chvíli: nová úroveň, jiné auto uvnitř, využité patro, káva
    function watch() {
        if (cur === null) return; if (!canOpen(cur)) return leave();
        if (sig !== markOf(cur)) { const id = cur, L = room.L; clear(); build(id); if (room.L > L) cheer('Máme to tu větší. Děkujeme!'); }
        if (isHouse(cur)) return fill();
        const now = [isTowerFloorUsedToday(cur), numOr(state.tower && state.tower.energy, 0)]; if (seen) { if (now[0] && !seen[0]) cheer('Hotovo, povedlo se!'); else if (now[1] - seen[1] >= 20) cheer('Díky za kávu!'); } seen = now; fill();
    }
    function cheer(text) { room.hello = 0; room.people.forEach(p => { p.wave = 2.8; p.cheer = true; }); const p = room.people[0]; speak(p.name, text, () => [p.x, 2.35 + p.y, p.z], 5); }

    // Vrací, jestli se něco pohnulo. still = zařízení má omezené animace, všechno rovnou stojí na místě.
    function step(dt, still) {
        if (!room && cur === null && !up.size) return false;
        // Při vyhlídce je kamera na vnější straně kolečka, takže je za letadlem vidět základna
        const s = cur === 'airport_hangar' && X.fleet.star; if (s) { X.wake(); const up = s.at.y > 6; X.steer(up ? Math.atan2(s.at.x, s.at.z) : HOUSES[cur].view[0], up ? 0.22 : HOUSES[cur].view[1], dt); }
        clock += dt; let moved = lift(dt, still); if (cur === null && !room) { if (![...up.values()].some(Boolean)) up.clear(); return moved; }
        if (!room) return moved;
        const house = isHouse(room.id), t = !house && thing(room.id), { r } = room, fresh = !room.ready; room.ready = true; if (!house) { room.g.position.y = t ? t.group.position.y : 0; room.g.visible = !t || (up.get('floor' + room.id) || 0) < 1; }
        room.walls.forEach(w => { const to = Math.cos(X.angle() - w.a) > 0.2 && cur !== null ? 0 : 1; if (w.k !== to) { w.k = still ? to : to > w.k ? Math.min(1, w.k + dt / 0.5) : Math.max(0, w.k - dt / 0.5); w.g.scale.y = Math.max(0.001, ease(w.k)); w.g.visible = w.k > 0.02; gl.shadowMap.needsUpdate = true; moved = true; } });
        const night = X.night(); solid.emissiveIntensity = skin.emissiveIntensity = 0.12 + night * 0.46; mats.pane.opacity = 0.2 - night * 0.08;
        const m = numOr(state.hour, 0) * 60 + numOr(state.minute, 0); room.hands.forEach((h, i) => { h.rotation.z = -m / (i ? 60 : 720) * Math.PI * 2; });
        const talked = room.people.some(p => p.wave > 0), run = !still || fresh || talked || room.stirred; room.stirred = talked;
        if (run) {
            r.extra.forEach(o => { if (o.tick) o.tick(o.obj, still ? 0 : clock, still ? 0 : dt); }); r.bark = Math.max(0, (r.bark || 0) - dt);
            room.people.forEach(p => movePerson(p, dt, still));
            const M = new T.Matrix4(); room.people.forEach((p, i) => room.blobs.setMatrixAt(i, M.makeTranslation(p.x, ROOM_Y + 0.045, p.z))); room.blobs.instanceMatrix.needsUpdate = true;
            const v = room.vac; if (v) { v.obj.visible = night > 0.5; if (v.obj.visible && !still) moveVac(v, dt); v.obj.position.set(v.x, ROOM_Y + 0.03, v.z); v.obj.rotation.y = v.a; }
            if (r.petPick) r.petPick.position.set(room.at[0] + r.dogAt[0], room.g.position.y + ROOM_Y + 0.65, room.at[2] + r.dogAt[1]), r.petPick.updateMatrixWorld();
            if (still) moved = true;
        }
        if (!still || fresh) room.screens.forEach((o, i) => { if (clock - o.last < o.S.every) return; o.last = clock + (fresh ? i * 0.03 : 0); if (o.rt) spy(o); else { o.S.draw(o.c, o.c.canvas.width, o.c.canvas.height, clock); o.tex.needsUpdate = true; } });
        if (room.hello > 0 && (room.hello -= dt) <= 0) hello();
        if (saying && (saying.left -= dt) < 0) { hush(); moved = true; }
        if ((poll += dt) > 0.6) { poll = 0; watch(); }
        return moved;
    }
    function moveVac(v, dt) {
        if (!v.path) { v.path = room.r.path([v.x, v.z], room.r.cell(room.r.near([(rnd() - 0.5) * room.half * 2, (rnd() - 0.5) * room.half * 2], 1e9))); v.step = 1; if (!v.path) return; }
        const on = v.path[v.step]; if (!on) { v.path = null; return; } const dx = on[0] - v.x, dz = on[1] - v.z, d = Math.hypot(dx, dz), s = 0.55 * dt; if (d > 0.01) v.a += baseWrap(Math.atan2(dx, dz) - v.a) * Math.min(1, dt * 5); if (d <= s) { v.x = on[0]; v.z = on[1]; v.step++; } else { v.x += dx / d * s; v.z += dz / d * s; }
    }
    // Živý obraz z kamery u brány
    function spy(o) { const was = gl.getRenderTarget(), c = gl.getClearColor(new T.Color()), a = gl.getClearAlpha(); room.g.visible = false; gl.setRenderTarget(o.rt); gl.setClearColor(X.night() > 0.5 ? '#141238' : '#8fbdea', 1); gl.render(scene, o.eye); gl.setRenderTarget(was); gl.setClearColor(c, a); room.g.visible = true; }

    // Kam se má kamera dívat
    function box(s) { let moving = false; if (cur !== null) { const to = target(); if (!eye) eye = to; for (const k in to) { const d = to[k] - eye[k]; eye[k] += d * s; if (Math.abs(d) > 0.01) moving = true; } } return { ...eye, moving, foot: card.offsetHeight }; }
    const reach = () => eye && isHouse(cur) ? Math.max(7, eye.w * 0.6, eye.d * 0.6) : 7; // jak daleko se dá v budově popojet

    // Loď zahouká, letadlo vzlétne na vyhlídku. Volá se klepnutím i tlačítkem.
    function horn(id) { const s = X.fleet.horn(id); if (room) room.hello = 0; s ? speak(s.n, 'Túúú!', () => [s.at.x, 9.5, s.at.z], 4, true) : speakFirst('Všechny lodě jsou na moři.'); }
    function flight(id) { const p = X.fleet.flight(id); speakFirst(p ? `${p.n} letí na vyhlídku. Kamera poletí s ním.` : X.fleet.air ? `Dráha je obsazená. ${X.fleet.air.n} ${X.fleet.what()}.` : X.fleet.planes.length ? 'Letadla teď odpočívají.' : 'Všechna letadla jsou na cestě.'); fill(); }
    function speakFirst(text) { const p = room && room.people[0]; if (!p) return; p.wave = 2.6; room.hello = 0; speak(p.name, text, () => [p.x, 2.35 + p.y, p.z]); }
    const api = { horn, flight, say: speakFirst };

    return { open, close, step, box, reach, talk, hello, leave, horn, flight, canOpen, place: placeSay, reset: () => { if (cur !== null) eye = target(); }, get id() { return cur; }, get room() { return room; }, list };
}
