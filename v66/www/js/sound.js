// ============================================================
// ZVUKY: co je slyšet, vypínače a prostředí základny (motory, počasí, příroda)
// Všechno vyrábí kód, hra kvůli zvuku nic nestahuje. Každý zvuk je tichý a začíná pozvolna, hřmění a jiné rány schválně chybí.
// Hlasitost a výstup jsou v core.js (getSoundOut), zvonek, houkačky a hlasy v gate.js (baseSound, gateSpeak).
// ============================================================

// Vypínače platí pro celé zařízení (SETTINGS v core.js). base = patří pod hlavní vypínač Zvuky základny.
const SOUND_GROUPS = [
    { id: 'gate', base: true, n: 'Brána', d: 'zvonek, vrata a pes Brok' },
    { id: 'voices', base: true, n: 'Hlasy', d: 'vrátný a řidiči u brány mluví nahlas' },
    { id: 'cars', base: true, n: 'Auta, lodě a letadla', d: 'tiché motory a houkačky' },
    { id: 'sky', base: true, n: 'Počasí', d: 'déšť a vítr, bez hromů' },
    { id: 'nature', base: true, n: 'Příroda', d: 'ptáci ve dne, cvrčci v noci, vlnky' },
    { id: 'news', n: 'Peníze a zprávy', d: 'cinknutí za zakázku, telefon, úspěch' },
    { id: 'ride', n: 'Ještěrka', d: 'tichý motor a palety při směně ve skladu' },
    { id: 'clicks', n: 'Kliknutí', d: 'tiché cvaknutí tlačítek' }
];
const SOUND_KINDS = { gate: 'gate', bell: 'gate', bark: 'gate' }; // ostatní zvuky základny patří k autům

const air = { touched: false, tap: -1e9, now: null, song: 0, news: -1e9, cash: -1e9, machines: 0, duck: 0, sample: null };

const isBaseSoundOn = () => !!getGate().sound && getSettings().base;
const isBaseHeard = () => isBaseSoundOn() && getVolume() > 0;
function canBaseSound(kind) { return isBaseHeard() && getSettings()[SOUND_KINDS[kind] || 'cars'] && !isMenuOpen() && !document.hidden; }

// Hlavní vypínač základny. Stejný je na Vrátnici, v nabídce i jako reproduktor v obraze.
function setBaseSound(on) {
    getGate().sound = on; saveSettings({ base: on });
    if (on && !getVolume()) saveSettings({ volume: SETTINGS.volume });
    if (!on && window.speechSynthesis) speechSynthesis.cancel();
    if (!menu.fresh && !menu.gone) saveGame();
    showSoundState(); tickAir();
}
function showSoundState() {
    const b = base3d.box && base3d.box.querySelector('.b3-snd'), on = isBaseHeard();
    if (b) { b.setAttribute('aria-pressed', on); b.title = on ? 'Vypnout zvuky základny' : 'Zapnout zvuky základny'; b.setAttribute('aria-label', b.title); }
    if (isGateTab()) renderGatePanel();
}
const SPEAKER = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path class="on" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';

// --- Krátké zvuky ---

// Nástroje: tone = tón, hiss = šum. from a len jsou vteřiny, up = jak dlouho zvuk nabíhá, low/high = ořez výšek a hloubek.
function getKit(ctx, out) {
    const t0 = ctx.currentTime, play = (src, from, len, vol, { up = 0.02, low = 2400, high = 0 }) => {
        const t = t0 + from, g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; src.connect(f); let last = f;
        if (high) { const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = high; f.connect(h); last = h; }
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.setValueAtTime(vol, t + Math.max(up, len * 0.45)); g.gain.linearRampToValueAtTime(0.0001, t + len);
        last.connect(g); g.connect(out); src.start(t); src.stop(t + len + 0.03);
    };
    return {
        tone(type, freq, from, len, vol, o = {}) { const s = ctx.createOscillator(), t = t0 + from; s.type = type; s.frequency.setValueAtTime(freq, t); if (o.to) s.frequency.linearRampToValueAtTime(o.to, t + len); play(s, from, len, vol, o); return this; },
        hiss(from, len, vol, o = {}) { const s = ctx.createBufferSource(); s.buffer = getNoise(ctx); s.loop = true; play(s, from, len, vol, o); return this; }
    };
}
// Šest vteřin růžového šumu, základ deště, větru, vlnek i vrat. Konec plynule navazuje na začátek.
function getNoise(ctx) {
    if (ctx.jirstanNoise) return ctx.jirstanNoise;
    const rate = ctx.sampleRate, n = Math.floor(rate * 6), mix = Math.floor(rate / 4), raw = new Float32Array(n + mix); let a = 0, b = 0, c = 0;
    for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; raw[i] = (a + b + c + w * 0.1848) * 0.2; }
    const buf = ctx.createBuffer(1, n, rate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = i < mix ? raw[i] * Math.sqrt(i / mix) + raw[n + i] * Math.sqrt(1 - i / mix) : raw[i];
    return ctx.jirstanNoise = buf;
}

const SOUND_KIT = {
    gate: k => k.hiss(0, 2, 0.075, { low: 620, high: 120, up: 0.25 }).tone('triangle', 112, 0, 2, 0.032, { to: 124, up: 0.25 }).tone('sine', 190, 1.92, 0.16, 0.05, { to: 130, up: 0.015 }),
    ok: k => k.tone('sine', 587, 0, 0.16, 0.035).tone('sine', 880, 0.11, 0.3, 0.035),
    no: k => k.tone('sine', 330, 0, 0.18, 0.045, { up: 0.03 }).tone('sine', 262, 0.17, 0.3, 0.045, { up: 0.03 }),
    buy: k => [523, 659, 784].forEach((f, i) => k.tone('triangle', f, i * 0.13, i === 2 ? 0.7 : 0.3, 0.045)),
    win: k => [392, 523, 659, 784].forEach((f, i) => k.tone('triangle', f, i * 0.16, i === 3 ? 1.1 : 0.4, 0.04)) || k.tone('sine', 523, 0.64, 1.1, 0.025, { up: 0.1 }),
    broken: k => [440, 370, 311].forEach((f, i) => k.tone('sine', f, i * 0.24, 0.36, 0.04, { up: 0.05 })),
    forkNear: k => k.tone('sine', 660, 0, 0.12, 0.018), forkPick: k => k.tone('triangle', 300, 0, 0.16, 0.035).tone('triangle', 420, 0.09, 0.2, 0.035), forkPut: k => k.tone('sine', 520, 0, 0.18, 0.035).tone('sine', 780, 0.1, 0.26, 0.035),
    forkBump: k => k.tone('triangle', 110, 0, 0.22, 0.05, { to: 80, up: 0.03 }),
    forkExact: k => [784, 988, 1319].forEach((f, i) => k.tone('sine', f, i * 0.07, 0.24, 0.026)), forkClink: k => [1900, 2400, 2150].forEach((f, i) => k.tone('sine', f, i * 0.07, 0.25, 0.012, { low: 6000 })), forkWobble: k => k.tone('triangle', 200, 0, 0.26, 0.03, { up: 0.04 }),
    forkHorn: k => k.tone('triangle', 392, 0, 0.26, 0.05, { up: 0.02 }).tone('triangle', 494, 0, 0.26, 0.04, { up: 0.02 }), forkTune: k => [523, 659, 784, 1047].forEach((f, i) => k.tone('triangle', f, i * 0.12, i === 3 ? 0.4 : 0.14, 0.045, { up: 0.015 })), forkCat: k => k.tone('triangle', 620, 0, 0.18, 0.028, { to: 860, up: 0.04 }).tone('triangle', 860, 0.17, 0.32, 0.028, { to: 540 }), forkRobot: k => k.tone('sine', 1100, 0, 0.09, 0.014).tone('sine', 1400, 0.1, 0.11, 0.014),
    phone: k => [0, 0.75].forEach(s => { for (let i = 0; i < 8; i++) k.tone('sine', i % 2 ? 659 : 523, s + i * 0.055, 0.075, 0.035, { up: 0.02 }); }),
    ice: k => [784, 988, 1175, 988, 880, 1047, 784].forEach((f, i) => k.tone('sine', f, i * 0.24, i === 6 ? 0.9 : 0.42, 0.035).tone('sine', f * 2, i * 0.24, 0.2, 0.007)),
    cricket: k => { for (let i = 0; i < 4; i++) k.tone('sine', 4300, i * 0.062, 0.042, 0.0055, { low: 9000, up: 0.012 }); }
};
// Čtyři ptáci: vrabec, sýkora, kos a pěnkava. Hlavní je ticho mezi nimi.
const SOUND_BIRDS = {
    sparrow: k => { for (let i = 0; i < 4; i++) k.tone('sine', 3500, i * 0.21, 0.1, 0.013, { to: 2900, low: 8000 }); },
    tit: k => { for (let i = 0; i < 3; i++) k.tone('sine', 4100, i * 0.36, 0.12, 0.011, { low: 8000 }).tone('sine', 3250, i * 0.36 + 0.15, 0.15, 0.012, { low: 8000 }); },
    blackbird: k => k.tone('sine', 1950, 0, 0.22, 0.016, { to: 2250, low: 8000 }).tone('sine', 2500, 0.28, 0.16, 0.014, { to: 2150, low: 8000 }).tone('sine', 1800, 0.5, 0.3, 0.016, { to: 2400, low: 8000 }).tone('sine', 3200, 0.86, 0.09, 0.008, { to: 3600, low: 8000 }),
    finch: k => { for (let i = 0; i < 7; i++) k.tone('sine', 3700 - i * 190, i * 0.105, 0.085, 0.011, { to: 3400 - i * 190, low: 8000 }); k.tone('sine', 2500, 0.78, 0.22, 0.013, { to: 3100, low: 8000 }); }
};

// Zprávy: znějí po jedné, na otevřené menu a schovanou stránku mlčí
function playNews(kind) {
    const now = performance.now();
    if (!SOUND_KIT[kind] || !canPlayNews() || now - air.news < 900) return false;
    air.news = now; return playKit(SOUND_KIT[kind]);
}
function canPlayNews() { return air.touched && !document.hidden && !isMenuOpen() && !window.__IS_SIMULATION__ && getVolume() > 0 && getSettings().news; }
// Velká flotila doručuje pořád, cinkne se proto nejvýš jednou za tři vteřiny
function canPlayCash() { const now = performance.now(); if (!canPlayNews() || now - air.cash < 3000) return false; air.cash = air.news = now; return true; }
function playKit(maker) { try { const ctx = getAudioContext(); if (!ctx) return false; maker(getKit(ctx, getSoundOut(ctx))); return true; } catch (e) { return false; /* zvuk není nutný */ } }

// Hláška na obrazovce zazní, jen když je to odpověď na klepnutí hráče. Hra se sama od sebe neozývá.
const countMachines = () => ['vehicles', 'ships', 'planes', 'buses'].reduce((n, k) => n + (state[k] || []).length, 0);
function soundNotice(type) {
    const n = countMachines(), more = n > air.machines; air.machines = n;
    if (performance.now() - air.tap < 700) playNews(more ? 'buy' : type === 'danger' || type === 'warning' ? 'no' : type === 'success' || type === 'gold' ? 'ok' : '');
}

// --- Prostředí základny ---

// Jeden šum rozdělený na déšť, vítr a vlnky, a k tomu jeden motor. Hlasitosti se mění vždycky plynule.
function makeAir(ctx, out) {
    const node = (type, set = {}) => { const n = ctx['create' + type](); for (const k in set) n[k] && n[k].setValueAtTime ? n[k].setValueAtTime(set[k], ctx.currentTime) : n[k] = set[k]; return n; };
    const chain = (...list) => { list.reduce((a, b) => (a.connect(b), b)); return list[list.length - 1]; };
    const filter = (type, frequency, Q = 0.7) => node('BiquadFilter', { type, frequency, Q }), gain = v => node('Gain', { gain: v }), sources = [], start = s => { s.start(); sources.push(s); return s; };
    const lid = filter('lowpass', 16000), noise = start(node('BufferSource', { buffer: getNoise(ctx), loop: true })), g = { rain: gain(0), wind: gain(0), sea: gain(0), motor: gain(0) };
    const sway = (rate, deep) => { const v = gain(1 - deep), lfo = start(node('Oscillator', { frequency: rate })); chain(lfo, gain(deep), v.gain); return v; }; // poryvy větru a příboj
    chain(lid, out); for (const k of ['rain', 'wind', 'sea']) g[k].connect(lid);
    chain(noise, filter('highpass', 900), filter('lowpass', 6500), gain(1), g.rain); chain(noise, filter('lowpass', 380), gain(0.35), g.rain);
    chain(noise, filter('bandpass', 330, 0.8), sway(0.07, 0.42), g.wind); chain(noise, filter('lowpass', 560), sway(0.11, 0.48), g.sea);
    const saw = [1, 1.012].map(k => start(node('Oscillator', { type: 'sawtooth', frequency: 60 * k }))), low = filter('lowpass', 340), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
    saw.forEach(s => s.connect(low)); chain(low, g.motor); chain(noise, filter('bandpass', 520, 0.8), gain(0.7), g.motor); chain(g.motor, pan, lid);
    return {
        ctx, stopped: false,
        set(want, slow = 1.1) {
            const t = ctx.currentTime, to = (p, v, k) => p.setTargetAtTime(v, t, k);
            for (const k of ['rain', 'wind', 'sea']) to(g[k].gain, want[k] || 0, slow);
            to(lid.frequency, want.inside ? 480 : 16000, 0.3);
            const m = want.motor; to(g.motor.gain, m ? m.vol : 0, 0.35); if (m) { saw.forEach((s, i) => to(s.frequency, m.hz * (i ? 1.012 : 1), 0.45)); if (pan.pan) to(pan.pan, m.pan, 0.25); }
        },
        stop() { if (this.stopped) return; this.stopped = true; sources.forEach(s => s.stop(ctx.currentTime + 0.05)); setTimeout(() => lid.disconnect(), 200); }
    };
}

// Co má být právě slyšet. null = ticho.
function getAirWant() {
    if (!air.touched || document.hidden || isMenuOpen() || !isBaseHeard() || !base3d.box || !base3d.box.offsetParent) return null;
    const s = getSettings(), w = state.weather, season = getSeason().id, night = getNightLevel() > 0.6, scene = base3d.box.querySelector('.b3-scene'), inside = !scene.hidden && scene.dataset.view === 'floor';
    const want = { rain: 0, wind: 0, sea: 0, inside, song: null, motor: s.cars && !inside ? getMotorWant() : null };
    if (s.sky) { want.rain = { rain: 0.05, storm: 0.062 }[w] || 0; want.wind = { storm: 0.07, snow: 0.06, rain: 0.03 }[w] || (season === 'autumn' ? 0.03 : 0.014); }
    if (s.nature) {
        want.sea = 0.022;
        if (!inside && w === 'sun') want.song = night ? (season === 'summer' ? 'cricket' : null) : season;
    }
    if (inside) { want.rain *= 0.7; want.wind *= 0.5; want.sea = 0; }
    return want;
}
// Motor nejbližšího auta, které právě jede nebo čeká u brány
const MOTOR_HZ = { van: 78, bus: 64, solo: 60, semi: 54 };
function getMotorWant() {
    const v = base3d.view; if (!v || !v.running() || getBaseMode() === 'flat' || isBaseCalm()) return null;
    let best = null, near = 1e9;
    v.cars.forEach(c => { if (!c.route || c.at !== 'road' || !c.g.visible) return; const d = c.g.position.distanceTo(v.cam.position); if (d < near) { near = d; best = c; } });
    if (!best) return null;
    const p = best.g.position.clone().project(v.cam);
    return { hz: (MOTOR_HZ[best.rig.key] || 56) * (best.moving ? 1.12 : 0.84), vol: 0.05 * Math.max(0.12, Math.min(1, 1.2 - near / 85)) * (best.moving ? 1 : 0.55), pan: Math.max(-0.6, Math.min(0.6, p.x * 0.6)) };
}

// Za jak dlouho se ozve další pták: na jaře často, v zimě jen občas sýkora
const SONGS = { spring: [3, 8, ['sparrow', 'tit', 'blackbird', 'finch']], summer: [5, 12, ['sparrow', 'blackbird', 'finch']], autumn: [9, 20, ['sparrow', 'tit']], winter: [14, 30, ['tit']] };
function tickAir() {
    air.machines = countMachines();
    const want = getAirWant(), t = performance.now();
    if (!want) {
        if (air.now) { const a = air.now; air.now = null; a.set({}, 0.25); setTimeout(() => a.stop(), 1500); }
        return;
    }
    const ctx = getAudioContext(); if (!ctx) return;
    const out = getSoundOut(ctx);
    if (!air.now) { air.now = makeAir(ctx, air.out = ctx.createGain()); air.out.connect(out); air.song = t + 2500; }
    air.out.gain.setTargetAtTime(t < air.duck ? 0.45 : 1, ctx.currentTime, 0.3); // když někdo mluví, okolí se ztiší
    air.now.set(want);
    if (!want.song) { air.song = Math.max(air.song, t + 1500); return; }
    if (t < air.song) return;
    if (want.song === 'cricket') { SOUND_KIT.cricket(getKit(ctx, air.out)); air.song = t + 700 + Math.random() * 500; return; }
    const [a, b, list] = SONGS[want.song]; SOUND_BIRDS[pickOne(list)](getKit(ctx, air.out)); air.song = t + (a + Math.random() * (b - a)) * 1000;
}
// Hlas u brány ztiší okolí. Některé prohlížeče konec věty neohlásí, proto má ztišení i svůj konec.
function duckAir(u) { u.onstart = () => { air.duck = performance.now() + 9000; tickAir(); }; u.onend = u.onerror = () => { air.duck = 0; }; }

setInterval(tickAir, 400);
document.addEventListener('visibilitychange', () => { if (!audioCtx) return; tickAir(); if (document.hidden) audioCtx.suspend(); else if (air.touched) audioCtx.resume(); });
// Prohlížeč pustí zvuk až po prvním klepnutí. Do té doby se nic nechystá, aby to pak nezaznělo najednou.
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, e => { if (e.isTrusted) air.touched = true; }, { capture: true, passive: true });
document.addEventListener('click', () => { air.tap = performance.now(); }, { capture: true, passive: true });

// --- Stránka Zvuky v nabídce ---

function getSoundPage() {
    const s = getSettings(), base = isBaseSoundOn(), check = (id, on, n, d, off) => `<label><span><b>${n}</b><small>${d}</small></span><input type="checkbox" data-set="${id}" ${on ? 'checked' : ''}${off ? ' disabled' : ''}></label>`;
    const row = g => `<div class="mn-snd">${check(g.id, s[g.id], g.n, g.d, g.base && !base)}<button type="button" data-try="${g.id}" aria-label="Přehrát ukázku: ${g.n}" title="Přehrát ukázku"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path class="go" d="M8 5.5v13l11-6.5z"/><path class="stop" d="M7 7h10v10H7z"/></svg></button></div>`;
    return `<h2>Zvuky</h2><p class="mn-note mn-tip">Šipkou si zvuk pustíš na zkoušku, vypínačem ho vypneš.</p>
        <div class="mn-set"><label><span><b>Hlasitost</b><small id="mn-vol">${getVolumeText(s.volume)}</small></span><input type="range" min="0" max="100" step="5" value="${s.volume}" data-set="volume" aria-label="Hlasitost"></label></div>
        <div class="mn-set">${SOUND_GROUPS.filter(g => !g.base).map(row).join('')}</div>
        <div class="mn-set mn-base"${base ? '' : ' data-off'}>${check('base', base, 'Zvuky základny', 'jeden vypínač pro všechno pod ním')}${SOUND_GROUPS.filter(g => g.base).map(row).join('')}</div>
        <p class="mn-note" id="mn-snd-note" role="status"></p>`;
}
function openSoundPage() { openMenu(); menu.direct = true; showMenuPage('sounds'); }

// Ukázka hraje i s vypnutým vypínačem, hráč si o ni řekl. Dlouhé zvuky znějí čtyři vteřiny.
const SOUND_TRY = {
    ride: { kit: k => { SOUND_KIT.forkPick(k); k.tone('triangle', 110, 0.3, 0.8, 0.03, { to: 150, up: 0.2 }); }, len: 1.2 }, gate: { kit: k => SOUND_KIT.gate(k), len: 2.2 }, news: { kit: k => SOUND_KIT.win(k), len: 1.8 }, clicks: { run: () => playClickSound(), len: 0.3 },
    cars: { air: { motor: { hz: 62, vol: 0.05, pan: 0 } }, len: 4 }, sky: { air: { rain: 0.06, wind: 0.05 }, len: 4 },
    nature: { air: { sea: 0.022 }, kit: k => { SOUND_BIRDS.blackbird(k); }, len: 4 }
};
function stopSample() { const s = air.sample; if (!s) return; air.sample = null; clearTimeout(s.timer); if (s.air) { s.air.set({}, 0.15); setTimeout(() => s.air.stop(), 900); } if (s.out) s.out.gain.setTargetAtTime(0, s.out.context.currentTime, 0.08); if (s.id === 'voices' && window.speechSynthesis) speechSynthesis.cancel(); document.querySelectorAll('[data-try].on').forEach(b => b.classList.remove('on')); }
function trySound(id) {
    const again = air.sample && air.sample.id === id, note = document.getElementById('mn-snd-note'), say = t => { if (note) note.textContent = t; }; stopSample(); say(''); if (again) return;
    if (!getVolume()) return say('Hlasitost je na nule. Přidej ji nahoře.');
    if (id === 'voices') { const ok = speakCzech('Dobrý den, tady vrátnice.', 0.8); if (!ok) return say('Tohle zařízení nemá český hlas. Co kdo říká, uvidíš ve hře napsané.'); air.sample = { id, timer: setTimeout(stopSample, 3000) }; }
    else {
        const x = SOUND_TRY[id], ctx = getAudioContext(); if (!x || !ctx) return;
        const out = ctx.createGain(), s = air.sample = { id, out }; out.connect(getSoundOut(ctx));
        if (x.run) x.run(); if (x.kit) x.kit(getKit(ctx, out)); if (x.air) { s.air = makeAir(ctx, out); s.air.set(x.air, 0.4); }
        s.timer = setTimeout(stopSample, x.len * 1000);
    }
    const b = document.querySelector(`[data-try="${id}"]`); if (b) b.classList.add('on');
}
