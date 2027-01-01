// ============================================================
// RANNÍ PORADA: v sedm ráno přijde někdo z firmy s jednou otázkou a dvěma odpověďmi. Obě jsou dobré, jen každá jinak.
// Je to řádek na Domů, žádné okno. Kdo neodpoví, o nic nepřijde, v půlnoci otázka sama zmizí. Účinek platí do půlnoci.
// state.meet = { day, id, pick (0, 1 nebo null), asked: { otázka: den } }. Předloha podklady/mechaniky/cesty-a-ridici.md.
// ============================================================

const MEET_HOUR = 7, MEET_FROM = 5, MEET_AGAIN = 5;               // v kolik hodin, po kolika zakázkách začnou porady, za kolik dní se otázka smí vrátit
const MEET_MONEY = { min: 500, max: 60000, step: 100 };           // nejmenší a největší částka jedné odpovědi
// money = podíl z běžného denního výdělku firmy, day = účinek do půlnoci (klíče FX_TEXT z effects.js), morale a energy = všem řidičům, clean = všem autům
// who = kdo se ptá. Kdo ve firmě není, toho otázky nechodí. when dostane getMeetWorld().
const MEETINGS = [
    { id: 'tempo', who: 'radim', say: 'Dneska je hodně zakázek. Jak pojedeme?', pick: [{ t: 'Svižně', day: { speed: 0.10, fatigue: 0.25 } }, { t: 'V klidu', day: { fatigue: -0.20, fuel: -0.03 } }] },
    { id: 'usporne', who: 'vojta', say: 'Zkusíme dnes jezdit úsporně, nebo na to nehledíme?', pick: [{ t: 'Úsporně', day: { fuel: -0.12, speed: -0.05 } }, { t: 'Jako vždycky' }] },
    { id: 'snidane', who: 'radim', when: w => w.mood < 80, say: 'Tým je trochu zamlklý. Uděláme společnou snídani?', pick: [{ t: 'Jasně, rohlíky pro všechny', money: -0.03, morale: 10 }, { t: 'Stačí káva a pár slov', morale: 3 }] },
    { id: 'noc', who: 'dispatcher', when: w => w.drivers >= 3, say: 'Zákazníci dnes připlácejí za noční jízdy. Vezmeme je?', pick: [{ t: 'Ano, kdo je vyspalý', day: { payNight: 0.15, fatigue: 0.10 } }, { t: 'V noci se spí', energy: 10 }] },
    { id: 'telefon', who: 'dispatcher', say: 'Mám čas obvolat zákazníky. Co jim mám říct?', pick: [{ t: 'Poděkovat jim', rep: 2 }, { t: 'Nabídnout, že dnes jedeme přesně', day: { pay: 0.03 } }] },
    { id: 'prohlidka', who: 'mechanic', when: w => w.cond < 75, say: 'Pár aut by chtělo projít. Mám se jim dnes věnovat?', pick: [{ t: 'Projdi je pořádně', money: -0.04, day: { wear: -0.40, breakdown: -0.40 } }, { t: 'Jen to nejnutnější', day: { wear: -0.10 } }] },
    { id: 'ucen', who: 'mechanic', say: 'Přišli se podívat studenti. Můžou mi dneska pomáhat?', pick: [{ t: 'Ať pomáhají', rep: 2, day: { service: -0.10 } }, { t: 'Ať se projedou s řidiči', day: { xp: 0.15 } }] },
    { id: 'myti', who: 'vratny', when: w => w.clean < 60, say: 'Auta jsou jako po rallye. Umyjeme je aspoň zvenku?', pick: [{ t: 'Hadice a kartáče, jdeme na to', money: -0.02, clean: 25 }, { t: 'Prach patří k práci' }] },
    { id: 'exkurze', who: 'vratny', say: 'Volala škola, jestli by mohla přijít na exkurzi.', pick: [{ t: 'Ať přijdou', rep: 3, day: { speed: -0.03 } }, { t: 'Pošleme jim samolepky', money: -0.01, rep: 1 }] },
    { id: 'noviny', who: 'radim', when: w => w.wins, say: 'Místní noviny chtějí napsat o řidiči týdne. Co ukážeme?', pick: [{ t: 'Řidiče u auta', morale: 8 }, { t: 'Celou firmu', rep: 3 }] },
    { id: 'radio', who: 'radim', say: 'Co dneska pustíme do sluchátek na dispečinku?', pick: [{ t: 'Něco od podlahy', day: { speed: 0.03 } }, { t: 'Něco klidného', day: { fatigue: -0.10 } }] },
    { id: 'trasy', who: 'vojta', say: 'Mám dvě verze tras. Kterou dáme do navigací?', pick: [{ t: 'Kratší', day: { fuel: -0.06 } }, { t: 'Rychlejší', day: { speed: 0.06 } }] },
    { id: 'obed', who: 'vratny', say: 'Vařím dneska pro všechny. Guláš, nebo palačinky?', pick: [{ t: 'Guláš', energy: 10 }, { t: 'Palačinky', morale: 6 }] },
    { id: 'kontrola', who: 'vojta', say: 'Najdu si chvilku na auta. Mrknu na motory, nebo na pneumatiky?', pick: [{ t: 'Na motory', day: { breakdown: -0.20 } }, { t: 'Na pneumatiky', day: { wear: -0.15 } }] },
    { id: 'dest', who: 'vojta', when: w => ['rain', 'storm'].includes(w.sky), say: 'Venku leje. Mám autům přidat lepší stěrače, nebo pojedeme pomaleji?', pick: [{ t: 'Koupit stěrače', money: -0.02, day: { damage: -0.20 } }, { t: 'Pojedeme pomaleji', day: { speed: -0.03, damage: -0.20 } }] },
    { id: 'snih', who: 'vratny', when: w => w.sky === 'snow', say: 'Napadl sníh. Odhážu dvůr, nebo postavíme sněhuláka?', pick: [{ t: 'Odházet dvůr', day: { speed: 0.03 } }, { t: 'Sněhuláka!', morale: 8 }] },
    { id: 'horko', who: 'vratny', when: w => w.season === 'summer' && w.sky === 'sun', say: 'Bude horko. Co připravíme řidičům?', pick: [{ t: 'Ledový čaj do každého auta', money: -0.01, day: { fatigue: -0.15 } }, { t: 'Zmrzlinu na dvoře', money: -0.01, morale: 6 }] },
    { id: 'unava', who: 'dispatcher', when: w => w.tired >= 2, say: 'Víc řidičů je dnes unavených. Upravím plán?', pick: [{ t: 'Zpomalit celý den', day: { speed: -0.05, fatigue: -0.30 } }, { t: 'Přivézt jim kávu', money: -0.01, energy: 10 }] },
    { id: 'bazar', who: 'vojta', say: 'Kamarád prodává krabici dílů. Bereme?', pick: [{ t: 'Vzít je na opravy', money: -0.04, day: { repair: -0.25, service: -0.25 } }, { t: 'Máme svoje' }] },
    { id: 'spoluprace', who: 'accountant', say: 'Dva zákazníci platí pozdě. Co s nimi?', pick: [{ t: 'Napsat jim mile', rep: 1, money: 0.02 }, { t: 'Připomenout termín', money: 0.04 }] },
    { id: 'rozpocet', who: 'accountant', say: 'Zbylo mi z kancelářského rozpočtu. Kam s tím?', pick: [{ t: 'Na školení řidičů', day: { xp: 0.20 } }, { t: 'Zpátky do pokladny', money: 0.03 }] },
    { id: 'razitko', who: 'accountant', when: w => w.week === 1, say: 'Mám vystavit faktury hned, nebo je ještě zkontrolovat?', pick: [{ t: 'Hned', money: 0.03 }, { t: 'Zkontrolovat', day: { pay: 0.04 } }] },
    { id: 'sklad', who: 'matous', when: w => w.stock > 0, say: 'Dneska můžu připravit zboží líp, nebo uklidit halu. Co je dřív?', pick: [{ t: 'Připravit zboží', day: { pay: 0.03 } }, { t: 'Uklidit halu', morale: 5 }] },
    { id: 'kocour', who: 'matous', say: 'Kocour spí na papírech, které potřebuju. Co s ním?', pick: [{ t: 'Nechat ho spát', morale: 6 }, { t: 'Nalákat ho na šunku', money: -0.005, day: { speed: 0.02 } }] }
];

// Kdo se ptá: { n, img, c }, nebo null, když ve firmě není
function getMeetWho(who) {
    const o = OFFICE_TEAM[who];
    if (who === 'vratny') return { n: getGate().guard, img: '', c: '#ffd27a' };
    if (who === 'matous') return hasKeeper() ? { n: KEEPER.n, img: KEEPER.img, c: '#ffd0a8' } : null;
    if (o.driver) { const d = state.drivers.find(x => isFounder(x, o.driver)); return d ? { n: d.name, img: getCutout(d), c: getFaceColor(d) } : null; }
    return state.staff[o.role] && state.staff[o.role].active ? o : null;
}
function getMeetWorld() {
    const avg = (l, f) => l.length ? l.reduce((s, x) => s + f(x), 0) / l.length : 100, d = state.drivers, v = state.vehicles;
    return { sky: state.weather, season: getSeason().id, drivers: d.length, tired: d.filter(x => numOr(x.energy, 100) < 45).length, mood: avg(d, x => numOr(x.morale, 100)), clean: avg(v, x => numOr(x.cleanliness, 100)), cond: avg(v, x => numOr(x.cond, 100)), stock: getStockTotal(), wins: getWeeks().length > 0 && (state.day - 1) % 7 < 2, week: (state.day - 1) % 7 + 1 };
}
// Kolik firma běžně utrží za den: minulý týden, nebo ten rozdělaný
function getMeetIncome() {
    const last = getWeeks().slice(-1)[0], w = getWeek(); return last ? numOr(last.income, 0) / 7 : numOr(w.income, 0) / Math.max(1, state.day - w.from + 1);
}
function getMeetMoney(o) { return o.money ? Math.sign(o.money) * Math.max(MEET_MONEY.min, Math.min(MEET_MONEY.max, Math.round(getMeetIncome() * Math.abs(o.money) / MEET_MONEY.step) * MEET_MONEY.step)) : 0; }
function getMeetState() {
    const m = state.meet, ok = m && typeof m === 'object'; if (!ok || !m.asked || typeof m.asked !== 'object') state.meet = { day: ok ? numOr(m.day, 0) : 0, id: ok ? m.id : '', pick: ok && (m.pick === 0 || m.pick === 1) ? m.pick : null, asked: {} };
    return state.meet;
}
// Dnešní otázka, na kterou se ještě neodpovědělo, nebo null
function getMeeting() {
    const m = getMeetState(), q = m.day === state.day && m.pick === null && MEETINGS.find(x => x.id === m.id), who = q && getMeetWho(q.who); return who ? { ...q, who } : null;
}
function getMeetFx() {
    const m = getMeetState(), q = m.day === state.day && MEETINGS.find(x => x.id === m.id), o = q && q.pick[m.pick]; return o && o.day || null;
}
function meetingMorning() { // volá se každou hodinu z hourly()
    if (state.hour !== MEET_HOUR || getDeliveries() < MEET_FROM || state.ask) return; // když chce mluvit řidič, porada počká na jindy
    const m = getMeetState(), w = getMeetWorld(); if (m.day === state.day) return;
    const fits = MEETINGS.filter(q => !(state.day - numOr(m.asked[q.id], -99) < MEET_AGAIN) && getMeetWho(q.who) && (!q.when || q.when(w))), now = fits.filter(q => q.when), list = now.length && baseHash('porada' + state.day) % 2 ? now : fits; // co se zrovna děje, má přednost v polovině dní
    if (!list.length) return; const q = list[baseHash(`porada ${state.day} ${state.currentSaveSlot || 1}`) % list.length];
    Object.assign(m, { day: state.day, id: q.id, pick: null }); m.asked[q.id] = state.day; renderHome();
}
function getMeetEffect(o) {
    const c = getMeetMoney(o), plus = (n, t) => n ? `${t} +${n}` : ''; return [c ? `${c > 0 ? '+' : '−'}${kc(Math.abs(c))}` : '', plus(o.morale, 'nálada'), plus(o.energy, 'energie'), plus(o.clean, 'čistota aut'), plus(o.rep, 'reputace'), o.day ? 'dnes ' + fxText(o.day) : ''].filter(Boolean).join(', ') || 'beze změny';
}
function answerMeeting(i) {
    const q = getMeeting(), o = q && q.pick[i]; if (!o) return false;
    const money = getMeetMoney(o); if (money < 0 && state.money < -money) { notify('PORADA', `Na tohle teď chybí peníze (${kc(-money)}).`, 'info'); return false; }
    const up = (list, k, n) => { if (n) list.forEach(x => { x[k] = Math.max(0, Math.min(100, numOr(x[k], 100) + n)); }); };
    state.meet.pick = i; if (money) addMoney(money); if (o.rep) addReputation(o.rep, 'rozhodnutí z porady'); up(state.drivers, 'morale', o.morale); up(state.drivers, 'energy', o.energy); up(state.vehicles, 'cleanliness', o.clean);
    showNews(q.who.n, `Domluveno: ${o.t.replace(/[.!]$/, '')}. ${getMeetEffect(o).replace(/^./, c => c.toUpperCase())}.`, 'success'); saveGame(); updateUI(); renderHome(); return true;
}
// Řádek na Domů
function getMeetingHtml() {
    const q = getMeeting(); if (!q) return '';
    return `<div class="hm-meet"><div>${q.who.img ? `<img src="${q.who.img}" alt="" style="--c:${q.who.c}">` : `<i class="ikona" style="--c:${q.who.c}">${homeIcon('clovek')}</i>`}<p><b>${txt(q.who.n)}</b>${txt(q.say)}</p></div><div class="hm-pick">${q.pick.map((o, i) => `<button type="button" data-meet="${i}"><b>${o.t}</b><small>${getMeetEffect(o)}</small></button>`).join('')}</div></div>`;
}
