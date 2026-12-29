// ============================================================
// ZVUKY DÍLNY
// Krátké zvuky se počítají přímo v prohlížeči, nejsou k nim žádné soubory ani licence.
// const sound = createServisSounds(); sound.play('cvak'); sound.loop('sprej', true); sound.stop(); sound.on = false;
// Prohlížeč dovolí zvuk až po prvním klepnutí, do té doby je ticho.
// ============================================================

function createServisSounds(volume = 0.5) {
    let ctx = null, out = null, hiss = null, now = null, name = '', on = true, last = 0;
    function wake() { if (!on || !(navigator.userActivation ? navigator.userActivation.hasBeenActive : true)) return false; if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx = new A(); out = ctx.createGain(); out.gain.value = volume; out.connect(ctx.destination); hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx.state === 'suspended') ctx.resume(); return true; }
    const env = (g, t, a, len) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); };
    function tone(f, len, { type = 'sine', to = f, a = 0.3, at = 0 } = {}) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); env(g, t, a, len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); }
    function noise(len, f, { q = 1, a = 0.3, at = 0, kind = 'bandpass' } = {}) { const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; b.type = kind; b.frequency.value = f; b.Q.value = q; env(g, t, a, len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02); }
    const SOUND = {
        cvak() { noise(0.03, 3400, { q: 3, a: 0.35 }); tone(1500, 0.03, { type: 'square', a: 0.04 }); },
        klap() { noise(0.05, 1800, { a: 0.5 }); tone(620, 0.12, { type: 'triangle', to: 380, a: 0.35 }); },
        tup() { tone(170, 0.14, { to: 80, a: 0.5 }); noise(0.05, 700, { a: 0.2 }); },
        bouch() { tone(120, 0.28, { to: 45, a: 0.8 }); noise(0.12, 400, { a: 0.4 }); },
        drhni() { noise(0.13, 2300, { q: 0.8, a: 0.16 }); },
        hura() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', a: 0.28, at: i * 0.09 })); },
        presne() { [880, 1320].forEach((f, i) => tone(f, 0.18, { type: 'triangle', a: 0.25, at: i * 0.08 })); },
        mnau() { tone(620, 0.42, { type: 'sawtooth', to: 380, a: 0.09 }); tone(640, 0.42, { to: 390, a: 0.25 }); },
        motor() { for (let i = 0; i < 16; i++) tone(74 + i % 2 * 9, 0.09, { type: 'sawtooth', to: 52, a: 0.2, at: i * 0.075 }); }
    };
    const LOOP = {
        sprej: g => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = hiss; s.loop = true; b.type = 'highpass'; b.frequency.value = 3200; g.gain.value = 0.12; s.connect(b).connect(g); s.start(); return [s]; },
        houk: g => [330, 415].map(f => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; g.gain.value = 0.07; o.connect(g); o.start(); return o; }),
        startuj: g => { const o = ctx.createOscillator(), l = ctx.createOscillator(), m = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 85; l.frequency.value = 7; m.gain.value = 32; l.connect(m).connect(o.frequency); g.gain.value = 0.11; o.connect(g); o.start(); l.start(); return [o, l]; },
        kolo: g => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = hiss; s.loop = true; b.type = 'lowpass'; b.frequency.value = 420; g.gain.value = 0.16; s.connect(b).connect(g); s.start(); return [s]; }
    };
    function stop() { if (now) { const q = now; now = null; name = ''; q.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); q.all.forEach(s => s.stop(ctx.currentTime + 0.2)); } }
    return {
        play(n) { const t = performance.now(); if (!SOUND[n] || (n === 'cvak' || n === 'drhni') && t - last < 45 || !wake()) return; last = t; SOUND[n](); },
        loop(n, go) { if (!go) return stop(); if (name === n || !LOOP[n] || !wake()) return; stop(); const g = ctx.createGain(); g.connect(out); now = { g, all: LOOP[n](g) }; name = n; },
        stop, get on() { return on; }, set on(q) { on = q; if (!q) stop(); }, dispose() { stop(); if (ctx) ctx.close(); }
    };
}
