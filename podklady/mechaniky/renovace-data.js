// ============================================================
// PODKLADY: data pro krok 4 (vlastní renovace). HRA TENTO SOUBOR NENAČÍTÁ.
// Popis pravidel je v renovace.md. Kontrola: node podklady/mechaniky/kontrola-dalsi.cjs
// Všechny ceny jsou návrh, dokud je majitel neschválí.
// ============================================================

// Šest částí vraku a lak. fix a swap = závady, které hra už umí opravit rukama (servis-prace.js), takže nevzniká nová minihra.
const PARTS = {
    motor: { n: 'Motor', fix: 'remen', swap: 'cerpadlo' }, podvozek: { n: 'Podvozek', fix: 'stabilizator', swap: 'tlumice' }, kola: { n: 'Kola', fix: 'geometrie', swap: 'gumy' },
    elektrika: { n: 'Elektrika', fix: 'pojistka', swap: 'starter' }, kabina: { n: 'Kabina', fix: 'zamek', swap: 'sedacka' }, karoserie: { n: 'Karoserie', fix: 'rez', swap: 'naraznik' }
};
const PAINT = 'kapota'; // lakování je vždycky poslední
const FIX = { h: 5, d: 0.02 }, SWAP = { h: 3, d: 0.05 }, LAK = { h: 5 }; // hodiny práce a cena dílu jako podíl z ceny nového auta
const LAK_COST = { van: 15000, solo: 25000, semi: 40000 }; // dnešní cena přelakování, s vlastní lakovnou polovina
const RATE = { van: 900, solo: 1300, semi: 1800 }, MARGIN = 1.05, WISH = 0.15, WORK = 0.6, REST = 5; // sazba servisu, přirážka na díly, co přidá jedno splněné přání (z ceny práce), jaký podíl sazby servisu zájemce za práci platí, kolik dní po koupi vraku přijde další nabídka

// base = auto z ceníku hry, podle kterého se počítá cena i vlastnosti, buy = cena vraku jako podíl z nového
// ok = v pořádku, fix = opravit nebo vyměnit, swap = jde jen vyměnit. find = co je v autě schované.
const WRECKS = [
    { id: 'bublina', n: 'Bublina', type: 'van', base: 'Fiat Ducato', buy: 0.28, say: 'Dvacet let vozila limonádu. Pod sedačkou to pořád cinká.', parts: { motor: 'fix', podvozek: 'ok', kola: 'swap', elektrika: 'fix', kabina: 'ok', karoserie: 'fix' }, find: 'vicko' },
    { id: 'posta', n: 'Stará pošťačka', type: 'van', base: 'Ford Transit Custom', buy: 0.3, say: 'Každé ráno objela tři vesnice. Teď odpočívá pod kaštanem.', parts: { motor: 'ok', podvozek: 'swap', kola: 'fix', elektrika: 'ok', kabina: 'fix', karoserie: 'fix' }, find: 'pohled' },
    { id: 'taborak', n: 'Táborák', type: 'van', base: 'Renault Master', buy: 0.26, say: 'Jezdil na tábory a ve dveřích má pořád nálepky.', parts: { motor: 'swap', podvozek: 'fix', kola: 'ok', elektrika: 'fix', kabina: 'fix', karoserie: 'ok' }, find: 'pistalka' },
    { id: 'kurnik', n: 'Kurník', type: 'van', base: 'VW Crafter 35', buy: 0.24, say: 'Poslední tři roky v něm bydlely slepice. Prý byly spokojené.', parts: { motor: 'fix', podvozek: 'fix', kola: 'swap', elektrika: 'swap', kabina: 'fix', karoserie: 'ok' }, find: 'vajicko' },
    { id: 'kino', n: 'Pojízdné kino', type: 'van', base: 'MB Sprinter 319', buy: 0.28, say: 'Promítalo na návsích. Uvnitř voní popcorn.', parts: { motor: 'ok', podvozek: 'fix', kola: 'fix', elektrika: 'swap', kabina: 'ok', karoserie: 'fix' }, find: 'listek' },
    { id: 'hasic', n: 'Hasičský dědeček', type: 'solo', base: 'Iveco Eurocargo', buy: 0.27, say: 'Čtyřicet let vyjížděl k požárům. Ujel jen málo kilometrů.', parts: { motor: 'ok', podvozek: 'fix', kola: 'swap', elektrika: 'fix', kabina: 'ok', karoserie: 'fix' }, find: 'odznak' },
    { id: 'cirkus', n: 'Cirkusák', type: 'solo', base: 'DAF LF 210', buy: 0.25, say: 'Vozil stan a jednou i velblouda.', parts: { motor: 'fix', podvozek: 'swap', kola: 'ok', elektrika: 'swap', kabina: 'fix', karoserie: 'fix' }, find: 'nos' },
    { id: 'mlekar', n: 'Mlíkař', type: 'solo', base: 'MAN TGL 12.250', buy: 0.28, say: 'Vstával ve tři ráno. Teď konečně dospává.', parts: { motor: 'fix', podvozek: 'ok', kola: 'fix', elektrika: 'ok', kabina: 'swap', karoserie: 'fix' }, find: 'zvonek' },
    { id: 'bobr', n: 'Bobr', type: 'semi', base: 'Iveco S-Way', buy: 0.29, say: 'Celý život tahal dřevo z lesa. Smola je úplně všude.', parts: { motor: 'fix', podvozek: 'fix', kola: 'swap', elektrika: 'ok', kabina: 'ok', karoserie: 'fix' }, find: 'siska' },
    { id: 'severak', n: 'Seveřan', type: 'semi', base: 'Volvo FH 460', buy: 0.26, say: 'Dojel až za polární kruh a zpátky už se mu nechtělo.', parts: { motor: 'swap', podvozek: 'ok', kola: 'fix', elektrika: 'fix', kabina: 'fix', karoserie: 'swap' }, find: 'kompas' }
];
// Poklady: jen pro radost do vitríny, neprodávají se
const FINDS = {
    vicko: 'Víčko od limonády, která se už nedělá', pohled: 'Pohled, který nikdy nedorazil', pistalka: 'Táborová píšťalka', vajicko: 'Porcelánové vajíčko', listek: 'Lístek do kina, první řada',
    odznak: 'Hasičský odznak', nos: 'Červený klaunský nos', zvonek: 'Mlékařský zvonek', siska: 'Šiška s vyrytým srdcem', kompas: 'Kompas, který ukazuje domů'
};

// Zájemci jsou zákazníci servisu. Každý má dvě přání: barva auta, nová část (new), původní část (old), nebo práce vlastníma rukama (hand = kolik částí).
const BUYERS = {
    pekarna: [{ color: 'yellow' }, { new: 'elektrika' }, 'Žlutou jako rohlík. A ať v noci dobře svítí.'], kvetiny: [{ color: 'purple' }, { new: 'kabina' }, 'Fialovou, prosím. A pohodlnou sedačku.'],
    stavba: [{ new: 'podvozek' }, { old: 'motor' }, 'Podvozek ať je nový, motor nech, ten ještě poslouží.'], elektro: [{ new: 'elektrika' }, { hand: 3 }, 'Elektrika nová. A rád uslyším, jak se to dělalo ručně.'],
    pivo: [{ color: 'orange' }, { new: 'kola' }, 'Oranžovou jako náš sud. A dobré gumy.'], host_dub: [{ old: 'karoserie' }, { hand: 4 }, 'Původní plechy a poctivá ruční práce.'],
    host_kapka: [{ color: 'blue' }, { new: 'motor' }, 'Modrou. A ať to hlavně startuje.'], host_klicek: [{ old: 'kabina' }, { hand: 3 }, 'Ty staré zámky nechte, ty už nikdo neumí.'],
    host_zelenka: [{ color: 'green' }, { new: 'podvozek' }, 'Zelenou. A ať se mi neotlučou hrušky.'], host_rychlik: [{ color: 'red' }, { new: 'podvozek' }, 'Červená je rychlejší. A pevný podvozek na skříně.'],
    host_skala: [{ new: 'podvozek' }, { color: 'silver' }, 'Pevný podvozek. Šedou.'], host_vavra: [{ new: 'motor' }, { color: 'blue' }, 'Nový motor, modrý lak. Na zbytku se domluvíme.'],
    host_smrcek: [{ color: 'green' }, { old: 'kabina' }, 'Zelenou jako les. Kabinu nech, voní dřevem.'], host_vcelar: [{ color: 'yellow' }, { new: 'podvozek' }, 'Žlutou. Včely nemají rády hrboly.'],
    host_ucitelka: [{ color: 'blue' }, { new: 'kabina' }, 'Modrou jako inkoust. A klidnou kabinu na čtení.'], host_kapela: [{ color: 'purple' }, { new: 'elektrika' }, 'Fialovou! A elektriku, co utáhne zesilovač.'],
    host_zmrzlina: [{ color: 'white' }, { new: 'elektrika' }, 'Bílou jako vanilka. Mrazák potřebuje proud.'], host_farmar: [{ old: 'karoserie' }, { old: 'kabina' }, 'Co drží, to nevyměňuj.'],
    host_kuryrka: [{ color: 'red' }, { new: 'motor' }, 'Červenou a svižný motor.'], host_veterinar: [{ color: 'green' }, { new: 'kabina' }, 'Zelenou, ta zvířata uklidňuje. A měkkou kabinu.'],
    host_divadlo: [{ color: 'red' }, { old: 'kabina' }, 'Červenou jako opona! A kabinu s minulostí!'], host_rybar: [{ color: 'blue' }, { new: 'karoserie' }, 'Modrou. Ať to nerezne.'],
    host_cukrarka: [{ color: 'white' }, { new: 'podvozek' }, 'Bílou jako šlehačka. A žádné drncání, vozím dorty.'], host_programator: [{ color: 'black' }, { new: 'elektrika' }, 'Černou. Elektriku nejnovější verzi.'],
    host_sberatelka: [{ old: 'motor' }, { old: 'karoserie' }, 'Co nejvíc původních dílů. Je to dáma.'], host_zahradnik: [{ color: 'orange' }, { new: 'kola' }, 'Oranžovou jako mrkev. A kola do bláta.'],
    host_kominik: [{ color: 'black' }, { hand: 3 }, 'Černou, samozřejmě. A ruční práce nosí štěstí.']
};
module.exports = { PARTS, PAINT, FIX, SWAP, LAK, LAK_COST, RATE, MARGIN, WISH, WORK, REST, WRECKS, FINDS, BUYERS };
