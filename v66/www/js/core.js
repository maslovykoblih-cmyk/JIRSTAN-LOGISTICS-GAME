window.onerror = function(message, source, lineno, colno, error) {
    alert("JIRSTAN OS CHYBA PŘI STARTU:\n" + message + "\nŘádek: " + lineno + "\nZdroj: " + source);
    console.error("Závažná chyba hry:", error);
    return false;
};

// ============================================================
// SYSTEM TELEMETRY & LOGGING (DEV CONSOLE F12)
// ============================================================
// Číslo, nebo náhradní hodnota. Na rozdíl od `x || 100` nechá nulu nulou.
function numOr(value, def) {
    if (value === null || value === undefined || value === '') return def;
    const n = Number(value);
    return isNaN(n) ? def : n;
}

function SysLog(tag, msg, extra = null) {
    if (window.__IS_SIMULATION__) return;
    const colors = {
        'DISPEČINK': '#00d4ff',
        'EKONOMIKA': '#00ff88',
        'SKLAD': '#ff9d00',
        'VĚŽ': '#b5179e',
        'FLOTILA': '#ffc300',
        'BANKA': '#38bdf8',
        'AUTOBAZAR': '#00f5d4',
        'MYČKA': '#06b6d4',
        'HR': '#ec4899',
        'ZÁMOŘÍ': '#3b82f6',
        'TICK': '#94a3b8',
        'SYSTÉM': '#a855f7'
    };
    const color = colors[tag] || '#00ff88';
    const timeStr = (typeof state !== 'undefined' && state.day !== undefined) ? `[D${state.day} ${String(state.hour||0).padStart(2,'0')}:${String(state.minute||0).padStart(2,'0')}]` : '[INIT]';
    if (extra !== null && extra !== undefined) {
        console.log(`%c[${tag}]%c ${timeStr} ${msg}`, `color:${color}; font-weight:bold; background:#0b1329; padding:2px 6px; border-radius:3px; border:1px solid ${color}44`, `color:#e2e8f0;`, extra);
    } else {
        console.log(`%c[${tag}]%c ${timeStr} ${msg}`, `color:${color}; font-weight:bold; background:#0b1329; padding:2px 6px; border-radius:3px; border:1px solid ${color}44`, `color:#e2e8f0;`);
    }
}
window.SysLog = SysLog;

// ============================================================
// AUDIO SYSTEM (NATIVE JS WEB AUDIO API SOUND DESIGN)
// ============================================================
let audioCtx = null;
function getAudioContext() {
    try {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) audioCtx = new AudioContext();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    } catch (e) {
        return null;
    }
}

// --- Nastavení hráče ---
// Platí pro celé zařízení, proto neleží v uložené hře. Mění se v úvodním menu (menu.js).
const SETTINGS_KEY = 'jirstan_nastaveni', SETTINGS = { volume: 70, clicks: true, fine3d: true, base: true, gate: true, voices: true, cars: true, sky: true, nature: true, news: true, ride: true }; // od base dál vypínače zvuků, viz sound.js
function getSettings() {
    if (!getSettings.now) { getSettings.now = { ...SETTINGS }; try { const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)); for (const k in SETTINGS) if (s && typeof s[k] === typeof SETTINGS[k]) getSettings.now[k] = s[k]; } catch (e) { /* zůstanou výchozí */ } }
    return getSettings.now;
}
function saveSettings(change) { Object.assign(getSettings(), change); try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(getSettings())); } catch (e) { /* platí jen teď */ } }
// Hlasitost 0 až 1,4. Výchozích 70 % zní stejně, jako hra zněla dřív.
function getVolume() { return Math.max(0, Math.min(100, getSettings().volume)) / 70; }
// Všechny zvuky hry vedou přes jeden regulátor
function getSoundOut(ctx) {
    if (!ctx.jirstanOut) { ctx.jirstanOut = ctx.createGain(); ctx.jirstanOut.connect(ctx.destination); }
    ctx.jirstanOut.gain.value = getVolume();
    return ctx.jirstanOut;
}

function playClickSound() {
    if (!getVolume()) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, t0);
        osc.frequency.exponentialRampToValueAtTime(250, t0 + 0.035);
        gain.gain.setValueAtTime(0.025, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.035);
        osc.connect(gain);
        gain.connect(getSoundOut(ctx));
        osc.start(t0);
        osc.stop(t0 + 0.035);
    } catch (e) {}
}
window.playClickSound = playClickSound;

function playCashSound() {
    if (!canPlayCash()) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const t0 = ctx.currentTime;
        
        // 1. Zvuk pokladny / mince (první zvonivý tón B5)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(987.77, t0);
        gain1.gain.setValueAtTime(0.08, t0);
        gain1.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
        osc1.connect(gain1);
        gain1.connect(getSoundOut(ctx));
        osc1.start(t0);
        osc1.stop(t0 + 0.16);

        // 2. Druhý vyšší tón pokladny (E6)
        const t1 = t0 + 0.07;
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(1318.51, t1);
        gain2.gain.setValueAtTime(0.12, t1);
        gain2.gain.exponentialRampToValueAtTime(0.001, t1 + 0.35);
        osc2.connect(gain2);
        gain2.connect(getSoundOut(ctx));
        osc2.start(t1);
        osc2.stop(t1 + 0.35);
    } catch (e) {}
}
window.playCashSound = playCashSound;

// Globální zachycení kliknutí na tlačítka pro jemné UI cvaknutí
document.addEventListener('click', function(e) {
    if (e.target.closest('button, .btn, .nav-btn, .market-tab-btn, .tycoon-dock-btn, .tab-btn') && getSettings().clicks) {
        playClickSound();
    }
}, { passive: true });

/* ============================================================
   JIRSTAN LOGISTICS — V4.0 (GLOBAL EXPANSION)
   PŘIDÁNO: Lodě, Letadla, Nový kontinent, Přístavy, Letiště
   ============================================================ */

// 1. LOKACE A TYPY (UPRAVENO PRO GLOBAL V4.0)




const FACTIONS_DB = {
    nexus: { id: 'nexus', n: 'Nexus Tech', icon: '💻', img: 'faction_nexus.jpg', face: 'styl/nexus.webp', color: '#8fd3ff', lics: [], goods: /elektronik|server|součástky|e-shop/i, desc: 'Elektronika, servery a součástky',
        perks: [
            { req: 250, fx: {speed: 0.05} },
            { req: 500, fx: {fuel: -0.10} },
            { req: 1000, fx: {speed: 0.15, fuel: -0.20} }
        ]
    },
    stavba: { id: 'stavba', n: 'Global Stavba', icon: '🏗️', img: 'faction_stavba.jpg', face: 'styl/globalstavba.webp', color: '#ffb07a', lics: ['adr', 'sypky', 'heavy', 'cars'], goods: /surovin/i, desc: 'Sypké náklady, ADR, nadrozměr a auta',
        perks: [
            { req: 250, fx: {payLic: {lics: ['adr', 'sypky'], label: 'ADR a sypké', value: 0.10}} },
            { req: 500, fx: {wear: -0.20} },
            { req: 1000, fx: {payLic: {lics: ['heavy', 'cars'], label: 'nadrozměr a auta', value: 0.30}} }
        ]
    },
    fresh: { id: 'fresh', n: 'Fresh Foods', icon: '🍎', img: 'faction_fresh.jpg', face: 'styl/fresh.webp', color: '#8fe08a', lics: ['frigo', 'express'], goods: /minerální voda/i, desc: 'Chlazené zboží, expres a nápoje',
        perks: [
            { req: 250, fx: {fatigue: -0.10} },
            { req: 500, fx: {payLic: {lics: ['frigo', 'express'], label: 'frigo a expres', value: 0.20}} },
            { req: 1000, fx: {restHours: -2} }
        ]
    }
};

const NAMES_F = ["Martin", "Jakub", "David", "Lukáš", "Jan", "Tomáš", "Michal", "Pavel", "Ondřej", "Marek", "Zdeněk", "Josef"];
const NAMES_L = ["Zeman", "Krejčí", "Svoboda", "Novák", "Dvořák", "Černý", "Procházka", "Kučera", "Veselý", "Horák", "Němec"];
const BIOS = [
    "Na nočních trasách ho drží při životě hektolitry kávy a hudba.",
    "O přestávkách na odpočívadlech hraje staré strategie na notebooku.",
    "Bývalý sportovec, vykládku zvládá rychleji než ještěrka.",
    "Precizní řidič, který si potrpí na čistý štít u nehodovosti.",
    "Nadšenec do veteránů a technických inovací.",
    "Kliďas, kterého nerozhází ani páteční zácpa na D1.",
    "Zkušený vlk silnic, který projede každou vánici.",
    "Mladý dravý talent s citem pro nízkou spotřebu."
];
const TRAITS = [
    {id: 'normal', n: 'Běžný', speed: 1.0, cons: 1.0, fatigue: 1.0},
    {id: 'racer', n: 'Závodník', speed: 1.15, cons: 1.2, fatigue: 1.1},
    {id: 'eco', n: 'Ekolog', speed: 0.85, cons: 0.8, fatigue: 0.9},
    {id: 'iron', n: 'Držák', speed: 1.0, cons: 1.0, fatigue: 0.8},
    {id: 'safe', n: 'Opatrný', speed: 0.95, cons: 0.9, fatigue: 0.9},
    {id: 'nightowl', n: 'Noční jezdec', speed: 1.10, cons: 1.0, fatigue: 0.85},
    {id: 'beast', n: 'Silák', speed: 1.05, cons: 1.1, fatigue: 0.8}
];

// 2. KOMPLETNÍ DATABÁZE VYLEPŠENÍ, VÝZKUMŮ A BUDOV
// Výbava vozu. Základ platí pro nákladní auta a tahače, `van` je to, čím se liší dodávka (false = do dodávky se nedává).
// part = část auta v autoservisu (servis.js): 0 motor, 1 nádrž a kryty, 2 kabina, 3 podvozek. Účinky odpovídají zhruba tomu, co díly dělají doopravdy.
// requires = co musí být namontované dřív, short = jak se tomu krátce říká, ask = co si řidič řekne (requests.js).
const UPGRADES_DB = [
    {id: 'chip', part: 0, n: 'Čip 1. stupně', cost: 40000, fx: {speed: 0.10}, van: {cost: 20000}},
    {id: 'chip2', part: 0, n: 'Čip 2. stupně', cost: 80000, fx: {speed: 0.18}, requires: 'chip', replaces: 'chip', note: 'Nahradí 1. stupeň.', van: {cost: 40000}},
    {id: 'gps', part: 0, n: 'Navigace pro kamiony', cost: 15000, fx: {speed: 0.05}, note: 'Vede mimo nízké podjezdy a úzké ulice.', van: {n: 'Navigace s dopravou', cost: 8000, note: 'Vyhne se kolonám.'}},
    {id: 'ecotires', part: 1, n: 'Úsporné pneumatiky', cost: 24000, fx: {fuel: -0.05}, van: {cost: 10000}},
    {id: 'aero', part: 1, n: 'Střešní a boční kryty', cost: 36000, fx: {fuel: -0.07}, note: 'Vzduch auto míň brzdí.', van: false},
    {id: 'cruise', part: 1, n: 'Předvídavý tempomat', cost: 28000, fx: {fuel: -0.04}, note: 'Zná kopce na trase a zbytečně nepřidává.', van: {n: 'Tempomat', cost: 9000, fx: {fuel: -0.03}, note: 'Drží stálou rychlost.'}},
    {id: 'bigtank', part: 1, n: 'Velká nádrž', cost: 35000, fx: {fuelPrice: -0.08, tank: 0.5}, note: 'Tankuje jen tam, kde je levně.', van: {cost: 14000}},
    {id: 'inverter', part: 2, n: 'Měnič napětí z 24 na 230 V', short: 'měnič', cost: 14000, fx: {mood: 0.004}, note: 'Nabije notebook a utáhne spotřebiče v kabině.', ask: 'měnič napětí, ať si mám kde nabít věci', van: {n: 'Měnič napětí z 12 na 230 V', cost: 5000}},
    {id: 'seats', part: 2, n: 'Vzduchem odpružená sedačka', cost: 30000, fx: {fatigue: -0.08}, ask: 'lepší sedačka, večer mě bolí záda', van: {n: 'Sedačka s bederní opěrkou', cost: 14000, fx: {fatigue: -0.06}}},
    {id: 'bed', part: 2, n: 'Zdravotní matrace', cost: 12000, fx: {restHours: -1}, note: 'Líp se na ní vyspí a vyrazí dřív.', ask: 'nová matrace, na té staré se špatně spí', van: {n: 'Spací nástavba', cost: 60000, note: 'Postel nad kabinou, nemusí hledat ubytování.', ask: 'spací nástavba, ať nemusím hledat ubytování'}},
    {id: 'heater', part: 2, n: 'Nezávislé topení', cost: 28000, fx: {fatigue: -0.04, mood: 0.003}, note: 'Hřeje i s vypnutým motorem.', ask: 'nezávislé topení, ráno bývá v kabině zima', van: {cost: 18000}},
    {id: 'ac', part: 2, n: 'Nezávislá klimatizace', cost: 40000, fx: {fatigue: -0.08}, note: 'Chladí i při stání.', ask: 'klimatizace, v létě je tu horko', van: {n: 'Klimatizace', cost: 22000, note: ''}},
    {id: 'fridge', part: 2, n: 'Lednička', cost: 14000, fx: {fatigue: -0.03}, note: 'Jede přímo na 24 V, měnič nepotřebuje.', ask: 'lednička na pití a svačinu', van: {n: 'Autochladnička', cost: 6000, note: 'Jede přímo na 12 V, měnič nepotřebuje.'}},
    {id: 'coffee', part: 2, n: 'Kávovar', cost: 9000, fx: {fatigue: -0.05}, requires: 'inverter', ask: 'kávovar, ať nemusím stavět u každé pumpy', van: {n: 'Malý kávovar', cost: 3500, fx: {fatigue: -0.04}}},
    {id: 'microwave', part: 2, n: 'Mikrovlnka', cost: 5000, fx: {fatigue: -0.02, mood: 0.004}, requires: 'inverter', note: 'Teplé jídlo i na parkovišti.', ask: 'mikrovlnka na teplé jídlo', van: false},
    {id: 'tv', part: 2, n: 'Televize', cost: 12000, fx: {mood: 0.008}, requires: 'inverter', note: 'Po směně je co dělat.', ask: 'malá televize na večer', van: false},
    {id: 'frame', part: 3, n: 'Zesílené pérování', cost: 60000, fx: {wear: -0.25}, van: {cost: 22000, fx: {wear: -0.20}}},
    {id: 'retarder', part: 3, n: 'Retardér', cost: 45000, fx: {wear: -0.15}, note: 'Zpomaluje auto místo brzd, ty pak vydrží déle.', van: false},
    {id: 'diag', part: 3, n: 'Palubní diagnostika', cost: 18000, fx: {breakdown: -0.20}, note: 'Ohlásí závadu dřív, než se něco pokazí.', van: {cost: 9000}}
];

const TECH_DB = [
    {id: 'bulk_buy', n: 'Hromadný nákup paliva', cost: 100000, fx: {fuelPrice: -0.10}, req: null, time: 120, minRep: 0},
    {id: 'recruit', n: 'HR Oddělení', cost: 150000, fx: {hire: -0.50}, req: null, time: 180, minRep: 100},
    {id: 'logistics', n: 'Pokročilá logistika', cost: 250000, fx: {speed: 0.05}, req: 'bulk_buy', time: 300, minRep: 110},
    {id: 'branding', n: 'Jméno, které lidé znají', cost: 500000, fx: {pay: 0.05}, req: 'logistics', time: 480, minRep: 120},
    {id: 'eco_trucks', n: 'Dotace na ekologii', cost: 600000, fx: {fuel: -0.15}, req: 'branding', time: 400, minRep: 130},
    {id: 'sim', n: 'Simulátor jízdy', cost: 300000, fx: {xp: 1}, req: 'recruit', time: 360, minRep: 115},
    {id: 'global_lic', n: 'Globální licence', cost: 2000000, fx: {pay: 0.10}, req: 'branding', time: 720, minRep: 150},
    {id: 'gps_fleet', n: 'Satelitní flotila', cost: 800000, fx: {speed: 0.15}, req: 'logistics', time: 600, minRep: 140},
    {id: 'ai_disp', n: 'AI Dispečink', cost: 6000000, fx: {pay: 0.20}, req: 'sim', time: 1000, minRep: 200},
    {id: 'nightshift', n: 'Noční provoz', cost: 1000000, fx: {payNight: 0.40}, req: 'logistics', time: 300, minRep: 120},
    {id: 'corp_network', n: 'Korporátní sítě', cost: 750000, note: 'Odemkne zakázky partnerů (frakcí). Roste s nimi vztah a ten dává další bonusy.', fx: {partnerPay: 0.15}, req: 'branding', time: 400, minRep: 130},
    {id: 'darkweb', n: 'Tajný kontakt', cost: 1500000, note: 'Odemyká přístup k Černému trhu. Brutální odměny, ale riskantní.', req: 'logistics', time: 600, minRep: 80},
    {id: 'mega_trailers', n: 'Vývoj Mega-Návěsů', cost: 3000000, fx: {payTrailer: 0.20}, req: 'logistics', time: 500, minRep: 120},
    {id: 'aero_design', n: 'Aero Dynamika', cost: 1500000, fx: {wear: -0.30}, req: 'eco_trucks', time: 600, minRep: 140},
    {id: 'drone_delivery', n: 'Dronové trasování', cost: 3000000, note: 'Díky dronům se auta vyhnou zácpám.', fx: {speed: 0.10}, req: 'ai_disp', time: 800, minRep: 180},
    {id: 'quantum_gps', n: 'Satelity Jirstan', cost: 4000000, note: 'Vlastní síť satelitů.', fx: {overseasSpeed: 0.20}, req: 'gps_fleet', time: 1000, minRep: 200}
];

const HQ_DB = [
    {id: 'garage', n: '🏗️ Garáž', desc: 'Krytá stání pro auta.', maxLvl: 15, baseCost: 150000, icon: '🚛', bonus: 'Kapacita aut +2/lvl'},
    {id: 'office', n: '🏢 Kancelář', desc: 'Odtud se shánějí zakázky a mluví se se zákazníky.', maxLvl: 5, baseCost: 150000, icon: '📋'},
    {id: 'workshop', n: '🔧 Autoservis', desc: 'Zlevní opravy a auta se o něco míň opotřebí.', maxLvl: 5, baseCost: 100000, icon: '⚙️', fx: {service: -0.10, wear: -0.02}},
    {id: 'logistics_center', n: '📦 Logistické centrum', desc: 'Třídí zásilky, aby auta, lodě i letadla odjížděly plné a včas.', maxLvl: 5, baseCost: 300000, icon: '📦', fx: {pay: 0.03}},
    {id: 'fuel_depot', n: '⛽ Nádrž', desc: 'Vlastní nafta ze zásoby. Kdo kupuje víc najednou, má ji levněji.', maxLvl: 5, baseCost: 120000, icon: '⛽'},
    {id: 'relax_zone', n: '🌴 Relax zóna', desc: 'Místo, kde si řidiči po cestě odpočinou.', maxLvl: 5, baseCost: 200000, icon: '☕', fx: {fatigue: -0.05}},
    // Nové HQ budovy V4.0
    {id: 'port_hub', n: '⚓ Přístavní překladiště', desc: 'Molo pro vlastní nákladní lodě a kontejnery ze zámoří.', maxLvl: 5, baseCost: 2000000, icon: '🚢', bonus: 'Kapacita lodí +1/lvl'},
    {id: 'airport_hangar', n: '✈️ Letištní hangár', desc: 'Dráha a hangár pro vlastní nákladní letadla.', maxLvl: 5, baseCost: 5000000, icon: '🛫', bonus: 'Kapacita letadel +1/lvl'},
    {id: 'bus_terminal', n: '🚌 Autobusový terminál', desc: 'Nástupiště a stání pro vlastní autobusy.', maxLvl: 5, baseCost: 20000000, icon: '🚌', bonus: 'Kapacita autobusů +2/lvl'}
];

// routes = denní zisk z tras na začátku hry, fleet = auta (m model, n kusů, t návěs), která po převzetí přejdou k tobě
const COMPETITORS_DB = [
    {id: 'fastex', n: 'Apex Global Freight', face: 'styl/fastex.webp', color: '#ff9aa8', skill: 'speed', desc: 'Bleskové dodávky, vždycky ve spěchu.', power: 1.2, home: 'Drážďany', routes: 110000, debt: 5000000, lic: ['express', 'stehovani', 'sypky', 'wood', 'frigo'],
        fleet: [{m: 'MB Sprinter 319', n: 3}, {m: 'Mercedes-Benz Atego', n: 2}, {m: 'Volvo FH 460', n: 3, t: 'plachta'}]},
    {id: 'greenroad', n: 'Vanguard Transport', face: 'styl/greenroad.webp', color: '#6fdba0', skill: 'eco', desc: 'Úsporná flotila a slušní řidiči.', power: 0.9, home: 'Brno', routes: 45000, debt: 2000000, lic: ['express', 'stehovani', 'sypky'],
        fleet: [{m: 'VW Crafter 35', n: 3}, {m: 'DAF LF 210', n: 2}, {m: 'Iveco S-Way', n: 1, t: 'sklopka'}]},
    {id: 'atlas', n: 'Obsidian Logistics', face: 'styl/atlas.webp', color: '#7cc8ff', skill: 'volume', desc: 'Velké objemy, dálky a vlastní trajekt.', power: 1.1, home: 'Hamburk', routes: 330000, debt: 15000000, lic: ['stehovani', 'sypky', 'wood', 'frigo', 'cars'],
        fleet: [{m: 'MAN TGX Individual', n: 4, t: 'frigo'}, {m: 'Renault T-High', n: 3, t: 'mega'}, {m: 'Pobřežní trajekt', n: 1}]},
    {id: 'premium', n: 'Premium Links', face: 'styl/premium.webp', color: '#ffd257', skill: 'luxury', desc: 'Vozí ceniny, léky a těžké náklady.', power: 1.3, home: 'Vídeň', routes: 750000, debt: 22000000, lic: ['express', 'frigo', 'leky', 'ceniny', 'cars', 'adr', 'heavy'],
        fleet: [{m: 'Scania S770 V8', n: 6, t: 'cisterna'}, {m: 'Volvo FH16 750', n: 2, t: 'podval'}, {m: 'Cessna 208 Caravan', n: 1}]},
    {id: 'jirstan', n: 'Apex Monolith', face: 'styl/jirstan.webp', color: '#c79bff', skill: 'monopoly', desc: 'Obr, který určuje ceny celému trhu.', power: 5.0, home: 'Praha', routes: 20000000, debt: 350000000, lic: ['express', 'stehovani', 'sypky', 'wood', 'frigo', 'leky', 'ceniny', 'cars', 'adr', 'heavy'],
        fleet: [{m: 'Goliath TITAN 8x8', n: 10, t: 'road_train'}, {m: 'Tesla Semi (Elektro)', n: 6, t: 'nadrozmer_pro'}, {m: 'Oceánský ropný tanker', n: 2}, {m: 'Giga-Třída Jirstan Leviathan', n: 1}, {m: 'Airbus A330F', n: 1}, {m: 'Boeing 747-8 Freighter', n: 1}]}
];

const CHALLENGE_DB = [
    {id: 'c1', n: 'Rychlostní výzva', desc: 'Dovez celkem 5 zakázek', reward: 80000, repReward: 5, target: 5, type: 'deliveries'},
    {id: 'c2', n: 'Zlatá trasa', desc: 'Vydělej celkem 1 milion Kč', reward: 150000, repReward: 10, target: 1000000, type: 'earned'},
    {id: 'c3', n: 'Cestovatel', desc: 'Ujeď celkem 5 000 km', reward: 200000, repReward: 15, target: 5000, type: 'distance'},
    {id: 'c4', n: 'Mistr smluv', desc: 'Dokonči 3 firemní smlouvy', reward: 500000, repReward: 20, target: 3, type: 'contracts'},
    {id: 'c5', n: 'Logistický magnát', desc: 'Vydělej celkem 50 milionů Kč', reward: 5000000, repReward: 50, target: 50000000, type: 'earned'}
];

const DEFAULT_SILHOUETTE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='200' viewBox='0 0 160 200' style='background:%23020c03;'><rect x='40' y='40' width='80' height='80' fill='%2300ff66' opacity='0.3'/><rect x='20' y='120' width='120' height='80' fill='%2300ff66' opacity='0.3'/><rect x='55' y='65' width='15' height='15' fill='%2300ff66'/><rect x='90' y='65' width='15' height='15' fill='%2300ff66'/><rect x='70' y='95' width='20' height='10' fill='%2300ff66'/></svg>";
const DEFAULT_CEO_SILHOUETTE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='200' viewBox='0 0 160 200' style='background:%23060a16;'><rect x='30' y='50' width='100' height='100' fill='%23e0a899'/><rect x='20' y='140' width='120' height='60' fill='%231c2438'/><rect x='50' y='140' width='60' height='20' fill='%23ffffff'/><rect x='70' y='140' width='20' height='60' fill='%23ff0055'/><rect x='45' y='80' width='20' height='15' fill='%23333333'/><rect x='95' y='80' width='20' height='15' fill='%23333333'/><rect x='40' y='30' width='80' height='30' fill='%23e59b12'/></svg>";
const DEFAULT_CTO_SILHOUETTE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='200' viewBox='0 0 160 200' style='background:%23060a16;'><rect x='30' y='50' width='100' height='100' fill='%23d09585'/><rect x='20' y='140' width='120' height='60' fill='%232b6cb0'/><rect x='45' y='80' width='18' height='12' fill='%2300ff66' opacity='0.8'/><rect x='97' y='80' width='18' height='12' fill='%2300ff66' opacity='0.8'/><rect x='30' y='25' width='100' height='35' fill='%23222222'/></svg>";

const STAFF_DEFS = {
    dispatcher: { id: 'dispatcher', n: 'HLAVNÍ DISPEČER', cost: 20000, img: 'portrety/dispecer.jpg', desc: 'Rozdělí běžné jízdy autům, která mu svěříš. Začne se dvěma a s každou úrovní zvládne další. Lepší zakázky nechá tobě.', xpPerLevel: 200, skills: [{id: 'negotiator', n: 'Vyjednávač', fx: {pay: 0.10}, cost: 80000}, {id: 'routing', n: 'Efektivní trasy', fx: {speed: 0.10}, cost: 80000}] },
    mechanic: { id: 'mechanic', n: 'HLAVNÍ MECHANIK', cost: 75000, img: 'portrety/mechanik.jpg', desc: 'Udržuje flotilu v kondici.', fx: {service: -0.30}, xpPerLevel: 200, skills: [{id: 'preventive', n: 'Prevence', fx: {wear: -0.25, breakdown: -0.25}, cost: 80000}, {id: 'quickfix', n: 'Rychloservis', note: 'Porucha bez odtahu.', fx: {service: -0.20}, cost: 100000}] },
    accountant: { id: 'accountant', n: 'SIMONA VRÁNOVÁ (CFO)', cost: 30000, img: 'portrety/simona.jpg', desc: 'Optimalizuje firemní cashflow, pasivní výnosy ze spoření a hlídá daně.', xpPerLevel: 150, skills: [{id: 'tax', n: 'Daně bez chyb', fx: {dailyCost: -0.20}, cost: 80000}, {id: 'audit', n: 'Auditní profík', fx: {audit: 1}, cost: 100000}, {id: 'investment', n: 'Investiční guru', fx: {interest: 0.20}, cost: 120000}, {id: 'costcutter', n: 'Šetřitel', fx: {buy: -0.10}, cost: 150000}, {id: 'payroll', n: 'Mzdová', fx: {training: -0.25}, cost: 100000}, {id: 'hedging', n: 'Předem domluvená nafta', fx: {fuelPrice: -0.10}, cost: 80000}] }
};

const MARKET_DB = { 
    crypto: { n: '🪙 JirstanCoin (JC)', risk: 0.25, drift: 0, base: 50, color: '#ffc300', desc: 'Firemní kryptoměna. Cena hodně skáče, ale časem se vrací k 50 Kč.' },
    bitcoin: { n: '₿ Bitcoin (BTC)', risk: 0.18, drift: 0.004, base: 1250000, color: '#f7931a', desc: 'Globální digitální rezervní aktivum.' },
    techstocks: { n: '🌐 Global Tech Index', risk: 0.12, drift: 0.0035, base: 2800, color: '#00f5d4', desc: 'Index předních technologických a AI společností.' },
    stock: { n: '🚛 Logistics ETF', risk: 0.07, drift: 0.003, base: 650, color: '#00d4ff', desc: 'Diverzifikovaný fond mezinárodní nákladní dopravy.' },
    realestate: { n: '🏢 Nemovitostní fond', risk: 0.03, drift: 0.0025, base: 12500, color: '#f72585', desc: 'Prémiová logistická centra a mrakodrapy.' },
    conservative: { n: '🛡️ Státní dluhopisy', risk: 0.015, drift: 0.0018, base: 100, color: '#00f260', desc: 'Garantované státní dluhopisy s nízkým rizikem.' }
};

// 3. KOMPLETNÍ SEZNAM VŠECH VOZIDEL (vč. LODÍ A LETADEL V4.0)
const CAR_DB = [
    {cat: 'van', model: "Fiat Ducato", price: 250000, load: 1, spd: 1.4, img: 'van_fiat.jpg'},
    {cat: 'van', model: "Ford Transit Custom", price: 280000, load: 1, spd: 1.3, img: 'van_ford.jpg'},
    {cat: 'van', model: "Renault Master", price: 290000, load: 1, spd: 1.35, img: 'van_renault.jpg'},
    {cat: 'van', model: "VW Crafter 35", price: 320000, load: 1.05, spd: 1.4, img: 'van_vw.jpg'},
    {cat: 'van', model: "MB Sprinter 319", price: 350000, load: 1.1, spd: 1.5, img: 'van_mb.jpg'},
    {cat: 'solo', model: "Iveco Eurocargo", price: 850000, load: 1, spd: 1.0, img: 'solo_iveco.jpg'},
    {cat: 'solo', model: "DAF LF 210", price: 890000, load: 1, spd: 1.1, img: 'solo_daf.jpg'},
    {cat: 'solo', model: "MAN TGL 12.250", price: 950000, load: 1, spd: 1.15, img: 'solo_man.jpg'},
    {cat: 'solo', model: "Volvo FL 250", price: 980000, load: 1.03, spd: 1.15, img: 'solo_volvo.jpg'},
    {cat: 'solo', model: "Mercedes-Benz Atego", price: 1050000, load: 1.05, spd: 1.2, img: 'solo_mb.jpg'},
    {cat: 'solo', model: "Tatra Phoenix (Agro)", price: 1150000, load: 1.2, spd: 1.1, img: 'solo_tatra.jpg'},
    {cat: 'semi', model: "Scania R450 (Ojetá)", price: 1500000, load: 1, spd: 1.2, img: 'semi_scania_old.jpg'},
    {cat: 'semi', model: "Iveco S-Way", price: 2100000, load: 1.2, spd: 1.25, img: 'semi_iveco.jpg'},
    {cat: 'semi', model: "Volvo FH 460", price: 2200000, load: 1.2, spd: 1.35, img: 'semi_volvo460.jpg'},
    {cat: 'semi', model: "Renault T-High", price: 2700000, load: 1.35, spd: 1.3, img: 'semi_renault.jpg'},
    {cat: 'semi', model: "Mercedes Actros MP5", price: 2900000, load: 1.4, spd: 1.3, img: 'semi_mb.jpg'},
    {cat: 'semi', model: "MAN TGX Individual", price: 3000000, load: 1.3, spd: 1.4, img: 'semi_man.jpg'},
    {cat: 'semi', model: "DAF XG+", price: 3200000, load: 1.32, spd: 1.45, img: 'semi_daf.jpg'},
    {cat: 'semi', model: "Volvo FH16 750", price: 3400000, load: 1.36, spd: 1.6, img: 'semi_volvo.jpg'},
    {cat: 'semi', model: "Scania S770 V8", price: 3500000, load: 1.38, spd: 1.6, img: 'semi_scania.jpg'},
    {cat: 'semi', model: "Kenworth W900", price: 3800000, load: 1.6, spd: 1.3, img: 'semi_kenworth.jpg'},
    {cat: 'semi', model: "Tesla Semi (Elektro)", price: 4500000, load: 1.4, spd: 1.7, img: 'semi_tesla.jpg'},
    {cat: 'semi', model: "Goliath TITAN 8x8", price: 8500000, load: 1.7, spd: 2.0, img: 'semi_titan.jpg'}
];

// Barvy z autosalonu. Vůz si ukládá jen id (v.color), bez něj má tovární barvu svého modelu.
const CAR_COLORS = [
    { id: 'white', n: 'Bílá', c: '#f3f4f6' }, { id: 'silver', n: 'Stříbrná', c: '#a9b1bb' }, { id: 'black', n: 'Černá', c: '#1b1c22' },
    { id: 'red', n: 'Červená', c: '#d4202a' }, { id: 'orange', n: 'Oranžová', c: '#f0701c' }, { id: 'yellow', n: 'Žlutá', c: '#f6b81a' },
    { id: 'green', n: 'Zelená', c: '#2f9e4a' }, { id: 'blue', n: 'Modrá', c: '#1f66d0' }, { id: 'purple', n: 'Fialová', c: '#7446d8' }
];
const GOLD_COLOR = { id: 'gold', n: 'Zlatá', c: '#e2ab2b' }; // odměna za dokončenou kariéru (career.js), koupit nejde
function getCarColor(id) { return id === 'gold' ? GOLD_COLOR : CAR_COLORS.find(x => x.id === id) || (Object.keys(SEASON_PAINTS).includes(id) ? SEASON_PAINTS[id] : null); } // SEASON_PAINTS = nátěry za denní zakázky (today.js)
// Kolečko s barvou a jejím jménem pro obrazovku Vozy. Tovární barva je vidět na fotce, proto se nevypisuje.
function getCarColorTag(v, name = true) { const x = getCarColor(v.color); return x ? `<span class="lak"${name ? '' : ` title="${x.n}"`}><i style="--c:${x.c}"></i>${name ? x.n : ''}</span>` : ''; }

const FLIP_CAR_DB = [
    {id:'hatch', n:'Hatchback', basePrice:150000, img:'car_hatch.jpg'},
    {id:'sedan', n:'Sedan', basePrice:400000, img:'car_sedan.jpg'},
    {id:'suv', n:'SUV', basePrice:800000, img:'car_suv.jpg'},
    {id:'sport', n:'Sport', basePrice:2000000, img:'car_sport.jpg'},
];

const BUS_DB = [    {cat: 'bus', model: "Městský autobus", price: 4000000, load: 1, spd: 0.9, capacity: 50, luxury: 1, img: 'bus_city.jpg'},
    {cat: 'bus', model: "Expresní microbus", price: 5500000, load: 1.3, spd: 1.1, capacity: 32, luxury: 2, img: 'bus_micro.jpg'},
    {cat: 'bus', model: "Dálkový autobus", price: 7500000, load: 1.7, spd: 1.2, capacity: 55, luxury: 3, img: 'bus_coach.jpg'},
    {cat: 'bus', model: "Kloubový autobus (Patrový)", price: 10000000, load: 2.2, spd: 1.15, capacity: 70, luxury: 4, img: 'bus_double.jpg'},
    {cat: 'bus', model: "Luxusní zájezdový autobus", price: 12000000, load: 2.6, spd: 1.3, capacity: 40, luxury: 5, img: 'bus_coach.jpg'},
    {cat: 'bus', model: "Super Luxusní Autobus", price: 20000000, load: 4.2, spd: 1.5, capacity: 35, luxury: 7, img: 'bus_double.jpg'}
];

const BUS_ROUTES = [
    {id:'city', name:'Městská linka', dailyIncome: 45000, fuelCost: 10, condLoss: 7, desc:'Krátké oběhy napříč městem, stabilní výnosy.'},
    {id:'intercity', name:'Meziměstská linka', dailyIncome: 85000, fuelCost: 25, condLoss: 12, desc:'Spojení hlavních měst, výnosnější ale náročnější na údržbu.'},
    {id:'tour', name:'Zájezdová linka', dailyIncome: 110000, fuelCost: 45, condLoss: 18, desc:'Luxusní turistické trasy s vysokou marží.'}
];

// NOVÉ DATABÁZE PRO V4.0 (Zámoří)
const SHIP_DB = [
    {cat: 'ship', model: "Pobřežní trajekt", price: 10000000, load: 1, spd: 1.0, fuelReq: 5, img: 'ship_ferry.jpg'},
    {cat: 'ship', model: "Střední kontejnerová loď", price: 35000000, load: 3.2, spd: 1.1, fuelReq: 10, img: 'ship_container.jpg'},
    {cat: 'ship', model: "Oceánský ropný tanker", price: 75000000, load: 6.6, spd: 1.0, fuelReq: 15, img: 'ship_tanker.jpg'},
    {cat: 'ship', model: "Giga-Třída Jirstan Leviathan", price: 150000000, load: 12, spd: 1.2, fuelReq: 25, img: 'ship_leviathan.jpg'}
];

const PLANE_DB = [
    {cat: 'plane', model: "Cessna 208 Caravan", price: 15000000, load: 1, spd: 0.5, fuelReq: 8, img: 'plane_cessna.jpg'},
    {cat: 'plane', model: "Airbus A330F", price: 85000000, load: 3.8, spd: 1.3, fuelReq: 30, img: 'plane_a330.jpg'},
    {cat: 'plane', model: "Boeing 747-8 Freighter", price: 150000000, load: 6, spd: 1.4, fuelReq: 50, img: 'plane_747.jpg'},
    {cat: 'plane', model: "Antonov An-225 Mriya II", price: 300000000, load: 12, spd: 1.25, fuelReq: 100, img: 'plane_antonov.jpg'}
];

const TRAILERS_DB = [ 
    {id: 'plachta', n: 'PLACHTA', price: 300000, bonus: 1.05, img: 'trailer_curtain.jpg'}, 
    {id: 'mega', n: 'MEGA NÁVĚS', price: 450000, bonus: 1.10, img: 'trailer_mega.jpg'}, 
    {id: 'klanicovy', n: 'KLANICOVÝ (Dřevo)', price: 500000, bonus: 1.12, img: 'trailer_wood.jpg'},
    {id: 'sklopka', n: 'SKLOPKA (Sypké)', price: 600000, bonus: 1.15, img: 'trailer_tipper.jpg'}, 
    {id: 'frigo', n: 'CHLADÍRNSKÝ (Frigo)', price: 800000, bonus: 1.20, img: 'trailer_reefer.jpg'}, 
    {id: 'autoprepravnik', n: 'AUTOPŘEPRAVNÍK', price: 900000, bonus: 1.25, img: 'trailer_cars.jpg'},
    {id: 'cisterna', n: 'CISTERNA (ADR)', price: 1000000, bonus: 1.30, img: 'trailer_tanker.jpg'}, 
    {id: 'podval', n: 'HLUBINNÝ PODVALNÍK', price: 1500000, bonus: 1.35, img: 'trailer_lowbed.jpg'},
    {id: 'nadrozmer_pro', n: 'NADROZMĚR PRO', price: 2500000, bonus: 1.45, img: 'trailer_heavypro.jpg'},
    {id: 'road_train', n: 'SILNIČNÍ VLAK (AU)', price: 4000000, bonus: 1.60, img: 'trailer_roadtrain.jpg'}
];

const MACHINES_DB = [ 
    {id: 'desta', n: 'Vysokozdvižný vozík', c: 150000, inc: 1500, img: 'stroje/mach_forklift.webp', bg: '#a9ddf5'}, 
    {id: 'bagr', n: 'Bagr CAT 320', c: 850000, inc: 9000, img: 'stroje/mach_excavator.webp', bg: '#ffd8ae'}, 
    {id: 'nakladac', n: 'Kolový nakladač', c: 1200000, inc: 14000, img: 'stroje/mach_loader.webp', bg: '#c9e7a0'}, 
    {id: 'jerab', n: 'Autojeřáb Liebherr', c: 3500000, inc: 45000, img: 'stroje/mach_crane.webp', bg: '#ffe08a'},
    {id: 'drtic', n: 'Mobilní drtič kamene', c: 5000000, inc: 70000, img: 'stroje/mach_crusher.webp', bg: '#bbdbff'},
    {id: 'tezebni', n: 'Těžební rypadlo', c: 15000000, inc: 250000, img: 'stroje/mach_mining.webp', bg: '#d4c4ff'},
    {id: 'server', n: 'Krypto server', c: 2500000, inc: 0, incCrypto: 30, img: 'stroje/mach_server.webp', bg: '#ffc9dd'}
];


const WEATHER_TYPES = [ 
    {id: 'sun', n: '☀️ Slunečno', speed: 1.0, speedMod: 1.0, desc: 'Ideální podmínky pro rychlou přepravu.'}, 
    {id: 'rain', n: '🌧️ Déšť', speed: 0.8, speedMod: 0.8, desc: 'Mokrá vozovka.'}, 
    {id: 'storm', n: '⛈️ Bouřka', speed: 0.6, speedMod: 0.6, desc: 'Hustá bouřka a kroupy.'}, 
    {id: 'snow', n: '❄️ Sníh', speed: 0.65, speedMod: 0.65, desc: 'Zasněžené dálnice a náledí.'} 
];
const TRAINING_DB = [ {id: 'basic', n: 'Základní kurz', cost: 10000, xp: 300, icon: '📚'}, {id: 'specialist', n: 'Pokročilá jízda', cost: 40000, xp: 1500, icon: '🏎️'}, {id: 'premium', n: 'Premium Academia', cost: 80000, xp: 3000, icon: '🎓'} ];
const ACH_DB = [ 
    {id: 'first_mil', n: 'První milionář', desc: 'Měj 1 000 000 Kč na účtu', reward: 100000, icon: '💰', check: s => s.money >= 1000000}, 
    {id: 'multi_mil', n: 'Multimilionář', desc: 'Měj 10 000 000 Kč na účtu', reward: 1000000, icon: '💎', check: s => s.money >= 10000000},
    {id: 'veteran', n: 'Veterán silnic', desc: 'Dosáhni Dne 100', reward: 150000, icon: '🎖️', check: s => s.day >= 100}, 
    {id: 'buyout', n: 'Monopol', desc: 'Odkupej první konkurenci', reward: 2000000, icon: '📈', check: s => Object.values(s.competitors).some(c => c.boughtOut)},
    {id: 'fleet_boss', n: 'Boss flotily', desc: 'Měj alespoň 5 kamionů', reward: 300000, icon: '🚛', check: s => s.vehicles.length >= 5},
    {id: 'collector', n: 'Sběratel Aut', desc: 'Měj alespoň 15 kamionů', reward: 2000000, icon: '🚛', check: s => s.vehicles.length >= 15},
    {id: 'tech_guru', n: 'Tech Guru', desc: 'Vyzkoumej všechny dostupné technologie', reward: 1500000, icon: '🔬', check: s => s.tech.length >= TECH_DB.length},
    {id: 'global_empire', n: 'Globální Impérium', desc: 'Vlastni alespoň jednu loď a jedno letadlo', reward: 5000000, icon: '🌍', check: s => s.ships.length > 0 && s.planes.length > 0}
];

const cargoToLicenseMap = {};
Object.keys(CARGO_TYPES).forEach(lic => {
    if (lic !== 'none' && lic !== 'sea' && lic !== 'air') {
        CARGO_TYPES[lic].forEach(car => cargoToLicenseMap[car] = lic);
    }
});

const allLandCargoes = Object.keys(CARGO_TYPES)
    .filter(k => k !== 'sea' && k !== 'air')
    .flatMap(k => CARGO_TYPES[k]);
const licensedCargoes = Object.keys(cargoToLicenseMap);

const mapBgImage = new Image();
// mapBgImage.src = 'mapa_pozadi.jpg'; // starý podklad mapy se už nikde nekreslí, proto se při startu nestahuje
mapBgImage.onload = () => {
    if (document.getElementById('tab-dispatch').classList.contains('active')) {
        renderMap();
    }
};

let fuelHistory = [35.5, 35.8, 36.1, 35.9, 36.0, 35.5];

const MINIGAME_BUFF = 0.20; // bonus k odměnám za vyhranou minihru
let mgTimer = 0, mgInterval = null, mgSpawnInterval = null, mgScore = 0;

function closeMinigame() {
    const m = document.getElementById('minigame-container');
    if (m) m.style.display = 'none';
    const field = document.getElementById('minigame-playfield');
    if (field) field.innerHTML = '';
    if (mgInterval) clearInterval(mgInterval);
    if (mgSpawnInterval) clearInterval(mgSpawnInterval);
    mgInterval = null;
    mgSpawnInterval = null;
}

function spawnBox() {
    const field = document.getElementById('minigame-playfield');
    if (!field) return;
    const box = document.createElement('div');
    const colors = ['red', 'blue', 'green'];
    const col = colors[Math.floor(Math.random() * colors.length)];
    const size = 40 + Math.floor(Math.random() * 30);
    const maxTop = field.clientHeight - size;
    const maxLeft = field.clientWidth - size;
    box.className = 'minigame-item';
    box.style.top = `${Math.max(0, Math.floor(Math.random() * maxTop))}px`;
    box.style.left = `${Math.max(0, Math.floor(Math.random() * maxLeft))}px`;
    box.style.width = `${size}px`;
    box.style.height = `${size}px`;
    box.style.background = col;
    box.style.borderRadius = '8px';
    box.style.cursor = 'pointer';
    box.style.boxShadow = `0 0 16px 2px ${col}`;
    box.onclick = function () { boxClicked(this, col); };
    field.appendChild(box);

    setTimeout(() => { if (box.parentNode) box.parentNode.removeChild(box); }, 2000);
}

function boxClicked(element, color) {
    if (!element || !element.parentElement) return;
    mgScore++;
    const scoreEl = document.getElementById('mg-score');
    if (scoreEl) scoreEl.innerText = mgScore;

    if (color === 'red') { addMoney(1000); } else if (color === 'blue') { addMoney(500); } else if (color === 'green') { addMoney(200); }

    element.classList.add('box-pop');
    setTimeout(() => { if (element.parentNode) element.parentNode.removeChild(element); }, 180);
}

function mgTick() {
    mgTimer -= 1;
    const timeEl = document.getElementById('mg-time');
    if (timeEl) timeEl.innerText = mgTimer;
    if (mgTimer <= 0) {
        endMinigame();
    }
}

function startMinigame() {
    if (state.minigamePlayedToday) {
        return notify('MINIGAME', 'Minigame již dnes byl hraný. Vrať se zítra.', 'warning');
    }
    if (mgInterval || mgSpawnInterval) closeMinigame();

    mgTimer = 15;
    mgScore = 0;
    const m = document.getElementById('minigame-container');
    if (!m) return;
    m.style.display = 'flex';
    const scoreEl = document.getElementById('mg-score'); if (scoreEl) scoreEl.innerText = mgScore;
    const timeEl = document.getElementById('mg-time'); if (timeEl) timeEl.innerText = mgTimer;

    mgInterval = setInterval(mgTick, 1000);
    mgSpawnInterval = setInterval(spawnBox, 800);
}

function endMinigame(skip) {
    if (skip === true) {
        mgTimer = 0;
        mgTick();
        return;
    }
    if (mgInterval) clearInterval(mgInterval);
    if (mgSpawnInterval) clearInterval(mgSpawnInterval);
    mgInterval = null;
    mgSpawnInterval = null;

    if (mgScore >= 15) {
        setOrderBuff(MINIGAME_BUFF, 24);
        state.minigamePlayedToday = true;
        notify('VÝHRA!', `Odměny za zakázky a tržby autobusů ${fxNumber(MINIGAME_BUFF, true)} na 24 herních hodin!`, 'success');
    } else {
        notify('PROHRA', `Minigame skončila s ${mgScore} body. Potřebuješ 15+ pro buff.`, 'warning');
    }
    closeMinigame();
    saveGame();
    renderAll();
}

const defaultState = {
    version: "V4.0", money: 300000, debt: 0, day: 1, hour: 8, minute: 0, reputation: 100, bankDeposit: 0,
    fuelPrice: 35.50, fuelTank: 0, fuelHedge: null, fuelHedgeUntil: 0, weather: 'sun', season: 'auto', auctionFilter: 'all',
    contracts: [], availableContracts: [], termDeposits: [],
    factions: { nexus: 0, stavba: 0, fresh: 0 },
    staff: { dispatcher: {active: false, days: 0, level: 1, xp: 0, skills: {}}, mechanic: {active: false, days: 0, level: 1, xp: 0, skills: {}}, accountant: {active: false, days: 0, level: 1, xp: 0, skills: {}, lastAudit: 0} },
    vehicles: [ {id: 1, type: 'van', model: 'Fiat Ducato', driverId: 1, loc: 'Jirstanov', job: null, queue: [], progress: 0, cond: 80, fuel: 100, spd: 1.4, upgrades: [], trailer: null, cleanliness: 90, wear: 20} ],
    drivers: [ 
        {id: 1, name: "Stanislav Srnka", level: 1, xp: 0, req: 100, skills: {spd: 0}, energy: 100, tacho: 0, restUntil: 0, lic: ['express', 'stehovani'], bio: "Zakladatel", trait: 'iron', deliveries: 0, morale: 90},
        {id: 2, name: "Jirka Silák", level: 50, xp: 0, req: 9999, skills: {spd: 5}, energy: 100, tacho: 0, restUntil: 0, lic: ['adr','frigo','heavy','express','leky','ceniny','stehovani','sypky','wood','cars'], bio: "Spoluzakladatel, CTO", trait: 'racer', deliveries: 0, morale: 90},
        {id: 3, name: "Oldřich K.", level: 10, xp: 0, req: 1000, skills: {spd: 1}, energy: 100, tacho: 0, restUntil: 0, lic: ['stehovani','sypky','wood'], bio: "Zkušený mazák", trait: 'normal', deliveries: 0, morale: 80},
        {id: 4, name: "Ríša", level: 5, xp: 0, req: 500, skills: {spd: 0}, energy: 100, tacho: 0, restUntil: 0, lic: ['express'], bio: "Mladé ucho", trait: 'eco', deliveries: 0, morale: 75}
    ],
    // NOVÉ POLE PRO V4.0
    ships: [], planes: [],
    // NOVÉ POLE PRO AUTOBUSY A IPO
    buses: [], busRoutes: [], vipTours: [],
    ipo: { active: false, sharesOwned: 100 },
    // První kroky na začátku hry (start.js)
    start: { done: [], hidden: false, map: false },
    tuning: 2, // podle kterého ceníku je výbava aut (workshop.js, prepareTuning)
    kapitoly: null, // kariéra a její zámky (kapitoly.js), null = nová hra začne první kapitolou
    // NOVÁ AUTOMYČKA
    // Vrátnice: brána, vrátný a jejich vylepšení (jen pro radost, viz gate.js)
    gate: { open: false, auto: true, sound: true, color: 0, sign: 'JIRSTAN LOGISTICS', guard: 'Karel', up: {} },
    carwash: { level: 1, autoWashStaff: false, incomeMultiplier: 1.0, waxActivated: false, waxUntil: 0, publicAccess: false, recycleWater: false },
    trailers: [], machines: [], offers: [], tempOfferIdx: null, garageCapacity: 5, hqGarageCounted: true, branches: {usa: 0}, hq: {garage: 0, office: 0, workshop: 0, logistics_center: 0, fuel_depot: 0, relax_zone: 0, port_hub: 0, airport_hangar: 0, bus_terminal: 0}, hqBuild: {},
    competitors: { fastex: {power: 1.2, reputation: 80, boughtOut: false}, greenroad: {power: .9, reputation: 60, boughtOut: false}, atlas: {power: 1.1, reputation: 90, boughtOut: false}, premium: {power: 1.3, reputation: 120, boughtOut: false}, jirstan: {power: 5.0, reputation: 150, boughtOut: false} },
    activeChallenges: [], 
    stats: {totalEarned: 0, totalSpent: 0, deliveries: 0, distance: 0, fuelUsed: 0, loansTaken: 0, routes: {}, events: 0, trainings: 0, contractsDone: 0, maxMoney: 0, nightDeliveries: 0, challengesWon: 0}, 
    tech: [], researching: null, achievements: [], currentSaveSlot: 1,
    market: { conservative: {price: 100, history: [100]}, stock: {price: 500, history: [500]}, crypto: {price: 50, history: [50]}, realestate: {price: 1000, history: [1000]}, techstocks: {price: 200, history: [200]} },
    investments: { conservative: 0, stock: 0, crypto: 0, realestate: 0, techstocks: 0 },
    usedCars: [],
    bazaarMarket: [],
    bazaarInventory: [],
    warehouse: { level: 1, capacity: 500, stock: { electronics: 0, food: 60, parts: 30, fresh_food: 0, gravel: 0 }, cold_storage: 0, b2bContracts: [], demand: [], sent: 0, gift: true }, quarry: { store: true },
    marketPrices: { electronics: 1000, food: 200, parts: 500, fresh_food: 300 },
    marketHistory: { electronics: [1000], food: [200], parts: [500], fresh_food: [300] },
    economyBuff: 0,
    orderBuff: { pct: 0, until: 0 },
    minigamePlayedToday: false,
    insurance: { active: false, days: 0 },
    gasNetwork: { level: 0, hasDiner: false, hasShop: false, hasBistro: false, stations: [], autoSupply: true },
    tower: { floors: [] },
    synergyBonus: { active: false, endDay: 0, multiplier: 1.0 },
    planeBonus: { active: false, endDay: 0, multiplier: 1.0 },
    fuelDiscount: { active: false, endDay: 0, discount: 0.0 },
    shipPenalty: { active: false, endDay: 0, multiplier: 1.0 },
    roadPenalty: { active: false, endDay: 0, costIncrease: 0.0 },
    weatherPenalty: { active: false, endDay: 0, multiplier: 1.0 },
    insurancePenalty: { active: false, endDay: 0, multiplier: 1.0 },
    jirstanPressure: { eventType: null, daysLeft: 0, targetCity: null, originalFuelPrice: null },
    jirstanJointVenture: false,
    loans: { overdraft: 0, dev: [], shark: null },
    marketingCampaigns: { paper: 0, radio: 0, tv: 0 },
    securityDog: { level: 1 }
};
// Město, kde stojí základna. Dřív se jmenovalo Zájezd, uložené hry převede loadGame (state.js).
const HOME_TOWN = 'Jirstanov';
let state = JSON.parse(JSON.stringify(defaultState));
window.gameState = state;
window.state = state;

