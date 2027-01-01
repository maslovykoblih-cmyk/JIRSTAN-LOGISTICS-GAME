// ============================================================
// ZVUKY VRÁTNICE: nová sada místo pípání. Všechno vyrábí kód, žádné soubory ani licence.
// Píše se stejnými nástroji jako SOUND_KIT v sound.js: k.tone(tvar, výška, od, délka, síla, volby) a k.hiss(od, délka, síla, volby).
// Zapojení: Object.assign(SOUND_KIT, GATE_ZVUKY); Object.assign(SOUND_KINDS, GATE_ZVUKY_DRUH);
// Zásady zůstávají: tiše, pozvolný začátek, žádné rány.
// ============================================================

const GATE_ZVUKY = (() => {
    // Dřívko: základní tón a dva slabší nad ním, které zmizí dřív. Díky tomu zní jako zvonkohra, ne jako pípnutí.
    const wood = (k, f, at, len, v) => k.tone('sine', f, at, len, v, { up: 0.014, low: 5000 }).tone('sine', f * 2, at, len * 0.5, v * 0.3, { up: 0.012, low: 6000 }).tone('sine', f * 3.01, at, len * 0.24, v * 0.12, { up: 0.01, low: 7000 });
    // Klapnutí kovu, ztlumené
    const clank = (k, at, v = 0.04) => k.tone('triangle', 236, at, 0.13, v, { to: 150, up: 0.012 }).tone('sine', 640, at, 0.09, v * 0.3, { up: 0.01 }).hiss(at, 0.05, v * 0.35, { low: 2600, high: 700, up: 0.01 });
    // Motor brány: hučení, kolečka v kolejnici a jemné cvakání řetězu
    const drive = (k, a, b) => { k.tone('sawtooth', a, 0, 2, 0.026, { to: b, up: 0.22, low: 320 }).tone('triangle', a * 2, 0.02, 1.96, 0.017, { to: b * 2, up: 0.25, low: 700 }).hiss(0.05, 1.9, 0.034, { low: 1500, high: 380, up: 0.3 }); for (let i = 0; i < 11; i++) k.hiss(0.14 + i * 0.165, 0.045, 0.02, { low: 3200, high: 1100, up: 0.012 }); };
    const engine = (k, f, len, v) => { k.tone('sawtooth', f, 0, len, v, { to: f * 1.16, up: 0.4, low: 260 }).tone('sawtooth', f * 1.51, 0, len, v * 0.4, { to: f * 1.74, up: 0.4, low: 380 }).hiss(0, len, v * 0.35, { low: 420, high: 90, up: 0.4 }); };
    // Štěknutí: hrdlo klouže dolů a k němu krátký dech
    const woof = (k, at, f) => k.tone('sawtooth', f, at, 0.13, 0.05, { to: f * 0.5, up: 0.014, low: 1250 }).tone('triangle', f * 0.52, at, 0.15, 0.045, { to: f * 0.34, up: 0.014 }).hiss(at, 0.09, 0.03, { low: 2100, high: 480, up: 0.012 });
    let dogNo = 0;
    return {
        // interkom: dvě dřívka, dole krátké zapraskání linky
        bell: k => { wood(k, 659, 0, 0.75, 0.05); wood(k, 523, 0.34, 1, 0.05); k.hiss(1.12, 0.09, 0.008, { low: 2400, high: 900 }); },
        gate: k => { drive(k, 70, 80); clank(k, 1.98, 0.034); },
        gateShut: k => { drive(k, 78, 66); clank(k, 1.93, 0.036); clank(k, 2.05, 0.024); },
        // vzduchová houkačka tahače: krátce a dlouze
        horn: k => { for (const [at, len] of [[0, 0.22], [0.34, 0.85]]) { k.tone('sawtooth', 277, at, len, 0.034, { up: 0.045, low: 1150 }).tone('sawtooth', 349, at, len, 0.027, { up: 0.05, low: 1250 }).tone('triangle', 139, at, len, 0.03, { up: 0.05 }).hiss(at, len * 0.9, 0.008, { low: 2600, high: 800, up: 0.05 }); } },
        beep: k => { for (const [at, len] of [[0, 0.13], [0.21, 0.2]]) k.tone('triangle', 415, at, len, 0.045, { up: 0.018 }).tone('triangle', 523, at, len, 0.034, { up: 0.018 }).tone('sawtooth', 415, at, len, 0.008, { up: 0.02, low: 1500 }); },
        ship: k => k.tone('sawtooth', 92, 0, 2.1, 0.038, { to: 90, up: 0.35, low: 420 }).tone('sawtooth', 116, 0.03, 2, 0.022, { to: 114, up: 0.4, low: 460 }).tone('triangle', 184, 0, 1.9, 0.016, { to: 181, up: 0.4 }).hiss(0, 2, 0.012, { low: 700, high: 120, up: 0.4 }),
        motor: k => { engine(k, 48, 2.4, 0.05); },
        // Brok štěká pokaždé trochu jinak
        bark: k => { const n = dogNo++ % 3; woof(k, 0, 400); if (n !== 1) woof(k, 0.27, 372); if (n === 2) woof(k, 0.5, 430); },
        // váha: ručička se ustálí a potvrdí
        weigh: k => { for (const at of [0, 0.13, 0.3]) k.hiss(at, 0.04, 0.014, { low: 3000, high: 1200, up: 0.012 }); wood(k, 784, 0.52, 0.3, 0.032); wood(k, 1047, 0.68, 0.5, 0.032); },
        // automat: mletí, nalévání, cinknutí. Trvá šest vteřin jako obrázek.
        coffee: k => { k.hiss(0.05, 1.3, 0.034, { low: 2600, high: 600, up: 0.18 }).tone('sawtooth', 96, 0.05, 1.25, 0.02, { to: 112, up: 0.2, low: 520 }).hiss(1.7, 3.1, 0.026, { low: 1500, high: 450, up: 0.5 }).tone('sine', 300, 1.8, 2.8, 0.008, { to: 560, up: 0.6 }); wood(k, 1319, 5.3, 0.7, 0.026); },
        fountain: k => { k.hiss(0, 3.4, 0.05, { low: 3200, high: 420, up: 0.8 }); [1180, 930, 1420, 1060, 1290, 880, 1500, 1010].forEach((f, i) => k.tone('sine', f, 0.5 + i * 0.29 + (i % 3) * 0.05, 0.09, 0.014, { to: f * 1.35, up: 0.014, low: 5000 })); },
        // kamera: přepnutí záběru a uložená fotka
        camera: k => k.tone('sine', 940, 0, 0.07, 0.034, { up: 0.014 }).hiss(0.05, 0.12, 0.02, { low: 4200, high: 1400, up: 0.02 }),
        snap: k => k.hiss(0, 0.045, 0.08, { low: 4200, high: 1300, up: 0.012 }).hiss(0.085, 0.06, 0.06, { low: 3000, high: 900, up: 0.012 }),
        // autobus a kamion po zastavení upustí vzduch
        brake: k => k.hiss(0, 0.62, 0.06, { low: 5200, high: 1500, up: 0.03 }).hiss(0.7, 0.16, 0.026, { low: 4200, high: 1700, up: 0.02 })
    };
})();
// Pod který vypínač v nabídce Zvuky nové druhy patří
const GATE_ZVUKY_DRUH = { gateShut: 'gate', weigh: 'gate', coffee: 'gate', fountain: 'nature', camera: 'gate', snap: 'gate', brake: 'cars' };
if (typeof window !== 'undefined') Object.assign(window, { GATE_ZVUKY, GATE_ZVUKY_DRUH });
Object.assign(SOUND_KIT, GATE_ZVUKY); Object.assign(SOUND_KINDS, GATE_ZVUKY_DRUH);
