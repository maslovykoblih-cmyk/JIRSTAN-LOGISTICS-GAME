// ============================================================
// 2D ZÁKLADNA: FOTKY ZE SKUTEČNÉHO 3D
// Každá fotka je jediný snímek opravdové scény (base3d.view), takže má vždycky správné budovy, patra, auta, období i hodinu.
// Pak už se nic nepočítá. Dívá se šikmo shora bez perspektivy, proto jde fotka posouvat a vrstvy vrátnice po sobě klouzat.
// Potřebuje: view = to, co vrací createBase3d (scene, gl, things, cars), BaseKit, BASE_BUILD, BASE_PLACE, getBaseRig, getTruckPlate.
// Scénu vždycky vrátí tak, jak byla. Stav hry nečte ani nemění.
// ============================================================

const Z2_LOOK = { // a = natočení, e = výška pohledu, u = kolik metrů se vejde na šířku, at = střed, ratio = šířka ku výšce
    base: { a: 0.5, e: 0.62, u: 156, at: [3.5, 7, 0], ratio: 1.5 },
    tower: { a: 0.5, e: 0.3, u: 25.5, at: [-4, 20.4, -12], ratio: 0.56 },
    gate: { a: 0.86, e: 0.36, u: 48, at: [47.6, 4.4, 21.6], ratio: 1.5 }
};

function createPhoto2d(view, T) {
    const { gl, scene } = view, V = (x, y, z) => new T.Vector3(x, y, z);
    const camera = id => {
        const q = Z2_LOOK[id], w = q.u / 2, h = w / q.ratio, c = new T.OrthographicCamera(-w, w, h, -h, 1, 900), at = V(...q.at);
        c.position.set(Math.sin(q.a) * Math.cos(q.e), Math.sin(q.e), Math.cos(q.a) * Math.cos(q.e)).multiplyScalar(420).add(at); c.lookAt(at); c.updateMatrixWorld(); return c;
    };
    // Místo ve scéně → procenta fotky
    const spot = (cam, x, y, z) => { const p = V(x, y, z).project(cam); return [(p.x + 1) * 50, (1 - p.y) * 50]; };
    const hull = list => { // obrys kvádru na fotce
        const p = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const r = []; for (const s of q) { while (r.length > 1 && turn(r[r.length - 2], r[r.length - 1], s) <= 0) r.pop(); r.push(s); } r.pop(); return r; };
        return half(p).concat(half(p.reverse())).map(q => q.map(n => Math.round(n * 100) / 100));
    };
    const outline = (cam, mesh) => { const s = mesh.scale, p = mesh.position, r = mesh.rotation.y, c = Math.cos(r), n = Math.sin(r), l = []; for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const k of [-0.5, 0.5]) { const x = i * s.x, z = k * s.z; l.push(spot(cam, p.x + x * c + z * n, p.y + j * s.y, p.z - x * n + z * c)); } return hull(l); };

    // Vyfotí scénu. only = jen tyhle skupiny, hide = bez nich, area = výřez v procentech, clip = roviny, za kterými se nekreslí
    function shoot(cam, w, ratio, { only, hide = [], area = [0, 0, 100, 100], clip, shadow = true } = {}) {
        const h = Math.round(w / ratio), old = gl.getSize(new T.Vector2()), dpr = gl.getPixelRatio(), was = [], keep = new Set(), gone = new Set();
        (only || []).forEach(g => g.traverse(o => keep.add(o))); hide.forEach(g => g.traverse(o => gone.add(o)));
        scene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; if (o.isPoints || gone.has(o) || only && !keep.has(o)) { was.push([o, o.visible]); o.visible = false; } });
        const [ax, ay, aw, ah] = area.map((n, i) => Math.round(n / 100 * (i % 2 ? h : w)));
        gl.setPixelRatio(1); gl.setSize(aw, ah, false); cam.setViewOffset(w, h, ax, ay, aw, ah); cam.updateProjectionMatrix(); gl.clippingPlanes = clip || []; if (shadow) gl.shadowMap.needsUpdate = true;
        gl.render(scene, cam);
        const c = document.createElement('canvas'); c.width = aw; c.height = ah; c.getContext('2d').drawImage(gl.domElement, 0, 0);
        cam.clearViewOffset(); cam.updateProjectionMatrix(); gl.clippingPlanes = []; was.forEach(([o, v]) => { o.visible = v; }); gl.setPixelRatio(dpr); gl.setSize(old.x, old.y, false); gl.shadowMap.needsUpdate = true; view.wake();
        return { img: c, area };
    }
    const away = home => [...view.cars.values()].filter(c => !home || !home.includes(String(c.id))).map(c => c.g); // auta na cestě na fotku nepatří

    // Celá základna. spots = kam jde klepnout: obrys a místo pro popisek
    function base(model, w = 1740) {
        const cam = camera('base'), spots = [], depth = p => p.x * Math.sin(Z2_LOOK.base.a) + p.z * Math.cos(Z2_LOOK.base.a);
        view.things.forEach((t, id) => { if (!t.pick || id === 'yard' || /^floor/.test(id)) return; const p = t.pick.position, s = t.pick.scale; spots.push({ id, poly: outline(cam, t.pick), top: spot(cam, p.x, p.y + s.y / 2 + (s.y > 2 ? 0.6 : 0), p.z), z: depth(p) }); });
        const [tx, tz] = BASE_PLACE.tower, box = (id, x, z, bw, bh, bd) => { const m = new T.Mesh(); m.position.set(x, bh / 2, z); m.scale.set(bw, bh, bd); spots.push({ id, poly: outline(cam, m), top: spot(cam, x, bh + 0.8, z), z: depth(m.position) }); };
        box('tower', tx, tz, 15, BASE_GROUND_H + BASE_FLOOR_H * Math.max(1, ...model.floors.filter(f => f.status !== 'ghost').map(f => f.id)) + 1, 15); box('gate', 45.6, 21.6, 6, 7, 12);
        view.cars.forEach(c => { if (model.home.includes(String(c.id)) && c.g.visible) spots.push({ id: 'car:' + c.id, poly: outline(cam, c.pick), top: spot(cam, c.pick.position.x, 4.4, c.pick.position.z), z: depth(c.pick.position) + 3 }); });
        return { ...shoot(cam, w, Z2_LOOK.base.ratio, { hide: away(model.home) }), ratio: Z2_LOOK.base.ratio, spots: spots.sort((a, b) => a.z - b.z) };
    }
    // Samotná věž, spots = patra
    function tower(model, w = 620) {
        const cam = camera('tower'), only = [], [x, z] = BASE_PLACE.tower, spots = []; view.things.forEach((t, id) => { if (/^(floor|roof|crane)/.test(id) && t.group) only.push(t.group); if (/^floor/.test(id)) spots.push({ id, poly: outline(cam, t.pick), side: spot(cam, x + 7.5, t.pick.position.y, z - 7.5) }); });
        return { ...shoot(cam, w, Z2_LOOK.tower.ratio, { only }), ratio: Z2_LOOK.tower.ratio, spots };
    }

    // Počet ořezových rovin je u všech vrstev stejný, jinak by grafika materiály připravovala pro každou vrstvu znovu a trvalo by to několikrát déle.
    // Vrátnice ve vrstvách odzadu: back, far (zadní křídlo), booth (budka), car, front (přední sloupek a nápis), armsDown, armFar, armNear (závora dole a nahoře), near (přední křídlo)
    // step = o kolik procent fotky se na ní posune jeden metr cesty (x) a jeden metr do strany (z)
    function gate(guest, w = 1500, full = true) {
        const cam = camera('gate'), R = Z2_LOOK.gate.ratio, leaves = [], arms = [], all = []; scene.traverse(o => { if (o.userData.side && o.parent && !o.isMesh) (Math.abs(o.position.x - 44.85) < 0.05 ? leaves : arms).push(o); });
        leaves.sort((a, b) => a.userData.side - b.userData.side); arms.sort((a, b) => a.position.z - b.position.z); view.cars.forEach(c => all.push(c.g));
        const was = leaves.map(m => m.position.z).concat(arms.map(m => m.rotation.x)), P = (x, y, z, d) => new T.Plane(V(x, y, z), d);
        leaves.forEach(m => { m.position.z = 23.6 + m.userData.side * 2.35; });
        const floor = new T.Mesh(new T.PlaneGeometry(60, 40), new T.ShadowMaterial({ opacity: 0.34 })); floor.rotation.x = -Math.PI / 2; floor.position.set(47, 0.14, 23.6); floor.receiveShadow = true; scene.add(floor); floor.visible = true;
        const crop = pts => { const p = pts.map(q => spot(cam, ...q)), x0 = Math.min(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1])); return [x0, y0, Math.max(...p.map(q => q[0])) - x0, Math.max(...p.map(q => q[1])) - y0]; }, cube = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].map(z => [x, y, z])));
        const pad = c => [...c, ...Array(5 - c.length).fill(P(0, 1, 0, 999))], pic = q => shoot(cam, w, R, { ...q, clip: pad(q.clip || []) }), out = { ratio: R, layers: {} }, L = out.layers, bare = [...all, ...leaves, ...arms, floor];
        if (full) {
        L.back = pic({ hide: bare });
        L.booth = pic({ hide: bare, shadow: false, area: crop(cube(45.6, 53, 0, 10.5, 13.4, 19.2)), clip: [P(1, 0, 0, -45.8), P(0, 0, -1, 19), P(0, 0, 1, -13.6), P(-1, 0, 0, 52.5), P(0, 1, 0, -0.05)] });
        const a = pic({ hide: bare, shadow: false, clip: [P(0, 0, 1, -26.2), P(0, 1, 0, -0.02)] }), b = pic({ hide: bare, shadow: false, area: crop(cube(42.6, 45.6, 4.8, 10.5, 17.6, 29.6)), clip: [P(0, 1, 0, -4.9), P(1, 0, 0, -42.8), P(-1, 0, 0, 45.4)] }); a.img.getContext('2d').drawImage(b.img, Math.round(b.area[0] / 100 * w), Math.round(b.area[1] / 100 * Math.round(w / R))); L.front = a;
        [L.far, L.near] = leaves.map(m => { const z = m.position.z; return pic({ only: [m, floor], area: crop(cube(41.5, 46, 0, 3.6, z - 5, z + 2.8)) }); });
        if (arms.length) { arms.forEach(m => { m.rotation.x = 0; }); const at = { shadow: false, area: crop(cube(41.6, 42.8, 0.5, 6, 18, 29.2)) }; L.armsDown = pic({ ...at, only: arms }); arms.forEach(m => { m.rotation.x = -m.userData.side * 1.45; }); L.armFar = pic({ ...at, only: [arms[0]] }); L.armNear = pic({ ...at, only: [arms[1]] }); }
        }
        if (guest) { // auto stojí předkem na x 48.5 a čeká na bránu
            const v = { trailer: '', ...guest }, k = new BaseKit(T), rig = getBaseRig(v), g = new T.Group(); BASE_BUILD.truck(k, v, 'cab'); if (v.trailer) BASE_BUILD.truck(k, v, 'trailer'); const geo = k.geometry(), mat = {};
            for (const n in geo) { const m = new T.Mesh(geo[n], mat[n] = /^(lit|neon)$/.test(n) ? new T.MeshBasicMaterial({ vertexColors: true }) : new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = n === 'solid'; g.add(m); }
            g.rotation.y = -Math.PI / 2; g.position.set(48.5 + rig.front, 0.12, 20.6); scene.add(g); L.car = pic({ only: [g, floor], area: crop(cube(45, 49.5 + rig.front - rig.rear, 0, 4.6, 16.5, 22.4)) }); out.long = rig.front - rig.rear; scene.remove(g); for (const n in geo) { geo[n].dispose(); mat[n].dispose(); }
        }
        scene.remove(floor); floor.geometry.dispose(); floor.material.dispose(); leaves.forEach((m, i) => { m.position.z = was[i]; }); arms.forEach((m, i) => { m.rotation.x = was[leaves.length + i]; });
        const o = spot(cam, 0, 0, 0), x = spot(cam, 1, 0, 0), z = spot(cam, 0, 0, 1); out.step = { x: [x[0] - o[0], x[1] - o[1]], z: [z[0] - o[0], z[1] - o[1]] };
        out.spots = [['gate', 44.4, 23.6, 1.8, 7, 11], ['gate:guard', 49.1, 16.3, 4.4, 5.4, 4.4]].map(([id, sx, sz, bw, bh, bd]) => { const m = new T.Mesh(); m.position.set(sx, bh / 2, sz); m.scale.set(bw, bh, bd); return { id, poly: outline(cam, m), top: spot(cam, sx, bh + 0.6, sz) }; });
        return out;
    }
    const guest = (v, w) => gate(v, w, false).layers.car; // jen vrstva s autem, pro další návštěvu
    return { base, tower, gate, guest };
}
