// ============================================================
// ROČNÍ OBDOBÍ VE 3D: barva trávy, listí a sníh
// Barvy se nemění přestavbou domů, ale přímo při kreslení: jedna sada hodnot (u) platí pro všechny natřené materiály, takže změna nic nestojí.
// Sníh leží jen na plochách, které míří vzhůru. Základna a stůl s mapou mají každý svoji sadu.
// ============================================================

// table = stůl s mapou: { lat, k } určí zeměpisnou šířku, na jihu sníh neleží
function createSeasonPaint(T, table) {
    const c = hex => new T.Color(hex), base = c(table ? '#7ab173' : BASE_PAL.grass), kind = table ? 'land' : 'grass', lookOf = id => SEASONS.find(s => s.id === id).look;
    const u = { uSnow: { value: 0 }, uGrass: { value: c('#ffffff') }, uLeaf: { value: [c('#ffffff'), c('#ffffff'), c('#ffffff')] }, uLat: { value: new T.Vector2(table ? table.lat : 0, table ? 1 / table.k : 0) } };
    const COLORS = {
        solid: '', grass: 'diffuseColor.rgb *= uGrass;',
        leaf: 'diffuseColor.rgb = mix(mix(uLeaf[0], uLeaf[1], vColor.r), uLeaf[2], step(0.475, vColor.g));', // v barvě bodu není barva: červená složka je odstín, zelená říká, jestli je koruna výrazná (květy, červené listí)
        land: 'float green = smoothstep(0.0, 0.06, diffuseColor.g - diffuseColor.b); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uGrass, green);' // silnice jsou šedé, ty zůstanou
    };
    const SNOW = { land: 'float cover = uSnow * vCold * green; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.70, 0.82) * (0.7 + diffuseColor.g * 0.9), cover * 0.95);' };
    function paint(mat, kind) {
        mat.onBeforeCompile = s => {
            Object.assign(s.uniforms, u);
            s.vertexShader = 'uniform vec2 uLat; varying float vUp; varying float vCold;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
                vUp = normalize(mat3(modelMatrix) * objectNormal).y; vCold = 1.0;
                ${table ? 'vec3 onMap = (modelMatrix * vec4(position, 1.0)).xyz; vCold = smoothstep(41.5, 46.0, uLat.x - onMap.z * uLat.y + sin(onMap.x * 0.35) * 1.2 + sin(onMap.x * 0.13 + onMap.z * 0.4) * 0.9);' : ''}`);
            s.fragmentShader = 'uniform float uSnow; uniform vec3 uGrass; uniform vec3 uLeaf[3]; varying float vUp; varying float vCold;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
                ${COLORS[kind]} ${SNOW[kind] || 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.95), uSnow * vCold * smoothstep(0.3, 0.62, vUp));'}`);
        };
        mat.customProgramCacheKey = () => `season ${kind} ${!!table}`;
        return mat;
    }
    let was = '';
    function set(look) { // vrací, jestli se něco změnilo
        const text = JSON.stringify(look); if (text === was) return false; was = text;
        const a = lookOf(look.from), b = lookOf(look.to), g = c(a[kind]).lerp(c(b[kind]), look.t);
        u.uSnow.value = look.snow; u.uGrass.value.setRGB(g.r / base.r, g.g / base.g, g.b / base.b); u.uLeaf.value.forEach((q, i) => q.copy(c(a.leaf[i])).lerp(c(b.leaf[i]), look.t));
        return true;
    }
    return { u, paint, set };
}

// Kout u vrátnice, pokaždé jiný. Střed je v bodě 0, vejde se do pruhu 7 × 3,4: vlevo je tráva, vpravo dřevěná plošina.
const SEASON_BUILD = {
    spring(k) {
        BASE_BUILD.tree(k, -2.2, -0.5, 0.95, 1);
        k.box('solid', '#8a5a3a', 4.2, 0.35, 1.2, 0.9, 0, 0.9); const f = ['#ff5c8a', '#ffd166', '#ffffff', '#b48cff', '#ff8f4a', '#ff8fb5'];
        for (let i = 0; i < 12; i++) { const x = -0.8 + (i % 6) * 0.68, z = 0.62 + Math.floor(i / 6) * 0.55; k.cyl('bare', '#3f8a57', 0.04, 0.05, 0.6, x, 0.3, z, 5).cyl('bare', f[(i * 5 + 1) % 6], 0.2, 0.1, 0.34, x, 0.86, z, 6); }
        const x = 1.5, z = -0.8; k.cyl('solid', '#8a5a3a', 0.09, 0.11, 2.8, x, 0, z, 8).box('solid', '#c98d4f', 0.95, 0.95, 0.85, x, 2.8, z).box('solid', '#a5643a', 0.85, 0.12, 1.15, x - 0.29, 3.82, z, 0, 0, 0.7).box('solid', '#a5643a', 0.85, 0.12, 1.15, x + 0.29, 3.82, z, 0, 0, -0.7).tube('solid', '#2a1a12', 0.16, 0.06, x, 3.35, z + 0.44, 'z', 12).tube('solid', '#8a5a3a', 0.04, 0.26, x, 3.05, z + 0.52, 'z', 6);
    },
    summer(k) {
        const x = -1.7, z = -0.2, leg = '#f4f6fa';
        k.cyl('solid', leg, 0.06, 0.06, 3.3, x, 0, z - 0.6, 8); for (let i = 0; i < 8; i++) k.add('solid', i % 2 ? '#ffffff' : '#ff6b5c', new k.T.ConeGeometry(1.8, 0.7, 4, 1, true, i * Math.PI / 4, Math.PI / 4), x, 3.2, z - 0.6);
        k.box('solid', '#38a3d9', 0.95, 0.12, 1.6, x, 0.5, z + 0.5).box('solid', '#38a3d9', 0.95, 0.12, 1, x, 0.84, z - 0.6, 0, 0.9); for (const [a, b] of [[-0.4, 1.1], [0.4, 1.1], [-0.4, -0.2], [0.4, -0.2]]) k.box('solid', leg, 0.08, 0.5, 0.08, x + a, 0, z + b);
        k.cyl('solid', '#ffd166', 1.3, 1.3, 0.5, 1.2, 0, 0, 20).cyl('solid', '#ff8f4a', 1.36, 1.36, 0.12, 1.2, 0.42, 0, 20).cyl('bare', '#7fd4f2', 1.12, 1.12, 0.04, 1.2, 0.53, 0, 20).ball('solid', '#ff5c8a', 0.26, 0.9, 0.72, -0.2).ball('solid', '#ffffff', 0.34, -0.5, 0.34, 1.1);
    },
    autumn(k) {
        BASE_BUILD.tree(k, -2.2, -0.5, 0.95, 0.5);
        for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i) * 0.24; k.box('solid', ['#cf7a2c', '#e8a93c', '#b8452c'][i % 3], 0.44, 0.1, 0.36, -0.2 + Math.cos(a) * r, 0.58 - r * 0.4, 0.4 + Math.sin(a) * r, a, 0.35 * Math.sin(a), 0.3 * Math.cos(a)); } k.rock('solid', '#c0672a', 1.2, 0.56, -0.2, 0, 0.4, 9);
        for (const [x, z, s] of [[1.7, 0.1, 1], [2.8, -0.4, 0.75], [2.6, 0.9, 0.6], [1.2, 1.1, 0.5]]) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.ball('solid', i % 2 ? '#ee8a2c' : '#e07a1f', 0.42 * s, x + Math.cos(a) * 0.3 * s, 0.4 * s, z + Math.sin(a) * 0.3 * s); } k.cyl('solid', '#4d7a3b', 0.06 * s, 0.1 * s, 0.35 * s, x, 0.75 * s, z, 6); }
    },
    winter(k) {
        const tx = -1.9, tz = -0.2, cone = (r, h, y) => k.add('bare', '#2f7a55', new k.T.ConeGeometry(r, h, 10), tx, y + h / 2, tz).add('bare', '#eef4fc', new k.T.ConeGeometry(r * 0.62, h * 0.6, 10), tx, y + h * 0.72, tz), B = ['#ff5c6c', '#ffd166', '#6ec8ff', '#ff9be0', '#a8f0a0'];
        k.cyl('solid', '#6b4b34', 0.2, 0.26, 0.7, tx, 0, tz, 8); cone(1.5, 2, 0.6); cone(1.25, 1.8, 1.8); cone(0.95, 1.6, 3);
        for (let i = 0; i < 20; i++) { const y = 0.95 + i * 0.17, r = y < 2.2 ? 1.36 - (y - 0.95) * 0.68 : y < 3.4 ? 1.12 - (y - 2.2) * 0.65 : 0.8 - (y - 3.4) * 0.58, a = i * 1.55; k.ball('neon', B[i % 5], 0.12, tx + Math.cos(a) * r, y, tz + Math.sin(a) * r); }
        k.add('neon', '#ffd84d', new k.T.OctahedronGeometry(0.34), tx, 4.85, tz);
        const W = '#f4f8ff', x = 0.9, z = 0.3; for (const [r, y] of [[0.85, 0.7], [0.62, 1.85], [0.44, 2.72]]) k.add('solid', W, new k.T.SphereGeometry(r, 18, 14), x, y, z);
        k.add('bare', '#ff8f3a', new k.T.ConeGeometry(0.09, 0.55, 8), x - 0.18, 2.7, z + 0.62, Math.PI / 2, 0, 0.29); for (const a of [-0.65, 0.05]) k.ball('bare', '#1b1b22', 0.06, x + Math.sin(a) * 0.43, 2.86, z + Math.cos(a) * 0.4); // kouká k bráně
        for (const y of [1.6, 1.95]) k.ball('bare', '#1b1b22', 0.08, x - 0.17, y, z + 0.59); k.cyl('bare', '#d9342b', 0.47, 0.5, 0.2, x, 2.28, z, 16).cyl('bare', '#4a5670', 0.4, 0.34, 0.5, x, 3.02, z, 16).cyl('bare', '#4a5670', 0.52, 0.52, 0.06, x, 3.02, z, 16);
        for (const s of [-1, 1]) k.box('bare', '#6b4b34', 0.07, 1.1, 0.07, x + s * 0.85, 1.75, z, 0, 0, -s);
    }
};
