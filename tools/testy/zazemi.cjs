// Testy zázemí: vybavení přízemí a vedení, vitrína a postupné odemykání pater (zazemi.js, kapitoly.js).
//   node tools/testy/zazemi.cjs [složka www] [část názvu]
const { test, spust } = require('./spoustec.cjs');
const zaklad = `T.ticho(); state.money = 5e6; state.start.hidden = true; state.ask = null; state.askNext = 999; state.staff.dispatcher.active = false; startRoadEvent = () => false;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const parta = n => { state.drivers = []; for (let i = 0; i < n; i++) state.drivers.push({ ...createDriver(), id: 500 + i, trait: 'normal', energy: 50, morale: 50 }); };
  const reload = () => { saveGame(); loadGame(); }; `;
const m = (s, n, telo, opt = {}) => test(s, n, new Function(`return (async () => { ${zaklad} ${telo} })()`), opt);

let s = '1 Patra postupně';
m(s, 'druhé patro po 2. kapitole, třetí po 3. a zbytek po 4.', `state.kapitoly = { volna: false, cislo: 1 }; const ok = []; for (let c = 1; c <= 5; c++) { getChapters().cislo = c; ok.push([2, 3, 4, 8].map(i => getFloorLock(i)).join()); } return ok.join('|') === '2,3,4,4|2,3,4,4|0,3,4,4|0,0,4,4|0,0,0,0' || ok;`);
m(s, 'patro jde v kariéře opravdu postavit, zamčené ne', `state.kapitoly = { volna: false, cislo: 3 }; state.tower.floors = []; state.tower.underConstruction = null; buyTowerFloor(3); const ne = !state.tower.underConstruction; buyTowerFloor(2); openTab('tower'); showTowerTab('patra'); return ne && state.tower.underConstruction.floorId === 2 && state.money === 4.5e6 && $('#shelter-tower-container').textContent.includes('kapitola 3');`);
m(s, 'volná a stará hra má patra otevřená', `state.kapitoly = { volna: true }; return [2, 3, 4, 8].every(i => getFloorLock(i) === 0);`);

s = '2 Vybavení';
m(s, 'tabulka je celá: stupně, ceny, řeči, ikony', `const v = []; ROOM_THINGS.forEach(x => { if (x.steps.length !== 3 || !HALL_ICONS[x.icon]) v.push(x.id); x.steps.forEach(([n, c, say, need], i) => { if (!n || !(c >= 5000 && c <= 150000) || !say || i && c <= x.steps[i - 1][1] || need && (typeof need[0]() !== 'boolean' || !need[1])) v.push([x.id, i]); }); }); ROOM_PRIZES.forEach(p => { if (!HALL_ICONS[p.icon] && !HOME_ICONS[p.icon] || typeof p.ok() !== 'boolean') v.push(p.id); }); return !v.length && new Set(ROOM_PRIZES.map(p => p.id)).size === ROOM_PRIZES.length || v;`);
m(s, 'nákup na stránce strhne cenu, potěší partu a přežije uložení', `parta(4); openRooms(); const fan = getRoomFans('gauc'), b = $('[data-zz=gauc]'); b.click(); const r = state.drivers.every(d => d.morale === (fan.includes(d) ? 58 : 52)); reload(); return r && state.money === 5e6 - 8000 && roomStep('gauc') === 1 && roomStep('hry') === 0;`);
m(s, 'další stupeň počká na větší firmu a bez peněz nejde', `parta(2); buyRoomStep('kuchyn'); const a = buyRoomStep('kuchyn'); parta(3); const b = buyRoomStep('kuchyn'); state.money = 100; const c = buyRoomStep('kocour'); openRooms(); return a === false && b === true && c === false && state.money === 100 && $('[data-zz=kocour]').disabled && $('#zazemi-box').textContent.includes('aspoň 6 řidičů') || [a, b, c];`);
m(s, 'po posledním stupni už nejde nic koupit', `parta(9); for (let i = 0; i < 5; i++) buyRoomStep('sprchy'); return roomStep('sprchy') === 3 && state.money === 5e6 - 230000 || [roomStep('sprchy'), state.money];`);
m(s, 'účinek má jen kuchyňka a sprchy a nepřeteče', `parta(9); for (let i = 0; i < 3; i++) for (const x of ROOM_THINGS) buyRoomStep(x.id); state.drivers.forEach(d => { d.morale = 50; d.energy = 50; }); const fx = JSON.stringify(getGlobalFx()); roomsDaily(); const a = state.drivers.every(d => d.morale === 53 && d.energy === 56); state.drivers[0].morale = state.drivers[0].energy = 99; roomsDaily(); state.rooms = null; return a && state.drivers[0].morale === 100 && state.drivers[0].energy === 100 && JSON.stringify(getGlobalFx()) === fx;`);
m(s, 'řidiči o věcech mluví, oblíbená věc se nemění', `parta(6); const f = state.drivers.map(d => getRoomFav(d).id).join(); ROOM_THINGS.forEach(x => buyRoomStep(x.id)); let veta = 0; for (const d of state.drivers) { const t = getRoomSay(d); if (getDriverWords(d).includes(t)) veta++; } reload(); return veta === 6 && state.drivers.map(d => getRoomFav(d).id).join() === f && getDriverPerks(state.drivers[0]).some(x => x.startsWith('Na základně má nejradši')) || veta;`);
m(s, 'bez řidičů a s poškozeným záznamem nic nespadne', `state.drivers = []; for (const r of [null, 5, { have: { kuchyn: 99, x: 2, hry: 'a' } }]) { state.rooms = r; openRooms(); roomsDaily(); } return roomStep('kuchyn') === 3 && roomStep('hry') === 0 && !$('#zazemi-box').textContent.includes('undefined') && !$('#zazemi-box').textContent.includes('NaN');`);

s = '3 Vitrína';
m(s, 'nová firma ji má prázdnou, první zakázka přinese fotku a zprávu', `state.stats.deliveries = 0; state.tech = []; state.drivers.forEach(d => { d.dream = null; }); delete state.rooms; const a = Object.keys(getRooms().got).length; state.stats.deliveries = 1; roomsDaily(); const n = getHomeNews().find(x => x.rooms); openRooms(); return a === 0 && n && n.s === 'Fotka první dodávky' && !getRoomNews() && $$('.zz-vitrina figure:not(.neni)').length === 1 || [a, n];`);
m(s, 'stará hra dostane vysloužené věci potichu', `state.stats.deliveries = 1500; state.tech = ['sim']; delete state.rooms; const g = getRooms().got; return g.dodavka !== undefined && g.sto !== undefined && g.tisic !== undefined && g.vynalez !== undefined && !getRoomNews() || g;`);
m(s, 'co je jednou ve vitríně, nezmizí', `T.vuz(CAR_DB.find(c => c.cat === 'semi').model, { id: 77 }); checkRoomPrizes(); const a = getRooms().got.tahac; state.vehicles = []; reload(); roomsDaily(); openRooms(); return a !== undefined && getRooms().got.tahac === a;`);

s = '4 Stránka';
const vejde = `parta(7); ROOM_THINGS.forEach(x => buyRoomStep(x.id)); openRooms(); const c = $('.content'), v = []; if (c.scrollWidth > c.clientWidth + 1) v.push(['šířka', c.scrollWidth, c.clientWidth]); $$('#zazemi-box button, .ve-tabs button').forEach(b => { if (b.offsetHeight < 40 || b.scrollWidth > b.clientWidth + 1) v.push(b.textContent); }); return $$('.zz-vec').length === ROOM_THINGS.length && !v.length || v;`;
m(s, 'na počítači se všechno vejde', vejde, { okno: [1280, 593] });
m(s, 'na telefonu se všechno vejde', vejde, { okno: [390, 844], dotyk: true });
m(s, 'do zázemí vede přízemí i vedení', `openTab('tower'); showGroundModal(); $$('#modal-content button').find(b => b.textContent === 'Vybavení pro řidiče').click(); const a = !$('[data-ve-part=zazemi]').hidden; showTowerTab('budovy'); showOfficeModal(); $$('#modal-content button').find(b => b.textContent === 'Vybavení a vitrína').click(); return a && !$('[data-ve-part=zazemi]').hidden && $('[data-ve-part=budovy]').hidden;`);
spust();
