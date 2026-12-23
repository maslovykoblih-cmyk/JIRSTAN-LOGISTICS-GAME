// Vyrobí v66/www/lib/mapa.js: obrysy států pro kreslenou mapu, která funguje bez internetu.
// Zdroj: balíček world-atlas (Natural Earth, volné dílo). Použití: node tools/pwa/mapa.cjs cesta/countries-50m.json
const fs = require('fs'), path = require('path');
const t = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), { scale: [sx, sy], translate: [tx, ty] } = t.transform;
const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });

// Zjednodušení podle plochy trojúhelníku. Konce oblouků zůstávají, takže mezi státy nevznikne mezera.
function simplify(p) {
    const [cx, cy] = p[0], near = cy > 22 && cy < 62 && cx > -130 && cx < 45, limit = near ? 0.0035 : 0.05; // hraje se v Evropě a v Americe
    p = p.slice();
    for (;;) {
        let best = -1, min = limit;
        for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], s = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; if (s < min) { min = s; best = i; } }
        if (best < 0) return p;
        p.splice(best, 1);
    }
}
const used = new Map(), out = [];
const useArc = i => { const k = i < 0 ? ~i : i; if (!used.has(k)) { used.set(k, out.length); let x = 0, y = 0; out.push(simplify(arcs[k]).flatMap(([lng, lat]) => { const X = Math.round(lng * 100), Y = Math.round(lat * 100), r = [X - x, Y - y]; x = X; y = Y; return r; })); } const n = used.get(k); return i < 0 ? ~n : n; };
const size = ring => { const p = ring.flatMap(i => i < 0 ? arcs[~i].slice().reverse() : arcs[i]); let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
const land = [];
t.objects.countries.geometries.forEach(g => {
    if (g.id === '010') return; // Antarktida
    (g.type === 'Polygon' ? [g.arcs] : g.arcs || []).forEach(poly => { if (size(poly[0]) > 0.03) land.push(poly.filter((r, i) => !i || size(r) > 0.03).map(r => r.map(useArc))); });
});
const file = path.join(__dirname, '../../v66/www/lib/mapa.js');
fs.writeFileSync(file, `// Obrysy států pro kreslenou mapu. Zdroj Natural Earth (volné dílo), vyrobil tools/pwa/mapa.cjs.\nwindow.JIRSTAN_MAPA = ${JSON.stringify({ arcs: out, land })};\n`);
console.log(`${land.length} ploch, ${out.reduce((a, b) => a + b.length / 2, 0)} bodů, ${(fs.statSync(file).size / 1024).toFixed(0)} kB`);
