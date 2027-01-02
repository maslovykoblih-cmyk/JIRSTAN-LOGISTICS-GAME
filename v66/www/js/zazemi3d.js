// ============================================================
// ZÁZEMÍ UVNITŘ VĚŽE (G16): co firma koupí do přízemí a do 1. patra, to tam opravdu stojí
// ROOM_BUILD[vec](k, stupen) postaví věc přes BaseKit, vyšší stupeň vždy přidá k nižšímu. Bod 0 je střed místa z ROOM_SPOT, y = 0 je podlaha.
// furnishRoom(r, patro) přidá do otevřeného patra všechno, co firma má, i s místy pro lidi. Modely pater se nemění, tohle je vrstva navíc.
// Stav hry se tu jen čte. Bez textur, jen plné barvy. Druhy materiálu: solid, neon, pane (sklo).
// ============================================================

const ROOM_KIT = {
    wood: '#c98a4b', dark: '#7a4a2a', oak: '#dba463', white: '#f4f6fa', steel: '#9aa5c0', black: '#1d2133', gold: '#ffc21a', red: '#e8483f', blue: '#2f7de0', teal: '#1fb5a8', green: '#37a85c', pink: '#ff5f95', violet: '#8a5cf0', orange: '#ff8a2b',
    // Kousek otočený nebo posunutý uvnitř větší věci
    sub(k, x, y, z, ry, draw) { const was = k.base.clone(); k.base.multiply(new k.T.Matrix4().makeRotationY(ry).setPosition(x, y, z)); draw(k); k.base.copy(was); return k; },
    // Kvádr se zaoblenými hranami: 44 trojúhelníků, oblost dělá stínování
    round(T, w, h, d, r) {
        const P = [], N = [], H = [w / 2, h / 2, d / 2], v = (s, a) => { const p = s.map((q, i) => q * (i === a ? H[i] : H[i] - r)), n = [0, 0, 0]; n[a] = s[a]; return [p, n]; }, tri = (...q) => { const [a, b, c] = q.map(e => e[0]), u = b.map((e, i) => e - a[i]), t = c.map((e, i) => e - a[i]), g = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], out = g[0] * (a[0] + b[0] + c[0]) + g[1] * (a[1] + b[1] + c[1]) + g[2] * (a[2] + b[2] + c[2]); (out < 0 ? [q[0], q[2], q[1]] : q).forEach(([p, n]) => { P.push(...p); N.push(...n); }); }, quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
        for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, at = (x, y, z) => { const s = []; s[a] = x; s[b] = y; s[c] = z; return s; }; for (const x of [-1, 1]) { quad(v(at(x, -1, -1), a), v(at(x, 1, -1), a), v(at(x, 1, 1), a), v(at(x, -1, 1), a)); for (const y of [-1, 1]) quad(v(at(x, y, -1), a), v(at(x, y, 1), a), v(at(x, y, 1), b), v(at(x, y, -1), b)); } }
        for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(v([x, y, z], 0), v([x, y, z], 1), v([x, y, z], 2));
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
    },
    soft(k, c, w, h, d, x, y, z, r = 0.1, ry = 0, rx = 0, rz = 0) { return k.add('solid', c, this.round(k.T, w, h, d, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), x, y + h / 2, z, rx, ry, rz); }, // polštáře a sedáky
    // Stejná stavebnice, jen mají větší kvádry oblé hrany
    kit(k) { const q = Object.create(k); q.box = function (kind, c, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { const m = Math.min(w, h, d); return kind === 'solid' && m >= 0.055 ? this.add(kind, c, ROOM_KIT.round(this.T, w, h, d, Math.min(0.06, m * 0.3)), x, y + h / 2, z, rx, ry, rz) : k.box.call(this, kind, c, w, h, d, x, y, z, ry, rx, rz); }; return q; },
    lamp(k, c, x, z, h = 1.5) { k.cyl('solid', this.dark, 0.15, 0.17, 0.04, x, 0, z, 10).cyl('solid', this.gold, 0.02, 0.02, h, x, 0.04, z, 6).cyl('solid', c, 0.13, 0.22, 0.26, x, h - 0.08, z, 12).cyl('neon', '#fff0c0', 0.19, 0.2, 0.02, x, h - 0.1, z, 10); },
    plant(k, c, x, y, z, s = 1) { k.cyl('solid', c, 0.09 * s, 0.065 * s, 0.13 * s, x, y, z, 8); for (let i = 0; i < 5; i++) k.add('solid', i % 2 ? '#48bd6b' : '#2f9e55', new k.T.OctahedronGeometry(0.075 * s, 0).scale(0.6, 1.7, 0.6), x + Math.cos(i * 1.26) * 0.055 * s, y + 0.21 * s, z + Math.sin(i * 1.26) * 0.055 * s, Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5); },
    chair(k, c, x, z, back = 1) { k.box('solid', c, 0.54, 0.09, 0.52, x, 0.34, z).box('solid', c, 0.5, 0.58, 0.08, x, 0.46, z + back * 0.28).box('solid', '#5b6380', 0.08, 0.34, 0.08, x, 0, z).box('solid', '#5b6380', 0.46, 0.06, 0.46, x, 0, z); },
    sofa(k, c, w, seat = c) { const n = w > 1.5 ? 2 : 1, m = (w - 0.42) / n; this.soft(k, c, w, 0.24, 0.84, 0, 0.1, 0, 0.08); this.soft(k, c, w - 0.1, 0.62, 0.24, 0, 0.3, -0.36, 0.11); for (const s of [-1, 1]) { this.soft(k, c, 0.25, 0.5, 0.88, s * (w / 2 - 0.05), 0.12, 0.02, 0.11); for (const z of [-0.3, 0.32]) k.cyl('solid', this.dark, 0.035, 0.025, 0.11, s * (w / 2 - 0.12), 0, z, 6); } for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * m; this.soft(k, seat, m - 0.02, 0.17, 0.62, x, 0.31, 0.11, 0.07); this.soft(k, seat, m - 0.04, 0.4, 0.17, x, 0.45, -0.2, 0.08, 0, -0.14); } },
    flat(k, c, pts, x, y, z, s, sy = s) { const S = new k.T.Shape(pts.map(([a, b]) => new k.T.Vector2(a * s, b * sy))); k.add('solid', c, new k.T.ShapeGeometry(S), x, y, z); return k; }, // plochý obrys na stěnu
    mugs(k, x, y, z, n = 3) { for (let i = 0; i < n; i++) k.cyl('solid', [this.orange, this.blue, this.pink, this.gold][i % 4], 0.055, 0.05, 0.12, x + i * 0.15, y, z + (i % 2) * 0.08, 7); },
    pot(k, c, r, h, x, z) { k.cyl('solid', c, r, r * 0.76, h, x, 0, z, 10).cyl('solid', '#5a3a28', r * 0.86, r * 0.86, 0.02, x, h - 0.01, z, 8); },
    // Zjednodušené obrysy na mapy: zeměpisná délka a šířka
    cesko: [[12.1, 50.3], [12.9, 50.45], [13.5, 50.7], [14.3, 50.9], [14.3, 51.05], [15, 51], [15.2, 50.75], [16.2, 50.65], [16.4, 50.3], [16.9, 50.45], [17.7, 50.3], [17.7, 50.1], [18.5, 49.9], [18.85, 49.5], [18.1, 49.05], [17.2, 48.85], [16.9, 48.65], [16, 48.8], [15, 49], [14.7, 48.6], [13.8, 48.75], [12.6, 49.4]],
    evropa: {
        pevnina: [[-9, 43], [-9, 37.2], [-5.5, 36], [-0.5, 38], [3, 42.2], [4, 43.5], [8.5, 44.2], [12, 41.8], [16, 38.2], [18.3, 40], [14, 42.5], [12.4, 44.8], [14, 45.3], [19.3, 42], [22, 37], [24, 38], [23.5, 40.5], [28.5, 41.2], [28.5, 44.5], [33, 46], [39, 47], [42, 50], [42, 64], [41, 67], [30, 69.8], [22, 70.5], [14, 67.5], [5.5, 62], [6, 58.5], [8, 58], [11, 59], [13, 55.6], [16.5, 57], [18.5, 60], [17.5, 62], [22, 65.8], [25, 65], [21.5, 61], [29, 60], [23.5, 59], [21, 55.5], [19, 54.3], [12, 54.2], [10.5, 57.5], [8.2, 57], [8.6, 54], [4.5, 53], [1.5, 50.8], [-1.5, 49.5], [-4.7, 48.5], [-1.2, 46], [-1.7, 43.5]],
        anglie: [[-5.5, 50], [1.3, 51.2], [1.6, 52.8], [-1.5, 55], [-2, 57.6], [-5, 58.6], [-5.5, 56], [-3, 54], [-4.5, 52]], irsko: [[-10, 52], [-6.3, 52.2], [-6, 54.5], [-8.3, 55.2]], sicilie: [[12.5, 38], [15.5, 38.2], [15, 36.7]], sardinie: [[8.4, 39], [9.6, 39.2], [9.6, 42.8], [8.5, 41]], turecko: [[27, 40.5], [28, 36.8], [36, 36.2], [42, 37.5], [42, 41.3], [35, 42], [30, 41.2]]
    }
};

// Kde co stojí: [patro, x, z]. Nástěnka a mapy na zdi mají navíc číslo stěny a výšku nad nízkou zdí.
const ROOM_SPOT = {
    kuchyn: [0, -3.4, 3.4], sprchy: [0, -3.3, -3.9], gauc: [0, 3.4, 4.2], hry: [0, 3.5, -3.2], kocour: [0, 5.75, 1], nastenka: [0, -4.2, -6.5, 2, 0.95], hudba: [0, -3.5, 5.9], vitrina: [0, 3.42, -6.5, 2, 2.22],
    stul: [1, 0, -4.2], zasedani: [1, -2.3, 3.6], mapa: [1, 5.55, 5.6], zelen: [1, 4.7, -3.6], kava: [1, 2.6, 1.9]
};
// Každý koutek má svou podlahu, ať je na první pohled vidět, kde začíná a končí: [od stupně, barva, šířka, hloubka, x, z]
const ROOM_MAT = {
    kuchyn: [[2, '#ffd9a0', 5, 4.7, -0.6, -0.62]], sprchy: [[1, '#9fe3e0', 1.5, 1.7, -0.95, 0], [2, '#9fe3e0', 1.1, 1.7, 0.35, 0], [3, '#9fe3e0', 1.1, 1.7, 1.2, 0]], gauc: [[1, '#cdb8f5', 4.6, 4.35, 0.75, -0.02], [3, '#cdb8f5', 1.45, 2.8, 2.45, -7.8]],
    hry: [[1, '#a8e0b4', 3, 3.9, 0, -0.1]], hudba: [[3, '#f7b9c8', 3.7, 1.35, -0.05, 0]], zasedani: [[2, '#8fb4ee', 5.2, 4, 0, 0]], kava: [[2, '#e9c08c', 3.7, 2, 0.25, 0.55]], zelen: [[2, '#bfe3a4', 3.9, 1.9, -0.1, 0.35]], mapa: [[3, '#f5d98a', 1.8, 1.8, 0, 0]]
};

// Co překáží v chůzi [šířka, hloubka, x, z] a kde se dá věc používat [co člověk dělá, x, z, kam kouká, další]. První číslo je stupeň, od kterého to platí.
// Kam kouká: 0 k přední stěně, Math.PI dozadu, Math.PI / 2 doprava.
const ROOM_USE = (() => {
    const B = Math.PI, R = Math.PI / 2, sit = (...from) => ({ sit: 1, from });
    return {
        kuchyn: { block: [[1, 0.62, 1.1, -2.85, 1], [2, 0.66, 4.2, -2.85, -0.5], [3, 3, 1.3, 0.15, 0], [3, 0.56, 0.56, 2, 0]], use: [[1, 'coffee', -2.05, 1, -R], [2, 'mix', -2.05, -0.5, -R], [3, 'meet', 1.96, 0, -R, sit([0.86, 0], [0, 0.8])]] },
        sprchy: { block: [[1, 1.1, 1.1, -1.05, 0], [2, 1.02, 0.5, 0.05, -0.28], [3, 1.16, 1.2, 1.14, 0]], use: [[1, 'look', -1.05, 0.95, B], [2, 'look', 0.05, 0.5, B], [3, 'rest', 1.0, -0.1, 0, sit([0, 1.15])]] },
        gauc: { block: [[1, 2.3, 0.95, 0.1, 1.6], [2, 2.15, 0.5, -0.2, -2.95], [2, 0.84, 0.84, 0.15, -0.3], [1, 0.34, 0.34, 1.42, 1.85], [2, 0.95, 0.95, -1.5, 1.5], [2, 0.9, 0.95, -1.5, 0.2], [3, 1, 2.1, 2.6, -7.8]], use: [[1, 'rest', -0.4, 1.48, B, sit([0, -0.82])], [1, 'rest', 0.6, 1.48, B, sit([0, -0.82])], [2, 'rest', -1.45, 1.4, B - 0.5, sit([0.4, -0.75], [0, -0.8])], [2, 'rest', -1.4, 0.2, R + 0.35, sit([0.8, 0])], [3, 'rest', 2.35, -7.4, -R, sit([-0.8, 0])]] },
        hry: { block: [[1, 1.3, 0.8, 0.65, -1], [2, 2.3, 1.25, 0, 1.05], [3, 0.95, 1.5, -0.95, -1.1]], use: [[1, 'play', 0.65, -0.34, B], [1, 'play', 0.65, -1.68, 0], [2, 'play', -0.5, 1.95, B], [2, 'look', 0.8, 1.95, B - 0.3], [3, 'drive', -0.95, -0.72, B, { sit: 1, high: 0.1, from: [[0, 0.95], [-0.8, 0]] }]] },
        kocour: { block: [[1, 1.35, 1.6, 0.05, 0]], use: [[1, 'look', -1, 0.1, R]] },
        nastenka: { block: [], use: [[1, 'look', -1.4, 1.1, B]] },
        hudba: { block: [[1, 1.05, 0.55, -1.1, 0.25], [3, 2.15, 1.15, 0.6, 0.05]], use: [[1, 'look', -1.1, -0.4, 0], [3, 'talk', 0.35, -0.15, B, { from: [[0, -0.8]] }]] },
        vitrina: { block: [], use: [] },
        stul: { block: [[1, 3, 1.05, 0, 0], [2, 0.62, 1.2, -1.75, -0.45]], use: [] },
        zasedani: { block: [[1, 0.9, 0.5, -2.7, 1.9], [2, 4.2, 1.4, 0, 0], [2, 2.3, 0.3, 0, -2.2], [3, 0.7, 0.7, 1.6, 2.45]], use: [[1, 'write', -2.2, 2.35, Math.PI + 0.75], [2, 'point', 1.55, -1.85, 0.3], [3, 'look', 1.1, 2.05, 0.5]] },
        mapa: { block: [[3, 1.4, 1.4, 0, 0]], use: [[1, 'look', -4.4, -11.15, B], [2, 'look', -11, -1, -R], [3, 'look', -1.1, 0, R]] },
        zelen: { block: [[1, 0.6, 0.6, -1.5, 0.1], [2, 2.2, 0.45, 0.2, 0], [3, 0.9, 0.9, 1.35, 0.95]], use: [[1, 'look', -0.9, 0.6, -R]] },
        kava: { block: [[1, 1.1, 0.62, -0.75, 0], [2, 2.5, 0.62, 0, 0], [3, 0.8, 0.8, 1.75, 0.05]], use: [[1, 'pour', -0.75, 0.68, B], [2, 'coffee', 0.05, 1, B], [2, 'coffee', 0.9, 1, B], [3, 'look', 1.75, 0.95, B]] }
    };
})();

const ROOM_BUILD = {
    // --- PŘÍZEMÍ ---
    // Kuchyňka u levé zdi vedle stolu: konvice, celá linka, velký stůl přes ten dosavadní
    kuchyn(k, l) {
        const Q = ROOM_KIT, door = (x, c, w = 0.5) => k.box('solid', c, w, 0.66, 0.03, x, 0.12, 0.3).box('solid', Q.white, 0.16, 0.04, 0.03, x, 0.64, 0.33);
        Q.sub(k, -2.85, 0, -0.5, Math.PI / 2, () => {
            k.box('solid', '#ff9a3c', 1.08, 0.86, 0.58, -1.5, 0, 0).box('solid', Q.white, 1.14, 0.06, 0.66, -1.5, 0.86, 0.02); door(-1.77, '#ffb45e'); door(-1.23, '#ffb45e');
            k.cyl('solid', Q.red, 0.11, 0.15, 0.24, -1.72, 0.92, 0, 9).cyl('solid', Q.black, 0.05, 0.1, 0.05, -1.72, 1.16, 0, 8).box('solid', Q.black, 0.04, 0.18, 0.04, -1.9, 0.98, 0).box('solid', Q.red, 0.14, 0.05, 0.05, -1.55, 1.05, 0, 0, 0, 0.5); Q.mugs(k, -1.38, 0.92, 0.02, 3);
            k.box('solid', '#37a85c', 0.16, 0.18, 0.11, -1.02, 0.92, -0.14).box('solid', Q.gold, 0.1, 0.07, 0.012, -1.02, 0.97, -0.08).cyl('solid', Q.white, 0.07, 0.06, 0.1, -1.2, 0.92, -0.17, 8); // čaj a cukřenka
            if (l > 1) {
                k.box('solid', '#fff6e6', 3.3, 0.34, 0.03, -0.42, 0.92, -0.3); for (let i = 0; i < 11; i++) k.box('solid', i % 2 ? Q.teal : Q.gold, 0.14, 0.14, 0.012, -1.92 + i * 0.3, 1.02, -0.28); // obklad
                k.box('solid', Q.wood, 1.5, 0.05, 0.24, -1.15, 1.62, -0.2); for (let i = 0; i < 6; i++) k.cyl('solid', [Q.red, Q.white, Q.teal, Q.gold, Q.white, Q.pink][i], 0.07, 0.07, 0.13 + (i % 3) * 0.03, -1.78 + i * 0.21, 1.67, -0.2, 8); Q.plant(k, Q.orange, -0.52, 1.67, -0.2, 1.1); for (const x of [-1.8, -0.5]) k.box('solid', Q.dark, 0.04, 0.72, 0.04, x, 0.92, -0.28);
                k.add('solid', Q.steel, new k.T.CylinderGeometry(0.17, 0.5, 0.26, 4).rotateY(Math.PI / 4).scale(1, 1, 0.62), 0.15, 1.72, -0.1).box('solid', Q.steel, 0.24, 0.5, 0.2, 0.15, 1.84, -0.16).box('neon', '#fff0c0', 0.3, 0.02, 0.14, 0.15, 1.58, -0.08); // digestoř
                for (let i = 0; i < 4; i++) k.tube('solid', Q.white, 0.028, 0.03, -0.1 + i * 0.16, 0.82, 0.32, 'z', 7); k.box('solid', Q.white, 0.46, 0.03, 0.04, 0.15, 0.66, 0.34).box('solid', Q.pink, 0.2, 0.3, 0.02, 0.26, 0.4, 0.365).box('solid', '#e8c48a', 0.34, 0.03, 0.24, 0.78, 0.92, 0.06).box('solid', '#c9773a', 0.2, 0.1, 0.11, 0.8, 0.95, 0.06);
                k.box('solid', '#ff9a3c', 2.1, 0.86, 0.58, 0.1, 0, 0).box('solid', Q.white, 2.12, 0.06, 0.66, 0.1, 0.86, 0.02); door(-0.66, '#ffb45e'); door(0.9, '#ffb45e');
                k.box('solid', Q.black, 0.74, 0.62, 0.03, 0.15, 0.14, 0.3).box('neon', '#ffb347', 0.5, 0.28, 0.02, 0.15, 0.3, 0.32).box('solid', Q.black, 0.78, 0.02, 0.56, 0.15, 0.92, 0.02); // sporák
                for (const [x, z] of [[-0.03, 0.12], [0.33, -0.12]]) k.cyl('neon', '#ff5a3a', 0.11, 0.11, 0.02, x, 0.935, z, 10); k.cyl('solid', Q.blue, 0.14, 0.13, 0.17, 0.33, 0.95, -0.12, 10).cyl('solid', Q.black, 0.16, 0.14, 0.05, -0.03, 0.95, 0.12, 10).add('solid', Q.gold, new k.T.IcosahedronGeometry(0.05, 0), -0.03, 1, 0.12).box('solid', Q.black, 0.05, 0.03, 0.26, -0.03, 0.97, 0.36);
                k.box('solid', Q.steel, 0.5, 0.02, 0.4, -0.66, 0.92, 0.02).box('solid', Q.steel, 0.05, 0.26, 0.05, -0.66, 0.92, -0.2).box('solid', Q.steel, 0.05, 0.05, 0.2, -0.66, 1.16, -0.12); // dřez
                k.box('solid', Q.teal, 0.84, 1.95, 0.66, 1.66, 0, 0).box('solid', '#168f86', 0.8, 0.03, 0.02, 1.66, 1.28, 0.34).box('solid', Q.white, 0.05, 0.4, 0.05, 1.34, 1.42, 0.35).box('solid', Q.white, 0.05, 0.6, 0.05, 1.34, 0.55, 0.35).box('solid', Q.gold, 0.14, 0.12, 0.02, 1.7, 1.55, 0.34).box('solid', Q.pink, 0.12, 0.14, 0.02, 1.9, 1.45, 0.34); // lednice s magnety
            }
        });
        if (l > 2) {
            k.box('solid', '#a8622f', 3, 0.1, 1.3, 0.15, 0.79, 0).box('solid', Q.gold, 2.6, 0.012, 0.36, 0.15, 0.89, 0); for (const x of [-1.1, 1.4]) k.box('solid', '#7c431d', 0.14, 0.8, 1, x, 0, 0);
            Q.sub(k, 2, 0, 0, Math.PI / 2, () => Q.chair(k, '#e0a21c', 0, 0, 1));
            for (const [x, z] of [[-0.65, 0.42], [0.65, 0.42], [-0.65, -0.42], [0.65, -0.42], [1.4, 0]]) k.cyl('solid', Q.white, 0.16, 0.13, 0.03, x, 0.89, z, 7);
            for (const [x, z] of [[-0.65, 0.42], [0.65, 0.42], [-0.65, -0.42], [0.65, -0.42]]) k.cyl('solid', '#c9773a', 0.08, 0.08, 0.04, x + 0.03, 0.91, z, 7).box('solid', Q.green, 0.09, 0.03, 0.06, x - 0.07, 0.91, z + 0.03).cyl('solid', '#8fd3ff', 0.04, 0.032, 0.11, x + 0.24, 0.89, z * 0.75, 7).box('solid', Q.steel, 0.02, 0.01, 0.2, x - 0.22, 0.89, z); // jídlo, skleničky, příbory
            for (const x of [-0.45, 0.5]) k.cyl('solid', Q.white, 0.03, 0.04, 0.16, x, 0.9, 0, 7).cyl('neon', '#ffb347', 0.012, 0.02, 0.05, x, 1.06, 0, 5);
            k.cyl('solid', Q.blue, 0.26, 0.15, 0.13, 0.2, 0.9, 0, 9).add('solid', Q.red, new k.T.IcosahedronGeometry(0.09, 0), 0.12, 1.05, 0.04).add('solid', Q.green, new k.T.IcosahedronGeometry(0.09, 0), 0.28, 1.05, -0.04).cyl('solid', '#b5763f', 0.22, 0.22, 0.13, 0.88, 0.9, 0, 10).cyl('solid', Q.pink, 0.225, 0.225, 0.05, 0.88, 1.02, 0, 10);
        }
    },
    // Sprcha za sklem, šatna s lavicí, sauna s prosklenou stěnou
    sprchy(k, l) {
        const Q = ROOM_KIT;
        Q.sub(k, -0.15, 0, 0.3, 0, () => {
            for (let i = 0; i < 4; i++) k.box('solid', '#38cabd', 1, 0.025, 0.012, -0.9, 0.4 + i * 0.44, -0.78).box('solid', '#38cabd', 0.012, 0.025, 1, -1.38, 0.4 + i * 0.44, -0.3); k.box('solid', Q.white, 0.34, 0.03, 0.14, -1.14, 0.92, -0.71).cyl('solid', Q.orange, 0.04, 0.04, 0.15, -1.22, 0.95, -0.71, 7).cyl('solid', Q.violet, 0.035, 0.035, 0.12, -1.11, 0.95, -0.71, 7).cyl('solid', Q.steel, 0.08, 0.08, 0.01, -0.9, 0.12, -0.3, 8); for (const x of [-1.05, -0.78]) k.box('solid', Q.pink, 0.09, 0.04, 0.2, x, 0.03, 0.55, 0.1); // kachličky, mýdla, pantofle
            k.box('solid', Q.white, 1.1, 0.12, 1.1, -0.9, 0, -0.3).box('solid', Q.teal, 1.1, 2.05, 0.07, -0.9, 0.1, -0.82).box('solid', Q.teal, 0.07, 2.05, 1.1, -1.42, 0.1, -0.3).box('solid', Q.white, 1.1, 0.06, 0.02, -0.9, 1.35, -0.775).box('solid', Q.white, 0.02, 0.06, 1.1, -1.375, 1.35, -0.3);
            k.box('pane', '#bfefff', 0.04, 1.9, 1.06, -0.37, 0.12, -0.3).box('pane', '#bfefff', 0.52, 1.9, 0.04, -1.14, 0.12, 0.23).box('solid', Q.steel, 0.05, 2.02, 0.05, -0.37, 0.12, 0.23).box('solid', Q.steel, 1.08, 0.05, 0.05, -0.9, 2.1, 0.23).box('solid', Q.steel, 0.05, 0.05, 1.08, -0.37, 2.1, -0.3);
            k.box('solid', Q.steel, 0.05, 1.2, 0.05, -0.9, 0.85, -0.75).box('solid', Q.steel, 0.05, 0.05, 0.32, -0.9, 2, -0.62).cyl('solid', Q.steel, 0.07, 0.17, 0.07, -0.9, 1.9, -0.48, 10).cyl('solid', Q.red, 0.05, 0.05, 0.06, -0.72, 1.05, -0.74, 8).cyl('solid', Q.blue, 0.05, 0.05, 0.06, -1.08, 1.05, -0.74, 8).box('solid', Q.pink, 0.05, 0.72, 0.42, -0.33, 1.3, -0.3).box('solid', Q.orange, 0.7, 0.03, 0.42, -0.9, 0, 0.52);
        });
        if (l > 1) {
            ['#ff8a2b', '#2f7de0'].forEach((c, i) => { const x = -0.2 + i * 0.5; k.box('solid', c, 0.49, 1.85, 0.48, x, 0.06, -0.28).box('solid', Q.white, 0.24, 0.12, 0.02, x, 1.58, -0.03).box('solid', Q.black, 0.04, 0.22, 0.03, x + 0.16, 0.92, -0.03); });
            for (let i = 0; i < 2; i++) { const x = -0.2 + i * 0.5; for (let j = 0; j < 3; j++) k.box('solid', Q.black, 0.24, 0.018, 0.012, x, 0.22 + j * 0.06, -0.025); k.cyl('solid', Q.gold, 0.035, 0.035, 0.012, x - 0.12, 1.3, -0.03, 6); } Q.soft(k, Q.white, 0.26, 0.07, 0.2, 0.3, 2.01, -0.28, 0.03); k.box('solid', Q.black, 1, 0.06, 0.42, 0.05, 0, -0.28).box('solid', '#e8c48a', 0.4, 0.14, 0.34, -0.2, 1.91, -0.28).cyl('solid', Q.red, 0.14, 0.14, 0.1, 0.3, 1.91, -0.28, 9);
        }
        if (l > 2) {
            const x = 1.14, z = 0, w = 1.16, d = 1.2; k.box('solid', Q.dark, w, 0.1, d, x, 0, z).box('solid', Q.oak, w, 2, 0.08, x, 0.1, z - d / 2 + 0.04).box('solid', Q.oak, 0.08, 2, d, x - w / 2 + 0.04, 0.1, z).box('solid', Q.oak, 0.08, 0.95, d, x + w / 2 - 0.04, 0.1, z);
            for (let i = 0; i < 4; i++) k.box('solid', Q.wood, w - 0.16, 0.03, 0.03, x, 0.45 + i * 0.42, z - d / 2 + 0.09); k.box('pane', '#ffe2b8', w - 0.2, 1.9, 0.04, x, 0.1, z + d / 2 - 0.03); for (const s of [-1, 1]) k.box('solid', Q.dark, 0.1, 2.1, 0.1, x + s * (w / 2 - 0.05), 0, z + d / 2 - 0.05); k.box('solid', Q.dark, w, 0.1, 0.1, x, 2.05, z + d / 2 - 0.05).box('solid', Q.wood, 0.05, 0.4, 0.06, x + 0.1, 0.9, z + d / 2 + 0.01);
            k.box('solid', '#f0c88e', w - 0.16, 0.1, 0.5, x, 0.36, z - 0.28).box('solid', Q.wood, w - 0.3, 0.36, 0.06, x, 0.06, z - 0.1).box('solid', Q.black, 0.3, 0.4, 0.3, x + 0.34, 0.1, z + 0.36).box('neon', '#ff6a2b', 0.24, 0.06, 0.24, x + 0.34, 0.5, z + 0.36).add('solid', '#8f97ab', new k.T.IcosahedronGeometry(0.09, 0), x + 0.28, 0.58, z + 0.36).add('solid', '#6f778c', new k.T.IcosahedronGeometry(0.08, 0), x + 0.4, 0.57, z + 0.32).box('neon', '#ffb347', 0.5, 0.08, 0.05, x, 1.8, z - d / 2 + 0.12).cyl('solid', Q.wood, 0.11, 0.09, 0.16, x - 0.42, 0.1, z + 0.45, 8);
        }
    },
    // Gauč po tetě se záplatami, křesla s televizí, palanda v klidném rohu u pravé zdi
    gauc(k, l) {
        const Q = ROOM_KIT;
        Q.sub(k, 0.1, 0, 1.6, Math.PI, () => { Q.sofa(k, '#b04a8c', 2, '#c95fa3'); Q.soft(k, Q.orange, 0.42, 0.38, 0.17, -0.6, 0.47, -0.02, 0.08, 0.35, -0.3); Q.soft(k, Q.teal, 0.38, 0.36, 0.16, 0.62, 0.47, -0.02, 0.08, -0.3, -0.3); k.box('solid', Q.gold, 0.3, 0.02, 0.3, 0.2, 0.48, 0.16, 0.3).box('solid', Q.teal, 0.26, 0.26, 0.02, -0.5, 0.5, -0.25).box('solid', Q.teal, 0.3, 0.26, 0.03, 0.3, 0.5, -0.475).box('solid', Q.gold, 0.26, 0.24, 0.03, -0.45, 0.55, -0.475).box('solid', Q.white, 1.1, 0.035, 0.25, 0, 0.91, -0.36); for (const x of [-0.9, 0.9]) k.cyl('solid', Q.dark, 0.05, 0.04, 0.08, x, 0, 0.32, 6); });
        Q.lamp(k, Q.gold, 1.42, 1.85); // stojací lampa u gauče
        if (l > 1) {
            k.cyl('solid', Q.oak, 0.42, 0.42, 0.05, 0.15, 0.36, -0.3, 14).cyl('solid', Q.dark, 0.06, 0.22, 0.36, 0.15, 0, -0.3, 8).cyl('solid', Q.red, 0.14, 0.1, 0.1, 0.05, 0.41, -0.25, 8).cyl('solid', '#fff0c0', 0.13, 0.13, 0.03, 0.05, 0.49, -0.25, 7).box('solid', Q.black, 0.06, 0.03, 0.18, 0.32, 0.41, -0.2, 0.4).box('solid', Q.blue, 0.2, 0.02, 0.15, 0.2, 0.41, -0.52, 0.3); // stolek s popcornem
            [[-1.5, 1.5, Math.PI - 0.5, Q.blue, '#5a9bf0'], [-1.5, 0.2, Math.PI / 2 + 0.35, Q.orange, '#ffab5c']].forEach(([x, z, a, c, s]) => Q.sub(k, x, 0, z, a, () => Q.sofa(k, c, 0.86, s)));
            Q.sub(k, -0.2, 0, -2.95, 0, () => { Q.plant(k, Q.pink, 0.72, 0.48, 0.05, 1.3); for (const s of [-1, 1]) k.box('solid', Q.black, 0.13, 0.5, 0.16, s * 0.98, 0, 0).tube('solid', '#5b6380', 0.045, 0.02, s * 0.98, 0.36, 0.085, 'z', 8).tube('solid', '#5b6380', 0.05, 0.02, s * 0.98, 0.17, 0.085, 'z', 8); k.box('solid', Q.oak, 1.65, 0.42, 0.44, 0, 0.06, 0).box('solid', Q.dark, 0.76, 0.28, 0.02, -0.4, 0.13, 0.225).box('solid', Q.dark, 0.76, 0.28, 0.02, 0.4, 0.13, 0.225).box('solid', Q.black, 0.5, 0.04, 0.26, 0, 0.48, 0).box('solid', Q.black, 0.1, 0.12, 0.08, 0, 0.5, 0).box('solid', Q.black, 1.6, 0.92, 0.07, 0, 0.6, 0)
                .box('neon', '#4fb4ff', 1.5, 0.82, 0.02, 0, 0.65, 0.04).box('neon', '#4cc46a', 1.5, 0.26, 0.01, 0, 0.65, 0.055).box('neon', '#3b4260', 1.5, 0.16, 0.01, 0, 0.76, 0.06).box('neon', '#ff5a3a', 0.4, 0.2, 0.01, -0.2, 0.86, 0.065).box('neon', '#ffffff', 0.15, 0.2, 0.01, 0.08, 0.86, 0.065).box('neon', '#ffd23f', 0.2, 0.2, 0.01, 0.52, 1.2, 0.055); }); // v televizi jede závod tahačů
        }
        if (l > 2) Q.sub(k, 2.6, 0, -7.8, 0, () => {
            for (const x of [-0.45, 0.45]) for (const z of [-1, 1]) k.box('solid', Q.dark, 0.1, 2.3, 0.1, x, 0, z);
            [[0.22, Q.violet, '#a784ff'], [1.62, Q.teal, '#55d3c8']].forEach(([y, c, s]) => k.box('solid', Q.oak, 0.96, 0.12, 2.06, 0, y, 0).box('solid', Q.white, 0.86, 0.14, 1.94, 0, y + 0.1, 0).box('solid', c, 0.9, 0.08, 1.3, 0, y + 0.2, 0.3).box('solid', s, 0.91, 0.085, 0.2, 0, y + 0.2, -0.28).box('solid', '#ffffff', 0.6, 0.1, 0.34, 0, y + 0.23, -0.74));
            k.box('solid', Q.oak, 0.06, 0.18, 1.1, -0.47, 1.9, -0.4); for (let i = 0; i < 5; i++) k.box('solid', Q.oak, 0.05, 0.05, 0.4, -0.5, 0.35 + i * 0.3, 0.72); for (const z of [0.5, 0.94]) k.box('solid', Q.oak, 0.06, 1.95, 0.06, -0.5, 0, z); k.box('neon', '#ffe08a', 0.06, 0.12, 0.16, 0.36, 0.95, -0.85);
        });
    },
    // Stolní fotbálek, kulečník, závodní automat se sedačkou
    hry(k, l) {
        const Q = ROOM_KIT;
        k.box('solid', Q.blue, 1.25, 0.34, 0.74, 0.65, 0.58, -1).box('solid', '#3fbf63', 1.1, 0.02, 0.6, 0.65, 0.915, -1).box('solid', Q.white, 0.02, 0.01, 0.6, 0.65, 0.936, -1); for (const x of [0.12, 1.18]) k.box('solid', Q.black, 0.1, 0.58, 0.62, x, 0, -1);
        for (const s of [-1, 1]) k.box('solid', '#1f5fb8', 1.25, 0.1, 0.06, 0.65, 0.92, -1 + s * 0.35); for (let i = 0; i < 4; i++) { const x = 0.23 + i * 0.28; k.box('solid', Q.steel, 0.03, 0.03, 1.16, x, 1, -1 + (i % 2 ? 0.1 : -0.1)); for (const z of [-0.16, 0.16]) k.box('solid', i % 2 ? Q.red : Q.gold, 0.06, 0.18, 0.08, x, 0.93, -1 + z); k.box('solid', Q.black, 0.06, 0.06, 0.14, x, 0.985, -1 + (i % 2 ? 0.66 : -0.66)); } k.add('solid', '#ffffff', new k.T.IcosahedronGeometry(0.035, 0), 0.6, 0.97, -0.95); for (const s of [-1, 1]) { k.box('solid', Q.white, 0.02, 0.1, 0.2, 0.65 + s * 0.63, 0.8, -1); for (let i = 0; i < 4; i++) k.box('solid', i % 2 ? Q.red : Q.gold, 0.05, 0.05, 0.05, 0.5 + i * 0.1, 1.02, -1 + s * 0.35); } for (let i = 0; i < 4; i++) for (const z of [-0.16, 0.16]) k.add('solid', '#f1c9a5', new k.T.IcosahedronGeometry(0.035, 0), 0.23 + i * 0.28, 1.14, -1 + z);
        if (l > 1) {
            k.box('solid', '#8a3f1d', 2.3, 0.26, 1.25, 0, 0.58, 1.05).box('solid', '#19a06b', 2.06, 0.02, 1.01, 0, 0.835, 1.05); for (const s of [-1, 1]) { k.box('solid', '#a8522a', 2.3, 0.08, 0.12, 0, 0.82, 1.05 + s * 0.565).box('solid', '#a8522a', 0.12, 0.08, 1.01, s * 1.09, 0.82, 1.05); for (const x of [-0.95, 0.95]) k.box('solid', '#6b2f14', 0.18, 0.58, 0.18, x, 0, 1.05 + s * 0.45); for (const x of [-1, 0, 1]) k.cyl('solid', Q.black, 0.07, 0.07, 0.012, x, 0.852, 1.05 + s * 0.46, 5); }
            [[0.4, 0], [0.52, 0.07], [0.52, -0.07], [0.64, 0.14], [0.64, 0], [0.64, -0.14]].forEach(([x, z], i) => k.cyl('solid', [Q.gold, Q.red, Q.blue, Q.orange, Q.black, Q.violet][i], 0.04, 0.05, 0.08, x, 0.855, 1.05 + z, 6)); k.cyl('solid', '#ffffff', 0.04, 0.05, 0.08, -0.5, 0.855, 1.1, 6).box('solid', '#f0c88e', 0.95, 0.03, 0.03, -1.05, 0.91, 1.13, 0.06).box('solid', Q.gold, 0.1, 0.012, 0.05, 0.9, 0.9, 1.05 + 0.565).box('solid', Q.blue, 0.06, 0.05, 0.06, -0.3, 0.9, 1.05 - 0.565); for (const x of [-0.5, 0.5]) for (const s of [-1, 1]) k.cyl('solid', Q.gold, 0.02, 0.02, 0.01, x, 0.9, 1.05 + s * 0.565, 5);
        }
        if (l > 2) Q.sub(k, -0.95, 0, -1.1, 0, () => {
            k.box('solid', Q.red, 0.94, 0.12, 1.5, 0, 0, 0).box('solid', Q.red, 0.94, 1.1, 0.42, 0, 0.12, -0.52).box('solid', Q.red, 0.94, 0.9, 0.12, 0, 1.2, -0.66).box('solid', Q.gold, 0.96, 0.3, 0.5, 0, 1.94, -0.5).box('neon', '#ffffff', 0.76, 0.16, 0.02, 0, 2.01, -0.24);
            k.box('neon', '#4fb4ff', 0.8, 0.56, 0.03, 0, 1.3, -0.59).box('neon', '#3b4260', 0.5, 0.26, 0.02, 0, 1.3, -0.57).box('neon', '#ffffff', 0.05, 0.16, 0.02, 0, 1.32, -0.555).box('neon', '#ff5a3a', 0.18, 0.12, 0.02, 0.14, 1.33, -0.55).box('solid', Q.black, 0.8, 0.06, 0.34, 0, 1.2, -0.44); // obrazovka se silnicí
            for (let i = 0; i < 3; i++) k.cyl('neon', ['#ffd23f', '#7dffa8', '#ff5f95'][i], 0.035, 0.035, 0.03, -0.3 + i * 0.1, 1.26, -0.34, 7); for (const s of [-1, 1]) { k.box('solid', Q.gold, 0.02, 0.7, 0.24, s * 0.475, 0.35, -0.5, 0, 0.35).box('solid', Q.white, 0.02, 0.5, 0.12, s * 0.478, 0.4, -0.44, 0, 0.35); k.box('solid', Q.steel, 0.1, 0.05, 0.16, s * 0.13, 0.14, -0.22, 0, 0.5); }
            k.add('solid', Q.black, new k.T.TorusGeometry(0.17, 0.03, 5, 12), 0, 1.02, -0.24, -0.4).box('solid', Q.black, 0.06, 0.06, 0.2, 0, 0.96, -0.34).box('solid', Q.blue, 0.6, 0.2, 0.54, 0, 0.2, 0.34).box('solid', Q.blue, 0.6, 0.76, 0.14, 0, 0.34, 0.64).box('solid', Q.white, 0.14, 0.77, 0.15, 0, 0.34, 0.645).box('solid', Q.gold, 0.96, 0.06, 1.52, 0, 0.03, 0);
        });
    },
    // Kocourův koutek: pelíšek, škrabadlo, domeček. Kocour sám je v ROOM_MOVE, protože dýchá a hýbe ocasem.
    kocour(k, l) {
        const Q = ROOM_KIT; k.box('solid', '#ffd9e6', 1.35, 0.02, 1.6, 0.05, 0, 0);
        k.cyl('solid', Q.pink, 0.33, 0.35, 0.14, -0.27, 0.02, 0.46, 12).cyl('solid', '#ffe9b0', 0.25, 0.25, 0.02, -0.27, 0.15, 0.46, 12).cyl('solid', Q.blue, 0.1, 0.12, 0.07, -0.45, 0.02, -0.08, 9).cyl('solid', '#8a4b2a', 0.08, 0.08, 0.01, -0.45, 0.085, -0.08, 8).cyl('solid', Q.teal, 0.1, 0.12, 0.07, -0.45, 0.02, -0.36, 9).add('solid', Q.red, new k.T.IcosahedronGeometry(0.07, 0), 0.1, 0.09, 0.66);
        if (l > 1) { k.box('solid', Q.violet, 0.6, 0.08, 0.6, 0.32, 0.02, -0.45).cyl('solid', '#e3c48f', 0.09, 0.09, 1.15, 0.32, 0.1, -0.45, 9).box('solid', Q.violet, 0.56, 0.08, 0.5, 0.32, 1.25, -0.45).box('solid', '#b79bff', 0.48, 0.03, 0.42, 0.32, 1.33, -0.45).box('solid', Q.violet, 0.4, 0.07, 0.34, 0.1, 0.7, -0.42).box('solid', '#b08a52', 0.02, 0.26, 0.02, 0.56, 1, -0.24).add('solid', Q.gold, new k.T.IcosahedronGeometry(0.06, 0), 0.56, 0.96, -0.24); for (let i = 0; i < 3; i++) k.cyl('solid', '#c9a266', 0.1, 0.1, 0.05, 0.32, 0.25 + i * 0.3, -0.45, 9); }
        if (l > 2) { k.box('solid', Q.gold, 0.66, 0.52, 0.66, 0.37, 0.02, 0.4).box('solid', Q.black, 0.02, 0.3, 0.26, 0.035, 0.04, 0.4).box('solid', Q.black, 0.28, 0.24, 0.02, 0.37, 0.14, 0.735).box('solid', Q.white, 0.34, 0.03, 0.03, 0.37, 0.11, 0.745); for (const s of [-1, 1]) k.box('solid', Q.red, 0.5, 0.06, 0.8, 0.37 + s * 0.19, 0.64, 0.4, 0, 0, -s * 0.62); k.add('solid', Q.gold, new k.T.CylinderGeometry(0.01, 0.33, 0.27, 4, 1).rotateY(Math.PI / 4).scale(1.4, 1, 1.4), 0.37, 0.67, 0.4).box('solid', Q.pink, 0.02, 0.1, 0.12, 0.03, 0.38, 0.4); }
    },
    // Stěna vzpomínek: korek, rám s pohledy, mapa cest s vlaječkami. Visí na zadní zdi, y = 0 je spodní hrana.
    nastenka(k, l) {
        const Q = ROOM_KIT, frame = (x, w, h, c, in_) => k.box('solid', c, w, h, 0.07, x, 0, 0.12).box('solid', in_, w - 0.14, h - 0.14, 0.02, x, 0.07, 0.16);
        frame(-1.45, 1.35, 1.05, Q.dark, '#d9a05f'); [[-1.85, 0.6, Q.white, 0.1], [-1.45, 0.66, '#7cc7ff', -0.08], [-1.06, 0.6, '#ffe08a', 0.06], [-1.8, 0.2, '#ff9ab8', -0.06], [-1.4, 0.18, Q.white, 0.05], [-1.04, 0.2, '#9be3a8', -0.1]].forEach(([x, y, c, a], i) => k.box('solid', c, 0.3, 0.3, 0.012, x, y, 0.178, 0, 0, a).box('solid', [Q.red, Q.blue, Q.green][i % 3], 0.05, 0.05, 0.03, x, y + 0.25, 0.19)); k.box('solid', Q.orange, 0.18, 0.1, 0.01, -1.45, 0.72, 0.19);
        if (l > 1) { frame(0, 1.3, 1.05, Q.gold, '#25408a'); for (let i = 0; i < 9; i++) { const x = -0.38 + (i % 3) * 0.38, y = 0.12 + Math.floor(i / 3) * 0.28; k.box('solid', ['#58b8ff', '#ffb45e', '#8ee08f', '#ff8fb0', '#ffe08a', '#a784ff', '#62dccf', '#ff7f6a', '#cfe6ff'][i], 0.33, 0.23, 0.012, x, y, 0.178).box('solid', [Q.green, Q.red, Q.blue, Q.white][i % 4], i % 2 ? 0.1 : 0.33, i % 2 ? 0.15 : 0.08, 0.008, x, y, 0.188); } }
        if (l > 2) { frame(1.48, 1.55, 1.05, Q.dark, '#8fd3ff'); Q.flat(k, '#fff0c4', Q.cesko.map(([a, b]) => [a - 15.45, (b - 49.8) * 1.5]), 1.48, 0.53, 0.176, 0.19); [[14.4, 50.08, Q.red], [16.6, 49.2, Q.blue], [18.2, 49.8, Q.gold], [13.4, 49.75, Q.green], [14.5, 48.98, Q.pink], [15.8, 50.2, Q.orange], [17.25, 49.6, Q.violet], [14, 50.65, Q.teal]].forEach(([a, b, c]) => { const x = 1.48 + (a - 15.45) * 0.19, y = 0.53 + (b - 49.8) * 1.5 * 0.19; k.box('solid', Q.black, 0.014, 0.13, 0.014, x, y, 0.19).box('solid', c, 0.1, 0.06, 0.012, x + 0.05, y + 0.08, 0.19); }); }
    },
    // Hudební koutek u přední zdi: rádio, gramofon s deskami, pódium
    hudba(k, l) {
        const Q = ROOM_KIT;
        Q.sub(k, -1.1, 0, 0.25, Math.PI, () => {
            k.box('solid', Q.teal, 1.05, 0.62, 0.48, 0, 0.1, 0).box('solid', Q.white, 1.1, 0.05, 0.54, 0, 0.72, 0); for (const x of [-0.44, 0.44]) k.box('solid', Q.dark, 0.07, 0.1, 0.4, x, 0, 0);
            k.box('solid', Q.red, 0.42, 0.26, 0.17, -0.28, 0.77, 0).box('solid', '#ffe9b0', 0.18, 0.18, 0.02, -0.37, 0.81, 0.09).box('neon', '#ffd23f', 0.14, 0.06, 0.02, -0.17, 0.92, 0.09).cyl('solid', Q.white, 0.03, 0.03, 0.04, -0.2, 0.8, 0.1, 7).box('solid', Q.steel, 0.02, 0.34, 0.02, -0.12, 1, -0.05, 0, 0, -0.35).box('solid', Q.black, 0.3, 0.03, 0.03, -0.28, 1.07, 0);
            if (l > 1) { for (let i = 0; i < 9; i++) k.box('solid', [Q.red, Q.gold, Q.blue, Q.pink, Q.white, Q.violet, Q.orange, Q.green, Q.black][i], 0.045, 0.38, 0.4, -0.4 + i * 0.1, 0.2, 0.06); k.box('solid', '#8a3f1d', 0.5, 0.13, 0.44, 0.24, 0.77, 0).add('solid', Q.gold, new k.T.CylinderGeometry(0.26, 0.035, 0.44, 10, 1, true), 0.33, 1.24, -0.06, 0.75).add('solid', '#e09a10', new k.T.CylinderGeometry(0.255, 0.03, 0.44, 10, 1, true).scale(-1, 1, 1), 0.33, 1.24, -0.06, 0.75).box('solid', Q.gold, 0.04, 0.24, 0.04, 0.33, 0.9, -0.2).box('solid', Q.steel, 0.02, 0.02, 0.2, 0.4, 0.95, 0.02); }
        });
        if (l > 2) {
            k.box('solid', '#8a3f1d', 2.15, 0.16, 1.15, 0.6, 0, 0.05).box('solid', '#b35a2b', 2.07, 0.02, 1.07, 0.6, 0.16, 0.05).box('neon', '#ffd23f', 2.15, 0.04, 0.02, 0.6, 0.06, -0.535); k.box('solid', Q.black, 0.5, 0.48, 0.3, 0.33, 0.18, 0.42).box('solid', '#4a5070', 0.42, 0.3, 0.02, 0.33, 0.21, 0.265); for (let i = 0; i < 4; i++) k.cyl('solid', Q.gold, 0.02, 0.02, 0.02, 0.2 + i * 0.09, 0.66, 0.34, 5); for (let i = 0; i < 7; i++) k.add('neon', ['#ffd23f', '#ff5f95', '#7dffa8', '#8fd3ff'][i % 4], new k.T.IcosahedronGeometry(0.045, 0), -0.36 + i * 0.32, 0.12, 0.64); // zesilovač a světýlka
            k.cyl('solid', Q.black, 0.14, 0.16, 0.03, 0.35, 0.18, -0.38, 9).box('solid', Q.steel, 0.03, 1.28, 0.03, 0.35, 0.2, -0.38).add('solid', Q.black, new k.T.IcosahedronGeometry(0.065, 0), 0.35, 1.52, -0.38); // mikrofon
            k.tube('solid', Q.red, 0.24, 0.3, 1.25, 0.43, 0.25, 'z', 10).tube('solid', Q.white, 0.2, 0.31, 1.25, 0.43, 0.25, 'z', 10).cyl('solid', Q.red, 0.15, 0.15, 0.16, 0.95, 0.68, 0.18, 9).cyl('solid', Q.white, 0.14, 0.14, 0.01, 0.95, 0.84, 0.18, 9).box('solid', Q.steel, 0.03, 0.5, 0.03, 0.95, 0.18, 0.18).box('solid', Q.steel, 0.03, 1, 0.03, 1.5, 0.18, 0.15).cyl('solid', Q.gold, 0.02, 0.22, 0.04, 1.5, 1.17, 0.15, 10); // bubny
            Q.sub(k, -0.15, 0.2, 0.35, 0.35, () => k.tube('solid', Q.orange, 0.19, 0.09, 0, 0.19, 0, 'z', 10).tube('solid', Q.orange, 0.14, 0.09, 0, 0.44, 0, 'z', 10).tube('solid', Q.black, 0.06, 0.1, 0, 0.33, 0, 'z', 8).box('solid', Q.dark, 0.06, 0.6, 0.05, 0, 0.55, 0).box('solid', Q.black, 0.11, 0.15, 0.05, 0, 1.13, 0)); // kytara
        }
    },
    // Vitrína na zadní zdi, y = 0 je spodní hrana: každá vysloužená věc má na polici pořád stejné místo
    vitrina(k, ids = []) {
        const Q = ROOM_KIT, w = 2.95, d = 0.36, z = 0.27; k.box('solid', '#24407f', w, 1.5, 0.05, 0, 0, 0.09).box('solid', Q.gold, w + 0.04, 0.07, d, 0, 0, z).box('solid', Q.gold, w + 0.04, 0.07, d, 0, 1.46, z).box('neon', '#fff3cf', w - 0.2, 0.03, 0.08, 0, 1.425, z + 0.1);
        for (const x of [-1, 1]) k.box('solid', Q.gold, 0.05, 1.42, d, x * (w / 2 - 0.02), 0.05, z); for (const y of [0.49, 0.97]) k.box('solid', '#bfe3ff', w - 0.08, 0.03, d - 0.04, 0, y, z); k.add('pane', '#d9f0ff', new k.T.PlaneGeometry(w - 0.1, 1.4), 0, 0.76, z + d / 2 - 0.01);
        Object.keys(PRIZE_BUILD).forEach((id, i) => { if (ids.includes(id)) Q.sub(k, -1.2 + (i % 6) * 0.48, [1, 0.52, 0.07][Math.floor(i / 6)], 0.27, 0, () => PRIZE_BUILD[id](k)); });
    },

    // --- VEDENÍ ---
    // Stůl majitele: nový stůl obalí ten dosavadní, pak přibude rohové křídlo a nakonec ořech se zlatem
    stul(k, l) {
        const Q = ROOM_KIT, top = l > 2 ? '#6e3518' : '#d08a45', body = l > 2 ? '#4f230e' : '#a8622f', line = l > 2 ? Q.gold : '#e9b071';
        Q.sub(k, 0, 0, 0, Math.PI, () => { // −z je strana pro návštěvu
            k.box('solid', top, 3, 0.09, 1.07, 0, 0.795, 0).box('solid', body, 2.9, 0.78, 0.06, 0, 0.02, -0.47); for (const s of [-1, 1]) k.box('solid', body, 0.5, 0.78, 0.92, s * 1.2, 0.02, 0.02); for (const x of [-0.95, 0, 0.95]) k.box('solid', line, 0.84, 0.03, 0.02, x, 0.64, -0.51).box('solid', line, 0.84, 0.03, 0.02, x, 0.14, -0.51); for (let i = 0; i < 3; i++) k.box('solid', line, 0.2, 0.04, 0.03, 1.2, 0.18 + i * 0.22, 0.49);
            k.box('solid', '#1c6b4a', 0.66, 0.012, 0.42, 0, 0.885, 0.22).cyl('solid', Q.gold, 0.09, 0.1, 0.03, -1.15, 0.885, -0.2, 9).box('solid', Q.gold, 0.03, 0.34, 0.03, -1.15, 0.9, -0.2).tube('neon', '#2fd08a', 0.08, 0.34, -1.15, 1.27, -0.14, 'x', 8).box('solid', Q.gold, 0.5, 0.11, 0.05, 0.85, 0.885, -0.42, 0, 0.3); // lampa a jmenovka
            k.cyl('solid', Q.black, 0.05, 0.045, 0.12, 0.55, 0.885, 0.3, 8); for (let i = 0; i < 3; i++) k.box('solid', [Q.red, Q.blue, Q.gold][i], 0.014, 0.2, 0.014, 0.53 + i * 0.02, 0.9, 0.3, 0, 0, (i - 1) * 0.15); k.box('solid', Q.gold, 0.24, 0.2, 0.03, -0.72, 0.89, 0.3, Math.PI - 0.3, 0.15).box('solid', '#8fd3ff', 0.18, 0.14, 0.01, -0.725, 0.92, 0.322, Math.PI - 0.3, 0.15).box('solid', Q.white, 0.26, 0.05, 0.34, 1.15, 0.885, 0.2, 0.1).box('solid', Q.teal, 0.25, 0.03, 0.33, 1.15, 0.935, 0.2, -0.08); // tužky, fotka, složky
            if (l > 1) { k.box('solid', top, 0.66, 0.09, 1.3, 1.75, 0.795, 0.45).box('solid', body, 0.58, 0.78, 1.15, 1.75, 0.02, 0.45).box('solid', line, 0.02, 0.04, 0.9, 2.05, 0.64, 0.45).box('solid', line, 0.02, 0.04, 0.9, 2.05, 0.14, 0.45).box('solid', '#8fd3ff', 0.5, 0.015, 0.7, 1.75, 0.885, 0.35, 0.12).box('solid', '#fff0c4', 0.3, 0.018, 0.36, 1.72, 0.887, 0.32, 0.12).tube('solid', Q.white, 0.05, 0.5, 1.68, 0.94, 0.88, 'x', 7).tube('solid', Q.white, 0.05, 0.5, 1.72, 0.94, 0.99, 'x', 7).box('solid', Q.red, 0.06, 0.1, 0.06, 1.95, 0.89, 0.1); }
            if (l > 2) { Q.soft(k, '#2a1a14', 0.78, 0.98, 0.16, 0, 0.5, 1.33, 0.07); Q.soft(k, '#5a3323', 0.6, 0.34, 0.1, 0, 1.06, 1.22, 0.05); Q.soft(k, '#5a3323', 0.6, 0.36, 0.1, 0, 0.66, 1.23, 0.05); for (const s of [-1, 1]) Q.soft(k, '#2a1a14', 0.12, 0.1, 0.46, s * 0.36, 0.62, 1.02, 0.05); k.box('solid', Q.gold, 0.78, 0.05, 0.14, 0, 1.45, 1.33).box('solid', Q.gold, 3.02, 0.03, 0.02, 0, 0.82, -0.54); k.box('solid', Q.dark, 0.4, 0.07, 0.16, 0.25, 0.885, -0.4).box('solid', Q.red, 0.12, 0.13, 0.13, 0.36, 0.97, -0.4).box('solid', Q.gold, 0.22, 0.14, 0.13, 0.19, 0.95, -0.4); }
        });
    },
    // Zasedačka: tabule na stojanu, dlouhý stůl s plátnem, dalekohled k oknu a model dvora uprostřed stolu
    zasedani(k, l) {
        const Q = ROOM_KIT;
        Q.sub(k, -2.75, 0, 1.85, 0.75, () => { for (const s of [-1, 1]) k.box('solid', Q.oak, 0.06, 1.95, 0.06, s * 0.38, 0, 0.02, 0, 0, s * -0.06); k.box('solid', Q.oak, 0.06, 1.8, 0.06, 0, 0, -0.3, 0, 0.16).box('solid', Q.white, 0.95, 1.15, 0.04, 0, 0.78, 0.07).box('solid', Q.blue, 1, 0.07, 0.07, 0, 1.92, 0.07).box('solid', Q.orange, 0.3, 0.26, 0.01, 0, 1.15, 0.095).box('solid', Q.orange, 0.24, 0.2, 0.01, 0, 1.4, 0.095); for (const s of [-1, 1]) k.box('solid', Q.orange, 0.07, 0.1, 0.01, s * 0.08, 1.58, 0.095, 0, 0, s * 0.3).box('solid', Q.black, 0.03, 0.04, 0.012, s * 0.05, 1.5, 0.098); k.box('solid', Q.red, 0.5, 0.03, 0.01, 0, 1.75, 0.095); }); // na tabuli je kocour
        if (l > 1) {
            for (const x of [-1.25, 0, 1.25]) for (const s of [-1, 1]) k.cyl('solid', '#bfe3ff', 0.045, 0.035, 0.12, x + 0.27, 0.915, s * 0.46, 7).box('solid', Q.gold, 0.02, 0.012, 0.18, x + 0.18, 0.925, s * 0.48, 0.3); k.box('solid', Q.steel, 0.34, 0.02, 0.24, 1.65, 0.915, 0.05, -1.3).box('solid', Q.steel, 0.02, 0.24, 0.34, 1.78, 0.93, 0.02, 0.27, 0, -0.2).cyl('solid', '#8fd3ff', 0.07, 0.085, 0.22, -1.45, 0.915, 0, 9).cyl('solid', Q.white, 0.05, 0.05, 0.03, -1.45, 1.135, 0, 8); // skleničky, tužky, notebook, džbán
            k.box('solid', '#3d6fe0', 4.2, 0.03, 1.4, 0, 0.885, 0).box('solid', '#24407f', 4.2, 0.1, 1.4, 0, 0.79, 0).box('solid', '#1b2d5e', 0.5, 0.79, 0.9, -1.75, 0, 0).box('solid', '#1b2d5e', 0.5, 0.79, 0.9, 1.75, 0, 0);
            for (const x of [-1.25, 0, 1.25]) for (const s of [-1, 1]) k.box('solid', '#ffffff', 0.3, 0.012, 0.22, x, 0.915, s * 0.48); k.box('solid', Q.white, 0.34, 0.14, 0.3, -1.85, 0.915, 0).cyl('neon', '#9fe0ff', 0.05, 0.05, 0.02, -1.85, 1.05, 0, 8);
            Q.sub(k, 0, 0, -2.2, 0, () => { for (const s of [-1, 1]) k.box('solid', Q.steel, 0.07, 2.3, 0.07, s * 1.1, 0, 0).box('solid', Q.steel, 0.07, 0.05, 0.5, s * 1.1, 0, 0); k.box('solid', Q.black, 2.34, 0.12, 0.14, 0, 2.25, 0).box('solid', '#ffffff', 2.14, 1.5, 0.03, 0, 0.76, 0).box('neon', '#7fd0ff', 1.96, 1.3, 0.01, 0, 0.86, 0.02).box('neon', '#ffe08a', 1.96, 0.32, 0.01, 0, 0.86, 0.026).box('neon', '#3aa0e8', 1.96, 0.22, 0.01, 0, 1.18, 0.026).box('neon', '#ffd23f', 0.24, 0.24, 0.01, 0.65, 1.75, 0.026).box('neon', '#ff5f95', 0.62, 0.14, 0.01, -0.5, 1.42, 0.03).box('neon', '#8a5a3a', 0.05, 0.5, 0.01, -0.5, 0.95, 0.03).box('neon', '#37a85c', 0.5, 0.1, 0.01, 0.55, 1.22, 0.03); }); // fotka z dovolené: pláž se slunečníkem
        }
        if (l > 2) {
            k.box('solid', '#4cba62', 1.5, 0.05, 0.62, 0, 0.915, 0).box('solid', '#565f80', 1.5, 0.01, 0.15, 0, 0.965, 0.16); for (let i = 0; i < 4; i++) k.box('solid', ['#ffb347', '#ffd166', '#5b8cff', '#ff6bb5'][i], 0.24, 0.09, 0.24, 0.1, 0.965 + i * 0.09, -0.12); k.box('solid', '#dfe5f2', 0.42, 0.14, 0.26, -0.45, 0.965, -0.14).box('solid', Q.orange, 0.44, 0.03, 0.28, -0.45, 1.1, -0.14).box('solid', Q.teal, 0.3, 0.12, 0.24, 0.55, 0.965, -0.14); [[-0.35, Q.red], [0.05, Q.white], [0.45, Q.blue]].forEach(([x, c]) => k.box('solid', c, 0.17, 0.08, 0.07, x, 0.98, 0.16)); for (const x of [-0.68, 0.33, 0.7]) k.rock('solid', '#1f8a48', 0.06, 0.16, x, 0.965, -0.2, 5);
            Q.sub(k, 1.6, 0, 2.45, -0.3, () => { for (let i = 0; i < 3; i++) { const a = i * 2.1; k.box('solid', Q.dark, 0.05, 1.25, 0.05, Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17, 0, -Math.cos(a) * 0.28, Math.sin(a) * 0.28); } k.cyl('solid', Q.gold, 0.07, 0.07, 0.12, 0, 1.18, 0, 8).add('solid', Q.blue, new k.T.CylinderGeometry(0.1, 0.08, 0.66, 10), 0, 1.36, 0.1, Math.PI / 2 + 0.12).add('solid', Q.gold, new k.T.CylinderGeometry(0.11, 0.11, 0.06, 10), 0, 1.33, 0.44, Math.PI / 2 + 0.12).add('solid', Q.black, new k.T.CylinderGeometry(0.045, 0.045, 0.2, 8), 0, 1.41, -0.31, Math.PI / 2 + 0.12); });
        }
    },
    // Mapy: k = podlaha (glóbus v rohu vpravo vpředu). Mapy na zdi staví ROOM_WALL níž.
    mapa(k, l) { const Q = ROOM_KIT; if (l > 2) { k.cyl('solid', '#24407f', 0.7, 0.72, 0.06, 0, 0, 0, 16).cyl('solid', Q.gold, 0.5, 0.56, 0.08, 0, 0.06, 0, 16).cyl('solid', '#7c431d', 0.12, 0.3, 0.46, 0, 0.14, 0, 12).add('solid', Q.gold, new k.T.TorusGeometry(0.72, 0.03, 4, 18, Math.PI * 1.1), 0, 1.3, 0, 0, 0, -Math.PI * 0.67); } },
    // Zeleň za stolem Simony: fíkus, zelená stěna, akvárium ve tvaru válce
    zelen(k, l) {
        const Q = ROOM_KIT, leaf = (c, r, x, y, z) => k.add('solid', c, new k.T.OctahedronGeometry(r, 0), x, y, z, 0.4, x * 3, 0.3);
        Q.pot(k, Q.orange, 0.3, 0.42, -1.55, 0.2); k.box('solid', Q.dark, 0.07, 1, 0.07, -1.55, 0.4, 0.2, 0, 0, 0.06).box('solid', Q.dark, 0.05, 0.5, 0.05, -1.42, 0.85, 0.24, 0, 0, -0.5); [['#2f9e55', 0.34, -1.6, 1.55, 0.2], ['#48bd6b', 0.27, -1.33, 1.42, 0.32], ['#258548', 0.26, -1.82, 1.32, 0.1], ['#5fd07f', 0.22, -1.55, 1.85, 0.26], ['#2f9e55', 0.24, -1.45, 1.25, -0.02], ['#48bd6b', 0.22, -1.8, 1.62, 0.36], ['#5fd07f', 0.18, -1.25, 1.68, 0.12]].forEach(a => leaf(...a));
        if (l > 1) { k.box('solid', Q.white, 2.2, 0.32, 0.45, 0.2, 0, 0).box('solid', Q.dark, 2.1, 1.85, 0.12, 0.2, 0.32, -0.08).box('solid', '#2a8f4c', 2, 1.75, 0.1, 0.2, 0.37, 0.02); const c = ['#37b25c', '#6fd36a', '#1f7d44', '#9be36a']; for (let i = 0; i < 24; i++) k.add('solid', c[(i * 5 + (i >> 2)) % 4], new k.T.TetrahedronGeometry(0.22 + (i % 3) * 0.03), -0.62 + (i % 6) * 0.33 + (Math.floor(i / 6) % 2) * 0.1, 0.62 + Math.floor(i / 6) * 0.44, 0.1, i, i * 2, 0); for (const [x, y, q] of [[-0.4, 0.9, Q.pink], [0.5, 1.3, Q.gold], [0, 1.72, Q.white], [0.95, 0.75, Q.pink], [-0.55, 1.55, Q.gold], [0.9, 1.85, Q.violet]]) k.add('solid', q, new k.T.OctahedronGeometry(0.09, 0), x, y, 0.24); }
        if (l > 2) { const x = 1.35, z = 0.95; k.cyl('solid', '#24407f', 0.45, 0.47, 0.5, x, 0, z, 16).cyl('neon', '#37a9e0', 0.3, 0.3, 1.2, x, 0.55, z, 10).cyl('pane', '#bfefff', 0.41, 0.41, 1.22, x, 0.53, z, 12).cyl('solid', '#ffe0a0', 0.4, 0.4, 0.06, x, 0.5, z, 10).cyl('solid', '#24407f', 0.45, 0.45, 0.14, x, 1.75, z, 16).cyl('solid', Q.gold, 0.46, 0.46, 0.03, x, 1.73, z, 16); for (const [a, h] of [[0.3, 0.5], [0.7, 0.34], [2.4, 0.6], [4.1, 0.42]]) k.box('neon', '#3fd07a', 0.05, h, 0.03, x + Math.cos(a) * 0.35, 0.56, z + Math.sin(a) * 0.35, a); }
    },
    // Káva pro návštěvy: kávovar, bar se stoličkami, pražírna
    kava(k, l) {
        const Q = ROOM_KIT, c = '#c0392f';
        k.box('solid', '#7c431d', 1.1, 0.92, 0.58, -0.75, 0, 0).box('solid', '#f0c88e', 1.16, 0.07, 0.68, -0.75, 0.92, 0).box('solid', c, 0.72, 0.42, 0.42, -0.78, 1.06, -0.02).box('solid', Q.steel, 0.76, 0.06, 0.48, -0.78, 1.48, -0.02).box('solid', Q.steel, 0.76, 0.05, 0.5, -0.78, 1, -0.02).box('solid', Q.black, 0.6, 0.16, 0.02, -0.78, 1.14, -0.24).box('solid', Q.gold, 0.3, 0.08, 0.02, -0.78, 1.32, 0.2).box('solid', Q.black, 0.56, 0.13, 0.02, -0.78, 1.12, 0.2).box('neon', '#ffb347', 0.44, 0.04, 0.02, -0.78, 1.16, 0.205).box('neon', '#7dffa8', 0.06, 0.05, 0.02, -0.5, 1.33, -0.24); for (const x of [-0.95, -0.62]) k.cyl('solid', Q.black, 0.05, 0.05, 0.07, x, 1.2, -0.28, 7).box('solid', Q.black, 0.04, 0.03, 0.18, x, 1.22, -0.38); Q.mugs(k, -1, 1.54, -0.05, 4); for (const x of [-0.95, -0.62]) k.box('solid', Q.steel, 0.07, 0.08, 0.08, x, 1.28, 0.22).box('solid', Q.black, 0.04, 0.03, 0.16, x, 1.28, 0.33).cyl('solid', Q.white, 0.045, 0.035, 0.07, x, 1.05, 0.24, 7); k.box('solid', Q.steel, 0.025, 0.24, 0.025, -0.45, 1.1, 0.24, 0, 0, 0.2).tube('solid', Q.white, 0.05, 0.02, -1.06, 1.38, 0.2, 'z', 9).box('solid', Q.red, 0.01, 0.04, 0.01, -1.06, 1.38, 0.215, 0, 0, 0.5);
        if (l > 1) {
            k.box('solid', '#7c431d', 1.42, 0.92, 0.58, 0.5, 0, 0).box('solid', '#f0c88e', 1.48, 0.07, 0.68, 0.5, 0.92, 0); for (let i = 0; i < 5; i++) k.box('solid', i % 2 ? '#a8622f' : Q.gold, 0.42, 0.6, 0.02, -1.02 + i * 0.5, 0.18, 0.3); for (const x of [0.05, 0.9]) k.cyl('solid', Q.black, 0.17, 0.19, 0.03, x, 0, 0.55, 7).box('solid', Q.steel, 0.05, 0.6, 0.05, x, 0.03, 0.55).cyl('solid', c, 0.18, 0.16, 0.08, x, 0.62, 0.55, 8).tube('solid', Q.gold, 0.13, 0.02, x, 0.26, 0.55, 'x', 8);
            k.cyl('solid', Q.white, 0.22, 0.16, 0.05, 0.3, 0.99, -0.05, 8).cyl('solid', '#8a4b2a', 0.17, 0.17, 0.12, 0.3, 1.04, -0.05, 8).cyl('solid', Q.pink, 0.175, 0.175, 0.04, 0.3, 1.16, -0.05, 8); for (const x of [0.72, 0.95]) k.cyl('solid', Q.blue, 0.075, 0.06, 0.13, x, 0.99, 0.08, 8).cyl('solid', '#ffffff', 0.03, 0.08, 0.07, x, 1.12, 0.08, 7);
        }
        if (l > 2) Q.sub(k, 1.75, 0, 0.05, 0, () => { for (const x of [-0.26, 0.26]) k.box('solid', Q.black, 0.08, 0.7, 0.5, x, 0, 0); k.tube('solid', c, 0.34, 0.62, 0, 0.95, 0, 'z', 12).tube('solid', Q.gold, 0.35, 0.05, 0, 0.95, 0.3, 'z', 12).tube('solid', Q.black, 0.24, 0.02, 0, 0.95, 0.33, 'z', 12).tube('neon', '#ffb347', 0.16, 0.02, 0, 0.95, 0.345, 'z', 10).cyl('solid', Q.gold, 0.25, 0.08, 0.28, 0, 1.26, -0.08, 10).cyl('solid', '#5a2f18', 0.22, 0.22, 0.02, 0, 1.53, -0.08, 9).cyl('solid', Q.steel, 0.07, 0.07, 1, 0.26, 1.2, -0.22, 8).cyl('solid', Q.gold, 0.3, 0.26, 0.08, 0, 0.42, 0.38, 12).cyl('solid', '#5a2f18', 0.26, 0.26, 0.02, 0, 0.49, 0.38, 10); });
    }
};
// Nábytek má oblé hrany, stavba výš se o to nemusí starat
for (const id in ROOM_BUILD) { const build = ROOM_BUILD[id]; ROOM_BUILD[id] = (k, x) => build(ROOM_KIT.kit(k), x); }

// Tohle patří na zeď a zmizí s ní, když se kamera podívá z druhé strany: [stěna, x podél stěny, výška, stavba]
const ROOM_WALL = {
    mapa: [
        [2, 0, 0.06, k => { const Q = ROOM_KIT; k.box('solid', Q.dark, 2.5, 1.35, 0.06, 0, 0, 0.12).box('solid', '#8fd3ff', 2.36, 1.21, 0.02, 0, 0.07, 0.15); Q.flat(k, '#ffe9b0', Q.cesko.map(([a, b]) => [a - 15.45, (b - 49.8) * 1.5]), 0, 0.68, 0.165, 0.3); [[14.4, 50.08], [16.6, 49.2], [18.2, 49.8], [13.4, 49.75]].forEach(([a, b], i) => k.box('solid', i ? Q.red : Q.orange, 0.09, 0.09, 0.02, (a - 15.45) * 0.3, 0.64 + (b - 49.8) * 0.45, 0.17)); const go = (a, b) => { const x = (b[0] - a[0]) * 0.3, y = (b[1] - a[1]) * 0.45; k.box('solid', Q.blue, Math.hypot(x, y), 0.035, 0.01, ((a[0] + b[0]) / 2 - 15.45) * 0.3, 0.665 + ((a[1] + b[1]) / 2 - 49.8) * 0.45, 0.17, 0, 0, Math.atan2(y, x)); }; go([13.4, 49.75], [14.4, 50.08]); go([14.4, 50.08], [16.6, 49.2]); go([16.6, 49.2], [18.2, 49.8]); }],
        [3, -4.2, 0.12, k => { const Q = ROOM_KIT, s = 0.073, X = a => (a - 16.5) * s, Y = b => 1.14 + (b - 53) * s * 1.35 * 0.72; k.box('solid', Q.dark, 4.1, 2.3, 0.06, 0, 0, 0.12).box('solid', '#3f9fe8', 3.94, 2.14, 0.02, 0, 0.08, 0.15); const E = Q.evropa; Object.keys(E).forEach((n, i) => Q.flat(k, ['#8ed66b', '#ffb45e', '#5fc98a', '#ff9ab8', '#ffd166', '#f6c36b'][i], E[n].map(([a, b]) => [X(a), Y(b)]), 0, 0, 0.165, 1)); Q.flat(k, Q.orange, Q.cesko.map(([a, b]) => [X(a), Y(b)]), 0, 0, 0.172, 1); [[2.3, 48.8], [-3.7, 40.4], [13.4, 52.5], [12.5, 41.9], [-0.1, 51.5], [19, 47.5], [21, 52.2], [18, 59.3], [23.7, 38], [4.9, 52.3], [30.5, 50.4], [26, 44.4]].forEach(([a, b], i) => k.box('solid', i % 2 ? Q.red : '#ffffff', 0.07, 0.07, 0.02, X(a), Y(b) - 0.035, 0.175)); [[2.3, 48.8], [-3.7, 40.4], [12.5, 41.9], [18, 59.3], [30.5, 50.4]].forEach(([a, b]) => { const x = X(a) - X(14.4), y = Y(b) - Y(50); k.box('solid', '#24407f', Math.hypot(x, y), 0.025, 0.008, X(14.4) + x / 2, Y(50) + y / 2, 0.172, 0, 0, Math.atan2(y, x)); }); }]
    ]
};

// Předměty do vitríny, každý se vejde do kostky 0,44 a stojí na y = 0. Pořadí určuje místo na polici.
const PRIZE_BUILD = (() => {
    const Q = ROOM_KIT, photo = (k, c, sky, draw) => { k.box('solid', c, 0.4, 0.34, 0.04, 0, 0, 0, 0, -0.12).box('solid', sky, 0.33, 0.27, 0.02, 0, 0.035, 0.02, 0, -0.12); draw(); }, stand = (k, c = Q.dark) => k.box('solid', c, 0.3, 0.06, 0.2, 0, 0, 0);
    const car = (k, c, box) => { stand(k); k.box('solid', c, 0.11, 0.14, 0.13, 0.15, 0.1, 0).box('solid', '#9fdcff', 0.02, 0.06, 0.11, 0.205, 0.16, 0).box('solid', box, 0.25, 0.17, 0.14, -0.05, 0.1, 0); for (const x of [-0.11, 0.14]) k.box('solid', Q.black, 0.06, 0.06, 0.16, x, 0.06, 0); };
    return {
        dodavka: k => photo(k, Q.orange, '#9fdcff', () => k.box('solid', '#ffffff', 0.2, 0.1, 0.02, -0.02, 0.1, 0.045).box('solid', '#4cba62', 0.33, 0.06, 0.02, 0, 0.04, 0.04)),
        sto: k => photo(k, Q.gold, '#ffffff', () => { for (let i = 0; i < 3; i++) k.box('solid', i ? '#9aa5c0' : Q.blue, 0.22, 0.025, 0.015, 0, 0.11 + i * 0.065, 0.04); k.box('solid', Q.red, 0.07, 0.07, 0.015, 0.1, 0.06, 0.045); }),
        tisic: k => { stand(k); k.add('solid', Q.gold, new k.T.TorusGeometry(0.14, 0.024, 5, 14), 0, 0.22, 0).box('solid', Q.gold, 0.26, 0.04, 0.03, 0, 0.2, 0).box('solid', Q.gold, 0.04, 0.13, 0.03, 0, 0.07, 0); },
        solo: k => car(k, Q.blue, '#ffffff'), tahac: k => { car(k, Q.red, Q.gold); k.box('solid', Q.gold, 0.12, 0.17, 0.14, -0.13, 0.1, 0); },
        lod: k => { stand(k); k.tube('pane', '#bfefff', 0.11, 0.32, -0.02, 0.18, 0, 'x', 9).tube('pane', '#bfefff', 0.04, 0.09, 0.18, 0.18, 0, 'x', 7).tube('solid', '#b5763f', 0.035, 0.04, 0.22, 0.18, 0, 'x', 7).box('solid', Q.red, 0.18, 0.05, 0.07, -0.02, 0.12, 0).box('solid', '#ffffff', 0.1, 0.11, 0.01, -0.02, 0.17, 0); },
        letadlo: k => { stand(k); k.box('solid', Q.dark, 0.03, 0.16, 0.03, 0, 0.05, 0).box('solid', '#d9813a', 0.38, 0.06, 0.025, 0, 0.19, 0.02, 0, 0, 0.5).box('solid', Q.gold, 0.08, 0.08, 0.06, 0, 0.18, 0.03); },
        klic: k => { stand(k, Q.red); k.box('solid', '#c9d2e6', 0.05, 0.24, 0.03, 0, 0.1, 0, 0, 0, 0.5).add('solid', '#c9d2e6', new k.T.TorusGeometry(0.05, 0.02, 4, 8, 4.6), -0.08, 0.35, 0, 0, 0, -0.4); },
        pist: k => { stand(k); k.cyl('solid', '#dfe6f5', 0.1, 0.1, 0.13, 0, 0.2, 0, 10).cyl('solid', '#7e89a6', 0.103, 0.103, 0.02, 0, 0.27, 0, 10).box('solid', '#aab4cc', 0.05, 0.16, 0.05, 0, 0.06, 0); },
        kamen: k => { stand(k); k.add('solid', '#a9b2c8', new k.T.DodecahedronGeometry(0.14, 0), 0, 0.18, 0, 0.4, 0.5).box('solid', Q.gold, 0.14, 0.07, 0.02, 0, 0.08, 0.11); },
        obraz: k => photo(k, Q.green, '#7fd0ff', () => { k.box('solid', '#6fd36a', 0.33, 0.1, 0.02, 0, 0.04, 0.035).box('solid', Q.gold, 0.07, 0.07, 0.01, 0.11, 0.22, 0.04); [[-0.09, Q.red], [0.02, Q.pink]].forEach(([x, c]) => k.box('solid', c, 0.08, 0.09, 0.015, x, 0.1, 0.045)); }),
        klice: k => { k.box('solid', '#24407f', 0.34, 0.1, 0.24, 0, 0, 0).box('solid', Q.red, 0.3, 0.03, 0.2, 0, 0.09, 0); for (const s of [-1, 1]) k.box('solid', Q.gold, 0.03, 0.2, 0.02, s * 0.05, 0.16, 0, 0, 0, s * 0.5).box('solid', Q.gold, 0.06, 0.03, 0.02, s * 0.06, 0.16, 0, 0, 0, s * 0.5); k.add('solid', Q.gold, new k.T.TorusGeometry(0.055, 0.018, 4, 8), 0, 0.36, 0); },
        plaketa: k => { stand(k); k.add('solid', '#7c431d', new k.T.CylinderGeometry(0.16, 0.16, 0.04, 6), 0, 0.21, 0, Math.PI / 2).add('solid', Q.gold, new k.T.CylinderGeometry(0.11, 0.11, 0.05, 10), 0, 0.21, 0.01, Math.PI / 2).box('solid', '#ffffff', 0.1, 0.03, 0.01, 0, 0.2, 0.04); },
        pojem: k => { stand(k, '#24407f'); const S = new k.T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.07 : 0.17; S[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } k.add('neon', '#c9a6ff', new k.T.ExtrudeGeometry(S, { depth: 0.05, bevelEnabled: false }), 0, 0.22, -0.02); },
        konvoj: k => { stand(k); k.box('solid', Q.steel, 0.02, 0.36, 0.02, -0.1, 0.05, 0).box('solid', Q.pink, 0.24, 0.08, 0.02, 0.03, 0.32, 0).box('solid', '#ffffff', 0.24, 0.06, 0.02, 0.03, 0.26, 0).box('solid', Q.pink, 0.24, 0.06, 0.02, 0.03, 0.2, 0); },
        sen: k => { k.box('solid', '#fff6df', 0.32, 0.22, 0.02, 0, 0.05, 0, 0, -0.2).box('solid', Q.pink, 0.08, 0.08, 0.02, 0, 0.12, 0.02, 0, 0, Math.PI / 4).box('solid', Q.dark, 0.36, 0.05, 0.14, 0, 0, 0); for (let i = 0; i < 2; i++) k.box('solid', Q.blue, 0.2, 0.02, 0.01, 0, 0.21 + i * 0.035, -0.015); },
        sny: k => { k.box('solid', Q.blue, 0.36, 0.05, 0.28, 0, 0, 0).box('solid', '#ffffff', 0.33, 0.06, 0.26, 0.01, 0.05, 0).box('solid', Q.blue, 0.36, 0.03, 0.28, 0, 0.11, 0).box('solid', Q.gold, 0.13, 0.012, 0.13, 0, 0.14, 0, Math.PI / 4).box('solid', Q.red, 0.04, 0.1, 0.01, 0.08, 0.02, 0.145); },
        vynalez: k => { k.cyl('solid', Q.dark, 0.17, 0.18, 0.06, 0, 0, 0, 12).cyl('pane', '#d9f0ff', 0.15, 0.15, 0.28, 0, 0.06, 0, 12).box('solid', '#1f8a5c', 0.17, 0.02, 0.17, 0, 0.15, 0).box('neon', '#a784ff', 0.09, 0.04, 0.09, 0, 0.17, 0).box('solid', Q.gold, 0.03, 0.09, 0.03, 0, 0.06, 0); }
    };
})();

// Co se hýbe: [stupeň od, stupeň do, stavba, x, y, z, pohyb(objekt, čas, dt)]. Všechno klidně a pomalu, každý kousek je jedno vykreslení.
const ROOM_MOVE = (() => {
    const Q = ROOM_KIT, c = '#f0913a', w = '#fff3e0';
    // Kocour schoulený do klubíčka, hlava vpředu (−x)
    const cat = k => { k.add('solid', c, new k.T.IcosahedronGeometry(0.2, 1).scale(1.15, 0.72, 0.9), 0.04, 0.14, 0).add('solid', c, new k.T.IcosahedronGeometry(0.12, 1), -0.2, 0.17, 0.02).box('solid', w, 0.05, 0.06, 0.1, -0.31, 0.11, 0.02).box('solid', Q.pink, 0.02, 0.025, 0.03, -0.335, 0.16, 0.02).box('solid', w, 0.14, 0.06, 0.06, -0.2, 0.01, 0.12).box('solid', '#c96a1e', 0.05, 0.02, 0.26, 0.02, 0.27, 0).box('solid', '#c96a1e', 0.05, 0.02, 0.24, 0.13, 0.26, 0); for (const s of [-1, 1]) k.rock('solid', c, 0.05, 0.09, -0.19, 0.25, 0.02 + s * 0.07, 4).box('solid', Q.black, 0.01, 0.012, 0.04, -0.315, 0.2, 0.02 + s * 0.055); };
    const tail = k => k.box('solid', c, 0.3, 0.07, 0.07, 0.13, 0, 0).box('solid', w, 0.08, 0.072, 0.072, 0.3, 0, 0), breathe = (o, t) => { o.scale.y = 1 + Math.sin(t * 1.3) * 0.035; }, wag = (o, t) => { o.rotation.y = 0.9 + Math.sin(t * 0.8) * 0.35; };
    const kitty = (a, b, x, y, z) => [[a, b, cat, x, y, z, breathe], [a, b, tail, x + 0.2, y + 0.05, z - 0.06, wag]];
    const fish = (col, y, v, p) => [3, 3, k => k.box('neon', col, 0.17, 0.1, 0.04, 0, 0, 0).box('neon', col, 0.07, 0.14, 0.03, -0.11, -0.02, 0), 1.35, y, 0.95, (o, t) => { const a = t * v + p; if (!o.userData.c) o.userData.c = [o.position.x, o.position.z]; o.position.x = o.userData.c[0] + Math.cos(a) * 0.355; o.position.z = o.userData.c[1] + Math.sin(a) * 0.355; o.rotation.y = -a - Math.PI / 2; }];
    return {
        kocour: [...kitty(1, 1, 0.3, 0.02, 0.1), ...kitty(2, 2, 0.32, 1.35, -0.45), ...kitty(3, 3, 0.32, 1.35, -0.45)],
        hudba: [[2, 3, k => k.cyl('solid', Q.black, 0.18, 0.18, 0.02, 0, 0, 0, 16).cyl('solid', Q.red, 0.07, 0.07, 0.024, 0, 0, 0, 10).box('solid', '#4a5070', 0.13, 0.022, 0.012, 0.1, 0, 0), -1.3, 0.9, 0.22, (o, t, dt) => { o.rotation.y -= dt * 1.6; }]],
        mapa: [[3, 3, k => { k.add('solid', '#2f8fe8', new k.T.IcosahedronGeometry(0.62, 2), 0, 0, 0); const land = (col, pts) => pts.forEach(([a, b, r]) => { const A = a * Math.PI / 180, L = b * Math.PI / 180, x = Math.sin(A) * Math.cos(L), y = Math.sin(L), z = Math.cos(A) * Math.cos(L), m = new k.T.Matrix4().lookAt(new k.T.Vector3(x, y, z), new k.T.Vector3(), new k.T.Vector3(0, 1, 0)), g = new k.T.CylinderGeometry(r, r, 0.05, 6).rotateX(Math.PI / 2).applyMatrix4(m); k.add('solid', col, g, x * 0.6, y * 0.6, z * 0.6); }); land('#55c26a', [[12, 50, 0.13], [0, 44, 0.07], [30, 58, 0.15], [60, 55, 0.2], [95, 48, 0.22], [80, 22, 0.13], [-100, 48, 0.21], [-85, 35, 0.14], [-60, -8, 0.17], [-62, -30, 0.1]]); land('#f2c14e', [[15, 18, 0.2], [24, -8, 0.16], [22, -25, 0.1], [134, -25, 0.16]]); land('#ffffff', [[0, 88, 0.14], [0, -88, 0.18], [-42, 72, 0.1]]); }, 0, 1.3, 0, (o, t, dt) => { o.rotation.z = -0.35; o.rotation.y += dt * 0.2; }]],
        zelen: [fish('#ff8a2b', 0.85, 0.35, 0), fish('#ffd23f', 1.15, 0.28, 2.2), fish('#ff5f95', 1.42, 0.4, 4.1)]
    };
})();

// Všechno, co firma do patra pořídila. Volá se hned po def.build(...) a před r.finish(), aby lidé věci obcházeli a používali.
function furnishRoom(r, floor, have = getRooms().have, got = Object.keys(getRooms().got)) {
    for (const id in ROOM_SPOT) {
        const [f, x, z, wall, y] = ROOM_SPOT[id], l = id === 'vitrina' ? got.length ? 1 : 0 : Math.min(3, have[id] || 0); if (f !== floor || !l) continue;
        if (wall !== undefined) { ROOM_BUILD[id](r.walls[wall].at(x, y, 0), id === 'vitrina' ? got : l); r.walls[wall].at(); } else ROOM_BUILD[id](r.set(x, z), l);
        (ROOM_WALL[id] || []).forEach(([i, wx, wy, draw], n) => { if (n < l) { draw(r.walls[i].at(wx, wy, 0)); r.walls[i].at(); } });
        (ROOM_MAT[id] || []).forEach(([from, c, w, d, mx, mz]) => { if (l >= from) r.set(x, z).box('solid', c, w, 0.012, d, mx, 0, mz); });
        r.set(x, z); ROOM_USE[id].block.forEach(([from, ...b]) => { if (l >= from) r.block(...b); });
        ROOM_USE[id].use.forEach(([from, act, sx, sz, turn, o]) => { if (l >= from && l <= ((o || {}).until || 3)) r.spot(act, sx, sz, turn, o || {}); });
        (ROOM_MOVE[id] || []).forEach(([a, b, draw, mx, my, mz, tick]) => { if (l >= a && l <= b) r.piece(draw, mx, my, mz, tick); });
    }
    r.spots = r.spots.filter((s, i, all) => s.owner || s.sit || r.isFree(s.x, s.z, 0) && !all.some((o, j) => j > i && Math.hypot(o.x - s.x, o.z - s.z) < 0.55)); // kde teď něco stojí, tam si nikdo nestoupne, a dva lidé nestojí na jednom místě
}
// Podle tohohle otevřené patro pozná, že přibyla nová věc
const roomMark = floor => { const R = getRooms(); return Object.keys(ROOM_SPOT).filter(id => ROOM_SPOT[id][0] === floor).map(id => id === 'vitrina' ? Object.keys(R.got).length : R.have[id] || 0).join(''); };
