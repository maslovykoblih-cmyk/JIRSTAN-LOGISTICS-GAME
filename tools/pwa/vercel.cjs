// Záložní kopie hry na Vercelu. Pošle tam jen soubory, které hra potřebuje (stejné jako na Netlify), nic jiného z repozitáře.
//   VERCEL_TOKEN=… node tools/pwa/vercel.cjs jirstan-logistics           založí projekt a nahraje do něj hru
//   VERCEL_TOKEN=… node tools/pwa/vercel.cjs jirstan-logistics --znovu   nahraje novou verzi do projektu, který už existuje
//   node tools/pwa/vercel.cjs --zkouska                                  jen vypíše, co by se nahrálo
//   node tools/pwa/vercel.cjs --slozka X                                 jen připraví složku; po „vercel login“ ji nahraje „vercel deploy --prod“
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const volby = process.argv.slice(2), ma = v => volby.includes(v), kam = ma('--slozka') ? volby[volby.indexOf('--slozka') + 1] : null, jmeno = volby.find(v => !v.startsWith('--')), API = process.env.VERCEL_API || 'https://api.vercel.com', token = process.env.VERCEL_TOKEN;
const konec = zprava => { console.error(zprava); process.exit(1); }, cekej = ms => new Promise(ok => setTimeout(ok, ms));
if (ma('--slozka') && (!kam || kam.startsWith('--') || fs.existsSync(kam))) konec('Za --slozka patří cesta ke složce, která ještě neexistuje.');
if (!ma('--zkouska') && !kam) { if (!/^[a-z0-9][a-z0-9-]{1,50}$/.test(jmeno || '')) konec('Chybí jméno projektu, jen malá písmena, číslice a pomlčky.'); if (!token) konec('Chybí přístupový klíč v proměnné VERCEL_TOKEN.'); }

// Stejná pravidla jako v netlify.toml: sw.js se nesmí držet v paměti prohlížeče, jinak by se hra neaktualizovala
const NASTAVENI = { framework: null, buildCommand: null, installCommand: null, outputDirectory: '.' };
const VERCEL_JSON = JSON.stringify({ ...NASTAVENI, headers: [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }, { source: '/site.webmanifest', headers: [{ key: 'Content-Type', value: 'application/manifest+json' }] }] });

function slozHru() {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jirstan-vercel-')), soubory = [];
    try {
        execFileSync(process.execPath, [path.join(__dirname, 'sestav.cjs'), '--slozka', path.join(tmp, 'hra')], { stdio: 'ignore' });
        const W = path.join(tmp, 'hra');
        (function projdi(d) { for (const f of fs.readdirSync(path.join(W, d), { withFileTypes: true })) { const c = d ? d + '/' + f.name : f.name; f.isDirectory() ? projdi(c) : soubory.push([c, fs.readFileSync(path.join(W, c))]); } })('');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    soubory.push(['vercel.json', Buffer.from(VERCEL_JSON)]);
    return soubory.map(([file, data]) => ({ file, data, sha: crypto.createHash('sha1').update(data).digest('hex'), size: data.length }));
}

async function volej(cesta, { hlavicky = {}, ...o } = {}) {
    for (let pokus = 1; ; pokus++) {
        let r; try { r = await fetch(API + cesta, { ...o, headers: { Authorization: `Bearer ${token}`, ...hlavicky } }); } catch (e) { if (pokus > 3) throw e; }
        if (r && r.status !== 429 && r.status < 500 || pokus > 3) { const t = await r.text(); let telo = {}; try { telo = JSON.parse(t); } catch (e) { /* prázdná odpověď */ } return { stav: r.status, telo }; }
        await cekej(1000 * pokus);
    }
}
const jen200 = (o, co) => o.stav >= 200 && o.stav < 300 ? o.telo : konec(`${co}: Vercel odpověděl ${o.stav} ${o.telo.error ? o.telo.error.message : ''}`);

(async () => {
    const hra = slozHru(), mb = (hra.reduce((s, f) => s + f.size, 0) / 1e6).toFixed(1), verze = (String(hra.find(f => f.file === 'sw.js').data).match(/66\.\d{8}\.\w+/) || ['?'])[0];
    console.log(`verze ${verze}, ${hra.length} souborů, ${mb} MB`);
    if (ma('--zkouska')) return hra.forEach(f => console.log(' ', f.file));
    if (kam) { for (const f of hra) { const c = path.join(kam, f.file); fs.mkdirSync(path.dirname(c), { recursive: true }); fs.writeFileSync(c, f.data); } return console.log('složka je připravená:', path.resolve(kam)); }
    const je = await volej(`/v9/projects/${jmeno}`);
    if (je.stav !== 404) { jen200(je, 'Projekt'); if (!ma('--znovu')) konec(`Projekt ${jmeno} už na Vercelu je. Novou verzi do něj nahraje volba --znovu.`); }
    const fronta = [...hra]; let hotovo = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { let f; while ((f = fronta.shift())) { jen200(await volej('/v2/files', { method: 'POST', body: f.data, hlavicky: { 'Content-Type': 'application/octet-stream', 'x-vercel-digest': f.sha } }), f.file); hotovo++; } }));
    console.log(`nahráno ${hotovo} souborů`);
    const telo = { name: jmeno, target: 'production', files: hra.map(({ file, sha, size }) => ({ file, sha, size })), projectSettings: NASTAVENI };
    let d = jen200(await volej('/v13/deployments?skipAutoDetectionConfirmation=1', { method: 'POST', body: JSON.stringify(telo), hlavicky: { 'Content-Type': 'application/json' } }), 'Vydání');
    for (let i = 0; i < 60 && !['READY', 'ERROR', 'CANCELED'].includes(d.readyState); i++) { await cekej(2000); d = jen200(await volej(`/v13/deployments/${d.id}`), 'Stav'); }
    if (d.readyState !== 'READY') konec(`Vydání skončilo ve stavu ${d.readyState}`);
    console.log('hotovo:', (d.alias && d.alias.length ? d.alias : [d.url]).map(a => 'https://' + a).join('  '));
})().catch(e => konec('Nepovedlo se: ' + e.message));
