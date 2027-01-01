// ============================================================
// KVALITA OBRAZU
// Jedno nastavení pro všechny 3D obrazy: Úsporná, Běžná a Pěkná. Vybírá se v nastavení (menu.js) a platí pro celé zařízení.
// Vzhled aut a staveb je na Běžnou i Pěknou stejný. Úsporná je bez stínů a základna za stránkami stojí.
// Kromě toho je tu příprava scény bokem, ať se hra při otevírání 3D nezastaví.
// ============================================================

// sharp = kolik bodů obrazu nejvýš připadne na bod stránky, behind = po kolika milisekundách se kreslí základna za otevřenou stránkou, covered = totéž pod velkým panelem, kde jsou vidět jen okraje (0 = stojí)
const QUALITY_KEY = 'jirstan_kvalita', QUALITY = {
    nizka: { n: 'Úsporná', s: 'bez stínů, pro slabší počítač a telefon', sharp: 1, behind: 0, covered: 0 },
    bezna: { n: 'Běžná', s: 'stíny a ostrý obraz, za stránkami šetří', sharp: 1.5, behind: 80, covered: 200 },
    pekna: { n: 'Pěkná', s: 'nejjemnější obraz, pro silnější počítač', sharp: 2, behind: 80, covered: 80 }
};
function getQuality() {
    if (!getQuality.now) {
        let own = null; try { own = localStorage.getItem(QUALITY_KEY); } catch (e) { /* bez uložené volby platí běžná */ }
        getQuality.now = own in QUALITY ? own : getSettings().fine3d ? 'bezna' : 'nizka'; // kdo měl dřív vypnutou vysokou kvalitu, zůstane na úsporné
    }
    return getQuality.now;
}
const getSharpness = (max = 2) => Math.min(window.devicePixelRatio || 1, QUALITY[getQuality()].sharp, max);
// Volba hráče platí hned. Co si hra sama ubrala, když se obraz trhal, se tím zkusí znovu.
function setQuality(id) {
    if (!(id in QUALITY)) return; getQuality.now = id; const fine = id !== 'nizka';
    try { localStorage.setItem(QUALITY_KEY, id); } catch (e) { /* platí jen teď */ }
    saveSettings({ fine3d: fine }); [base3d.view, map3d.view, salon.view].forEach(v => v && v.setFine(fine));
    resetHallPace(); refreshWorld();
}

// --- Příprava scény bokem ---
// Grafika si před prvním snímkem chystá barvy a světla (shadery). Dřív na ni hra čekala a na chvíli se celá zastavila. Teď se to chystá vedle a kreslit se začne, až je hotovo.
// Materiály s ořezem (auto zajíždí za bránu, loď do doku) potřebují vlastní verzi, tu Three.js umí připravit až po snímku s ořezem. Proto se před nimi nakreslí jeden prázdný.
function compileScene(gl, draw, scene, cam) {
    const cuts = o => gl.localClippingEnabled ? Math.max(0, ...[].concat(o.material).map(m => m.clippingPlanes ? m.clippingPlanes.length : 0)) : 0, counts = new Set();
    const part = n => ({ traverseVisible() {}, traverse: f => scene.traverse(o => { if (o.material && cuts(o) === n) f(o); }) });
    scene.traverse(o => { if (o.material) counts.add(cuts(o)); });
    for (const n of [...counts].sort()) {
        if (n) {
            const m = new THREE.MeshBasicMaterial({ clippingPlanes: Array.from({ length: n }, () => new THREE.Plane()) }), box = new THREE.BoxGeometry(), t = new THREE.WebGLRenderTarget(1, 1), view = new THREE.PerspectiveCamera(); view.position.z = 3;
            gl.setRenderTarget(t); draw(new THREE.Scene().add(new THREE.Mesh(box, m)), view); gl.setRenderTarget(null); m.dispose(); box.dispose(); t.dispose();
        }
        gl.compile(part(n), cam, scene);
    }
}
// Vrátí funkci ready(scéna, kamera): řekne, jestli se už smí kreslit, a poprvé přípravu spustí. ready.after(f) = co udělat, až bude hotovo. host a text = nápis, který je zatím vidět.
function createWarmUp(gl, host, text) {
    const draw = gl.render.bind(gl); let step = 0, t0 = 0, sign = null; const jobs = []; gl.debug.checkShaderErrors = false; // kontrola chyb čeká na grafiku a zdržuje
    if (host) { sign = document.createElement('div'); sign.className = 'b3-wait'; sign.textContent = text; host.append(sign); }
    const done = () => { if (step === 2 || gl.getContext().isContextLost()) return; step = 2; if (sign) sign.remove(); jobs.splice(0).forEach(f => f()); }; // scéna, kterou mezitím někdo zavřel, už nic nedělá
    const look = () => { if (gl.getContext().isContextLost()) return; if (performance.now() - t0 > 3000 || gl.info.programs.every(p => p.isReady())) done(); else setTimeout(look, 16); };
    const ready = (scene, cam) => {
        if (step) return step === 2; step = 1; t0 = performance.now();
        try { compileScene(gl, draw, scene, cam); setTimeout(look, 0); } catch (e) { done(); } return step === 2;
    };
    ready.after = f => { if (step === 2) f(); else jobs.push(f); }; return ready;
}
