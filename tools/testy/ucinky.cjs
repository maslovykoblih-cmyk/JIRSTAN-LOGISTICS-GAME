// Testy slibů: každé vylepšení musí dělat přesně to, co slibuje jeho popis.
// Spuštění: node tools/testy/ucinky.cjs [složka s www] [část názvu testu]   (výchozí je v66/www)
// Měří se skutečná hra (jízda, výplata, nákup), ne tabulka účinků, takže test pozná i vylepšení, které nikdo nepoužívá.
const { test, spust } = require('./spoustec.cjs');

// ---- 1 Jízda: jeden vůz jede 30 minut bez vylepšení a 30 minut s ním, porovnává se poměr
const jizda = ({ kod, ceka }) => {
  T.ticho(); const slunce = { speedMod: 1 };
  const jed = priprava => {
    const v = T.vuz('Fiat Ducato', { job: { id: 1, dest: 'Brno', pay: 1, dist: 1e6, type: 'van', cargo: 'x' }, driverId: 900 });
    const d = { id: 900, name: 'Test', level: 1, xp: 0, req: 1e9, skills: { spd: 0 }, energy: 100, morale: 100, restUntil: 0, lic: [], trait: 'normal' };
    state.vehicles = [v]; state.drivers = [d]; const w = { ...slunce };
    if (priprava) new Function('v', 'd', 'w', priprava)(v, d, w);
    const mor = d.morale; for (let i = 0; i < 30; i++) { d.morale = mor; processMovement(v, 'truck', w, 5000) }
    return { rychlost: v.progress, spotreba: (100 - v.fuel) / v.progress, unava: 100 - d.energy, opotrebeni: v.wear / v.progress };
  };
  const a = jed(''), b = jed(kod), r = {}, spatne = [];
  for (const k in a) { r[k] = +(b[k] / a[k]).toFixed(3); if (Math.abs(r[k] - (ceka[k] ?? 1)) > 0.006) spatne.push(k) }
  return !spatne.length || { nesedi: spatne, namereno: r, slibeno: ceka };
};
const j = (nazev, kod, ceka) => test('1 Jízda', nazev, jizda, { data: { kod, ceka } });
j('Chip ST.1: rychlost +10 %', `v.upgrades=['chip']`, { rychlost: 1.10 });
j('Chip ST.2: rychlost +18 % místo ST.1', `v.upgrades=['chip','chip2']`, { rychlost: 1.18 });
j('Navigace: rychlost +5 %', `v.upgrades=['gps']`, { rychlost: 1.05 });
j('Úsporné pneumatiky: spotřeba −5 %', `v.upgrades=['ecotires']`, { spotreba: 0.95 });
j('Tempomat: spotřeba kamionu −4 %', `v.type='semi';v.upgrades=['cruise']`, { spotreba: 0.96 * (28 / 400) / (9 / 80) });
j('Tempomat: spotřeba dodávky −3 %', `v.upgrades=['cruise']`, { spotreba: 0.97 });
j('Kryty: spotřeba −7 %', `v.upgrades=['aero']`, { spotreba: 0.93 });
j('Velká nádrž: ubývá pomaleji, protože je o polovinu větší', `v.upgrades=['bigtank']`, { spotreba: 1 / 1.5 });
j('Zesílené pérování dodávky: opotřebení −20 %', `v.upgrades=['frame']`, { opotrebeni: 0.80 });
j('Retardér: opotřebení −15 %', `v.upgrades=['retarder']`, { opotrebeni: 0.85 });
j('Vybavení kabiny dodávky: únava podle popisu', `v.upgrades=['inverter','seats','bed','heater','ac','coffee','fridge']`, { unava: 0.94 * 0.96 * 0.92 * 0.96 * 0.97 });
j('Výzkum Pokročilá logistika: rychlost +5 %', `state.tech=['logistics']`, { rychlost: 1.05 });
j('Výzkum Satelitní flotila: rychlost +15 %', `state.tech=['gps_fleet']`, { rychlost: 1.15 });
j('Výzkum Dronové trasování: rychlost +10 %', `state.tech=['drone_delivery']`, { rychlost: 1.10 });
j('Výzkum Eko dotace: spotřeba −15 %', `state.tech=['eco_trucks']`, { spotreba: 0.85 });
j('Výzkum Aero dynamika: opotřebení −30 %', `state.tech=['aero_design']`, { opotrebeni: 0.70 });
j('Dispečer Efektivní trasy: rychlost +10 %', `state.staff.dispatcher.active=true;state.staff.dispatcher.skills.routing=true`, { rychlost: 1.10 });
j('Mechanik Prevence: opotřebení −25 %', `state.staff.mechanic.active=true;state.staff.mechanic.skills.preventive=true`, { opotrebeni: 0.75 });
j('Nexus 1. stupeň: rychlost +5 %', `state.factions.nexus=250`, { rychlost: 1.05 });
j('Nexus 2. stupeň: k tomu spotřeba −10 %', `state.factions.nexus=500`, { rychlost: 1.05, spotreba: 0.90 });
j('Nexus 3. stupeň: rychlost +15 %, spotřeba −20 %', `state.factions.nexus=1000`, { rychlost: 1.15, spotreba: 0.80 });
j('Stavba 2. stupeň: opotřebení −20 %', `state.factions.stavba=500`, { opotrebeni: 0.80 });
j('Fresh 1. stupeň: únava −10 %', `state.factions.fresh=250`, { unava: 0.90 });
j('Věž 2. patro: rychlost +10 %', `state.tower.floors=[2]`, { rychlost: 1.10 });
j('Věž 7. patro: spotřeba −20 %', `state.tower.floors=[7]`, { spotreba: 0.80 });
j('Relax zóna 5: únava −25 %', `state.hq.relax_zone=5`, { unava: 0.75 });
j('Síť benzínek 5: spotřeba −10 %', `state.gasNetwork.level=5`, { spotreba: 0.90 });
j('Motorest U Volantu: únava −10 %', `state.gasNetwork.hasDiner=true`, { unava: 0.90 });
j('Levné díly: spotřeba +25 %, opotřebení +50 %', `v.partQuality='cheap'`, { spotreba: 1.25, opotrebeni: 1.50 });
j('Prémiové díly: spotřeba −10 %, opotřebení −30 %', `v.partQuality='premium'`, { spotreba: 0.90, opotrebeni: 0.70 });
j('Řidič Závodník: rychlost +15 %, spotřeba +20 %, únava +10 %', `d.trait='racer'`, { rychlost: 1.15, spotreba: 1.20, unava: 1.10 });
j('Dovednost řidiče: 5 % rychlosti za úroveň', `d.skills.spd=4`, { rychlost: 1.20 });
j('Nulová morálka: únava +30 %', `d.morale=0`, { unava: 1.30 });
j('Morálka 80 %: beze změny', `d.morale=80`, {});
j('Déšť zpomalí o 20 %', `w.speedMod=0.8`, { rychlost: 0.80 });
j('Událost Weather Delay: trasa trvá o 20 % déle', `state.weatherPenalty={active:true,endDay:state.day+1,multiplier:1.2}`, { rychlost: 1 / 1.2 });

test('1 Jízda', 'rychlejší model je v zakázce rychlejší podle své rychlosti', () => {
  T.ticho(); const jed = m => { const v = T.vuz(m, { job: { id: 1, dest: 'Brno', pay: 1, dist: 1e6, type: 'x', cargo: 'x' }, driverId: 900 }); state.drivers = [{ id: 900, name: 'T', level: 1, xp: 0, req: 1e9, skills: { spd: 0 }, energy: 100, morale: 100, restUntil: 0, lic: [], trait: 'normal' }]; for (let i = 0; i < 20; i++) processMovement(v, 'truck', { speedMod: 1 }, 5000); return v.progress };
  const s = [...CAR_DB].sort((a, b) => a.spd - b.spd), a = s[0], b = s.at(-1), r = jed(b.model) / jed(a.model); return Math.abs(r - b.spd / a.spd) < 0.01 || [r, b.spd / a.spd] });
test('1 Jízda', 'vůz dál najede nejvýš 80 km za hodinu a 800 km za den', () => {
  T.ticho(); const v = T.vuz(T.drahy().model, { upgrades: ['chip', 'chip2', 'gps'], job: { id: 1, dest: 'Brno', pay: 1, dist: 1e6, type: 'semi', cargo: 'x' }, driverId: 900 }), d = { id: 900, name: 'T', level: 1, xp: 0, req: 1e9, skills: { spd: 9 }, energy: 100, morale: 100, restUntil: 0, lic: [], trait: 'normal' }; state.drivers = [d];
  for (let i = 0; i < 60; i++) processMovement(v, 'truck', { speedMod: 1 }, 5000); const h = v.dayKm; for (let i = 0; i < 1300; i++) { d.energy = 100; processMovement(v, 'truck', { speedMod: 1 }, 5000) } return Math.abs(h - 80) < 0.01 && v.dayKm <= 800.01 || [h, v.dayKm] });
test('1 Jízda', 'Fresh 3. stupeň: povinný spánek kratší o 2 hodiny', () => {
  T.ticho(); const spi = f => { state.factions.fresh = f; const v = T.vuz('Fiat Ducato', { job: { id: 1, dest: 'Brno', pay: 1, dist: 1e6, type: 'van', cargo: 'x' }, driverId: 900 }), d = { id: 900, name: 'T', level: 1, skills: { spd: 0 }, energy: 0.01, morale: 100, restUntil: 0, lic: [], trait: 'normal' }; state.drivers = [d]; processMovement(v, 'truck', { speedMod: 1 }, 5000); return d.restUntil - 5000 }; const a = spi(0), b = spi(1000); return a === 540 && b === 420 || [a, b] });
test('1 Jízda', 'pohodlná kabina: nálada za jízdy roste přesně o slíbené procento', () => {
  T.ticho(); const r = u => { const v = T.vuz('MB Actros 1845', { type: 'semi', upgrades: u, job: { id: 1, dest: 'Brno', pay: 1, dist: 1e6, type: 'semi', cargo: 'x' }, driverId: 900 }), d = { id: 900, name: 'T', level: 1, skills: { spd: 0 }, energy: 100, morale: 50, restUntil: 0, lic: [], trait: 'normal' }; state.drivers = [d]; isFavCar = () => false; for (let i = 0; i < 60; i++) processMovement(v, 'truck', { speedMod: 1 }, 5000); return +(d.morale - 50).toFixed(3) }; const a = r([]), b = r(['inverter']), c = r(['inverter', 'microwave', 'tv', 'heater']); return a === 0 && b === 0.4 && c === 1.9 || [a, b, c] });
test('1 Jízda', 'matrace: spánek kratší o hodinu, jen v tom autě', () => { const v = T.vuz('Fiat Ducato'), a = getSleepHours(9, v); v.upgrades = ['bed']; return a - getSleepHours(9, v) === 1 && getSleepHours(9) === a });
test('1 Jízda', 'velká nádrž: plná stojí o 8 % míň za litr a nafta se do ní sama nenalije', () => { T.ticho(); state.fuelTank = 0; state.money = 1e7; const v = T.vuz('Fiat Ducato', { fuel: 0 }), cena = () => { const m = state.money; v.fuel = 0; refuelVehicle(v); return (m - state.money) / getTankLitres(v) }; const a = cena(); v.fuel = 60; upgradeVehicle(v.id, 'bigtank'); const f = v.fuel, b = cena(); return Math.abs(b / a - 0.92) < 0.002 && Math.abs(f - 40) < 0.01 && getTankLitres(v) === 120 || [b / a, f] });
test('1 Jízda', 'palubní diagnostika: riziko poruchy −20 %', () => { const v = T.vuz('Fiat Ducato'), a = getTruckStats(v).breakdown; v.upgrades = ['diag']; return Math.abs(getTruckStats(v).breakdown / a - 0.8) < 1e-9 });
test('1 Jízda', 'Mechanik Prevence: riziko poruchy −25 %', () => {
  T.ticho(); const porucha = s => { state.staff.mechanic.active = true; state.staff.mechanic.skills = { preventive: s }; const v = T.vuz('Fiat Ducato', { wear: 90, job: { id: 1, dest: 'Brno', pay: 1, dist: 1e6, type: 'van', cargo: 'x' }, driverId: 1 }); state.drivers[0].energy = 100; const puv = Math.random; Math.random = () => 0.0065; processMovement(v, 'truck', { speedMod: 1 }, 5000); Math.random = puv; return !!v.isBroken }; return porucha(false) && !porucha(true) || [porucha(false), porucha(true)] });
const more = (typ, kod, ceka) => ({ data: { typ, kod, ceka } });
const plavba = ({ typ, kod, ceka }) => { T.ticho(); const jed = k => { new Function(k)(); const db = typ === 'ship' ? SHIP_DB : PLANE_DB, v = { ...db[0], type: typ, id: 7, progress: 0, fuel: 100, cond: 100, wear: 0, cleanliness: 100, queue: [], job: { id: 1, dest: 'New York', pay: 1, dist: 1e6, type: typ, cargo: 'x' } }; for (let i = 0; i < 20; i++) processMovement(v, typ, { speedMod: 1 }, 5000); return v.progress }; const a = jed(''), r = jed(kod) / a; return Math.abs(r - ceka) < 0.005 || [r, ceka] };
test('1 Jízda', 'Satelity Jirstan: lodě +20 %', plavba, more('ship', `state.tech=['quantum_gps']`, 1.2));
test('1 Jízda', 'Satelity Jirstan: letadla +20 %', plavba, more('plane', `state.tech=['quantum_gps']`, 1.2));
test('1 Jízda', 'Událost Port Congestion: lodní zakázka trvá o 50 % déle', plavba, more('ship', `state.shipPenalty={active:true,endDay:state.day+2,multiplier:1.5}`, 1 / 1.5));

// ---- 2 Odměny: tatáž zakázka za 100 000 Kč bez vylepšení a s ním
const vyplata = ({ kod, ceka, typ = 'truck', lic = null, zaklad = '' }) => {
  T.ticho(); state.hour = 12;
  const jed = k => { const d = { id: 900, name: 'Test', level: 1, xp: 0, req: 1e9, skills: { spd: 0 }, energy: 100, morale: 100, restUntil: 0, lic: [], trait: 'normal', deliveries: 0 }; state.drivers = [d]; const v = T.vuz('Fiat Ducato', { type: typ === 'truck' ? 'van' : typ, driverId: 900, progress: 100, job: { id: 1, dest: 'Brno', pay: 100000, dist: 100, type: 'van', cargo: 'Hračky', reqLic: lic } }); new Function('v', 'd', zaklad + ';' + k)(v, d); const m = state.money; completeJob(v, typ); return state.money - m };
  const a = jed(''), b = jed(kod), r = b / a; return Math.abs(r - ceka) < 0.003 || { namereno: r, slibeno: ceka };
};
const o = (nazev, kod, ceka, dalsi = {}) => test('2 Odměny', nazev, vyplata, { data: { kod, ceka, ...dalsi } });
o('Firemní branding: +5 %', `state.tech=['branding']`, 1.05);
o('Globální licence: +10 %', `state.tech=['global_lic']`, 1.10);
o('AI dispečink: +20 %', `state.tech=['ai_disp']`, 1.20);
o('Noční provoz: +40 % v noci', `state.tech=['nightshift'];state.hour=23`, 1.40);
o('Noční provoz: přes den nic', `state.tech=['nightshift']`, 1);
o('Mega návěsy: jízda s návěsem +20 %', `state.tech=['mega_trailers']`, 1.20, { zaklad: `v.trailer={id:1,n:'x',bonus:1.1}` });
o('Dispečer Vyjednávač: +10 %', `state.staff.dispatcher.active=true;state.staff.dispatcher.skills.negotiator=true`, 1.10);
o('Logistické centrum 5: +15 %', `state.hq.logistics_center=5`, 1.15);
o('Stavba 1. stupeň: ADR +10 %', `state.factions.stavba=250`, 1.10, { lic: 'adr' });
o('Stavba 1. stupeň: jiný náklad beze změny', `state.factions.stavba=250`, 1, { lic: 'frigo' });
o('Stavba 3. stupeň: nadrozměr +30 %', `state.factions.stavba=1000`, 1.30, { lic: 'heavy' });
o('Stavba 3. stupeň: ADR zůstává +10 %', `state.factions.stavba=1000`, 1.10, { lic: 'adr' });
o('Fresh 2. stupeň: frigo +20 %', `state.factions.fresh=500`, 1.20, { lic: 'frigo' });
o('Věž 8. patro: odměny +50 %', `state.tower.floors=[8]`, 1.50);
o('Věž 6. patro: letadla +15 %', `state.tower.floors=[6]`, 1.15, { typ: 'plane' });
o('Vyhraná minihra: +20 %', `mgScore=9999;mgTimer=1;mgTick()`, 1.20);
test('2 Odměny', 'bonus z minihry skončí po 24 hodinách', ({ }) => { T.ticho(); const vypl = () => { state.hour = 12; const v = T.vuz('Fiat Ducato', { driverId: 1, progress: 100, job: { id: 1, dest: 'Brno', pay: 100000, dist: 100, type: 'van', cargo: 'Hračky' } }); state.drivers[0].level = 1; const m = state.money; completeJob(v, 'truck'); return state.money - m }; const a = vypl(); mgScore = 9999; mgTimer = 1; mgTick(); const b = vypl(); state.day += 2; const c = vypl(); return b / a > 1.19 && Math.abs(c - a) < 2 || [a, b, c] }, { data: {} });
test('2 Odměny', 'Economic Boom: +25 %, jen 24 hodin', () => { T.ticho(); const vypl = () => { state.hour = 12; const v = T.vuz('Fiat Ducato', { driverId: 1, progress: 100, job: { id: 1, dest: 'Brno', pay: 100000, dist: 100, type: 'van', cargo: 'Hračky' } }); state.drivers[0].level = 1; const m = state.money; completeJob(v, 'truck'); return state.money - m }; const a = vypl(), puv = Math.random; let hotovo = false; for (let i = 0; i < 400 && !hotovo; i++) { ['planeBonus', 'fuelDiscount', 'roadPenalty'].forEach(k => { if (state[k]) state[k].active = false }); state.vehicles = state.vehicles.slice(0, 1); state.money = 1e6; let n = 0; Math.random = () => (n++, 0.045); /* 0.45 * 10 = index 4 */ const s = window.pushToTicker; pushToTicker = (t) => { if (/Obchodům se daří/.test(t)) hotovo = true }; const f = Math.floor; Math.floor = x => Math.abs(x - 0.45) < 1e-9 ? 4 : f(x); try { daily() } finally { Math.floor = f; pushToTicker = s } } Math.random = puv; state.hour = 0; const b = vypl(); return hotovo && Math.abs(b / a - 1.25) < 0.003 || [hotovo, b / a] });
test('2 Odměny', 'Věž 4. patro: firemní smlouvy +20 %', () => { T.ticho(); const vypl = f => { state.tower.floors = f; state.contracts = [{ id: 1, dest: 'Brno', count: 1, progress: 0, reward: 100000, deadlineDay: 99 }]; const m = state.money; progressContracts('Brno'); return state.money - m }; const a = vypl([]), b = vypl([4]); return a === 100000 && b === 120000 || [a, b] });
test('2 Odměny', 'starý bonus z minihry se po načtení neztratí', () => { state.economyBuff = 5; saveGame(); loadFromSlot(1); T.ticho(); state.hour = 12; const v = T.vuz('Fiat Ducato', { driverId: 4, progress: 100, job: { id: 1, dest: 'Brno', pay: 100000, dist: 100, type: 'van', cargo: 'Hračky' } }); state.drivers.find(d => d.id === 1).level = 0; const m = state.money; completeJob(v, 'truck'); return state.money - m === 110000 || state.money - m });

// ---- 3 Partneři
const zakazky = () => { const r = []; for (let i = 0; i < 12; i++) { genOffers(true); r.push(...state.offers) } return r };
test('3 Partneři', 'Korporátní sítě otevřou zakázky všech tří partnerů', `(() => { T.ticho(); state.hq.airport_hangar = 1; const z = ${zakazky}; const bez = z().filter(o => o.factionId).length; state.tech = ['corp_network']; const s = new Set(z().map(o => o.factionId).filter(Boolean)); return bez === 0 && s.size === 3 || [bez, [...s]] })()`);
test('3 Partneři', 'doručená zakázka partnera zlepší vztah', () => { T.ticho(); state.tech = ['corp_network']; let o; for (let i = 0; i < 40 && !o; i++) { genOffers(true); o = state.offers.find(x => x.factionId) } if (!o) return 'žádná zakázka partnera'; const v = T.vuz('Fiat Ducato', { driverId: 1, progress: 100, job: o }); const a = state.factions[o.factionId]; completeJob(v, 'truck'); const b = state.factions[o.factionId]; return b - a >= 5 && b - a <= 9 || [a, b] });
test('3 Partneři', 'Věž 6. patro: vztahy rostou o 25 % rychleji', () => { T.ticho(); const roste = f => { state.tower.floors = f; state.factions.nexus = 0; for (let i = 0; i < 100; i++) { const v = T.vuz('Fiat Ducato', { driverId: 1, progress: 100, job: { id: 1, dest: 'Brno', pay: 1, dist: 1, type: 'van', cargo: 'x', factionId: 'nexus' } }); completeJob(v, 'truck'); state.vehicles.pop() } return state.factions.nexus }; const a = roste([]), b = roste([6]); return b / a > 1.17 && b / a < 1.33 || [a, b] });

// ---- 4 Ceny
const cena = ({ kod, nakup, ceka, pred = '' }) => { T.ticho(); const kup = k => { state.money = 1e9; state.garageCapacity = 99; checkAchievements(); state.money = Math.max(state.money, 1e9); new Function(pred + ';' + k)(); const m = state.money; new Function(nakup)(); return m - state.money }; const a = kup(''), b = kup(kod); return a > 0 && Math.abs(b / a - ceka) < 0.002 || { plna: a, po: b, slibeno: ceka } };
const c = (nazev, nakup, kod, ceka, pred) => test('4 Ceny', nazev, cena, { data: { kod, nakup, ceka, pred } });
const SETRITEL = `state.staff.accountant.active=true;state.staff.accountant.skills.costcutter=true`, MZDOVA = `state.staff.accountant.active=true;state.staff.accountant.skills.payroll=true`, HEDGING = `state.staff.accountant.active=true;state.staff.accountant.skills.hedging=true`;
c('Šetřitel: nové vozidlo −10 %', `buyCar(3)`, SETRITEL, 0.9);
c('Šetřitel: ojetina −10 %', `state.usedCars=[{id:5,cat:'van',model:'Fiat Ducato (Ojetina)',price:100000,spd:1,cond:50}];buyUsedCar(5)`, SETRITEL, 0.9);
c('Šetřitel: návěs −10 %', `buyTrailer(0)`, SETRITEL, 0.9);
c('Šetřitel: stroj −10 %', `buyMachine(0)`, SETRITEL, 0.9);
c('Šetřitel: tuning −10 %', `upgradeVehicle(state.vehicles[0].id,'gps',45000)`, SETRITEL, 0.9, `state.vehicles[0].upgrades=[]`);
c('Šetřitel: loď −10 %', `buyOverseas('ship',0)`, SETRITEL, 0.9, `state.hq.port_hub=5;state.money=1e12`);
c('Šetřitel: autobus −10 %', `buyBus(BUS_DB[0].model)`, SETRITEL, 0.9, `state.hq.bus_terminal=5`);
c('Mzdová: školení −25 %', `trainDriver(1,'x',10000,0)`, MZDOVA, 0.75);
c('Mzdová: licence −25 %', `state.drivers[0].lic=[];assignLicence(1,'adr',40000)`, MZDOVA, 0.75);
c('HR oddělení: nábor −50 %', `hireNewDriver()`, `state.tech=['recruit']`, 0.5);
c('Hromadný nákup: nafta do nádrže −10 %', `state.fuelTank=0;buyFuelToTank(1000)`, `state.tech=['bulk_buy']`, 0.9);
const TANK = `state.weather='sun';state.vehicles=[state.vehicles[0]];Object.assign(state.vehicles[0],{fuel:0,cond:100,wear:0,cleanliness:100});state.fuelTank=0;state.fuelPrice=40;const r=Math.random;Math.random=()=>0.5;hourly();Math.random=r`;
c('Hromadný nákup: automatické tankování −10 %', TANK, `state.tech=['bulk_buy']`, 0.9);
c('Palivový hedging: automatické tankování −10 %', TANK, HEDGING, 0.9);
c('Zajištěná cena platí i při automatickém tankování', TANK, `state.fuelHedge=30`, 0.75);
c('Událost Fuel Discount: automatické tankování −20 %', TANK, `state.fuelDiscount={active:true,endDay:state.day+2,discount:0.2}`, 0.8);
const SERVIS = porucha => `state.weather='sun';state.vehicles=[state.vehicles[0]];Object.assign(state.vehicles[0],{fuel:100,cond:20,wear:80,isBroken:${porucha},cleanliness:100});const r=Math.random;Math.random=()=>0.5;hourly();Math.random=r`;
c('Dílna 5: automatický servis −50 %', SERVIS(false), `state.hq.workshop=5`, 0.5);
c('Mechanik: automatický servis −30 %', SERVIS(false), `state.staff.mechanic.active=true`, 0.7);
c('Věž 3. patro: automatický servis −20 %', SERVIS(false), `state.tower.floors=[3]`, 0.8);
c('Rychloservis: porucha bez odtahu a servis −20 %', SERVIS(true), `state.staff.mechanic.skills.quickfix=true`, (12000 * 0.7 * 0.8) / (12000 * 0.7 + 10000), `state.staff.mechanic.active=true`);
c('Pojištění: porucha na cestě −80 %', SERVIS(true), `state.insurance={active:true,days:5}`, 0.2);
c('Pojištění: odtah do dílny −80 %', `state.vehicles[0].isBroken=true;towToZajezd(state.vehicles[0].id)`, `state.insurance={active:true,days:5}`, 0.2);
c('Událost Insurance Premium Rise: pojištění +50 %', `buyInsurance()`, `state.insurancePenalty={active:true,endDay:state.day+5,multiplier:1.5}`, 1.5);
c('Myčka 5. úrovně: mytí o polovinu levnější', `document.querySelector('.btn-wash-action')?.click()||0;state.vehicles[0].cleanliness=10;state.carwash.autoWashStaff=true;state.weather='sun';Object.assign(state.vehicles[0],{fuel:100,cond:100,wear:0});state.vehicles=[state.vehicles[0]];state.day++;getDailyUpkeep=()=>0;const l=[],p=addMoney;addMoney=x=>l.push(x);daily();addMoney=p;state.money-=-(l.find(x=>x<=-1000&&x>=-2400)||0)`, `state.carwash.level=5`, 0.5);

// ---- 5 Banka a denní provoz
const den = ({ kod, najdi, ceka }) => { T.ticho(); const jed = k => { const l = [], p = addMoney; new Function(k)(); const u = state.bankDeposit = 1e6, w = addMoney; state.money = 1e7; const r = Math.random; Math.random = () => 0.5; addMoney = x => { l.push(x); w(x) }; daily(); addMoney = w; Math.random = r; return new Function('l', 'urok', 'return ' + najdi)(l, state.bankDeposit - u) }; const a = jed(''), b = jed(kod); return a && Math.abs(b / a - ceka) < 0.01 || [a, b, ceka] };
test('5 Banka a provoz', 'Daně bez chyb: denní náklady −20 %', den, { data: { kod: `state.staff.accountant.active=true;state.staff.accountant.days=9;state.staff.accountant.skills.tax=true`, najdi: `l.find(x => x < -1000)`, ceka: 0.8 } });
test('5 Banka a provoz', 'Investiční guru: úrok spořicího účtu +20 %', den, { data: { kod: `state.staff.accountant.active=true;state.staff.accountant.days=9;state.staff.accountant.skills.investment=true`, najdi: `urok`, ceka: 1.2 * 16 / 15 } });
test('5 Banka a provoz', 'Investiční guru: termínovaný vklad +20 % výnosu', () => { const v = { initialAmount: 1e6, rate: 1.10 }; const a = getTermDepositPayout(v) - 1e6; state.staff.accountant.active = true; state.staff.accountant.skills.investment = true; const b = getTermDepositPayout(v) - 1e6; return Math.abs(b / a - 1.2) < 0.001 || [a, b] });
test('5 Banka a provoz', 'Auditní profík: nález 2×', () => { T.ticho(); const audit = s => { state.staff.accountant.active = true; state.staff.accountant.skills = { audit: s }; state.staff.accountant.lastAudit = -1e6; state.money = 1e6; runAudit(); return state.money - 1e6 }; const a = audit(false), b = audit(true); return Math.abs(b / a - 2) < 0.001 || [a, b] });
const rep = ({ kod, ceka }) => { T.ticho(); const jed = k => { state.reputation = 100; state.hq.office = 0; state.tower.floors = []; new Function(k)(); const r = Math.random; Math.random = () => 0.5; daily(); Math.random = r; return state.reputation }; const a = jed(''), b = jed(kod); return Math.abs(b - a - ceka) < 0.01 || [a, b] };
test('5 Banka a provoz', 'Kancelář 5: reputace +3 denně', rep, { data: { kod: `state.hq.office=5`, ceka: 3 } });
test('5 Banka a provoz', 'Kancelář 2: reputace beze změny', rep, { data: { kod: `state.hq.office=2`, ceka: 0 } });
test('5 Banka a provoz', 'Věž 5. patro: reputace +2 denně', rep, { data: { kod: `state.tower.floors=[5]`, ceka: 2 } });

// ---- 6 Věž
test('6 Věž', '3. patro a simulátor: zkušenosti za zakázku', () => { T.ticho(); const xp = (f, t) => { state.tower.floors = f; state.tech = t; const d = state.drivers[0]; d.xp = 0; d.req = 1e9; const v = T.vuz('Fiat Ducato', { driverId: d.id, progress: 100, job: { id: 1, dest: 'Brno', pay: 1, dist: 1, type: 'van', cargo: 'x' } }); completeJob(v, 'truck'); return d.xp }; const a = xp([], []), b = xp([3], []), c = xp([], ['sim']); return a === 100 && b === 115 && c === 200 || [a, b, c] });
test('6 Věž', '8. patro: výzkum o 50 % rychleji', () => { T.ticho(); const vyzkum = f => { state.tower.floors = f; state.researching = { id: 'sim', n: 'x', duration: 1e6, progress: 0 }; T.tik(20); return state.researching.progress }; const a = vyzkum([]), b = vyzkum([8]); return b / a === 1.5 || [a, b] });
const pokuta = ({ kod, ceka }) => { T.ticho(); const skoda = k => { new Function(k)(); let s = 0; const p = addMoney; addMoney = x => { if (x < 0) s += x }; const r = Math.random; for (let i = 0; i < 400; i++) { let n = 0; Math.random = () => n++ === 0 ? (i % 40) / 40 : 0.999; triggerRandomEvent() } Math.random = r; addMoney = p; return s }; state.vehicles[0].job = { id: 1 }; const a = skoda(''), b = skoda(kod); return a < 0 && Math.abs(b / a - ceka) < 0.01 || [a, b] };
const sUdalostmi = async (p, data) => p.evaluate(`(${pokuta.toString().replace('T.ticho();', 'clearInterval(window.gameInterval);')})(${JSON.stringify(data)})`);
test('6 Věž', '5. patro: škody z událostí −50 %', p => sUdalostmi(p, { kod: `state.tower.floors=[5]`, ceka: 0.5 }), { venku: true });
test('6 Věž', '7. patro: škody z událostí −80 %', p => sUdalostmi(p, { kod: `state.tower.floors=[7]`, ceka: 0.2 }), { venku: true });
test('6 Věž', 'Pojištění: škody z událostí −80 %', p => sUdalostmi(p, { kod: `state.insurance={active:true,days:5}`, ceka: 0.2 }), { venku: true });
test('6 Věž', 'patrola z 5. patra dnes zastaví polovinu škod', async p => p.evaluate(() => { clearInterval(window.gameInterval); const skody = () => { let n = 0; const p = addMoney; addMoney = x => { if (x < 0) n++ }; for (let i = 0; i < 3000; i++) triggerRandomEvent(); addMoney = p; return n }; state.tower = { floors: [5], levels: { 5: 1 }, happiness: 80, energy: 80 }; state.vehicles[0].job = { id: 1 }; const a = skody(); useTowerFloor(5); const b = skody(); return b / a > 0.4 && b / a < 0.6 || [a, b] }), { venku: true });
test('6 Věž', 'laboratoř přidá body běžícímu výzkumu a bez něj je nastřádá', () => { T.ticho(); state.tower = { floors: [7], levels: { 7: 2 }, happiness: 80, energy: 80 }; state.researching = { id: 'sim', n: 'x', duration: 1e6, progress: 0 }; useTowerFloor(7); const a = state.researching.progress; state.researching = null; state.tower.usedDay = {}; useTowerFloor(7); state.money = 1e9; startResearch('sim', 1, 1000, 'x'); return a === 200 && state.researching.progress === 200 || [a, state.researching.progress] });
test('6 Věž', 'recepce zvedne i morálku řidičů', () => { T.ticho(); state.tower = { floors: [6], levels: { 6: 2 }, happiness: 50, energy: 80 }; state.drivers.forEach(d => d.morale = 40); useTowerFloor(6); return state.tower.happiness === 70 && state.drivers.every(d => d.morale === 60) || [state.tower.happiness, state.drivers.map(d => d.morale)] });
test('6 Věž', 'spokojený tým vydělá víc, nespokojený míň', () => { T.ticho(); const zisk = h => { state.tower = { floors: [2], levels: { 2: 1 }, happiness: h, energy: 80 }; const m = state.money; useTowerFloor(2); return state.money - m }; const a = zisk(20), b = zisk(80), c = zisk(95); return a < b && b < c && b === TOWER_DAILY[2] || [a, b, c] });

// ---- 7 Popisy na obrazovce
test('7 Popisy', 'tuning ukazuje účinek přímo na tlačítku', () => { switchTab('workshop', document.querySelector(`.nav-btn[onclick*="'workshop'"]`)); state.vehicles[0].upgrades = []; openServisCar(state.vehicles[0].id); showServisPart(0); const t = document.querySelector('#servis-box .sv-panel').innerText; return /10\s*%/.test(t) && /Nejdřív Čip 1/.test(t) || t.slice(0, 300) });
test('7 Popisy', 'Chip ST.2 bez ST.1 koupit nejde', () => { state.money = 1e9; const v = state.vehicles[0]; v.upgrades = []; upgradeVehicle(v.id, 'chip2', 120000); const a = v.upgrades.length; upgradeVehicle(v.id, 'chip', 50000); upgradeVehicle(v.id, 'chip2', 120000); return a === 0 && v.upgrades.length === 2 || v.upgrades });
test('7 Popisy', 'dovednosti zaměstnanců mají na kartě popis', () => { Object.values(state.staff).forEach(s => { s.active = true; s.days = 9 }); const t = ['mechanic', 'accountant'].map(k => { showOfficeWindow(k); return document.getElementById('modal-content').textContent; }).join(' '); closeModal(); return /cena nafty/i.test(t) && /bez odtahu/i.test(t) || t.slice(0, 200) });
test('7 Popisy', 'obchody ukazují cenu, kterou si opravdu vezmou', () => { T.ticho(); state.money = 1e9; checkAchievements(); state.staff.accountant.active = true; learnStaffSkill('accountant', 'costcutter', 1); const cisla = id => (document.getElementById(id).innerText.match(/\d[\d.,\u00a0 ]*(?=\s*Kč)/g) || []).map(x => +x.replace(/\D/g, '')); const jdi = t => switchTab(t, document.querySelector(`.nav-btn[onclick*="'${t}'"]`)); const ch = []; for (const [t, plna] of [['workshop', 20000], ['dealer', CAR_DB[0].price], ['trailers', TRAILERS_DB[0].price], ['machines', MACHINES_DB[0].c]]) { jdi(t); if (t === 'workshop') { openServisCar(state.vehicles[0].id); showServisPart(0) } const c = cisla('tab-' + t); if (!c.includes(Math.floor(plna * 0.9))) ch.push([t, plna, c.slice(0, 6)]) } return !ch.length || ch });
test('7 Popisy', 'nikde nezůstal prázdný nebo rozbitý popis', () => { const vse = [...UPGRADES_DB.map(x => x.desc), ...TECH_DB.map(x => x.desc), ...HQ_DB.map(x => x.bonus || x.desc), ...TOWER_FLOORS_DB.map(x => x.bonus), ...Object.values(FACTIONS_DB).flatMap(f => f.perks.map(p => p.desc)), ...Object.values(STAFF_DEFS).flatMap(s => s.skills.map(k => k.desc)), ...TRAITS.map(t => t.desc)]; const ch = vse.filter(x => !x || /undefined|NaN|\{|\}|null/.test(x)); return vse.length > 60 && !ch.length || ch.length + ' z ' + vse.length });
test('7 Popisy', 'nádrž v sídle slibuje skutečnou kapacitu', () => { const b = HQ_DB.find(h => h.id === 'fuel_depot').bonus; const k = [1, 2, 3, 4, 5].map(l => { state.hq.fuel_depot = l; return getFuelTankCapacity() / 1000 }); return k.every(x => new RegExp('(^|\\D)' + x + '(\\D|$)').test(b)) || [b, k] });

spust();
