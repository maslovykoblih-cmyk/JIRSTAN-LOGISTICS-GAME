// Seznam obrázků pro novou grafiku. Z něj vzniká PODKLADY_PROMPTY.md (node REVIZE/podklady.mjs).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const STYL_VOZY = 'Semi-realistic 3D render for a logistics tycoon game, clean studio look, soft daylight from the upper left, crisp details, no real brand. Three-quarter front view, vehicle facing right, whole vehicle visible with an even margin, camera at headlight height. Livery: white body, one wide motorway-blue band (#0B4EA2) and a thin yellow line (#FFC400). No logos, no letters, no numbers, blank licence plate, no people. Transparent background, soft contact shadow only. Landscape 1536x1024.';
const STYL_SCENA = 'Semi-realistic 3D render for a logistics tycoon game, clear daylight, slightly elevated wide view, clean shapes, colours white, motorway blue (#0B4EA2), asphalt grey and small yellow accents (#FFC400). No logos, no letters, no numbers, no recognisable real brands or buildings. Keep the main subject in the middle band so the top and bottom can be cropped to 16:9. Landscape 1536x1024.';
const STYL_PORTRET = 'Semi-realistic 3D character portrait for a logistics tycoon game, a completely fictional person who does not resemble any real or famous person. Head and shoulders, looking at the camera, friendly natural expression, soft daylight, plain single-colour background. No text, no logos. Portrait 1024x1536, face in the upper half.';
const STYL_LOGO = 'Flat vector-style emblem for a fictional company in a game, two or three solid colours, simple geometric shape readable at 32 pixels, no letters, no words, not similar to any existing trademark. Centered, transparent background. Square 1024x1024.';
const V = '1536x1024', P = '1024x1536', C = '1024x1024';
const PRVNI = new Set('van_kolibri_k14 van_marten_290 solo_torna_e8 solo_albrecht_12 solo_kovar_agro semi_norrik_450 semi_norrik_460 semi_norrik_v8 trailer_plachta trailer_sklopka trailer_frigo trailer_cisterna lide_ceo lide_coo lide_cfo lide_astra misto_zakladna misto_benzinka misto_mycka uvod znak_firma ikona_aplikace'.split(' ').map(x => x + '.png'));
const s = [];
const add = (skupina, styl, gen, cil, radky) => radky.forEach(([soubor, nahrazuje, nazev, popis]) => s.push({ skupina, soubor, nahrazuje, nazev, gen, cil, priorita: PRVNI.has(soubor) ? 1 : 2, prompt: `${popis} ${styl}` }));

add('Dodávky', STYL_VOZY, V, '1200x800', [
  ['van_kolibri_k14.png', 'van_fiat.jpg', 'Kolibri K14 (dnes Fiat Ducato)', 'A tall white panel van, older modest model, short rounded bonnet, small headlights, steel wheels.'],
  ['van_kolibri_city.png', 'van_ford.jpg', 'Kolibri City (dnes Ford Transit Custom)', 'A low compact panel van for city deliveries, sloping windscreen, slim headlights.'],
  ['van_marten_290.png', 'van_renault.jpg', 'Marten 290 (dnes Renault Master)', 'A medium panel van with a high upright grille without emblem and a sliding side door.'],
  ['van_marten_long.png', 'van_vw.jpg', 'Marten 35 Long (dnes VW Crafter)', 'A long wheelbase high-roof panel van, angular modern front, large load area.'],
  ['van_marten_rapid.png', 'van_mb.jpg', 'Marten 319 Rapid (dnes MB Sprinter)', 'A premium fast panel van, sporty front bumper, LED headlights, alloy wheels.'],
]);
add('Solo nákladní', STYL_VOZY, V, '1200x800', [
  ['solo_torna_e8.png', 'solo_iveco.jpg', 'Torna E8 (dnes Iveco Eurocargo)', 'A two-axle rigid box truck, 8 tonnes, small day cab, white box body.'],
  ['solo_brenta_210.png', 'solo_daf.jpg', 'Brenta 210 (dnes DAF LF)', 'A two-axle rigid truck with a curtain-side body and a rounded city cab.'],
  ['solo_albrecht_12.png', 'solo_man.jpg', 'Albrecht 12 (dnes MAN TGL)', 'A two-axle rigid truck with a refrigerated box body and a cooling unit above the cab.'],
  ['solo_norrik_250.png', 'solo_volvo.jpg', 'Norrik D250 (dnes Volvo FL)', 'A two-axle rigid box truck with a tail lift and a square Scandinavian-looking cab.'],
  ['solo_albrecht_l.png', 'solo_mb.jpg', 'Albrecht L15 (dnes Atego)', 'A 15-tonne rigid truck with a long box body and a sleeper cab.'],
  ['solo_kovar_agro.png', 'solo_tatra.jpg', 'Kovar 6x6 Agro (dnes Tatra Phoenix)', 'A three-axle all-terrain 6x6 truck with a high ground clearance and a grain tipper body.'],
]);
add('Tahače', STYL_VOZY, V, '1200x800', [
  ['semi_norrik_450.png', 'semi_scania_old.jpg', 'Norrik R450 ojetý (dnes Scania R450)', 'A used two-axle tractor unit about ten years old, slightly faded paint, small scratches, honest working truck, no trailer.'],
  ['semi_torna_way.png', 'semi_iveco.jpg', 'Torna Way (dnes Iveco S-Way)', 'A modern two-axle tractor unit with a flat aerodynamic front, no trailer.'],
  ['semi_norrik_460.png', 'semi_volvo460.jpg', 'Norrik 460 (dnes Volvo FH 460)', 'A long-haul two-axle tractor unit with a medium sleeper cab and slim LED headlights, no trailer.'],
  ['semi_brenta_alta.png', 'semi_renault.jpg', 'Brenta Alta (dnes Renault T-High)', 'A tractor unit with a very tall flat-floor sleeper cab and a tapered front, no trailer.'],
  ['semi_albrecht_a5.png', 'semi_mb.jpg', 'Albrecht A5 (dnes Actros MP5)', 'A high-tech tractor unit with small cameras instead of mirrors and a wide lower grille, no trailer.'],
  ['semi_albrecht_x.png', 'semi_man.jpg', 'Albrecht X Individual (dnes MAN TGX)', 'A customised tractor unit with roof light bar, chrome side pipes and dark wheels, no trailer.'],
  ['semi_brenta_grande.png', 'semi_daf.jpg', 'Brenta Grande (dnes DAF XG+)', 'An extra-long luxury sleeper cab tractor unit with a large curved windscreen, no trailer.'],
  ['semi_norrik_750.png', 'semi_volvo.jpg', 'Norrik 16 750 (dnes Volvo FH16)', 'A powerful three-axle heavy-duty tractor unit with a globetrotter-size cab and strong bumper, no trailer.'],
  ['semi_norrik_v8.png', 'semi_scania.jpg', 'Norrik S V8 (dnes Scania S770)', 'A flagship tractor unit with a high flat-floor cab, metallic deep-blue paint and twin exhaust stacks, no trailer.'],
  ['semi_prairie_900.png', 'semi_kenworth.jpg', 'Prairie 900 (dnes Kenworth W900)', 'A classic American long-nose conventional tractor unit with chrome stacks and a large sleeper, no trailer.'],
  ['semi_elektra.png', 'semi_tesla.jpg', 'Elektra One (dnes Tesla Semi)', 'A futuristic electric tractor unit with a smooth teardrop cab, centre driving position and covered wheels, no trailer.'],
  ['semi_titan.png', 'semi_titan.jpg', 'Goliath Titan 8x8', 'A giant 8x8 heavy-haul tractor unit with four axles, ballast box, warning beacons and massive tyres, no trailer.'],
]);
add('Návěsy', STYL_VOZY.replace('Three-quarter front view, vehicle facing right', 'Three-quarter view of the trailer only, front of the trailer pointing right, standing on its landing legs').replace('camera at headlight height', 'camera at mid height'), V, '1200x800', [
  ['trailer_plachta.png', 'trailer_curtain.jpg', 'Standard plachta', 'A three-axle curtain-side semi-trailer with taut white side curtains.'],
  ['trailer_mega.png', 'trailer_mega.jpg', 'Mega návěs', 'A low-deck high-volume mega semi-trailer with a very tall body and small wheels.'],
  ['trailer_klanicovy.png', 'trailer_wood.jpg', 'Klanicový (dřevo)', 'A timber semi-trailer with steel stanchions loaded with neatly stacked logs.'],
  ['trailer_sklopka.png', 'trailer_tipper.jpg', 'Sklopka (sypké)', 'An aluminium tipping semi-trailer for bulk cargo filled with gravel.'],
  ['trailer_frigo.png', 'trailer_reefer.jpg', 'Chladírenský', 'A refrigerated semi-trailer with smooth white insulated walls and a cooling unit at the front.'],
  ['trailer_auta.png', 'trailer_cars.jpg', 'Autopřepravník', 'A two-level car transporter semi-trailer carrying six generic passenger cars without badges.'],
  ['trailer_cisterna.png', 'trailer_tanker.jpg', 'Cisterna (ADR)', 'A polished stainless-steel tanker semi-trailer with a walkway and ladder, blank orange hazard plate.'],
  ['trailer_podval.png', 'trailer_lowbed.jpg', 'Hlubinný podvalník', 'A low-bed semi-trailer carrying a yellow excavator secured with chains.'],
  ['trailer_nadrozmer.png', 'trailer_heavypro.jpg', 'Nadrozměr Pro', 'A modular multi-axle heavy-haul trailer carrying a huge steel generator with warning markings.'],
  ['trailer_vlak.png', 'trailer_roadtrain.jpg', 'Silniční vlak', 'Three connected box trailers forming a road train, seen in perspective.'],
]);
add('Autobusy', STYL_VOZY, V, '1200x800', [
  ['bus_mesto.png', 'bus_city.jpg', 'Městský autobus', 'A modern low-floor city bus with large windows and three doors, empty destination display.'],
  ['bus_expres.png', 'bus_express.jpg (chybí)', 'Expresní microbus', 'A premium minibus for 32 passengers with tinted windows.'],
  ['bus_dalkovy.png', 'bus_coach.jpg', 'Dálkový autobus', 'A long-distance coach with a high deck and luggage compartments.'],
  ['bus_patrovy.png', 'bus_double.jpg', 'Patrový autobus', 'A double-decker long-distance coach with a panoramic upper windscreen.'],
  ['bus_luxus.png', 'bus_luxury.jpg (chybí)', 'Luxusní zájezdový', 'A luxury touring coach with a glass roof and leather seats visible through the windows.'],
  ['bus_superlux.png', 'bus_superlux.jpg (chybí)', 'Super luxusní', 'A top-class VIP sleeper coach in metallic deep blue with elegant lighting.'],
]);
add('Lodě a letadla', STYL_VOZY.replace('camera at headlight height', 'camera slightly above').replace('Three-quarter front view, vehicle facing right', 'Three-quarter side view, bow or nose pointing right').replace('soft contact shadow only', 'no water and no sky'), V, '1200x800', [
  ['lod_trajekt.png', 'ship_ferry.jpg', 'Pobřežní trajekt', 'A coastal ro-ro ferry with an open vehicle deck and trucks on board.'],
  ['lod_kontejner.png', 'ship_container.jpg', 'Kontejnerová loď', 'A medium container ship loaded with blue, white and yellow containers.'],
  ['lod_tanker.png', 'ship_tanker.jpg', 'Ropný tanker', 'A large oil tanker with deck pipes and a white superstructure at the stern.'],
  ['lod_leviathan.png', 'ship_leviathan.jpg', 'Leviathan', 'A gigantic futuristic container ship, the largest in the world, sleek hull and stacked containers.'],
  ['letadlo_vazka.png', 'plane_cessna.jpg', 'Vážka 208 (dnes Cessna)', 'A small single-propeller cargo plane with a high wing and fixed landing gear.'],
  ['letadlo_aeron330.png', 'plane_a330.jpg', 'Aeron 330F (dnes Airbus)', 'A twin-engine wide-body cargo jet without passenger windows.'],
  ['letadlo_aeron_jumbo.png', 'plane_747.jpg', 'Aeron Jumbo F (dnes Boeing 747)', 'A four-engine jumbo cargo jet with an opening nose door, slightly open.'],
  ['letadlo_mamut.png', 'plane_antonov.jpg', 'Mamut 6M (dnes An-225)', 'A colossal six-engine heavy-lift cargo aircraft with a twin tail and many wheels.'],
]);
add('Stroje', STYL_VOZY.replace('vehicle facing right', 'machine facing right').replace('Livery: white body, one wide motorway-blue band (#0B4EA2) and a thin yellow line (#FFC400).', 'Paint: construction yellow (#FFC400) with motorway-blue (#0B4EA2) details.'), V, '1200x800', [
  ['stroj_vozik.png', 'mach_forklift.jpg', 'Vysokozdvižný vozík', 'A counterbalance forklift with a loaded pallet of boxes.'],
  ['stroj_bagr.png', 'mach_excavator.jpg', 'Pásový bagr 20 t (dnes CAT 320)', 'A 20-tonne crawler excavator with a raised boom.'],
  ['stroj_nakladac.png', 'mach_loader.jpg', 'Kolový nakladač', 'A large wheel loader with a bucket full of gravel.'],
  ['stroj_jerab.png', 'mach_crane.jpg', 'Autojeřáb 90 t (dnes Liebherr)', 'A five-axle mobile crane with a partly extended telescopic boom.'],
  ['stroj_drtic.png', 'mach_crusher.jpg', 'Mobilní drtič kamene', 'A tracked mobile stone crusher with a conveyor and a small gravel pile.'],
  ['stroj_rypadlo.png', 'mach_mining.jpg', 'Těžební rypadlo', 'A huge bucket-wheel mining excavator with steel trusses.'],
  ['stroj_server.png', 'mach_server.jpg', 'Serverová farma', 'Two rows of server racks with cable trays and small blue status lights, isolated object.'],
]);
add('Ojetá auta (autobazar)', STYL_VOZY.replace('Livery: white body, one wide motorway-blue band (#0B4EA2) and a thin yellow line (#FFC400).', 'Ordinary single-colour paint.'), V, '1200x800', [
  ['auto_hatch.png', 'car_hatch.jpg', 'Hatchback', 'An ordinary ten-year-old red hatchback with small scratches.'],
  ['auto_sedan.png', 'car_sedan.jpg', 'Sedan', 'A dark grey family sedan, well kept.'],
  ['auto_suv.png', 'car_suv.jpg', 'SUV', 'A blue mid-size SUV with roof rails.'],
  ['auto_sport.png', 'car_sport.jpg', 'Sport', 'A black sports coupe with wide wheels.'],
]);
add('Lidé', STYL_PORTRET, P, '800x1000', [
  ['lide_ceo.png', 'ceo.jpg', 'Radim Hradil, CEO', 'A man around 50 with short grey hair and a trimmed grey beard, dark suit, white shirt, yellow tie, calm confident look, motorway-blue background.'],
  ['lide_coo.png', 'coo.jpg', 'Vojtěch Lipan, COO', 'A man around 40 with ginger stubble, blue work cap without logo and a yellow high-visibility vest, cheerful, yellow background.'],
  ['lide_cfo.png', 'cfo.jpg', 'Simona Vránová, CFO', 'A woman around 45 with long dark hair and rectangular glasses, white blazer, attentive look, dark red background.'],
  ['lide_dispecer.png', 'staff_dispatcher.jpg', 'Hlavní dispečer', 'A woman around 35 with a headset and a navy polo shirt, focused smile, light grey background.'],
  ['lide_mechanik.png', 'staff_mechanic.jpg', 'Hlavní mechanik', 'A man around 58 with a grey moustache, work overalls with oil stains and a rag over his shoulder, warm grin, light grey background.'],
  ['lide_astra.png', 'security_dog.jpg', 'Astra, šéfka bezpečnosti', 'A German shepherd dog sitting, wearing a yellow high-visibility harness without text, alert ears, motorway-blue background (a dog instead of a person).'],
  ['lide_ridic_1.png', 'nový', 'Řidič 1', 'A male truck driver around 55 with a full beard, checked shirt and cap, light background.'],
  ['lide_ridic_2.png', 'nový', 'Řidič 2', 'A female truck driver around 30 with short blond hair and a denim jacket, light background.'],
  ['lide_ridic_3.png', 'nový', 'Řidič 3', 'A young male driver around 24 with curly hair and a hoodie, light background.'],
  ['lide_ridic_4.png', 'nový', 'Řidič 4', 'A female truck driver around 48 with tied brown hair and a warm vest, light background.'],
  ['lide_rival.png', 'rival_monolith.jpg', 'Šéf Apex Monolith Corp', 'A strict man around 60 with slicked-back black hair and a black turtleneck, cold look, dark purple background.'],
]);
add('Místa a budovy', STYL_SCENA, V, '1536x864', [
  ['misto_zakladna.png', 'fleet_base.jpg', 'Hlavní základna', 'A logistics depot with a line of five white and blue trucks parked in front of loading docks.'],
  ['misto_navesy.png', 'trailers_hub.jpg', 'Centrum návěsů', 'A trailer yard with rows of different semi-trailers: curtain, tanker, reefer, tipper and low-bed.'],
  ['misto_benzinka.png', 'BENZINKA_ZAKLADNA.jpg', 'Čerpací stanice', 'A truck fuel station with a large blue and white canopy, a shop, a roadside restaurant and trucks refuelling.'],
  ['misto_mycka.png', 'mycka jirstan.jpg', 'Myčka', 'A drive-through truck wash with blue brushes and water spray, a white truck inside.'],
  ['misto_sklad.png', 'nový', 'Velkosklad', 'The inside of a high-bay warehouse with racks, pallets of grain bags, steel coils and electronics boxes, a forklift working.'],
  ['misto_lom.png', 'nový', 'Lom a těžba', 'An open stone quarry with an excavator loading gravel into a tipper truck, conveyor in the background.'],
  ['misto_dilna.png', 'nový', 'Autodílna', 'A clean truck repair workshop with a tractor unit over an inspection pit, tool cabinets, no people.'],
  ['misto_autosalon.png', 'nový', 'Autosalon', 'A bright glass truck showroom with three different unbranded tractor units.'],
  ['misto_terminal.png', 'bus_banner.jpg', 'Autobusový terminál', 'A modern bus terminal with a curved white roof and three coaches.'],
  ['misto_pristav.png', 'KONTEJNERY.jpg', 'Přístav', 'A container port with cranes, a moored container ship and trucks on the quay.'],
  ['misto_letiste.png', 'overseas.jpg', 'Nákladní letiště', 'An air cargo terminal with two freighter planes being loaded and trucks at the gates.'],
  ['misto_ustredi.png', 'hq_building.jpg', 'Ústředí firmy', 'A glass company headquarters tower of eight floors with a small park and parked trucks.'],
  ['misto_banka.png', 'billboard.jpg', 'Finance', 'A bright office with a large desk, financial charts without readable text on the screens and a truck model on the desk.'],
  ['misto_konkurence.png', 'nový', 'Konkurence', 'Trucks of four differently coloured fictional companies overtaking on a wide motorway.'],
  ['uvod.png', 'nový', 'Úvodní obrazovka', 'A white and blue truck driving on a motorway through rolling hills at sunrise, large empty sky in the upper third for the game title.'],
]);
add('Znaky a ikony', STYL_LOGO, C, '512x512', [
  ['znak_firma.png', 'logo_jirstan.png', 'Znak firmy', 'An emblem combining a motorway seen in perspective and an upward arrow, motorway blue and yellow.'],
  ['ikona_aplikace.png', 'web-app-manifest-512x512.png', 'Ikona aplikace', 'App icon: a white truck front on a motorway-blue square with a yellow road line, full-bleed square background instead of transparent.'],
  ['znak_nexus.png', 'faction_nexus.jpg', 'Partner Nexus Tech', 'An emblem of an electronics company: a hexagonal chip with four connectors, teal and dark blue.'],
  ['znak_stavba.png', 'faction_stavba.jpg', 'Partner Global Stavba', 'An emblem of a construction holding: a crane hook over a brick, orange and dark grey.'],
  ['znak_fresh.png', 'faction_fresh.jpg', 'Partner Fresh Foods', 'An emblem of a fresh food supplier: an apple with a snowflake, green and white.'],
  ['znak_apex.png', 'nový', 'Rival Apex Global Freight', 'An emblem of an aggressive express carrier: a sharp red arrowhead.'],
  ['znak_vanguard.png', 'nový', 'Rival Vanguard Transport', 'An emblem of an ecological carrier: a green shield with a leaf-shaped road.'],
  ['znak_obsidian.png', 'nový', 'Rival Obsidian Logistics', 'An emblem of a heavy-volume carrier: a faceted dark-blue crystal.'],
  ['znak_premium.png', 'nový', 'Rival Premium Links', 'An emblem of a luxury carrier: two interlocked golden chain links.'],
  ['znak_monolith.png', 'nový', 'Rival Apex Monolith Corp', 'An emblem of a powerful monopoly: a purple monolith with a thin white edge.'],
  ['mince.png', 'coin_jirstan.png.JPG', 'Herní kryptoměna', 'A gold coin with an embossed truck wheel, slight perspective.'],
]);
export default s;
const zde = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = ['# Obrázky pro novou grafiku: prompty pro ChatGPT', '', `Celkem ${s.length} obrázků, z toho ${s.filter(x => x.priorita === 1).length} v první várce. První várka stačí na předělání hlavních obrazovek. Seznam vzniká z \`podklady.mjs\`, ručně ho neupravuj.`, '',
    '1. Zkopíruj prompt do ChatGPT a nech vytvořit obrázek v uvedeném rozměru.', '2. Ulož ho pod uvedeným názvem. Oříznutí, zmenšení a převod do WebP udělám já.', '3. Vozidla dělej všechna v jedné konverzaci. Po prvním povedeném napiš „stejný styl, úhel a světlo jako předchozí obrázek“ a vlož další prompt.', '4. Zkontroluj, že na obrázku není text, logo, značka ani skutečná osoba.', ''];
  let g = ''; for (const x of s) { if (x.skupina !== g) { g = x.skupina; r.push(`## ${g}`, ''); } r.push(`### ${x.nazev}`, '', `- Soubor: \`${x.soubor}\``, `- Vygenerovat: ${x.gen}, ve hře: ${x.cil}`, `- Nahrazuje: ${x.nahrazuje === 'nový' ? 'nic, nový obrázek' : '`' + x.nahrazuje + '`'}`, `- První várka: ${x.priorita === 1 ? 'ano' : 'ne'}`, '', '```text', x.prompt, '```', ''); }
  fs.writeFileSync(path.join(zde, 'PODKLADY_PROMPTY.md'), r.join('\n')); console.log(s.length, 'obrázků', new Set(s.map(x => x.soubor)).size, 'unikátních názvů');
}
