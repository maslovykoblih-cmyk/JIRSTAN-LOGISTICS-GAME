// ============================================================
// ZVUKY JIRSTANOVA: vyrábí je kód, žádné soubory ani licence.
// Píše se stejnými nástroji jako SOUND_KIT v sound.js. Zapojení: Object.assign(SOUND_KIT, TOWN_ZVUKY);
// Zásady zůstávají: tiše, pozvolný začátek, žádné rány.
// ============================================================

const TOWN_ZVUKY = (() => {
    const wood = (k, f, at, len, v) => k.tone('sine', f, at, len, v, { up: 0.014, low: 5000 }).tone('sine', f * 2, at, len * 0.5, v * 0.3, { up: 0.012, low: 6000 }).tone('sine', f * 3.01, at, len * 0.24, v * 0.12, { up: 0.01, low: 7000 });
    return {
        // stavba stojí: krátká stoupající znělka a pod ní měkký akord
        townDone: k => { [[523, 0], [659, 0.16], [784, 0.32], [1047, 0.52]].forEach(([f, at], i) => wood(k, f, at, i === 3 ? 1.5 : 0.6, 0.035)); for (const f of [262, 330, 392]) k.tone('triangle', f, 0.5, 1.5, 0.016, { up: 0.14, low: 1600 }); },
        // vyložená fůra: vzduch z brzd, tři prkna a potvrzení
        townLoad: k => { k.hiss(0, 0.45, 0.04, { low: 4800, high: 1400, up: 0.03 }); for (const [at, f] of [[0.42, 196], [0.6, 174], [0.8, 208]]) k.tone('triangle', f, at, 0.14, 0.045, { to: f * 0.7, up: 0.012 }).hiss(at, 0.05, 0.02, { low: 1900, high: 500, up: 0.01 }); wood(k, 784, 1.08, 0.5, 0.03); },
        // vlak: dvojtónová píšťala z dálky a kola přes spoje
        townTrain: k => { for (const [at, len] of [[0, 0.3], [0.42, 0.8]]) for (const f of [440, 554]) k.tone('triangle', f, at, len, 0.02, { up: 0.06, low: 1700 }); for (let i = 0; i < 5; i++) for (const q of [0, 0.13]) k.tone('triangle', 130, 1.1 + i * 0.42 + q, 0.09, 0.024, { to: 96, up: 0.012 }).hiss(1.1 + i * 0.42 + q, 0.05, 0.012, { low: 1300, high: 300, up: 0.01 }); }
    };
})();
