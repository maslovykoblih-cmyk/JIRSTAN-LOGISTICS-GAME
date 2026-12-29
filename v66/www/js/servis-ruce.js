// ============================================================
// OPRAVA VLASTNÍMA RUKAMA: OBRÁZEK ZBLÍZKA A POHYBY PRSTEM
// Každý krok opravy je jeden jednoduchý pohyb. Nic nejde pokazit, nic se neodpočítává a každý krok umí udělat i tlačítko pod obrázkem.
// Obrázek má 320 × 180 bodů. Uprostřed je místo opravy, vlevo bedna na staré díly, vpravo nový díl. Kroky a texty jsou v servis-prace.js.
// ============================================================

// Pohyby: jak se jmenují v datech a co se u nich hráči napíše
const HAND_HINTS = {
    povol: 'Podrž každý šroub, dokud nepovolí.', utahni: 'Podrž každé místo, dokud šroub nesedí.', ven: 'Přetáhni starý díl do bedny.', dovnitr: 'Přetáhni nový díl na místo.', odkryj: 'Odtáhni kryt stranou.', zakryj: 'Přetáhni kryt zpátky.',
    drz: 'Drž prst na obrázku, dokud se ukazatel nenaplní.', prejed: 'Přejížděj sem a tam, dokud to nezmizí.', tukni: 'Klepni na přístroj.', toc: 'Toč klikou dokola. Směr si vyber.'
};
const HAND_AT = [150, 84], HAND_BOX = [44, 138], HAND_NEW = [266, 98], HAND_SIDE = [46, 66], HAND_HOLD = 2400, HAND_BOLT = 550, HAND_RUBS = 3, HAND_TURNS = 2.5; // místo opravy, bedna, nový díl, odložený kryt, kolik milisekund se drží obrázek a jeden šroub, kolikrát se přejede každá skvrna, kolik otáček má klika
const HAND_BOLTS = { 2: [[-26, -28], [26, -28]], 4: [[-34, -30], [34, -30], [34, 30], [-34, 30]], 5: [0, 1, 2, 3, 4].map(i => [Math.cos(i * Math.PI * 0.4 - Math.PI / 2) * 22, Math.sin(i * Math.PI * 0.4 - Math.PI / 2) * 22]) };
const HAND_MARKS = [[-44, -20], [-18, 16], [8, -18], [30, 18], [50, -14]];

const handAt = (x, y, html, more = '') => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"${more}>${html}</g>`;
const handWheel = old => `<circle r="46" fill="${old ? '#4a4f5f' : '#23283a'}"/><circle r="42.500" fill="none" stroke="#6f7993" stroke-width="5" stroke-dasharray="4 5"/>${old ? '<path d="M-43 14a45 45 0 0 0 24 26" stroke="#c9a27a" stroke-width="6" fill="none"/>' : ''}<circle r="31" fill="#cfd6e4"/><circle r="26" fill="#aab4c8"/><circle r="7" fill="#1f1547"/>`;
// Díly se středem v nule. o = starý díl je šedohnědý, nový má barvu.
const HAND_PARTS = {
    kolo: o => handWheel(o),
    desticky: o => `<path d="M-30-26q30-16 60 0l-6 16q-24-10-48 0z" fill="${o ? '#8a7560' : '#3fbf8a'}"/><path d="M-30-26q30-16 60 0l-3 8q-27-12-54 0z" fill="#5b6580"/><path d="M-30 16q30-16 60 0l-6 16q-24-10-48 0z" fill="${o ? '#8a7560' : '#3fbf8a'}"/><path d="M-30 16q30-16 60 0l-3 8q-27-12-54 0z" fill="#5b6580"/>`,
    kotouc: o => `<circle r="37" fill="${o ? '#a58f7c' : '#dfe6f0'}"/><circle r="31" fill="none" stroke="${o ? '#7a6250' : '#b9c4d6'}" stroke-width="${o ? 4 : 2}"/><circle r="15" fill="#5b6580"/><circle r="6" fill="#23283a"/>`,
    lanko: o => `<path d="M-42 12q20-40 42-8t42-10" fill="none" stroke="${o ? '#8a7560' : '#2f7fd0'}" stroke-width="8" stroke-linecap="round" ${o ? 'stroke-dasharray="13 5"' : ''}/><circle cx="-42" cy="12" r="8" fill="#5b6580"/><circle cx="42" cy="-6" r="8" fill="#5b6580"/>`,
    lozisko: o => `<circle r="34" fill="${o ? '#8d8577' : '#c7d2e3'}"/><circle r="23" fill="#4a5470"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${(Math.cos(i * 0.898) * 23).toFixed(1)}" cy="${(Math.sin(i * 0.898) * 23).toFixed(1)}" r="7" fill="${o ? '#a58f7c' : '#ffd257'}"/>`).join('')}<circle r="12" fill="${o ? '#8d8577' : '#c7d2e3'}"/><circle r="7" fill="#23283a"/>`,
    filtr: o => `<rect x="-22" y="-32" width="44" height="64" rx="10" fill="${o ? '#6b6457' : '#ff8126'}"/><path d="M-13-20h26M-13-8h26M-13 4h26M-13 16h26" stroke="#ffffff66" stroke-width="4"/>`,
    remen: o => `<path d="M-34 0a18 18 0 0 1 18-20h32a20 20 0 0 1 0 40h-32a18 18 0 0 1-18-20z" fill="none" stroke="${o ? '#7a6a58' : '#23283a'}" stroke-width="10" ${o ? 'stroke-dasharray="22 4"' : ''}/>${o ? '' : '<path d="M-34 0a18 18 0 0 1 18-20h32a20 20 0 0 1 0 40h-32a18 18 0 0 1-18-20z" fill="none" stroke="#5f6b8a" stroke-width="2" stroke-dasharray="3 4"/>'}`,
    cidlo: o => `<rect x="-14" y="-32" width="28" height="30" rx="6" fill="${o ? '#6b6457' : '#2f7fd0'}"/><rect x="-18" y="-4" width="36" height="10" rx="3" fill="#aab4c8"/><rect x="-8" y="6" width="16" height="26" rx="4" fill="${o ? '#8a7560' : '#dfe6f0'}"/>`,
    tryska: o => `<rect x="-16" y="-34" width="32" height="26" rx="6" fill="${o ? '#6b6457' : '#2f9e5a'}"/><rect x="-11" y="-8" width="22" height="24" rx="4" fill="#aab4c8"/><path d="M-6 16H6L2 36h-4z" fill="${o ? '#3a332b' : '#5b6580'}"/>`,
    baterie: o => `<rect x="-42" y="-24" width="84" height="54" rx="8" fill="${o ? '#6b7080' : '#2f9e6b'}"/><rect x="-42" y="-24" width="84" height="14" rx="7" fill="${o ? '#4a4f5f' : '#1d6b47'}"/><path d="M-28 12h20M10 12h20M20 2v20" stroke="#fff" stroke-width="5"/><rect x="-34" y="-34" width="16" height="12" rx="3" fill="#cfd6e4"/><rect x="18" y="-34" width="16" height="12" rx="3" fill="#cfd6e4"/>`,
    starter: o => `<rect x="-36" y="-14" width="52" height="34" rx="10" fill="${o ? '#7a7264' : '#c7d2e3'}"/><rect x="-26" y="-30" width="36" height="18" rx="8" fill="${o ? '#6b6457' : '#2f7fd0'}"/><rect x="16" y="-6" width="10" height="18" fill="#5b6580"/><rect x="26" y="-9" width="12" height="24" rx="3" fill="#ffc21a"/>`,
    alternator: o => `<circle r="34" fill="${o ? '#8d8577' : '#c7d2e3'}"/>${[0, 1, 2, 3, 4, 5].map(i => `<path transform="rotate(${i * 60})" d="M-4-28h8l3 12h-14z" fill="#5b6580"/>`).join('')}<circle r="13" fill="${o ? '#6b6457' : '#c98a4a'}"/><circle r="5" fill="#23283a"/>`,
    zarovka: o => `<circle cy="-9" r="22" fill="${o ? '#5b5a63' : '#fff1ad'}" stroke="#8f98ac" stroke-width="2"/><path d="M-8-6l5-9 6 9 5-9" fill="none" stroke="${o ? '#23283a' : '#ff9b2e'}" stroke-width="3"/><rect x="-11" y="12" width="22" height="20" rx="4" fill="#aab4c8"/><path d="M-11 19h22M-11 26h22" stroke="#5b6580" stroke-width="2"/>`,
    sterac: o => `<path d="M-44 14L40-16" stroke="${o ? '#7a6a58' : '#23283a'}" stroke-width="9" stroke-linecap="round" ${o ? 'stroke-dasharray="18 6"' : ''}/><path d="M-4 0L14 32" stroke="#5b6580" stroke-width="7" stroke-linecap="round"/><circle cx="14" cy="32" r="7" fill="#aab4c8"/>`,
    chladic: o => `<rect x="-42" y="-32" width="84" height="62" rx="7" fill="${o ? '#7a7264' : '#c7d2e3'}"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${-30 + i * 12}-24v46" stroke="${o ? '#574f43' : '#7f8fb0'}" stroke-width="5"/>`).join('')}<rect x="-10" y="-40" width="20" height="10" rx="3" fill="#1f1547"/>${o ? '<path d="M20 30q-6 12 0 14t0-14" fill="#3fbf8a"/>' : ''}`,
    cerpadlo: o => `<circle r="31" fill="${o ? '#8d8577' : '#2f7fd0'}"/>${[0, 1, 2, 3, 4].map(i => `<path transform="rotate(${i * 72})" d="M0 0q16-8 12-24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`).join('')}<circle r="8" fill="#23283a"/><rect x="26" y="-8" width="18" height="16" rx="4" fill="#5b6580"/>`,
    tesneni: o => `<circle r="28" fill="none" stroke="${o ? '#6b6457' : '#2f9e5a'}" stroke-width="13" ${o ? 'stroke-dasharray="40 6"' : ''}/>`,
    ventil: o => `<rect x="-36" y="-8" width="72" height="18" rx="6" fill="${o ? '#8a7560' : '#c98a4a'}"/><rect x="-12" y="-16" width="24" height="34" rx="6" fill="${o ? '#6b6457' : '#e0a62c'}"/><path d="M-16-26h32" stroke="${o ? '#4a4f5f' : '#cf3527'}" stroke-width="9" stroke-linecap="round"/><path d="M0-24v12" stroke="#5b6580" stroke-width="6"/>`,
    motorek: o => `<rect x="-38" y="-14" width="46" height="30" rx="12" fill="${o ? '#6b6457' : '#23283a'}"/><circle cx="22" cy="1" r="20" fill="${o ? '#8d8577' : '#dfe6f0'}"/><circle cx="22" cy="1" r="12" fill="none" stroke="#5b6580" stroke-width="5" stroke-dasharray="5 4"/>`,
    spojka: o => `<circle r="37" fill="${o ? '#7a6250' : '#c7d2e3'}"/><circle r="29" fill="${o ? '#5f4a3a' : '#8a6a4a'}"/><circle r="18" fill="#aab4c8"/>${[0, 1, 2, 3].map(i => `<rect transform="rotate(${i * 90})" x="-4" y="-17" width="8" height="10" rx="3" fill="#ffc21a"/>`).join('')}<circle r="6" fill="#23283a"/>`,
    tlumic: o => `<g transform="rotate(-32)"><rect x="-9" y="-42" width="18" height="34" rx="5" fill="${o ? '#8d8577' : '#dfe6f0'}"/><rect x="-14" y="-10" width="28" height="46" rx="7" fill="${o ? '#6b6457' : '#ffc21a'}"/>${[0, 1, 2, 3].map(i => `<path d="M-19 ${-32 + i * 11}h38" stroke="${o ? '#574f43' : '#cf3527'}" stroke-width="5" stroke-linecap="round"/>`).join('')}<circle cy="42" r="7" fill="#5b6580"/></g>`,
    vyfuk: o => `<path d="M-48 4h20M26 4h24" stroke="${o ? '#7a6250' : '#aab4c8'}" stroke-width="11" stroke-linecap="round"/><rect x="-30" y="-15" width="58" height="38" rx="17" fill="${o ? '#8a6a50' : '#dfe6f0'}"/><path d="M-16-6h30" stroke="#ffffff80" stroke-width="5" stroke-linecap="round"/>${o ? '<circle cx="6" cy="11" r="6" fill="#3a2a1e"/>' : ''}`,
    cep: o => `<circle cy="-14" r="19" fill="${o ? '#7a6250' : '#c7d2e3'}"/><circle cy="-14" r="10" fill="${o ? '#3a332b' : '#cf3527'}"/><rect x="-6" y="2" width="12" height="32" rx="4" fill="#5b6580"/>`,
    hadice: o => `<path d="M-42-12q22 34 42 6t42 14" fill="none" stroke="${o ? '#6b6457' : '#cf3527'}" stroke-width="13" stroke-linecap="round"/><rect x="-50" y="-20" width="14" height="18" rx="4" fill="#ffc21a"/><rect x="36" y="0" width="14" height="18" rx="4" fill="#ffc21a"/>`,
    tocnice: () => '<path d="M-44 0a44 32 0 1 1 88 0q0 26-20 32L6 8h-12l-18 24Q-44 26-44 0z" fill="#5b6580"/><path d="M-34-2a34 23 0 0 1 68 0" fill="none" stroke="#8f98ac" stroke-width="5"/>',
    zamek: o => `<rect x="-26" y="-30" width="52" height="60" rx="9" fill="${o ? '#7a7264' : '#2f7fd0'}"/><path d="M-6-12h26v22H-6z" fill="#23283a"/><path d="M2-1h22" stroke="${o ? '#8a7560' : '#ffc21a'}" stroke-width="8" stroke-linecap="round"/>`,
    plech: o => `<rect x="-46" y="-20" width="92" height="40" rx="8" fill="${o ? '#8a6a50' : '#c7d2e3'}"/>${o ? '<ellipse cx="-10" cy="4" rx="13" ry="8" fill="#3a2a1e"/>' : '<path d="M-36-10h72" stroke="#fff" stroke-width="4"/>'}`,
    termostat: o => `<circle r="30" fill="${o ? '#8d8577' : '#c98a4a'}"/><circle r="19" fill="${o ? '#6b6457' : '#ffc21a'}"/><rect x="-5" y="-40" width="10" height="80" rx="4" fill="#5b6580"/><circle r="8" fill="#23283a"/>`,
    klakson: o => `<circle r="32" fill="${o ? '#6b6457' : '#cf3527'}"/><circle r="22" fill="none" stroke="#ffffff66" stroke-width="4"/><circle r="12" fill="none" stroke="#ffffff66" stroke-width="4"/><circle r="5" fill="#23283a"/>${o ? '' : '<path d="M36-14q10 14 0 28M44-20q14 20 0 40" fill="none" stroke="#ffc21a" stroke-width="4" stroke-linecap="round"/>'}`,
    kote: () => '<path d="M-30-14l4-26 18 12h16l18-12 4 26q6 40-30 40T-30-14z" fill="#e8913a"/><path d="M-22-28l3-6 6 5zM22-28l-3-6-6 5z" fill="#ffc9b3"/><circle cx="-11" cy="-8" r="5" fill="#23283a"/><circle cx="11" cy="-8" r="5" fill="#23283a"/><path d="M-4 2h8l-4 5zM0 7q-6 8-11 2M0 7q6 8 11 2M-18 2h-16M-18 7l-14 4M18 2h16M18 7l14 4" fill="none" stroke="#23283a" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>',
    radio: o => `<rect x="-48" y="-24" width="96" height="48" rx="9" fill="${o ? '#6b6457' : '#23283a'}"/><rect x="-24" y="-14" width="48" height="20" rx="4" fill="${o ? '#cfc7b8' : '#8ff0c8'}"/><circle cx="-36" cy="0" r="7" fill="#aab4c8"/><circle cx="36" cy="0" r="7" fill="#aab4c8"/><path d="M-20 14h10M-5 14H5M10 14h10" stroke="#aab4c8" stroke-width="5" stroke-linecap="round"/>`,
    kardan: o => `<rect x="-40" y="-9" width="80" height="18" rx="7" fill="${o ? '#8a6a50' : '#dfe6f0'}"/><path d="M-40-20v40M40-20v40" stroke="#5b6580" stroke-width="13" stroke-linecap="round"/><path d="M-30-3h60" stroke="#fff" stroke-width="3" opacity=".6"/>`,
    pojistka: o => `<path d="M-14 6h8v28h-8zM6 6h8v28H6z" fill="#aab4c8"/><rect x="-24" y="-30" width="48" height="40" rx="8" fill="${o ? '#7a6a58' : '#ff8126'}"/><path d="${o ? 'M-12-2v-12h8M12-2v-12H4' : 'M-12-2v-12h24v12'}" fill="none" stroke="#fff" stroke-width="4"/>`,
    svicka: o => `<rect x="-6" y="-42" width="12" height="16" rx="3" fill="#5b6580"/><rect x="-15" y="-28" width="30" height="16" rx="3" fill="#aab4c8"/><rect x="-9" y="-12" width="18" height="24" rx="3" fill="${o ? '#8a7560' : '#dfe6f0'}"/><path d="M-9-4H9M-9 4H9" stroke="#5b6580" stroke-width="2"/><path d="M-5 12H5L2 40h-4z" fill="${o ? '#3a332b' : '#ff8126'}"/>`,
    zrcatko: o => `<path d="M20 0h26v12H20z" fill="#23283a"/><rect x="-38" y="-32" width="62" height="64" rx="16" fill="${o ? '#6b6457' : '#2f7fd0'}"/><rect x="-30" y="-24" width="46" height="48" rx="10" fill="#cfe6f7"/>${o ? '<path d="M-26-10L-8 2l-6 18M-8 2l20-12" stroke="#5b6580" stroke-width="3" fill="none"/>' : '<path d="M-20 8L0-14M-8 14l14-15" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'}`,
    celni: o => `<path d="M-46 28L-36-26q36-10 72 0l10 54q-46 10-92 0z" fill="#bfe2f7" stroke="${o ? '#6b6457' : '#23283a'}" stroke-width="6"/>${o ? '<path d="M4 0l-16-14M4 0l18-12M4 0l-8 20M4 0l20 12M4 0l-24 4" stroke="#fff" stroke-width="4"/>' : '<path d="M-22 14L-4-14M-8 16l12-18" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'}`,
    sedacka: o => `<rect x="-22" y="-44" width="34" height="16" rx="8" fill="${o ? '#6b6457' : '#2f7fd0'}"/><rect x="-26" y="-26" width="42" height="46" rx="12" fill="${o ? '#7a7264' : '#2f7fd0'}"/><rect x="-30" y="14" width="62" height="20" rx="10" fill="${o ? '#6b6457' : '#1f5fa8'}"/><rect x="-22" y="34" width="46" height="7" fill="#aab4c8"/>${o ? '<path d="M-14-8l12 8-10 10" stroke="#3a332b" stroke-width="4" fill="none"/>' : ''}`,
    budik: o => `<circle r="36" fill="${o ? '#6b6457' : '#1f1547'}"/><circle r="30" fill="${o ? '#cfc7b8' : '#fff'}"/>${[-120, -80, -40, 0, 40, 80, 120].map(i => `<path transform="rotate(${i})" d="M0-27v7" stroke="#23283a" stroke-width="3"/>`).join('')}<path transform="rotate(${o ? -130 : 35})" d="M0 4v-24" stroke="#cf3527" stroke-width="5" stroke-linecap="round"/><circle r="5" fill="#23283a"/>`,
    kolecko: o => `<path d="M-6-36H6L10 0h-20z" fill="#5b6580"/><circle cy="10" r="25" fill="${o ? '#7a6250' : '#ffc21a'}"/><circle cy="10" r="15" fill="${o ? '#5f4a3a' : '#fff'}"/><circle cy="10" r="6" fill="#23283a"/>`,
    tyc: o => `<path d="M-44 20V-8q0-10 10-10h68q10 0 10 10v28" fill="none" stroke="${o ? '#8a6a50' : '#dfe6f0'}" stroke-width="9" stroke-linecap="round"/><circle cx="-44" cy="24" r="8" fill="#23283a"/><circle cx="44" cy="24" r="8" fill="#23283a"/>`,
    tazne: o => `<rect x="-46" y="-30" width="92" height="18" rx="5" fill="${o ? '#7a6250' : '#aab4c8'}"/><path d="M0-14v18q0 14 16 14" fill="none" stroke="${o ? '#7a6250' : '#aab4c8'}" stroke-width="13" stroke-linecap="round"/><circle cx="20" cy="8" r="13" fill="${o ? '#a58f7c' : '#ffc21a'}"/>`,
    turbo: o => `<path d="M0-34h40v22H20" fill="${o ? '#8d8577' : '#c7d2e3'}"/><circle r="33" fill="${o ? '#8d8577' : '#c7d2e3'}"/><circle r="22" fill="#23283a"/>${[0, 1, 2, 3, 4, 5].map(i => `<path transform="rotate(${i * 60})" d="M0 0q10-6 6-18" fill="none" stroke="${o ? '#a58f7c' : '#ffc21a'}" stroke-width="5" stroke-linecap="round"/>`).join('')}<circle r="5" fill="#fff"/>`,
    plachta: o => `<path d="M-46-30h92v56q-11 8-23 0t-23 0-23 0-23 0z" fill="${o ? '#8d8577' : '#2f7fd0'}"/><path d="M-46-20h92" stroke="#ffffff88" stroke-width="4"/>${o ? '<path d="M-6-4l20 6-8 14-16-6z" fill="#3a332b"/>' : ''}`,
    // Kryty, které se jen odloží a vrátí
    kryt: () => '<rect x="-50" y="-38" width="100" height="76" rx="14" fill="#39456b"/><path d="M-34-18h68M-34-4h68M-34 10h68" stroke="#5f6b95" stroke-width="6" stroke-linecap="round"/>',
    sklo: () => '<path d="M-48-30h84q14 0 14 14v34q0 14-14 14h-84z" fill="#dff1ff" stroke="#5b6580" stroke-width="5"/><path d="M-30-14h44M-30 2h26" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    prevodovka: () => '<path d="M-46-30h44l12 10h36v40H10L-2 30h-44z" fill="#8f98ac"/><path d="M-36-16v32M-22-20v40M-8-18v36" stroke="#5b6580" stroke-width="5"/>'
};
// Pozadí: kde na autě se pracuje
const HAND_SCENES = {
    kolo: '<path d="M0 0h262q-6 36-30 36h-8a80 80 0 0 0-148 0H0z" fill="#2466c9"/><path d="M76 36a80 80 0 0 1 148 0" fill="none" stroke="#173f86" stroke-width="7"/><rect x="20" y="78" width="130" height="13" rx="6" fill="#5b6580"/><circle cx="150" cy="84" r="24" fill="#7f8aa3"/>',
    motor: '<rect x="70" y="24" width="162" height="116" rx="14" fill="#7f8aa3"/><rect x="82" y="12" width="138" height="24" rx="8" fill="#5b6580"/><path d="M84 52h22M84 68h22M84 84h22M196 52h22M196 68h22M196 84h22" stroke="#98a3ba" stroke-width="8" stroke-linecap="round"/><rect x="106" y="42" width="88" height="86" rx="12" fill="#66718c"/>',
    baterie: '<path d="M60 16h182v26H60z" fill="#2466c9"/><rect x="76" y="42" width="150" height="100" rx="12" fill="#66718c"/><path d="M84 124h134" stroke="#4a5470" stroke-width="12" stroke-linecap="round"/><path d="M84 60q-22 10-20 48M218 60q22 10 20 48" fill="none" stroke="#cf3527" stroke-width="6"/>',
    svetla: '<path d="M52 10h206v116q0 18-18 18H70q-18 0-18-18z" fill="#f2f4f9"/><path d="M66 18h178v18H66z" fill="#8cc3f2"/><rect x="92" y="42" width="116" height="84" rx="20" fill="#4a5470"/><rect x="100" y="50" width="100" height="68" rx="15" fill="#66718c"/>',
    chladic: '<path d="M54 12h204v126q0 10-10 10H64q-10 0-10-10z" fill="#2466c9"/><rect x="82" y="30" width="138" height="108" rx="12" fill="#2b3145"/><path d="M92 44h118M92 124h118" stroke="#5b6580" stroke-width="6"/>',
    kabina: '<rect x="50" y="8" width="212" height="46" rx="14" fill="#a9d6f7"/><path d="M42 52h228v84q0 12-12 12H54q-12 0-12-12z" fill="#39456b"/><circle cx="222" cy="104" r="27" fill="none" stroke="#1f1547" stroke-width="8"/><path d="M222 104l-18 16M222 104l18 16M222 104V80" stroke="#1f1547" stroke-width="6"/><rect x="98" y="42" width="102" height="86" rx="12" fill="#232c4a"/>',
    podvozek: '<rect width="320" height="26" fill="#3a4668"/><path d="M30 26v112M288 26v112" stroke="#66718c" stroke-width="13"/><path d="M36 50h246M36 120h246" stroke="#7f8aa3" stroke-width="11"/><circle cx="150" cy="84" r="50" fill="#4a5470"/>',
    karoserie: '<path d="M44 14h216q14 0 14 14v104q0 14-14 14H44z" fill="#dfe6f0"/><path d="M58 22h70v24H58zM140 22h118v24H140z" fill="#8cc3f2"/><path d="M134 20v122" stroke="#b9c4d6" stroke-width="4"/><path d="M44 134h230" stroke="#b9c4d6" stroke-width="5"/>'
};
// Co se drží: barva v ukazateli a nástroj
const HAND_FILL = {
    olej: ['#e0a62c', '<rect x="-20" y="-24" width="40" height="52" rx="7" fill="#e0a62c"/><path d="M-6-24l-8-12M-14-36l-18 12" stroke="#1f1547" stroke-width="7" stroke-linecap="round"/><rect x="-12" y="-6" width="24" height="20" rx="4" fill="#fff6dc"/>'],
    voda: ['#3aa0e8', '<path d="M-20-18h34v44h-34z" fill="#3aa0e8"/><path d="M14-10l20-14M-14-18v-12h22v12" stroke="#1f5fd0" stroke-width="7" fill="none" stroke-linecap="round"/>'],
    vzduch: ['#7fc6f2', '<circle r="22" fill="#fff" stroke="#5b6580" stroke-width="6"/><path d="M0 0l10-12" stroke="#cf3527" stroke-width="5" stroke-linecap="round"/><path d="M0 22v14" stroke="#23283a" stroke-width="7"/>'],
    barva: ['#ff8126', '<rect x="-14" y="-14" width="28" height="44" rx="7" fill="#ff8126"/><rect x="-7" y="-26" width="14" height="13" rx="3" fill="#5b6580"/><path d="M-14-22l-16-8M-14-20h-18M-14-18l-16 8" stroke="#ff8126" stroke-width="4" stroke-linecap="round"/>'],
    mazivo: ['#ffd257', '<rect x="-12" y="-18" width="24" height="48" rx="8" fill="#ffd257"/><path d="M0-18v-10h-20" stroke="#5b6580" stroke-width="6" fill="none"/>'],
    svar: ['#ff9b2e', '<path d="M-20 26L4 0" stroke="#5b6580" stroke-width="11" stroke-linecap="round"/><path d="M4 0l10-10" stroke="#c98a4a" stroke-width="7"/><circle cx="18" cy="-14" r="9" fill="#ffd257"/>'],
    klic: ['#22b07d', '<path d="M-16 26L10-6" stroke="#aab4c8" stroke-width="11" stroke-linecap="round"/><path d="M4-20a14 14 0 1 0 20 14l-11 1-7-7z" fill="#aab4c8"/>']
};
const HAND_MARK = {
    rez: '<path d="M-14 2q-2-12 10-12t16 6q6 14-10 14T-14 2z" fill="#9a5a2c"/><circle cx="2" cy="1" r="4" fill="#5f3416"/>', skrabanec: '<path d="M-14 7L12-7M-8 11L14-1" stroke="#5b6580" stroke-width="4" stroke-linecap="round"/>', dulek: '<ellipse rx="14" ry="10" fill="#9aa8c0"/><path d="M-9 4q9 7 18 0" stroke="#fff" stroke-width="3" fill="none"/>',
    bublina: '<circle r="11" fill="#e6f7ff" stroke="#3aa0e8" stroke-width="3"/><circle cx="-4" cy="-4" r="3" fill="#fff"/>', spina: '<path d="M-13 3q0-12 12-11t13 9q-3 10-13 9T-13 3z" fill="#6b5844"/>', mat: '<circle r="13" fill="#aab4c8" opacity=".75"/><path d="M0-6v12M-6 0h12" stroke="#fff" stroke-width="3"/>', pismeno: '<path d="M-7 9V-9h9q6 0 6 5t-6 5h-9" fill="none" stroke="#7a86a0" stroke-width="5"/>'
};

// Jak vypadá místo opravy po s hotových krocích
function getHandState(w, s) {
    const has = v => w.steps.some(x => x[1] === v), z = { part: w.part ? 'old' : '', cover: has('odkryj'), bolts: has('povol'), paint: false }; w.steps.slice(0, s).forEach(([, v, what]) => { if (v === 'ven') z.part = ''; if (v === 'dovnitr') z.part = 'new'; if (v === 'odkryj') z.cover = false; if (v === 'zakryj') z.cover = true; if (v === 'povol') z.bolts = false; if (v === 'utahni') z.bolts = true; if (what === 'barva') z.paint = true; }); return z;
}
function drawServiceWork(j, s) {
    const w = getServiceWork(j), [, verb, what] = w.steps[s], z = getHandState(w, s), [X, Y] = HAND_AT, bolts = HAND_BOLTS[w.bolts || 4], part = o => HAND_PARTS[w.part](o), cover = w.cover ? HAND_PARTS[w.cover](0) : '', go = (from, to, html, k = 1) => handAt(...from, `<circle r="50" fill="#fff" opacity="0"/>${html}`, ` data-hand="move" data-from="${from}" data-to="${to}"${k === 1 ? '' : ` data-size="${k}"`}`);
    const nut = ([x, y], cls = '', live) => handAt(X + x, Y + y, `<g class="hr-nut">${live ? '<circle r="15" fill="#ffd257" opacity=".45"/>' : ''}<circle r="7.500" fill="#ffc21a" stroke="#1f1547" stroke-width="2"/><path d="M-4 0h8" stroke="#1f1547" stroke-width="2"/></g>`, `${live ? ' data-hand="touch"' : ''} class="${cls}"`), aim = '<circle r="44" fill="#ffd25726" stroke="#1f1547" stroke-width="2.500" stroke-dasharray="7 6"/>';
    const box = '<path d="M12 128h64l-6 40H18z" fill="#c98f52"/><path d="M12 128h64l-1.500 10h-61z" fill="#a8733c"/>', showNuts = z.bolts && verb !== 'povol' && (!w.cover || w.cover !== 'kolo' || z.cover);
    let mid = '', top = '';
    if (w.part && z.part && verb !== 'ven') mid += handAt(X, Y, part(z.part === 'old')); if (w.sign && z.paint) mid += `<text x="${X}" y="${Y + 14}" text-anchor="middle" font-size="25" font-weight="700" fill="#cf3527"${j.sign && j.sign.length > 9 ? ' textLength="196" lengthAdjust="spacingAndGlyphs"' : ''}>${txt(j.sign || j.n)}</text>`; else if (w.paint && z.paint) mid += handAt(X, Y, '<rect x="-70" y="-28" width="140" height="56" rx="16" fill="#ffb07a"/>');
    if (w.cover && z.cover && verb !== 'odkryj') mid += handAt(X, Y, cover); if (w.cover && !z.cover && verb !== 'zakryj') mid += handAt(...HAND_SIDE, `<g transform="scale(.62)">${cover}</g>`);
    if (showNuts) mid += bolts.map(b => nut(b)).join('');
    if (verb === 'povol') top = bolts.map(b => nut(b, 'hr-off', 1)).join('');
    if (verb === 'utahni') top = bolts.map(b => handAt(X + b[0], Y + b[1], '<circle r="14" fill="#ffd25759" stroke="#1f1547" stroke-width="2" stroke-dasharray="4 4"/><g class="hr-nut"><circle r="7.500" fill="#ffc21a" stroke="#1f1547" stroke-width="2"/><path d="M-4 0h8" stroke="#1f1547" stroke-width="2"/></g>', ' data-hand="touch" class="hr-on"')).join('');
    if (verb === 'ven') top = go(HAND_AT, HAND_BOX, part(1)); if (verb === 'odkryj') top = go(HAND_AT, HAND_SIDE, cover);
    if (verb === 'dovnitr') top = handAt(X, Y, aim) + go(HAND_NEW, HAND_AT, part(0)); if (verb === 'zakryj') top = handAt(X, Y, aim) + go([HAND_SIDE[0] + 8, HAND_SIDE[1]], HAND_AT, `<g transform="scale(.8)">${cover}</g>`);
    if (verb === 'prejed') top = HAND_MARKS.map(([x, y]) => handAt(X + x, Y + y, `<g class="hr-mark">${HAND_MARK[what]}</g>`, ' data-hand="touch"')).join('');
    if (verb === 'tukni') top = `<path d="M${X + 16} ${Y}q36 40 84 12" fill="none" stroke="#23283a" stroke-width="5"/>${handAt(262, 92, '<circle r="46" fill="#ffd25759" stroke="#1f1547" stroke-width="2.500" stroke-dasharray="7 6"/><rect x="-28" y="-34" width="56" height="68" rx="10" fill="#23283a"/><rect x="-21" y="-26" width="42" height="28" rx="5" fill="#8ff0c8"/><path d="M-16-10l8-8 8 12 12-10" fill="none" stroke="#1d6b47" stroke-width="3"/><circle cx="-12" cy="18" r="6" fill="#ffc21a"/><circle cx="12" cy="18" r="6" fill="#cf3527"/>', ' data-hand="touch"')}`;
    if (verb === 'drz' || verb === 'toc') { const [c, tool] = verb === 'toc' ? ['#22b07d', '<g class="hr-crank"><path d="M0 0V-32" stroke="#5b6580" stroke-width="11" stroke-linecap="round"/><circle r="11" fill="#1f1547"/><circle cy="-32" r="12" fill="#ff8126"/></g>'] : HAND_FILL[what]; top = `${handAt(262, 84, `<circle r="46" fill="#ffd25759" stroke="#1f1547" stroke-width="2.500" stroke-dasharray="7 6"/>${tool}`)}<rect x="92" y="153" width="146" height="17" rx="8.500" fill="#fff" stroke="#1f1547" stroke-width="2.500"/><rect class="hr-fill" x="95" y="156" width="0" height="11" rx="5.500" fill="${c}"/>`; }
    return `<svg viewBox="0 0 320 180" aria-hidden="true" data-verb="${verb}"><rect width="320" height="180" rx="22" fill="#dce8f7"/><path d="M0 148h320v10a22 22 0 0 1-22 22H22a22 22 0 0 1-22-22z" fill="#9aa5bd"/>${HAND_SCENES[w.scene]}${box}${mid}${top}</svg>`;
}

// --- Pohyby. Stačí se trefit přibližně, puštěný díl se jen vrátí. ---
const hand = { svg: null, on: false, at: null, turn: 0, grab: null, moved: 0, fill: 0, tick: 0, done: false };
const handPoint = e => { const r = hand.svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 320, (e.clientY - r.top) / r.height * 180]; };
const handSpot = g => g.getAttribute('transform').match(/-?[\d.]+/g).slice(0, 2).map(Number);
function handSound(i) { if (getSettings().clicks && getVolume() > 0) playKit(k => k.tone('triangle', 330 + i * 60, 0, 0.09, 0.025)); }
function finishHand() { // krok je hotový, po krátké chvilce se ukáže další
    if (hand.done) return; hand.done = true; const j = getServisJob(), step = j && j.step; handSound(6); hand.svg.classList.add('hr-done');
    setTimeout(() => { if (j && j.self && j.step === step && getServisJob() === j) clickServis('step'); }, isBaseCalm() ? 0 : 280);
}
function touchHand([x, y], down) { // skvrny se přejíždějí několikrát, přístroj stačí jednou. Šrouby má na starosti boltHand.
    const all = [...hand.svg.querySelectorAll('[data-hand=touch]')], reach = hand.svg.dataset.verb === 'tukni' ? 48 : hand.svg.dataset.verb === 'prejed' ? 20 : 15;
    if (hand.svg.dataset.verb === 'prejed') { // každé přejetí přes skvrnu ji o kousek zeslabí
        for (const q of all) { const [a, b] = handSpot(q), near = Math.hypot(a - x, b - y) < reach; if (near && (down || !q.dataset.in) && !q.dataset.ok) { const n = +(q.dataset.n || 0) + 1; q.dataset.n = n; q.firstChild.style.opacity = 1 - n / HAND_RUBS * 0.8; if (n >= HAND_RUBS) { q.firstChild.style.opacity = ''; q.dataset.ok = 1; const k = all.filter(o => o.dataset.ok).length; if (k === all.length) finishHand(); else handSound(k); } } if (near) q.dataset.in = 1; else delete q.dataset.in; }
        return;
    }
    const g = all.filter(q => !q.dataset.ok).map(q => { const [a, b] = handSpot(q); return [Math.hypot(a - x, b - y), q]; }).sort((a, b) => a[0] - b[0])[0]; if (!g || g[0] > reach) return;
    g[1].dataset.ok = 1; const n = all.filter(q => q.dataset.ok).length; if (n === all.length) finishHand(); else handSound(n);
}
// Šroub pod prstem se točí, dokud ho hráč drží. Kdo pustí dřív, pokračuje tam, kde skončil.
function boltHand(ms) {
    const all = [...hand.svg.querySelectorAll('[data-hand=touch]')], g = all.filter(q => !q.dataset.ok).map(q => { const [a, b] = handSpot(q); return [Math.hypot(a - hand.at[0], b - hand.at[1]), q]; }).sort((a, b) => a[0] - b[0])[0]; if (!g || g[0] > 18) return;
    const q = g[1], p = Math.min(1, +(q.dataset.p || 0) + ms / HAND_BOLT), nut = q.querySelector('.hr-nut'), on = hand.svg.dataset.verb === 'utahni'; q.dataset.p = p; nut.style.transition = 'none'; nut.style.transform = `rotate(${on ? p * 360 : -p * 360}deg)`; if (on) nut.style.opacity = 0.3 + p * 0.7;
    if (p >= 1) { nut.removeAttribute('style'); q.dataset.ok = 1; const n = all.filter(o => o.dataset.ok).length; if (n === all.length) finishHand(); else handSound(n); }
}
function turnHand(p) { // klika: počítá se úhel kolem jejího středu, na směru nezáleží
    const x = p[0] - 262, y = p[1] - 84; if (Math.hypot(x, y) < 8) { hand.at = null; return; } const a = Math.atan2(y, x), was = hand.at; hand.at = a; if (was === null) return; const d = Math.atan2(Math.sin(a - was), Math.cos(a - was));
    hand.turn += d; hand.fill = Math.min(1, hand.fill + Math.abs(d) / (Math.PI * 2 * HAND_TURNS)); hand.svg.querySelector('.hr-crank').setAttribute('transform', `rotate(${hand.turn * 180 / Math.PI})`); hand.svg.querySelector('.hr-fill').setAttribute('width', hand.fill * 140); if (hand.fill >= 1) finishHand();
}
function putHand(to) { hand.grab.g.setAttribute('transform', `translate(${to[0]} ${to[1]})`); }
function holdHand(t) {
    if (!hand.on || hand.done || !hand.svg.isConnected) return; if (hand.svg.dataset.verb !== 'drz') { boltHand(Math.min(60, t - hand.tick)); hand.tick = t; if (!hand.done) requestAnimationFrame(holdHand); return; } hand.fill = Math.min(1, hand.fill + (t - hand.tick) / HAND_HOLD); hand.tick = t; hand.svg.querySelector('.hr-fill').setAttribute('width', hand.fill * 140);
    if (hand.fill >= 1) finishHand(); else requestAnimationFrame(holdHand);
}
document.getElementById('servis-box').addEventListener('pointerdown', e => {
    const svg = e.target.closest('.sv-pic svg'); if (!svg || e.button > 0) return; if (svg !== hand.svg) Object.assign(hand, { svg, fill: 0, turn: 0, done: false }); if (hand.done || hand.on) return;
    const p = handPoint(e), verb = svg.dataset.verb, g = svg.querySelector('[data-hand=move]'); hand.on = true; hand.id = e.pointerId; hand.moved = 0; hand.grab = null; e.preventDefault();
    if (verb === 'toc') { hand.at = null; turnHand(p); return; }
    if (verb === 'drz' || verb === 'povol' || verb === 'utahni') { hand.at = p; if (verb !== 'drz') boltHand(HAND_BOLT / 5); hand.tick = performance.now(); requestAnimationFrame(holdHand); } else if (g) { const at = handSpot(g); if (Math.hypot(at[0] - p[0], at[1] - p[1]) < 60) { hand.grab = { g, from: at, d: [at[0] - p[0], at[1] - p[1]], to: g.dataset.to.split(',').map(Number) }; g.classList.add('hr-held'); } } else touchHand(p, true);
});
window.addEventListener('pointermove', e => {
    if (!hand.on || e.pointerId !== hand.id || hand.done || !hand.svg.isConnected) return; const p = handPoint(e); if (hand.grab) { const to = [p[0] + hand.grab.d[0], p[1] + hand.grab.d[1]]; hand.moved = Math.max(hand.moved, Math.hypot(to[0] - hand.grab.from[0], to[1] - hand.grab.from[1])); putHand(to); } else if (hand.svg.dataset.verb === 'toc') turnHand(p); else if (/povol|utahni/.test(hand.svg.dataset.verb)) hand.at = p; else if (hand.svg.dataset.verb !== 'drz') touchHand(p);
});
function dropHand(e) {
    if (!hand.on || e.pointerId !== hand.id) return; hand.on = false; const q = hand.grab; hand.grab = null; if (!q || hand.done || !q.g.isConnected) return; q.g.classList.remove('hr-held'); hand.grab = q; const at = handSpot(q.g), near = Math.hypot(at[0] - q.to[0], at[1] - q.to[1]) < 58;
    // pouhé klepnutí díl přenese samo
    if (e.type === 'pointerup' && (near || hand.moved < 6)) { putHand(q.to); finishHand(); } else putHand(q.from); hand.grab = null;
}
window.addEventListener('pointerup', dropHand); window.addEventListener('pointercancel', dropHand);
