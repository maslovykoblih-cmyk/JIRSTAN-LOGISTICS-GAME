// ============================================================
// HLEDÁNÍ ZÁVADY A OPRAVA VLASTNÍMA RUKAMA
// Zákazník řekne, co auto dělá, ne co je rozbité. Hráč prohlíží čtyři místa na autě, špatné místo nic nestojí a přidá stopu.
// Opravu udělá sám na tři až pět jednoduchých pohybů, nebo ji nechá na mechanikovi. Nic nejde pokazit a nic se neodpočítává.
// Pravidla a peníze jsou v opravny.js, stránka v servis.js, obrázek a pohyby v servis-ruce.js, vzhled na konci hala.css. Hlídá to tools/testy/servis.cjs.
// Na zakázce: find = 1 závada se teprve hledá, seen = už prohlédnutá místa, self = 1 opravuje hráč, step = kolik kroků má hotovo, tip = spropitné
// ============================================================

// Osm míst na autě. ok = co hráč uvidí tam, kde závada není, at = místo na autě ve 3D
const SERVICE_PLACES = {
    motor: { n: 'Motor', icon: 'nafta', ok: 'Motor je čistý a nikde nic neteče.', at: { van: [-0.6, 1.45, 2.3], solo: [-0.8, 1.9, 4.1], semi: [-0.9, 2.1, 2.9] } },
    brzdy: { n: 'Brzdy', icon: 'klic', ok: 'Destičky jsou skoro nové.', at: { van: [-1.1, 0.5, 1.75], solo: [-1.3, 0.6, 3.1], semi: [-1.3, 0.6, 1.9] } },
    kola: { n: 'Kola', icon: 'auto', ok: 'Vzorek je hluboký a tlak v pořádku.', at: { van: [-1.1, 0.5, -1.7], solo: [-1.3, 0.6, -2.9], semi: [-1.3, 0.6, -1.7] } },
    elektrika: { n: 'Elektrika', icon: 'rychlost', ok: 'Baterie je nabitá a svorky drží.', at: { van: [-1.1, 1.05, -0.1], solo: [-1.3, 0.95, 0.4], semi: [-1.3, 1.05, 0.2] } },
    chlazeni: { n: 'Chlazení', icon: 'voda', ok: 'Kapaliny je dost a hadice těsní.', at: { van: [0.5, 0.95, 2.9], solo: [0.6, 1.1, 4.6], semi: [0.7, 1.2, 3.3] } },
    kabina: { n: 'Kabina', icon: 'pohodli', ok: 'Všechna tlačítka fungují.', at: { van: [-0.9, 2.2, 0.9], solo: [-1.1, 2.9, 2.9], semi: [-1.1, 3.2, 1.7] } },
    podvozek: { n: 'Podvozek', icon: 'klic', ok: 'Zespodu všechno drží.', at: { van: [-1, 0.25, 0.3], solo: [-1.2, 0.4, -0.9], semi: [-1.2, 0.4, -0.5] } },
    karoserie: { n: 'Karoserie', icon: 'vosk', ok: 'Lak je v pořádku a dveře dovírají.', at: { van: [-1.05, 1.9, -1.5], solo: [-1.3, 2.4, -2.2], semi: [-1.3, 2.2, 0.4] } }
};
// say = co řekne zákazník, clue = stopa po každém špatném místě. Obrázek: scene = pozadí, part = díl, cover = co je před ním, bolts = kolik šroubů.
// steps = [co udělat, jakým pohybem (HAND_HINTS v servis-ruce.js), čím]
const SERVICE_WORK = {
    olej: { place: 'motor', say: ['Na palubní desce mi svítí červené světlo.', 'Motor je hlasitější než dřív.', 'Včera mi auto pod kapotou divně klapalo.'],
        clue: ['Na palubní desce svítí světlo ve tvaru konvičky.', 'Na zemi pod motorem je tmavá skvrna.', 'Na víčku motoru je černá mastnota.'],
        scene: 'motor', part: 'filtr', steps: [['Vypustit starý olej', 'drz', 'klic'], ['Vyndat starý filtr', 'ven'], ['Vložit nový filtr', 'dovnitr'], ['Nalít nový olej', 'drz', 'olej']] },
    baterie: { place: 'elektrika', say: ['Ráno mi skoro nenaskočil.', 'Světla svítí nějak slabě.', 'Na palubní desce mi svítí červené světlo.'],
        clue: ['Zákazník dodává: „Klakson je taky potichu.“', 'Motor se při startu točí pomalu, jako by neměl sílu.', 'Světlo v kabině svítí jen slabě.'],
        scene: 'baterie', part: 'baterie', bolts: 2, steps: [['Odpojit svorky', 'povol'], ['Vyndat starou baterii', 'ven'], ['Vložit novou baterii', 'dovnitr'], ['Připojit svorky', 'utahni']] },
    gumy: { place: 'kola', say: ['Auto mi pořád uhýbá doprava.', 'Za jízdy něco hučí. Čím jedu rychleji, tím víc.', 'V zatáčkách mi auto trochu plave.'],
        clue: ['Zákazník dodává: „Dělá to, i když vůbec nebrzdím.“', 'Auto stojí o kousek níž na jedné straně.', 'Na jednom kole skoro není vidět vzorek.'],
        scene: 'kolo', part: 'kolo', bolts: 5, steps: [['Povolit šrouby', 'povol'], ['Sundat staré kolo', 'ven'], ['Nasadit nové kolo', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Dofoukat pneumatiku', 'drz', 'vzduch']] },
    brzdy: { place: 'brzdy', say: ['Když zastavuju, ozývá se divný zvuk.', 'Připadá mi, že zastavuju na delší dráze než dřív.', 'Něco je s kolem. Slyším to hlavně před křižovatkou.'],
        clue: ['Zákazník dodává: „Když nebrzdím, je ticho.“', 'Na předním kole je hodně černého prachu.', 'U předního kola je cítit teplo.'],
        scene: 'kolo', part: 'desticky', cover: 'kolo', bolts: 5, steps: [['Povolit šrouby', 'povol'], ['Sundat kolo', 'odkryj'], ['Vyndat staré destičky', 'ven'], ['Vložit nové destičky', 'dovnitr'], ['Nasadit kolo', 'zakryj']] },
    topeni: { place: 'kabina', say: ['V kabině je zima jako venku.', 'Okna se mi pořád mlží.'],
        clue: ['Z větráku fouká jen studený vzduch.', 'Motor je zahřátý, ale do kabiny teplo nejde.'],
        scene: 'kabina', part: 'ventil', cover: 'kryt', steps: [['Odklopit kryt', 'odkryj'], ['Vyndat starý ventil', 'ven'], ['Vložit nový ventil', 'dovnitr'], ['Vrátit kryt', 'zakryj']] },
    zarovky: { place: 'elektrika', say: ['Večer skoro nevidím na cestu.', 'Protijedoucí na mě blikají.'],
        clue: ['Jedno světlo svítí víc do nebe než na silnici.', 'Když se rozsvítí, jedna strana zůstane tmavá.'],
        scene: 'svetla', part: 'zarovka', cover: 'sklo', steps: [['Sundat sklo', 'odkryj'], ['Vyndat starou žárovku', 'ven'], ['Vložit novou žárovku', 'dovnitr'], ['Vrátit sklo', 'zakryj'], ['Seřídit světlo', 'drz', 'klic']] },
    sterace: { place: 'kabina', say: ['V dešti vidím jen šmouhy.', 'Za deště to přede mnou strašně vrže.'],
        clue: ['Na skle zůstávají pruhy.', 'Zákazník dodává: „Za sucha je všechno dobré.“'],
        scene: 'svetla', part: 'sterac', steps: [['Sundat starý stěrač', 'ven'], ['Umýt sklo', 'prejed', 'spina'], ['Nasadit nový stěrač', 'dovnitr'], ['Vyzkoušet s vodou', 'drz', 'voda']] },
    remen: { place: 'motor', say: ['Po startu to chvíli píská.', 'Ráno auto vždycky zakvílí.'],
        clue: ['Pískání je slyšet zepředu, i když auto stojí.', 'U motoru leží kousky gumy.'],
        scene: 'motor', part: 'remen', bolts: 2, steps: [['Povolit napínák', 'povol'], ['Sundat starý řemen', 'ven'], ['Nasadit nový řemen', 'dovnitr'], ['Napnout řemen', 'utahni']] },
    starter: { place: 'elektrika', say: ['Otočím klíčkem a jen to cvakne.', 'Někdy musím startovat třikrát.'],
        clue: ['Světla svítí naplno, ale motor se netočí.', 'Při startu je slyšet jedno krátké cvaknutí.'],
        scene: 'baterie', part: 'starter', bolts: 2, steps: [['Odpojit kabely', 'povol'], ['Vyndat starý startér', 'ven'], ['Vložit nový startér', 'dovnitr'], ['Připojit kabely', 'utahni']] },
    chladic: { place: 'chlazeni', say: ['Pod autem mi zůstává louže.', 'V koloně se mi auto hodně zahřívá.'],
        clue: ['Louže je zelená a sladce voní.', 'Vpředu za mřížkou je mokro.'],
        scene: 'chladic', part: 'chladic', steps: [['Vypustit kapalinu', 'drz', 'voda'], ['Vyndat starý chladič', 'ven'], ['Vložit nový chladič', 'dovnitr'], ['Dolít kapalinu', 'drz', 'voda']] },
    cerpadlo: { place: 'chlazeni', say: ['Ručička teploty stoupá skoro až nahoru.', 'Z motoru jde pára.'],
        clue: ['Kapaliny je dost, ale neproudí.', 'Jedna hadice je horká a druhá studená.'],
        scene: 'chladic', part: 'cerpadlo', bolts: 4, steps: [['Vypustit kapalinu', 'drz', 'voda'], ['Sundat staré čerpadlo', 'ven'], ['Nasadit nové čerpadlo', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Dolít kapalinu', 'drz', 'voda']] },
    rucni: { place: 'brzdy', say: ['Na kopci si netroufnu auto nechat.', 'Páka jde vytáhnout až ke stropu.'],
        clue: ['Za jízdy brzdí dobře, jen na místě neudrží.', 'Zadní kola jdou protočit rukou.'],
        scene: 'kolo', part: 'lanko', steps: [['Vyndat staré lanko', 'ven'], ['Protáhnout nové lanko', 'dovnitr'], ['Napnout lanko', 'drz', 'klic']] },
    okno: { place: 'kabina', say: ['U závory musím vždycky otevřít dveře.', 'Od včerejška mám v kabině průvan.'],
        clue: ['Tlačítko cvakne, ale sklo se nehne.', 'Ve dveřích něco volně chrastí.'],
        scene: 'kabina', part: 'motorek', cover: 'kryt', steps: [['Sundat výplň dveří', 'odkryj'], ['Vyndat starý motorek', 'ven'], ['Vložit nový motorek', 'dovnitr'], ['Vrátit výplň', 'zakryj']] },
    zamek: { place: 'karoserie', say: ['Dveře se mi v zatáčce samy otevřou.', 'Zavřu až na čtvrtý pokus.'],
        clue: ['Dveře zavírají, ale nezapadnou.', 'Západka je celá ošoupaná.'],
        scene: 'karoserie', part: 'zamek', bolts: 4, steps: [['Odšroubovat zámek', 'povol'], ['Vyndat starý zámek', 'ven'], ['Vložit nový zámek', 'dovnitr'], ['Přišroubovat zámek', 'utahni'], ['Namazat zámek', 'drz', 'mazivo']] },
    spojka: { place: 'motor', say: ['Nejde mi tam zařadit trojka.', 'Motor vyje, ale auto se skoro nerozjede.'],
        clue: ['Když se přidá plyn, stoupnou jen otáčky.', 'Pedál jde sešlápnout moc lehce.'],
        scene: 'podvozek', part: 'spojka', cover: 'prevodovka', bolts: 4, steps: [['Povolit převodovku', 'povol'], ['Odsunout převodovku', 'odkryj'], ['Vyndat starou spojku', 'ven'], ['Vložit novou spojku', 'dovnitr'], ['Vrátit převodovku', 'zakryj']] },
    tlumice: { place: 'podvozek', say: ['Na každém hrbolu to bouchne.', 'Auto se houpe jako loďka.'],
        clue: ['Po stlačení se auto zhoupne ještě třikrát.', 'Zespodu je vidět mastná tyč.'],
        scene: 'podvozek', part: 'tlumic', bolts: 2, steps: [['Povolit šrouby', 'povol'], ['Vyndat starý tlumič', 'ven'], ['Nasadit nový tlumič', 'dovnitr'], ['Dotáhnout šrouby', 'utahni']] },
    vyfuk: { place: 'podvozek', say: ['Moje auto je slyšet přes celou vesnici.', 'Něco pode mnou drnčí.'],
        clue: ['Zvuk jde zespodu, ne zepředu.', 'Trubka visí jen na jednom závěsu.'],
        scene: 'podvozek', part: 'vyfuk', bolts: 2, steps: [['Povolit objímky', 'povol'], ['Sundat starý výfuk', 'ven'], ['Zavěsit nový výfuk', 'dovnitr'], ['Utáhnout objímky', 'utahni']] },
    lozisko: { place: 'kola', say: ['Za jízdy to vrčí jako letadlo.', 'V jedné zatáčce to hučí a ve druhé je ticho.'],
        clue: ['Pneumatiky jsou v pořádku, ale kolo se viklá.', 'Kolo při otáčení drhne.'],
        scene: 'kolo', part: 'lozisko', cover: 'kolo', steps: [['Sundat kolo', 'odkryj'], ['Vyndat staré ložisko', 'ven'], ['Vložit nové ložisko', 'dovnitr'], ['Namazat ložisko', 'drz', 'mazivo'], ['Nasadit kolo', 'zakryj']] },
    rizeni: { place: 'podvozek', say: ['Volant má velkou vůli.', 'Musím pořád dorovnávat směr.'],
        clue: ['Volant se pohne, ale kola ještě ne.', 'Zespodu je slyšet klepnutí při otočení volantu.'],
        scene: 'podvozek', part: 'cep', bolts: 2, steps: [['Povolit matice', 'povol'], ['Vyndat starý čep', 'ven'], ['Nasadit nový čep', 'dovnitr'], ['Dotáhnout matice', 'utahni'], ['Srovnat kola', 'drz', 'klic']] },
    cidlo: { place: 'motor', say: ['Svítí mi oranžové světýlko a nikdo neví proč.', 'Auto někdy zničehonic zpomalí.'],
        clue: ['Motor běží, ale počítač hlásí nesmysly.', 'Po vypnutí a zapnutí je chvíli všechno dobré.'],
        scene: 'motor', part: 'cidlo', steps: [['Připojit diagnostiku', 'tukni'], ['Vyndat staré čidlo', 'ven'], ['Vložit nové čidlo', 'dovnitr'], ['Smazat hlášení', 'tukni']] },
    alternator: { place: 'elektrika', say: ['Baterie je nová a zase je prázdná.', 'Rádio se mi za jízdy samo vypne.'],
        clue: ['Baterie je v pořádku, jen ji nic nedobíjí.', 'Světla se rozsvítí víc, když se přidá plyn.'],
        scene: 'baterie', part: 'alternator', steps: [['Změřit napětí', 'tukni'], ['Vyndat starý alternátor', 'ven'], ['Vložit nový alternátor', 'dovnitr'], ['Změřit znovu', 'tukni']] },
    vstriky: { place: 'motor', say: ['Auto cuká, jako by škytalo.', 'Najednou bere o hodně víc nafty.'],
        clue: ['Jeden válec běží jinak než ostatní.', 'Z výfuku jde tmavý kouř.'],
        scene: 'motor', part: 'tryska', steps: [['Připojit diagnostiku', 'tukni'], ['Vyndat starou trysku', 'ven'], ['Vložit novou trysku', 'dovnitr'], ['Nastavit dávku', 'drz', 'klic']] },
    klima: { place: 'chlazeni', say: ['V létě se v kabině vaří.', 'Klimatizace fouká teplý vzduch.'],
        clue: ['Větrák běží, ale vzduch se nechladí.', 'Na trubce je malá netěsnost.'],
        scene: 'chladic', part: 'tesneni', steps: [['Změřit tlak', 'tukni'], ['Vyndat staré těsnění', 'ven'], ['Vložit nové těsnění', 'dovnitr'], ['Doplnit chladivo', 'drz', 'vzduch']] },
    kotouce: { place: 'brzdy', say: ['Když brzdím, celé auto se chvěje.', 'Při brzdění mi cuká volant.'],
        clue: ['Destičky jsou dobré, ale kotouč je zvlněný.', 'Na kotouči jsou cítit hrany.'],
        scene: 'kolo', part: 'kotouc', cover: 'kolo', bolts: 5, steps: [['Povolit šrouby', 'povol'], ['Sundat kolo', 'odkryj'], ['Sundat starý kotouč', 'ven'], ['Nasadit nový kotouč', 'dovnitr'], ['Nasadit kolo', 'zakryj']] },
    vzduch: { place: 'brzdy', say: ['Když zaparkuju, pořád to syčí.', 'Ráno čekám deset minut, než můžu vyjet.'],
        clue: ['Tlak ve vzduchové nádrži sám klesá.', 'U hadice dělá voda bublinky.'],
        scene: 'podvozek', part: 'hadice', steps: [['Najít bublinky', 'prejed', 'bublina'], ['Odpojit starou hadici', 'ven'], ['Připojit novou hadici', 'dovnitr'], ['Napustit vzduch', 'drz', 'vzduch']] },
    tocnice: { place: 'podvozek', say: ['V zatáčce to za mnou zaskřípe.', 'Návěs se zapojuje čím dál hůř.'],
        clue: ['Skřípe to mezi tahačem a návěsem.', 'Velký kovový talíř je úplně suchý.'],
        scene: 'podvozek', part: 'tocnice', bolts: 2, steps: [['Očistit točnici', 'prejed', 'spina'], ['Namazat točnici', 'drz', 'mazivo'], ['Zapojit návěs', 'utahni']] },
    navesgumy: { place: 'kola', say: ['Návěs mi táhne na jednu stranu.', 'Vzadu to za jízdy tluče.'],
        clue: ['Tahač jede rovně, uhýbá jen návěs.', 'Na zadní nápravě je jedno kolo ojeté víc než ostatní.'],
        scene: 'kolo', part: 'kolo', bolts: 5, steps: [['Povolit šrouby', 'povol'], ['Sundat staré kolo', 'ven'], ['Nasadit nové kolo', 'dovnitr'], ['Dotáhnout šrouby', 'utahni']] },
    naraznik: { place: 'karoserie', say: ['Při couvání se objevil sloupek, který tam včera nebyl.', 'Auto se na mě vpředu mračí.'],
        clue: ['Vpředu je důlek velký jako míč.', 'Jeden roh nárazníku visí níž.'],
        scene: 'karoserie', paint: 1, steps: [['Vyrovnat důlky', 'prejed', 'dulek'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    skrabance: { place: 'karoserie', say: ['Ta ulička byla užší, než vypadala.', 'Na boku mám čáru od předku až dozadu.'],
        clue: ['Auto jezdí dobře, jen nevypadá dobře.', 'Pod prstem je cítit rýha.'],
        scene: 'karoserie', paint: 1, steps: [['Přebrousit rýhy', 'prejed', 'skrabanec'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    rez: { place: 'karoserie', say: ['Pod dveřmi se mi loupe barva.', 'Na autě je díra a minulý týden tam nebyla.'],
        clue: ['Pod barvou je hnědo.', 'Plech pod dveřmi je tenký jako papír.'],
        scene: 'karoserie', part: 'plech', paint: 1, steps: [['Vybrousit rez', 'prejed', 'rez'], ['Vyndat starý plech', 'ven'], ['Vložit nový plech', 'dovnitr'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    napis: { place: 'karoserie', say: ['Na dveřích mám pořád jméno předchozí firmy.', 'Nikdo nepřečte, komu auto patří.'],
        clue: ['Ze starého nápisu zbyla jen tři písmena.', 'Zákazník dodává: „Jezdí výborně, tohle je jen na parádu.“'],
        scene: 'karoserie', paint: 1, sign: 1, steps: [['Sundat starý nápis', 'prejed', 'pismeno'], ['Nastříkat nový nápis', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] }
};
const SERVICE_EASY = ['brzdy', 'gumy', 'olej', 'baterie'], SERVICE_LOOK = 4, SERVICE_TIP = 0.1; // první závada je z těchhle, kolik míst je v nabídce, spropitné = díl z ceny práce

const getServiceWork = j => SERVICE_WORK[j.fault];
const getServiceSay = j => j.find === undefined ? [].concat(getServiceFault(j).say)[baseHash('říká' + j.id) % [].concat(getServiceFault(j).say).length] : getServiceWork(j).say[baseHash('říká' + j.id) % getServiceWork(j).say.length];
// Dokud se závada hledá, nikde ve hře se neukáže, co to je
const getServiceName = j => j.find ? 'Neví, co mu je' : getServiceFault(j).n;
const getServiceTip = j => Math.round(getServiceFault(j).h * SERVICE_SCALE[j.type][0] * SERVICE_RATE[j.type] * SERVICE_TIP / 10) * 10;

// Co je v nabídce: správné místo a tři další. Diagnostika dvě špatná vyškrtne. Rozhoduje číslo zakázky, po načtení hry jsou stejná.
const getWrongParts = j => Object.keys(SERVICE_PLACES).filter(p => p !== getServiceWork(j).place).sort((a, b) => baseHash(j.id + a) - baseHash(j.id + b)).slice(0, SERVICE_LOOK - 1);
const getLookParts = j => { const wrong = getWrongParts(j); return Object.keys(SERVICE_PLACES).filter(p => p === getServiceWork(j).place || wrong.includes(p)); };
const getDiagParts = j => state.service.diag && j.find ? getWrongParts(j).slice(0, 2) : [];
const getServiceAt = j => SERVICE_PLACES[getServiceWork(j).place].at[j.type];
const isPartOk = (j, p) => j.seen.includes(p) || getDiagParts(j).includes(p);

// Doplní, co chybí nebo je poškozené (volá prepareService)
function checkServiceWork(j) {
    if (j.find !== undefined) { if (getServiceWork(j)) { j.find = j.find ? 1 : 0; j.seen = (Array.isArray(j.seen) ? j.seen : []).filter(x => getWrongParts(j).includes(x)); } else { delete j.find; delete j.seen; } }
    if (j.st === 'wait') j.find = j.find && 1; else if (j.find) j.find = 0; if (j.find === undefined) delete j.find;
    if (j.self && !(j.st === 'work' && getServiceWork(j))) delete j.self; if (j.self) j.step = Math.max(0, Math.min(getServiceWork(j).steps.length - 1, Math.floor(numOr(j.step, 0)))); if (j.tip !== undefined) j.tip = Math.max(0, numOr(j.tip, 0));
}

// --- Co udělá hráč ---
function lookAtPart(id, part) { // vrátí true, když je závada tady
    const j = getServiceJob(id); if (!j || j.st !== 'wait' || !j.find || !getLookParts(j).includes(part)) return false;
    if (part === getServiceWork(j).place) { j.find = 0; j.how = 'self'; saveGame(); return true; }
    if (!isPartOk(j, part)) { j.seen.push(part); saveGame(); } return false;
}
function letMechanicFind(id) { const j = getServiceJob(id); if (j && j.st === 'wait' && j.find) { j.find = 0; j.how = 'mech'; saveGame(); } }
function startOwnWork(id, best) { const j = getServiceJob(id); if (!j || !getServiceWork(j) || !startServiceJob(id, best)) return false; j.self = 1; j.step = 0; saveGame(); return true; }
function doWorkStep(id) { // jeden krok opravy, po posledním je hotovo
    const j = getServiceJob(id); if (!j || j.st !== 'work' || !j.self) return false; j.step++;
    if (j.step >= getServiceWork(j).steps.length) { j.st = 'done'; j.left = 0; j.tip = getServiceTip(j); delete j.self; state.service.own = numOr(state.service.own, 0) + 1; }
    saveGame(); return true;
}
function leaveOwnWork(id) { const j = getServiceJob(id); if (j && j.self) { delete j.self; saveGame(); } }
// Když se hráč na opravu dívá, čas práce stojí. Když odejde, dodělá ji mechanik.
const isWatchingWork = j => !!j.self && getActiveTab() === 'workshop' && getServisJob() === j;

// --- Panel ---
function renderServisFind(j, head) {
    const say = j.seen.length ? getServiceWork(j).clue[Math.min(j.seen.length, 3) - 1] || 'Zbývá už jen jedno místo.' : '';
    return `${head}<div class="sv-say">„${getServiceSay(j)}“<small>${say || (state.service.diag ? 'Diagnostika už dvě místa vyškrtla. Prohlédni zbytek.' : 'Co by to mohlo být? Prohlédni auto. Hledání nic nestojí.')}</small></div>
        <div class="sv-parts look" role="group" aria-label="Co prohlédnout">${getLookParts(j).map(p => { const seen = isPartOk(j, p), w = SERVICE_PLACES[p]; return `<button type="button" data-k="look-${p}" class="${seen ? 'ok' : ''}" ${seen ? 'aria-disabled="true"' : ''}>${hallIcon(seen ? 'ok' : w.icon)}<span><b>${w.n}</b><small>${seen ? w.ok : 'Prohlédnout'}</small></span></button>`; }).join('')}</div>
        <div class="sv-keys"><button type="button" class="sv-side" data-k="ask">Ať to najde mechanik</button></div>`;
}
function renderServisWork(j) {
    const w = getServiceWork(j), [n, verb] = w.steps[j.step];
    return `${hallBack('Zákazníci')}<h2 class="sv-now">${n}</h2><p class="sv-sub">${HAND_HINTS[verb]}</p><div class="sv-pic">${drawServiceWork(j, j.step)}</div>
        <ol class="sv-steps" aria-label="Krok ${j.step + 1} z ${w.steps.length}">${w.steps.map((s, i) => `<li class="${i < j.step ? 'ok' : i === j.step ? 'ted' : ''}"></li>`).join('')}</ol>
        <div class="sv-keys"><button type="button" class="sv-side" data-k="step" aria-label="${n}, udělat tlačítkem">Udělat tlačítkem</button></div>
        <button type="button" class="sv-more" data-k="leave">Nechat to dodělat mechanika</button>`;
}
