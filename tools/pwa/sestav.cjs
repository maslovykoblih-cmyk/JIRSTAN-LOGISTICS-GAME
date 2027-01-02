// Připraví hru k vydání jako aplikaci (PWA).
//   node tools/pwa/sestav.cjs             zapíše do v66/www/sw.js seznam souborů a jejich otisky (spusť po každé změně hry)
//   node tools/pwa/sestav.cjs --kontrola  jen ověří, že seznam sedí (používají ho testy)
//   node tools/pwa/sestav.cjs --slozka X  zapíše seznam a do složky X zkopíruje jen soubory, které hra opravdu potřebuje
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const W = path.join(__dirname, '../../v66/www'), SW = path.join(W, 'sw.js');
const OBRAZEK = /\.(jpe?g|png|webp|gif|svg|avif|ico)$/i, VZDY = ['index.html', 'site.webmanifest'];

const vse = [];
(function projdi(d) { for (const f of fs.readdirSync(path.join(W, d), { withFileTypes: true })) { const c = d ? d + '/' + f.name : f.name; f.isDirectory() ? projdi(c) : vse.push(c); } })('');
const cti = c => fs.readFileSync(path.join(W, c)), otisk = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 10);

// Do hry patří jen to, na co se odněkud odkazuje. Obrázky ve styl/ si hra skládá i ze jména (styl/${id}.webp), u nich stačí jméno v uvozovkách. Nepoužité obrázky a poznámky zůstávají v repozitáři.
const texty = vse.filter(c => /\.(js|css|html|webmanifest)$/.test(c) && !/^lib\/(three|chart|leaflet)\S*\.js$/.test(c) && c !== 'sw.js').map(c => cti(c).toString()).join('\n');
const pouzite = vse.filter(c => c !== 'sw.js' && !/\.(md|txt|json)$/.test(c) && (VZDY.includes(c) || texty.includes(c) || (c.startsWith('lib/') && texty.includes(c.slice(4))) || (/^styl\/[^/]+\.webp$/.test(c) && texty.includes(`'${c.slice(5, -5)}'`)) || /^jirstanov\/(zima\/|slavnosti\/)?[^/]+\.webp$/.test(c))); // vrstvy Jirstanova skládá mestecko-obraz.js ze jmen
const jadro = {}, obrazky = {};
pouzite.sort().filter(c => !c.startsWith('snimky/')).forEach(c => { (OBRAZEK.test(c) && !/^(lib\/|ikona)/.test(c) ? obrazky : jadro)[c] = otisk(cti(c)); });

const puvodni = fs.readFileSync(SW, 'utf8'), blok = /(\/\/ SEZNAM-ZACATEK\n)[\s\S]*?(\/\/ SEZNAM-KONEC)/, d = new Date();
const verze = (puvodni.match(/VERZE = '([^']*)'/) || [])[1], stejne = puvodni.includes('JADRO = ' + JSON.stringify(jadro) + ', OBRAZKY = ' + JSON.stringify(obrazky) + ';');
if (process.argv.includes('--kontrola')) { console.log(stejne ? 'seznam v sw.js sedí' : 'seznam v sw.js je starý, spusť node tools/pwa/sestav.cjs'); process.exit(stejne ? 0 : 1); }
if (!stejne || !verze) {
    const nova = `66.${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.${otisk(JSON.stringify([jadro, obrazky])).slice(0, 4)}`;
    fs.writeFileSync(SW, puvodni.replace(blok, (_, a, b) => `${a}const VERZE = '${nova}', JADRO = ${JSON.stringify(jadro)}, OBRAZKY = ${JSON.stringify(obrazky)};\n${b}`));
    console.log('sw.js: verze', nova);
} else console.log('sw.js: beze změny, verze', verze);

const velikost = l => (l.reduce((s, c) => s + cti(c).length, 0) / 1e6).toFixed(1) + ' MB';
console.log(`základ ${Object.keys(jadro).length} souborů ${velikost(Object.keys(jadro))}, obrázky ${Object.keys(obrazky).length} souborů ${velikost(Object.keys(obrazky))}`);

const kam = process.argv[process.argv.indexOf('--slozka') + 1];
if (process.argv.includes('--slozka')) {
    if (!kam || (fs.existsSync(kam) && fs.readdirSync(kam).length)) { console.error('Zadej novou nebo prázdnou složku.'); process.exit(1); }
    const kopie = [...pouzite, 'sw.js', ...vse.filter(c => /^lib\/.*LICENSE\.txt$/.test(c))];
    kopie.forEach(c => { fs.mkdirSync(path.dirname(path.join(kam, c)), { recursive: true }); fs.copyFileSync(path.join(W, c), path.join(kam, c)); });
    console.log(`složka ${kam}: ${kopie.length} souborů, ${velikost(kopie)}`);
}
