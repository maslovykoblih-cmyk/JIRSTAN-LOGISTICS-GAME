// připraví servis se vším a pustí halu; kroky jdou přes servis.hall.frame, aby nezáležely na rychlosti počítače
const az = `const cekej = ms => new Promise(o => setTimeout(o, ms)), krok = async (t = 12) => { servis.hall.frame(t); servis.hall.frame(t); await cekej(20); };`;
const f = telo => new Function(`return (async () => { ${az} ${telo} })()`);
module.exports = {
  hala: f(`closeModal(); servis.mode = '3d'; state.vehicles.forEach(v => { v.cond = 100; v.wear = 0; v.isBroken = false; v.cleanliness = 100; }); const s = state.service; Object.assign(s, { vanLift: true, lift: true, pit: true, diag: true, truckBay: true, paint: true, jobs: [] }); state.staff.mechanic.active = true; state.staff.mechanic.days = 9;
    window.dej = (o) => { const p = SERVICE_PEOPLE.find(q => q.types.includes(o.type)) || SERVICE_PEOPLE[0]; const j = { id: 'x' + ++s.n, p: p.id, customerId: null, n: p.n, sign: p.sign, bg: p.c, st: 'wait', best: 0, left: 0, until: 99, find: 1, seen: [], line: 0, model: { van: 'Fiat Ducato', solo: 'Volvo FL 250', semi: 'Scania R450' }[o.type], ...o }; s.jobs.push(j); return j; };
    const a = dej({ type: 'van', fault: 'kapota', find: 0 }), b = dej({ type: 'semi', fault: 'plachta', find: 0 }), c = dej({ type: 'solo', fault: 'spojka', find: 0 }), d = dej({ type: 'van', fault: 'turbo', find: 0 }); [a, b, c, d].forEach(j => startServiceJob(j.id, 0));
    openTab('workshop'); for (let i = 0; i < 400 && !servis.hall; i++) await cekej(50); if (!servis.hall) return servis.why; await krok(); return s.jobs.map(j => [j.st, j.bay, j.who]);`),
  pristavba: f(`if (servis.phone) { servis.place = 'wing'; renderServis(); } else openServis('job', state.service.jobs[0].id); await krok(); return servis.place;`),
  velke: f(`openServis('job', state.service.jobs[1].id); await krok(); return servis.place;`),
  hledani: f(`state.service.jobs = []; servis.pick = null; const j = dej({ type: 'van', fault: 'turbo' }); window.J = j; openServis('job', j.id); await krok(); await krok(); return [servis.kit.mode, !!servis.kit.bad];`),
  spatne: f(`clickServis('look-' + getWrongParts(J).find(p => !isPartOk(J, p))); await cekej(100); servis.hall.frame(0.6); return [J.seen, servis.kit.at];`),
  nalez: f(`servis.hall.frame(1); await cekej(1300); clickServis('look-' + getServiceWork(J).place); await krok(3); return [J.find, servis.kit.mode, servis.kit.at];`),
  prace: f(`clickServis('self'); await krok(); await krok(); return [J.self, servis.kit.mode, servis.kit.moves.title, servis.kit.moves.list.length];`),
  prace2: f(`for (let i = 0; i < 6; i++) { clickServis('step'); servis.hall.frame(2); } servis.hall.frame(2); return [servis.kit.moves.next, servis.kit.moves.title];`),
  hotovo: f(`clickServis('auto'); for (let i = 0; i < 90 && J.self; i++) { servis.hall.frame(1.5); await cekej(130); } servis.hall.frame(1); return [J.st, J.tip, servis.kit.mode, servis.kit.gift];`),
  navrat: f(`await cekej(2000); await krok(); return servis.kit.mode;`),
  parta: f(`openServis(); clickServis('tab-crew'); clickServis('crew-klara'); await krok(); `)
};
