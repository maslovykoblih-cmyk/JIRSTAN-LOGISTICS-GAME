// ============================================================
// SILNICE, MOŘSKÉ A LETECKÉ TRASY MEZI MĚSTY
// Jen pro oko: podle těchhle čar jezdí vozy na 3D stole (map3d.js). Kilometry a peníze počítá dál balance.js a fleet.js.
// Body jsou [délka, šířka]. Nové město stačí přidat do CITIES (data.js) a sem aspoň jednu silnici, jinak se k němu jede rovnou.
// ============================================================

const mapRoutes = (() => {
    // Křižovatky a body na moři, které nejsou městy
    const POINTS = {
        calais: [1.85, 50.92],
        labe: [8.35, 54.05], jutsko: [7.3, 55.6], hanstholm: [8, 57.35], skagen: [10.75, 57.95], kattegat: [11.5, 56.75], sund: [12.35, 56.3], rujana: [13.6, 54.95], bornholm: [16.4, 55.2], hel: [18.95, 55],
        frisko: [4.9, 53.75], maas: [3.4, 52.1], temze: [1.7, 51.62], dover: [1.45, 50.98], kanal: [-0.6, 50.25], ushant: [-6, 49.1], finisterre: [-10, 43.4], lisabon: [-10.1, 38.4], gibraltar: [-6, 35.9], alboran: [-1.6, 36.4], baleary: [1.3, 39.6],
        lvi: [4.4, 42.4], menorca: [5, 40.6], bonifacio: [9.2, 41.3], lodivod: [7.4, 41.6],
        atl1: [-20, 47.5], atl2: [-40, 43.5], atl3: [-60, 40.8], nyzaliv: [-72.4, 39.7], azory: [-30, 37.4], jih1: [-20, 33.5], jih2: [-50, 28.5], bahamy: [-76, 28], hatteras: [-73.8, 35],
        windward: [-74, 20], karibik: [-77.5, 14], panama: [-79.7, 8.6], tehuan: [-95, 12.5], cabo: [-111, 21.5], kalifornie: [-117.2, 31.5]
    };
    // Kde loď v přístavu stojí, aby neplula po souši
    const BERTHS = { 'Hamburk': [8.75, 53.98], 'Londýn': [1.05, 51.5], 'Řím': [12.05, 41.72], 'Gdaňsk': [18.85, 54.55], 'Kodaň': [12.78, 55.72], 'Rotterdam': [3.75, 51.98], 'Marseille': [5.2, 43.1], 'Barcelona': [2.4, 41.3], 'New York': [-73.65, 40.4], 'Miami': [-79.95, 25.75], 'Los Angeles': [-118.5, 33.75] };

    // Města natěsno u sebe jsou na stole kousek vedle, aby se domky a popisky nepraly o místo
    const SHOWN = { 'Jirstanov': [13.55, 50.3], 'Vídeň': [16.2, 48.25], 'Bratislava': [17.25, 48.1], 'Plzeň': [13.3, 49.65], 'Hradec Králové': [16, 50.25], 'Ústí nad Labem': [14.1, 50.72], 'Mladá Boleslav': [15.05, 50.45], 'Kolín': [15.35, 49.92], 'Liberec': [15.25, 50.9], 'Karlovy Vary': [12.6, 50.2], 'Amsterdam': [5.05, 52.55], 'Rotterdam': [4.6, 51.65], 'Brusel': [4.45, 50.65], 'Kodaň': [12.2, 55.62], 'Gdaňsk': [18.5, 54.25], 'Marseille': [5.45, 43.5], 'Barcelona': [2, 41.55], 'Londýn': [-0.35, 51.55] };

    // [odkud, kam, body mezi nimi]
    const ROADS = [
        ['Jirstanov', 'Praha'], ['Jirstanov', 'Plzeň'], ['Jirstanov', 'Karlovy Vary'], ['Plzeň', 'Karlovy Vary'], ['Praha', 'Ústí nad Labem'], ['Ústí nad Labem', 'Drážďany'], ['Drážďany', 'Berlín', [13.9, 51.8]], ['Praha', 'Mladá Boleslav'], ['Mladá Boleslav', 'Liberec'], ['Mladá Boleslav', 'Hradec Králové'], ['Praha', 'Kolín'], ['Kolín', 'Hradec Králové'],
        ['Hradec Králové', 'Olomouc', [16.6, 49.85]], ['Olomouc', 'Ostrava'], ['Brno', 'Olomouc'], ['Praha', 'Brno', [15.5, 49.45]], ['Brno', 'Vídeň', [16.5, 48.7]], ['Brno', 'Bratislava', [17, 48.7]], ['Praha', 'České Budějovice', [14.6, 49.5]], ['České Budějovice', 'Vídeň', [15.3, 48.4]], ['Vídeň', 'Bratislava'], ['Bratislava', 'Budapešť', [18, 47.65]],
        ['Ostrava', 'Krakov', [19.1, 50.15]], ['Ostrava', 'Varšava', [19.1, 50.75], [20, 51.6]], ['Krakov', 'Varšava', [20.7, 51.1]], ['Krakov', 'Košice', [20.7, 49.5]], ['Bratislava', 'Košice', [18.6, 48.75], [20, 48.65]], ['Košice', 'Budapešť', [20.7, 47.95]], ['Varšava', 'Gdaňsk', [19.6, 53.4]], ['Berlín', 'Gdaňsk', [14.7, 53.3], [16.8, 54]], ['Berlín', 'Varšava', [16.9, 52.3], [19, 52]],
        ['Berlín', 'Hamburk', [11.8, 53.3]], ['Hamburk', 'Kodaň', [9.45, 54.7], [9.75, 55.45], [11, 55.35]], ['Hamburk', 'Amsterdam', [8.2, 52.9], [6.6, 52.4]], ['Amsterdam', 'Rotterdam'], ['Rotterdam', 'Brusel'], ['Brusel', 'Paříž', [3.4, 50]], ['Brusel', 'calais', [2.9, 51]], ['Paříž', 'calais', [2.2, 50]], ['calais', 'Londýn', [1.2, 51.15]],
        ['Hamburk', 'Frankfurt', [9.7, 52.3], [9.5, 51.3]], ['Brusel', 'Frankfurt', [6, 50.6], [7.3, 50.5]], ['Karlovy Vary', 'Frankfurt', [11.5, 50], [10, 49.9]], ['Drážďany', 'Frankfurt', [12.3, 50.95], [10.6, 50.9]], ['Berlín', 'Mnichov', [11.9, 51.4], [11.3, 49.4]], ['Plzeň', 'Mnichov', [12.3, 49]], ['Frankfurt', 'Mnichov', [9.9, 49.75], [11, 49.2]], ['Frankfurt', 'Paříž', [7.2, 49.3], [5, 49.1]], ['Frankfurt', 'Curych', [8.2, 49], [7.8, 48]],
        ['Mnichov', 'Vídeň', [13.1, 47.95], [14.4, 48.15]], ['Mnichov', 'Curych', [10.2, 47.75]], ['Mnichov', 'Paříž', [9.3, 48.6], [7.8, 48.55], [5, 48.75]], ['Mnichov', 'Řím', [11.5, 47], [11.1, 45.5], [11.4, 44.4], [11.6, 43.3]], ['Curych', 'Milán', [8.7, 46.7], [8.95, 46]], ['Curych', 'Lyon', [7.1, 46.8], [6.1, 46.15]], ['Curych', 'Paříž', [7.4, 47.6], [5, 47.9]],
        ['Milán', 'Lyon', [7.6, 45.1], [6.6, 45.3]], ['Milán', 'Marseille', [8.7, 44.6], [7.4, 44], [6.4, 43.6]], ['Milán', 'Řím', [10.6, 44.8], [11.3, 44.2]], ['Milán', 'Záhřeb', [11, 45.45], [13.2, 45.95], [14.5, 46]], ['Lyon', 'Paříž', [4.7, 46.9], [3.4, 48]], ['Lyon', 'Marseille', [4.8, 44.4]], ['Lyon', 'Barcelona', [4.4, 44.1], [3.3, 43.4], [2.75, 42.4]], ['Marseille', 'Barcelona', [4.2, 43.7], [3.1, 43.2], [2.75, 42.4]],
        ['Barcelona', 'Madrid', [-0.9, 41.6]], ['Paříž', 'Madrid', [0.5, 47], [-0.5, 44.8], [-1.7, 43.2], [-3.6, 42.3]],
        ['Vídeň', 'Záhřeb', [15.6, 47.1]], ['Budapešť', 'Záhřeb', [17.8, 46.7]], ['Záhřeb', 'Bělehrad', [18.2, 45.15]], ['Budapešť', 'Bělehrad', [19.9, 46.2]], ['Budapešť', 'Bukurešť', [21.4, 46.3], [23.6, 45.8], [24.9, 44.95]], ['Bělehrad', 'Bukurešť', [21.6, 44.6], [23.8, 44.3]],
        ['New York', 'Toronto', [-76.2, 42.8]], ['New York', 'Chicago', [-78, 41], [-83, 41.1]], ['Toronto', 'Chicago', [-82.4, 42.9], [-85.5, 42]], ['Chicago', 'Los Angeles', [-90.5, 38.8], [-97.5, 36], [-106.6, 35.1], [-114, 35]], ['New York', 'Miami', [-77.3, 38.4], [-79, 35], [-81.6, 31], [-80.8, 27.8]], ['Miami', 'Los Angeles', [-82, 30.2], [-90, 30.4], [-97, 31.5], [-106.3, 31.9], [-112, 33.3]], ['Chicago', 'Miami', [-86.7, 37], [-84.4, 33.8], [-82, 30.2]]
    ];
    const SEA = [
        ['Hamburk', 'labe'], ['labe', 'jutsko'], ['jutsko', 'hanstholm'], ['hanstholm', 'skagen'], ['skagen', 'kattegat'], ['kattegat', 'sund'], ['sund', 'Kodaň', [12.62, 56.02]], ['Kodaň', 'rujana', [12.75, 55.25]], ['rujana', 'bornholm', [15, 54.75]], ['bornholm', 'hel'], ['hel', 'Gdaňsk'],
        ['labe', 'frisko'], ['frisko', 'maas'], ['maas', 'Rotterdam'], ['maas', 'temze'], ['temze', 'Londýn'], ['maas', 'dover'], ['temze', 'dover'], ['dover', 'kanal'], ['kanal', 'ushant', [-3, 49.9]], ['ushant', 'finisterre'], ['finisterre', 'lisabon'], ['lisabon', 'gibraltar', [-10, 36.4]], ['gibraltar', 'alboran'], ['alboran', 'baleary', [0.4, 38.4]],
        ['baleary', 'Barcelona'], ['Barcelona', 'lvi'], ['lvi', 'Marseille'], ['baleary', 'menorca'], ['menorca', 'lodivod'], ['menorca', 'lvi'], ['Barcelona', 'lodivod', [4.5, 41.5]], ['Marseille', 'lodivod', [6.4, 42.4]], ['lodivod', 'bonifacio'], ['bonifacio', 'Řím', [10.6, 41.4]],
        ['ushant', 'atl1'], ['atl1', 'atl2'], ['atl2', 'atl3'], ['atl3', 'nyzaliv'], ['nyzaliv', 'New York'], ['finisterre', 'azory'], ['azory', 'atl3', [-46, 40.4]], ['azory', 'jih2'], ['lisabon', 'azory'], ['gibraltar', 'jih1'], ['jih1', 'azory'], ['jih1', 'jih2'], ['jih2', 'bahamy'], ['bahamy', 'Miami', [-79, 27.4]],
        ['nyzaliv', 'hatteras'], ['hatteras', 'bahamy'], ['bahamy', 'windward', [-73.2, 23.2]], ['windward', 'karibik'], ['karibik', 'panama'], ['jih2', 'windward', [-68, 22]], ['panama', 'tehuan'], ['tehuan', 'cabo'], ['cabo', 'kalifornie'], ['kalifornie', 'Los Angeles']
    ];

    const RAD = Math.PI / 180, size = (a, b) => { const c = Math.cos((a[1] + b[1]) / 2 * RAD); return Math.hypot((b[0] - a[0]) * c, b[1] - a[1]); };
    const at = n => POINTS[n] || SHOWN[n] || (CITIES[n] ? [CITIES[n].lng, CITIES[n].lat] : null), port = n => BERTHS[n] || at(n);
    // Čára s délkou: cum = vzdálenost od začátku v každém bodě
    const measure = pts => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + size(pts[i - 1], pts[i])); return { pts, cum, len: cum[cum.length - 1] || 0.001 }; };
    // Hladká křivka přes body
    function smooth(p, n = 8) {
        if (p.length < 3) return p;
        const out = [];
        for (let i = 0; i < p.length - 1; i++) {
            const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
            for (let j = 0; j < n; j++) { const t = j / n, q = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([q(0), q(1)]); }
        }
        return out.concat([p[p.length - 1]]);
    }
    const net = (list, spot, n) => list.filter(([a, b]) => spot(a) && spot(b)).map(([a, b, ...via]) => ({ a, b, ...measure(smooth([spot(a), ...via, spot(b)], n)) }));
    const roads = net(ROADS, at), sea = net(SEA, port, 1);

    // Nejkratší cesta po síti, nebo null
    function walk(lines, from, to) {
        const best = { [from]: 0 }, prev = {}, open = [from];
        while (open.length) {
            open.sort((a, b) => best[a] - best[b]);
            const n = open.shift();
            if (n === to) break;
            for (const l of lines) for (const [x, y] of [[l.a, l.b], [l.b, l.a]]) if (x === n && !(best[n] + l.len >= best[y])) { best[y] = best[n] + l.len; prev[y] = [n, l]; open.push(y); }
        }
        if (!prev[to]) return null;
        const parts = [];
        for (let n = to; n !== from; n = prev[n][0]) { const l = prev[n][1]; parts.unshift(l.a === prev[n][0] ? l.pts : l.pts.slice().reverse()); }
        return parts.flatMap((p, i) => i ? p.slice(1) : p);
    }
    const vec = ([lng, lat]) => { const a = lng * RAD, b = lat * RAD; return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; };
    // Nejkratší cesta po kouli. U letadel a jako záloha tam, kam silnice nevede.
    function fly(p, q, n = 64) {
        const a = vec(p), b = vec(q), w = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), out = [];
        if (w < 1e-6) return [p, [q[0] + 0.01, q[1]]];
        for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin((1 - t) * w) / Math.sin(w), r = Math.sin(t * w) / Math.sin(w), v = [0, 1, 2].map(k => a[k] * s + b[k] * r); out.push([Math.atan2(v[1], v[0]) / RAD, Math.asin(v[2]) / RAD]); }
        return out;
    }

    // Trasa { pts, cum, len } pro kamion, loď ('ship') nebo letadlo ('plane'). Počítá se jednou.
    const known = {};
    // direct = trasa nevede po síti, jede se rovnou
    function path(kind, from, to) {
        const key = kind + '|' + from + '|' + to;
        if (known[key]) return known[key];
        const a = at(from) || at('Praha'), b = at(to) || at('Praha');
        const way = from === to || kind === 'plane' ? null : walk(kind === 'ship' ? sea : roads, from, to), pts = way || fly(a, b);
        return known[key] = { key, direct: !way, ...measure(kind === 'ship' && way ? smooth(pts, 6) : pts) };
    }
    // Místo na trase. d = vzdálenost od začátku ve stejných jednotkách jako len.
    function spot(p, d) {
        d = Math.max(0, Math.min(p.len, d));
        let lo = 0, hi = p.cum.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p.cum[m] <= d) lo = m; else hi = m; }
        const k = (d - p.cum[lo]) / (p.cum[hi] - p.cum[lo] || 1), a = p.pts[lo], b = p.pts[hi];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
    return { roads, sea, path, spot, at, port, smooth, points: POINTS };
})();
