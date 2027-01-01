// Vyfotí 3D základnu jako pozadí úvodního menu. Fotka je z vlastní scény hry, takže sedí s tím, co hráč ve hře uvidí.
//   node tools/menu/pozadi.cjs <kam.jpg> [šířka] [výška] [hodina] [úhel] [sklon] [přiblížení] [posun x] [posun z]
const { chromium } = require('playwright'), path = require('path');
const W = path.join(__dirname, '../../v66/www'), [kam, w = 1600, h = 900, hodina = 19.5, a = 0.62, e = 0.42, zoom = 1.25, px = 0, pz = 0] = process.argv.slice(2).map((x, i) => i ? +x : x);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: Math.round(w / 1.5), height: Math.round(h / 1.5) }, deviceScaleFactor: 1.5 });
  p.on('pageerror', x => console.log('chyba', x.message));
  await p.addInitScript(() => { try { sessionStorage.setItem('jirstan_rovnou', '1'); } catch (x) { /* bez úložiště */ } });
  await p.route(/^https?:/, x => x.abort()); await p.goto('file://' + path.join(W, 'index.html')); await p.waitForTimeout(400);
  await p.addStyleTag({ content: 'body > *:not(.b3) { display:none !important; } .b3-scene > *:not(canvas), .b3-stage > *:not(.b3-scene), .b3 > *:not(.b3-stage) { display:none !important; } .b3, .b3-stage, .b3-scene { position:fixed !important; inset:0 !important; width:auto !important; height:auto !important; max-height:none !important; margin:0 !important; padding:0 !important; border-radius:0 !important; border:0 !important; }' });
  await p.evaluate(async ({ hodina, a, e, zoom, px, pz }) => {
    clearInterval(window.gameInterval); clearInterval(window.liveAuctionTimer); saveGame = () => {};
    Object.assign(state.hq, { garage: 3, office: 3, workshop: 3, logistics_center: 2, fuel_depot: 2, relax_zone: 2, port_hub: 2, airport_hangar: 2, bus_terminal: 2 });
    state.tower = { floors: TOWER_FLOORS_DB.map(f => f.id), levels: {}, happiness: 90, energy: 90, underConstruction: null };
    state.hour = Math.floor(hodina); state.minute = Math.round(hodina % 1 * 60); state.weather = 'sun'; state.garageCapacity = 40; state.gate = { ...state.gate, open: false };
    const auta = CAR_DB.filter(c => c.cat === 'semi').concat(CAR_DB.filter(c => c.cat !== 'semi')); state.vehicles = Array.from({ length: 22 }, (_, i) => { const c = auta[i * 5 % auta.length]; return { id: 100 + i, type: c.cat, model: c.model, driverId: null, loc: 'Jirstanov', job: null, queue: [], progress: 0, fuel: 100, cond: 100, wear: 0, cleanliness: 100, trailer: c.cat === 'semi' ? { n: ['PLACHTA', 'CHLADÁK', 'CISTERNA'][i % 3] } : null }; });
    state.ships = [{ ...SHIP_DB[0], type: 'ship', id: 501, loc: 'Hamburk', job: null, queue: [], progress: 0 }]; state.planes = [{ ...PLANE_DB[0], type: 'plane', id: 601, loc: 'Praha', job: null, queue: [], progress: 0 }];
    base3d.mode = '3d'; openTab('tower'); for (let i = 0; i < 200 && !base3d.view; i++) await new Promise(o => setTimeout(o, 50));
    setBaseBig(true); base3d.view.setView('base'); Object.assign(base3d.view.goal, { a, e, zoom, px, pz });
  }, { hodina, a, e, zoom, px, pz });
  await p.waitForTimeout(+process.env.CEKEJ || 9000);
  await p.screenshot({ path: kam, type: 'jpeg', quality: 84 }); await b.close();
})();
