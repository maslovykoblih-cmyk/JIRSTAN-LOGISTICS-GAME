// Testy kapitol kariéry (pravidla v js/kapitoly.js).
//   node tools/testy/kapitoly.cjs [složka www] [část názvu]
const { test, spust } = require('./spoustec.cjs');
const zaklad = `T.ticho(); state.kapitoly = null; const k = getChapters(), zas = i => { while (k.cislo <= i) { k.hotovo = [0, 1, 2]; if (!checkChapters()) throw new Error('kapitola ' + k.cislo + ' neskončila'); closeChapterEnd(); } };`;
const p = (s, n, telo) => test(s, n, new Function(`return (async () => { ${zaklad} ${telo} })()`));

p('1 Postup', 'nová hra začíná první kapitolou se zámky', `return k.cislo === 1 && !k.volna && getChapterGoals().length === 3 && getLock('vozy', 'solo') === 2 && getLock('vozy', 'van') === 0;`);
p('1 Postup', 'stará rozehraná hra nemá zámky ani odměny', `state.day = 40; state.stats.deliveries = 500; state.kapitoly = null; const m = state.money; const r = checkChapters(); return !r && getChapters().volna && state.money === m && !getLock('vozy', 'semi') && !getLock('zalozky', 'overseas');`);
p('1 Postup', 'konec kapitoly vyplatí odměnu jen jednou a počká na zavření', `k.hotovo = [0, 1, 2]; const m = state.money; const a = checkChapters(), b = checkChapters(); return a && !b && k.cislo === 2 && k.oslava === 1 && state.money === m + CHAPTERS[0].pay;`);
p('1 Postup', 'splněný cíl se prodejem auta nevrátí', `zas(1); state.vehicles = []; for (let i = 0; i < 3; i++) T.vuz('Fiat Ducato'); checkChapters(); state.vehicles.length = 1; return getChapterGoals()[0].ok && getChapterGoals()[0].ma === 3;`);
p('1 Postup', 'nahoře je jediný nejbližší cíl a jeho věta', `zas(1); state.stats.deliveries = 119; const g = getNextGoal(); return g.veta === 'Doruč ještě 1 zakázku' && g.kam === 'auction' || g.veta;`);
p('1 Postup', 'po poslední kapitole je všechno volné a nic nespadne', `zas(6); return k.cislo === 7 && getNextGoal() === null && getChapterGoals().length === 0 && !checkChapters() && CHAPTERS.every(c => (c.odemkne.zalozky || []).every(z => !getLock('zalozky', z)));`);
p('1 Postup', 'postup přežije uložení a načtení', `zas(2); countChapterCity('solo', 'Brno'); saveGame(); loadGame(); const q = getChapters(); return q.cislo === 3 && q.mesta.solo.Brno === 1 && !q.volna;`);
p('2 Cíle', 'města se počítají jen správným typem vozu', `zas(2); countChapterCity('van', 'Brno'); countChapterCity('solo', 'Zájezd'); countChapterCity('solo', 'Berlín'); const a = getChapterGoals()[1].ma; countChapterCity('solo', 'Brno'); countChapterCity('solo', 'Brno'); return a === 0 && getChapterGoals()[1].ma === 1;`);
p('2 Cíle', 'tahač bez návěsu se nepočítá a hra řekne proč', `zas(3); state.vehicles = []; T.drahy(); const m = T.drahy().model; T.vuz(m); T.vuz(m); const g = getChapterGoals()[0]; state.vehicles.forEach(v => v.trailer = TRAILERS_DB[0]); return g.ma === 0 && g.kam === 'trailers' && g.chybi(2).startsWith('Zapřáhni') && getChapterGoals()[0].ma === 2;`);
p('2 Cíle', 'každý cíl vede na záložku, která není zamčená', `const vady = []; for (let i = 1; i <= 6; i++) { zas(i - 1); getChapterGoals().forEach(g => { if (!document.getElementById('tab-' + g.kam)) vady.push('chybí ' + g.kam); if (getLock('zalozky', g.kam)) vady.push(i + ' ' + g.kam); }); } return !vady.length || vady.join();`);
p('2 Cíle', 'první kroky nikdy neposílají na zamčené místo', `return START_STEPS.every(s => { const m = String(s.go).match(/openTab\\('(\\w+)'/); return !m || !getLock('zalozky', m[1]); });`);
p('2 Cíle', 'dílna, myčka, banka, sklad, lidé ani garáž se nezamykají', `return ['workshop', 'carwash', 'bank', 'warehouse', 'hr', 'tower', 'dealer', 'auction', 'fleet', 'overview', 'dispatch'].every(z => !getLock('zalozky', z));`);
p('2 Cíle', 'popis zámku je česky a s názvem kapitoly', `return getLockText(getLock('vozy', 'semi')) === 'Odemkne kapitola 3: Po celé republice';`);
spust();
