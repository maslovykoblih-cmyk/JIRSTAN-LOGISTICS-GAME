// ============================================================
// HLEDÁNÍ ZÁVADY A OPRAVA VLASTNÍMA RUKAMA
// Zákazník řekne, co auto dělá, ne co je rozbité. Hráč prohlíží čtyři místa na autě, špatné místo nic nestojí a přidá stopu.
// Opravu udělá sám na pět až osm klidných pohybů, nebo ji nechá na mechanikovi. Nic nejde pokazit a nic se neodpočítává.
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
        scene: 'motor', part: 'filtr', steps: [['Povolit zátku', 'toc'], ['Vypustit starý olej', 'drz', 'olej'], ['Vyndat starý filtr', 'ven'], ['Očistit místo pro filtr', 'prejed', 'spina'], ['Vložit nový filtr', 'dovnitr'], ['Utáhnout zátku', 'toc'], ['Nalít nový olej', 'drz', 'olej']] },
    baterie: { place: 'elektrika', say: ['Ráno mi skoro nenaskočil.', 'Světla svítí nějak slabě.', 'Na palubní desce mi svítí červené světlo.'],
        clue: ['Zákazník dodává: „Klakson je taky potichu.“', 'Motor se při startu točí pomalu, jako by neměl sílu.', 'Světlo v kabině svítí jen slabě.'],
        scene: 'baterie', part: 'baterie', bolts: 2, steps: [['Odpojit svorky', 'povol'], ['Vyndat starou baterii', 'ven'], ['Očistit svorky', 'prejed', 'spina'], ['Vložit novou baterii', 'dovnitr'], ['Připojit svorky', 'utahni'], ['Změřit napětí', 'tukni']] },
    gumy: { place: 'kola', say: ['Auto mi pořád uhýbá doprava.', 'Za jízdy něco hučí. Čím jedu rychleji, tím víc.', 'V zatáčkách mi auto trochu plave.'],
        clue: ['Zákazník dodává: „Dělá to, i když vůbec nebrzdím.“', 'Auto stojí o kousek níž na jedné straně.', 'Na jednom kole skoro není vidět vzorek.'],
        scene: 'kolo', part: 'kolo', bolts: 5, steps: [['Zvednout auto', 'toc'], ['Povolit šrouby', 'povol'], ['Sundat staré kolo', 'ven'], ['Očistit náboj', 'prejed', 'spina'], ['Nasadit nové kolo', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Dofoukat pneumatiku', 'drz', 'vzduch'], ['Vyvážit kolo', 'toc']] },
    brzdy: { place: 'brzdy', say: ['Když zastavuju, ozývá se divný zvuk.', 'Připadá mi, že zastavuju na delší dráze než dřív.', 'Něco je s kolem. Slyším to hlavně před křižovatkou.'],
        clue: ['Zákazník dodává: „Když nebrzdím, je ticho.“', 'Na předním kole je hodně černého prachu.', 'U předního kola je cítit teplo.'],
        scene: 'kolo', part: 'desticky', cover: 'kolo', bolts: 5, steps: [['Povolit šrouby', 'povol'], ['Sundat kolo', 'odkryj'], ['Vyndat staré destičky', 'ven'], ['Očistit brzdu', 'prejed', 'spina'], ['Vložit nové destičky', 'dovnitr'], ['Nasadit kolo', 'zakryj'], ['Dotáhnout šrouby', 'utahni'], ['Vyzkoušet brzdy', 'tukni']] },
    topeni: { place: 'kabina', say: ['V kabině je zima jako venku.', 'Okna se mi pořád mlží.'],
        clue: ['Z větráku fouká jen studený vzduch.', 'Motor je zahřátý, ale do kabiny teplo nejde.'],
        scene: 'kabina', part: 'ventil', cover: 'kryt', steps: [['Odklopit kryt', 'odkryj'], ['Vyndat starý ventil', 'ven'], ['Očistit trubku', 'prejed', 'spina'], ['Vložit nový ventil', 'dovnitr'], ['Vrátit kryt', 'zakryj'], ['Vyzkoušet topení', 'tukni']] },
    zarovky: { place: 'elektrika', say: ['Večer skoro nevidím na cestu.', 'Protijedoucí na mě blikají.'],
        clue: ['Jedno světlo svítí víc do nebe než na silnici.', 'Když se rozsvítí, jedna strana zůstane tmavá.'],
        scene: 'svetla', part: 'zarovka', cover: 'sklo', steps: [['Sundat sklo', 'odkryj'], ['Vyndat starou žárovku', 'ven'], ['Očistit rámeček', 'prejed', 'spina'], ['Vložit novou žárovku', 'dovnitr'], ['Vrátit sklo', 'zakryj'], ['Seřídit světlo', 'toc'], ['Zkusit rozsvítit', 'tukni']] },
    sterace: { place: 'kabina', say: ['V dešti vidím jen šmouhy.', 'Za deště to přede mnou strašně vrže.'],
        clue: ['Na skle zůstávají pruhy.', 'Zákazník dodává: „Za sucha je všechno dobré.“'],
        scene: 'svetla', part: 'sterac', steps: [['Sundat starý stěrač', 'ven'], ['Umýt sklo', 'prejed', 'spina'], ['Propláchnout trysky', 'drz', 'voda'], ['Nasadit nový stěrač', 'dovnitr'], ['Utáhnout matičku', 'toc'], ['Vyzkoušet s vodou', 'drz', 'voda']] },
    remen: { place: 'motor', say: ['Po startu to chvíli píská.', 'Ráno auto vždycky zakvílí.'],
        clue: ['Pískání je slyšet zepředu, i když auto stojí.', 'U motoru leží kousky gumy.'],
        scene: 'motor', part: 'remen', bolts: 2, steps: [['Povolit napínák', 'povol'], ['Sundat starý řemen', 'ven'], ['Očistit kladky', 'prejed', 'spina'], ['Nasadit nový řemen', 'dovnitr'], ['Napnout řemen', 'toc'], ['Utáhnout napínák', 'utahni'], ['Nastartovat na zkoušku', 'tukni']] },
    starter: { place: 'elektrika', say: ['Otočím klíčkem a jen to cvakne.', 'Někdy musím startovat třikrát.'],
        clue: ['Světla svítí naplno, ale motor se netočí.', 'Při startu je slyšet jedno krátké cvaknutí.'],
        scene: 'baterie', part: 'starter', bolts: 2, steps: [['Odpojit kabely', 'povol'], ['Vyndat starý startér', 'ven'], ['Očistit uložení', 'prejed', 'spina'], ['Vložit nový startér', 'dovnitr'], ['Připojit kabely', 'utahni'], ['Nastartovat na zkoušku', 'tukni']] },
    chladic: { place: 'chlazeni', say: ['Pod autem mi zůstává louže.', 'V koloně se mi auto hodně zahřívá.'],
        clue: ['Louže je zelená a sladce voní.', 'Vpředu za mřížkou je mokro.'],
        scene: 'chladic', part: 'chladic', steps: [['Vypustit kapalinu', 'drz', 'voda'], ['Vyndat starý chladič', 'ven'], ['Propláchnout hadice', 'drz', 'voda'], ['Vložit nový chladič', 'dovnitr'], ['Dolít kapalinu', 'drz', 'voda'], ['Vypustit vzduch', 'toc'], ['Změřit těsnost', 'tukni']] },
    cerpadlo: { place: 'chlazeni', say: ['Ručička teploty stoupá skoro až nahoru.', 'Z motoru jde pára.'],
        clue: ['Kapaliny je dost, ale neproudí.', 'Jedna hadice je horká a druhá studená.'],
        scene: 'chladic', part: 'cerpadlo', bolts: 4, steps: [['Vypustit kapalinu', 'drz', 'voda'], ['Povolit šrouby', 'povol'], ['Sundat staré čerpadlo', 'ven'], ['Očistit plochu', 'prejed', 'spina'], ['Nasadit nové čerpadlo', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Dolít kapalinu', 'drz', 'voda'], ['Změřit teplotu', 'tukni']] },
    rucni: { place: 'brzdy', say: ['Na kopci si netroufnu auto nechat.', 'Páka jde vytáhnout až ke stropu.'],
        clue: ['Za jízdy brzdí dobře, jen na místě neudrží.', 'Zadní kola jdou protočit rukou.'],
        scene: 'kolo', part: 'lanko', steps: [['Vyndat staré lanko', 'ven'], ['Očistit vedení', 'prejed', 'spina'], ['Protáhnout nové lanko', 'dovnitr'], ['Namazat lanko', 'drz', 'mazivo'], ['Napnout lanko', 'toc'], ['Vyzkoušet brzdu', 'tukni']] },
    okno: { place: 'kabina', say: ['U závory musím vždycky otevřít dveře.', 'Od včerejška mám v kabině průvan.'],
        clue: ['Tlačítko cvakne, ale sklo se nehne.', 'Ve dveřích něco volně chrastí.'],
        scene: 'kabina', part: 'motorek', cover: 'kryt', steps: [['Sundat výplň dveří', 'odkryj'], ['Vyndat starý motorek', 'ven'], ['Namazat vedení', 'drz', 'mazivo'], ['Vložit nový motorek', 'dovnitr'], ['Vyzkoušet okno', 'tukni'], ['Vrátit výplň', 'zakryj']] },
    zamek: { place: 'karoserie', say: ['Dveře se mi v zatáčce samy otevřou.', 'Zavřu až na čtvrtý pokus.'],
        clue: ['Dveře zavírají, ale nezapadnou.', 'Západka je celá ošoupaná.'],
        scene: 'karoserie', part: 'zamek', bolts: 4, steps: [['Odšroubovat zámek', 'povol'], ['Vyndat starý zámek', 'ven'], ['Očistit západku', 'prejed', 'spina'], ['Vložit nový zámek', 'dovnitr'], ['Přišroubovat zámek', 'utahni'], ['Namazat zámek', 'drz', 'mazivo'], ['Seřídit dveře', 'toc']] },
    spojka: { place: 'motor', say: ['Nejde mi tam zařadit trojka.', 'Motor vyje, ale auto se skoro nerozjede.'],
        clue: ['Když se přidá plyn, stoupnou jen otáčky.', 'Pedál jde sešlápnout moc lehce.'],
        scene: 'podvozek', part: 'spojka', cover: 'prevodovka', bolts: 4, steps: [['Povolit převodovku', 'povol'], ['Odsunout převodovku', 'odkryj'], ['Vyndat starou spojku', 'ven'], ['Očistit setrvačník', 'prejed', 'spina'], ['Vložit novou spojku', 'dovnitr'], ['Vrátit převodovku', 'zakryj'], ['Přišroubovat převodovku', 'utahni'], ['Vyzkoušet řazení', 'tukni']] },
    tlumice: { place: 'podvozek', say: ['Na každém hrbolu to bouchne.', 'Auto se houpe jako loďka.'],
        clue: ['Po stlačení se auto zhoupne ještě třikrát.', 'Zespodu je vidět mastná tyč.'],
        scene: 'podvozek', part: 'tlumic', bolts: 2, steps: [['Povolit šrouby', 'povol'], ['Vyndat starý tlumič', 'ven'], ['Očistit uložení', 'prejed', 'spina'], ['Nasadit nový tlumič', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Srovnat pružinu', 'toc']] },
    vyfuk: { place: 'podvozek', say: ['Moje auto je slyšet přes celou vesnici.', 'Něco pode mnou drnčí.'],
        clue: ['Zvuk jde zespodu, ne zepředu.', 'Trubka visí jen na jednom závěsu.'],
        scene: 'podvozek', part: 'vyfuk', bolts: 2, steps: [['Povolit objímky', 'povol'], ['Sundat starý výfuk', 'ven'], ['Očistit spoj', 'prejed', 'spina'], ['Zavěsit nový výfuk', 'dovnitr'], ['Utáhnout objímky', 'utahni'], ['Změřit hluk', 'tukni']] },
    lozisko: { place: 'kola', say: ['Za jízdy to vrčí jako letadlo.', 'V jedné zatáčce to hučí a ve druhé je ticho.'],
        clue: ['Pneumatiky jsou v pořádku, ale kolo se viklá.', 'Kolo při otáčení drhne.'],
        scene: 'kolo', part: 'lozisko', cover: 'kolo', bolts: 5, steps: [['Povolit šrouby', 'povol'], ['Sundat kolo', 'odkryj'], ['Vyndat staré ložisko', 'ven'], ['Očistit čep', 'prejed', 'spina'], ['Vložit nové ložisko', 'dovnitr'], ['Namazat ložisko', 'drz', 'mazivo'], ['Nasadit kolo', 'zakryj'], ['Dotáhnout šrouby', 'utahni']] },
    rizeni: { place: 'podvozek', say: ['Volant má velkou vůli.', 'Musím pořád dorovnávat směr.'],
        clue: ['Volant se pohne, ale kola ještě ne.', 'Zespodu je slyšet klepnutí při otočení volantu.'],
        scene: 'podvozek', part: 'cep', bolts: 2, steps: [['Povolit matice', 'povol'], ['Vyndat starý čep', 'ven'], ['Očistit uložení', 'prejed', 'spina'], ['Nasadit nový čep', 'dovnitr'], ['Dotáhnout matice', 'utahni'], ['Namazat čep', 'drz', 'mazivo'], ['Srovnat kola', 'toc']] },
    cidlo: { place: 'motor', say: ['Svítí mi oranžové světýlko a nikdo neví proč.', 'Auto někdy zničehonic zpomalí.'],
        clue: ['Motor běží, ale počítač hlásí nesmysly.', 'Po vypnutí a zapnutí je chvíli všechno dobré.'],
        scene: 'motor', part: 'cidlo', steps: [['Připojit diagnostiku', 'tukni'], ['Vyndat staré čidlo', 'ven'], ['Očistit konektor', 'prejed', 'spina'], ['Vložit nové čidlo', 'dovnitr'], ['Smazat hlášení', 'tukni']] },
    alternator: { place: 'elektrika', say: ['Baterie je nová a zase je prázdná.', 'Rádio se mi za jízdy samo vypne.'],
        clue: ['Baterie je v pořádku, jen ji nic nedobíjí.', 'Světla se rozsvítí víc, když se přidá plyn.'],
        scene: 'baterie', part: 'alternator', steps: [['Změřit napětí', 'tukni'], ['Povolit řemen', 'toc'], ['Vyndat starý alternátor', 'ven'], ['Očistit svorky', 'prejed', 'spina'], ['Vložit nový alternátor', 'dovnitr'], ['Napnout řemen', 'toc'], ['Změřit znovu', 'tukni']] },
    vstriky: { place: 'motor', say: ['Auto cuká, jako by škytalo.', 'Najednou bere o hodně víc nafty.'],
        clue: ['Jeden válec běží jinak než ostatní.', 'Z výfuku jde tmavý kouř.'],
        scene: 'motor', part: 'tryska', steps: [['Připojit diagnostiku', 'tukni'], ['Vyndat starou trysku', 'ven'], ['Očistit sedlo', 'prejed', 'spina'], ['Vložit novou trysku', 'dovnitr'], ['Nastavit dávku', 'toc'], ['Zkontrolovat motor', 'tukni']] },
    klima: { place: 'chlazeni', say: ['V létě se v kabině vaří.', 'Klimatizace fouká teplý vzduch.'],
        clue: ['Větrák běží, ale vzduch se nechladí.', 'Na trubce je malá netěsnost.'],
        scene: 'chladic', part: 'tesneni', steps: [['Změřit tlak', 'tukni'], ['Vyndat staré těsnění', 'ven'], ['Očistit trubku', 'prejed', 'spina'], ['Vložit nové těsnění', 'dovnitr'], ['Doplnit chladivo', 'drz', 'vzduch'], ['Změřit chlad', 'tukni']] },
    kotouce: { place: 'brzdy', say: ['Když brzdím, celé auto se chvěje.', 'Při brzdění mi cuká volant.'],
        clue: ['Destičky jsou dobré, ale kotouč je zvlněný.', 'Na kotouči jsou cítit hrany.'],
        scene: 'kolo', part: 'kotouc', cover: 'kolo', bolts: 5, steps: [['Povolit šrouby', 'povol'], ['Sundat kolo', 'odkryj'], ['Sundat starý kotouč', 'ven'], ['Očistit náboj', 'prejed', 'spina'], ['Nasadit nový kotouč', 'dovnitr'], ['Nasadit kolo', 'zakryj'], ['Dotáhnout šrouby', 'utahni'], ['Vyzkoušet brzdy', 'tukni']] },
    vzduch: { place: 'brzdy', say: ['Když zaparkuju, pořád to syčí.', 'Ráno čekám deset minut, než můžu vyjet.'],
        clue: ['Tlak ve vzduchové nádrži sám klesá.', 'U hadice dělá voda bublinky.'],
        scene: 'podvozek', part: 'hadice', steps: [['Najít bublinky', 'prejed', 'bublina'], ['Odpojit starou hadici', 'ven'], ['Připojit novou hadici', 'dovnitr'], ['Utáhnout spojku', 'toc'], ['Napustit vzduch', 'drz', 'vzduch'], ['Změřit tlak', 'tukni']] },
    tocnice: { place: 'podvozek', say: ['V zatáčce to za mnou zaskřípe.', 'Návěs se zapojuje čím dál hůř.'],
        clue: ['Skřípe to mezi tahačem a návěsem.', 'Velký kovový talíř je úplně suchý.'],
        scene: 'podvozek', part: 'tocnice', bolts: 2, steps: [['Očistit točnici', 'prejed', 'spina'], ['Namazat točnici', 'drz', 'mazivo'], ['Nastavit zámek', 'toc'], ['Zapojit návěs', 'utahni'], ['Vyzkoušet brzdy návěsu', 'tukni']] },
    navesgumy: { place: 'kola', say: ['Návěs mi táhne na jednu stranu.', 'Vzadu to za jízdy tluče.'],
        clue: ['Tahač jede rovně, uhýbá jen návěs.', 'Na zadní nápravě je jedno kolo ojeté víc než ostatní.'],
        scene: 'kolo', part: 'kolo', bolts: 5, steps: [['Zvednout návěs', 'toc'], ['Povolit šrouby', 'povol'], ['Sundat staré kolo', 'ven'], ['Očistit náboj', 'prejed', 'spina'], ['Nasadit nové kolo', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Dofoukat pneumatiku', 'drz', 'vzduch']] },
    naraznik: { place: 'karoserie', say: ['Při couvání se objevil sloupek, který tam včera nebyl.', 'Auto se na mě vpředu mračí.'],
        clue: ['Vpředu je důlek velký jako míč.', 'Jeden roh nárazníku visí níž.'],
        scene: 'karoserie', paint: 1, steps: [['Vyrovnat důlky', 'prejed', 'dulek'], ['Přebrousit povrch', 'prejed', 'skrabanec'], ['Nastříkat základ', 'drz', 'barva'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    skrabance: { place: 'karoserie', say: ['Ta ulička byla užší, než vypadala.', 'Na boku mám čáru od předku až dozadu.'],
        clue: ['Auto jezdí dobře, jen nevypadá dobře.', 'Pod prstem je cítit rýha.'],
        scene: 'karoserie', paint: 1, steps: [['Přebrousit rýhy', 'prejed', 'skrabanec'], ['Nastříkat základ', 'drz', 'barva'], ['Přebrousit najemno', 'prejed', 'mat'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    rez: { place: 'karoserie', say: ['Pod dveřmi se mi loupe barva.', 'Na autě je díra a minulý týden tam nebyla.'],
        clue: ['Pod barvou je hnědo.', 'Plech pod dveřmi je tenký jako papír.'],
        scene: 'karoserie', part: 'plech', paint: 1, steps: [['Vybrousit rez', 'prejed', 'rez'], ['Vyndat starý plech', 'ven'], ['Vložit nový plech', 'dovnitr'], ['Přivařit plech', 'drz', 'svar'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    napis: { place: 'karoserie', say: ['Na dveřích mám pořád jméno předchozí firmy.', 'Nikdo nepřečte, komu auto patří.'],
        clue: ['Ze starého nápisu zbyla jen tři písmena.', 'Zákazník dodává: „Jezdí výborně, tohle je jen na parádu.“'],
        scene: 'karoserie', paint: 1, sign: 1, steps: [['Sundat starý nápis', 'prejed', 'pismeno'], ['Umýt dveře', 'prejed', 'spina'], ['Srovnat šablonu', 'toc'], ['Nastříkat nový nápis', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    termostat: { place: 'chlazeni', say: ['Motor se zahřeje až těsně před cílem.', 'Ručička teploty se skoro nehne.'],
        clue: ['Motor zůstává studený i po hodině jízdy.', 'Jedna hadice je pořád ledová.'],
        scene: 'chladic', part: 'termostat', bolts: 2, steps: [['Vypustit kapalinu', 'drz', 'voda'], ['Povolit šrouby', 'povol'], ['Vyndat starý termostat', 'ven'], ['Vložit nový termostat', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Dolít kapalinu', 'drz', 'voda']] },
    klakson: { place: 'elektrika', say: ['Troubí, jen když nemá.', 'Místo troubení to zachrochtá.'],
        clue: ['Motor i brzdy jsou v pořádku, jen to divně zní.', 'Tlačítko na volantu cvakne, ale nic se neozve.'],
        scene: 'svetla', part: 'klakson', bolts: 2, steps: [['Povolit držák', 'povol'], ['Vyndat starý klakson', 'ven'], ['Očistit svorky', 'prejed', 'spina'], ['Vložit nový klakson', 'dovnitr'], ['Dotáhnout držák', 'utahni'], ['Zkusit zatroubit', 'tukni']] },
    pojistka: { place: 'elektrika', say: ['Naráz přestalo hrát rádio i svítit světlo.', 'Zapalovač, rádio, okna. Nic z toho nejede.'],
        clue: ['Baterie je nabitá, ale proud někde končí.', 'V krabičce pod kapotou je něco černého.'],
        scene: 'baterie', part: 'pojistka', steps: [['Najít spálenou pojistku', 'tukni'], ['Vyndat starou pojistku', 'ven'], ['Očistit kontakty', 'prejed', 'spina'], ['Vložit novou pojistku', 'dovnitr'], ['Vyzkoušet rádio', 'tukni']] },
    palivo: { place: 'motor', say: ['Do kopce mu dochází dech.', 'Přidám plyn a chvíli se nic neděje.'],
        clue: ['Nádrž je plná, ale k motoru teče jen trochu nafty.', 'Filtr pod kapotou je tmavý jako káva.'],
        scene: 'motor', part: 'filtr', steps: [['Zavřít přívod nafty', 'toc'], ['Vyndat starý filtr', 'ven'], ['Očistit držák', 'prejed', 'spina'], ['Vložit nový filtr', 'dovnitr'], ['Otevřít přívod nafty', 'toc'], ['Nasát naftu', 'drz', 'olej'], ['Nastartovat na zkoušku', 'tukni']] },
    svicky: { place: 'motor', say: ['V mrazu chytne až napopáté.', 'Ráno chvíli kouří a potom je klid.'],
        clue: ['Zahřátý motor startuje bez potíží.', 'Baterie je silná, ale motor se ráno nezahřeje.'],
        scene: 'motor', part: 'svicka', steps: [['Vyšroubovat svíčku', 'toc'], ['Vyndat starou svíčku', 'ven'], ['Očistit závit', 'prejed', 'spina'], ['Vložit novou svíčku', 'dovnitr'], ['Zašroubovat svíčku', 'toc'], ['Nastartovat na zkoušku', 'tukni']] },
    zrcatko: { place: 'karoserie', say: ['Zrcátko zůstalo ve vratech.', 'Dozadu vidím jen vlastní dveře.'],
        clue: ['Auto jezdí dobře, jen z něj něco visí.', 'Na dveřích drží zrcátko jen kousek pásky.'],
        scene: 'karoserie', part: 'zrcatko', bolts: 2, steps: [['Povolit šrouby', 'povol'], ['Sundat staré zrcátko', 'ven'], ['Očistit držák', 'prejed', 'spina'], ['Nasadit nové zrcátko', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Seřídit zrcátko', 'toc']] },
    sklo: { place: 'kabina', say: ['Od kamínku mi leze přes sklo pavouk.', 'Na skle mám čáru a každý den je delší.'],
        clue: ['Je to vidět nejlíp z místa řidiče.', 'Prasklina začíná malou hvězdičkou uprostřed.'],
        scene: 'svetla', part: 'celni', steps: [['Vyndat staré sklo', 'ven'], ['Očistit rám', 'prejed', 'spina'], ['Nanést lepidlo', 'drz', 'mazivo'], ['Vložit nové sklo', 'dovnitr'], ['Přitlačit sklo', 'drz', 'klic'], ['Vyleštit sklo', 'prejed', 'mat']] },
    sedacka: { place: 'kabina', say: ['Po každé cestě mě bolí záda.', 'V zatáčce jedu já jinam než sedačka.'],
        clue: ['Auto jede rovně, jen řidič sedí křivě.', 'V kabině něco vrže při každém pohybu.'],
        scene: 'kabina', part: 'sedacka', bolts: 2, steps: [['Povolit sedačku', 'povol'], ['Vyndat starou sedačku', 'ven'], ['Vyčistit podlahu', 'prejed', 'spina'], ['Vložit novou sedačku', 'dovnitr'], ['Přišroubovat sedačku', 'utahni'], ['Nastavit opěradlo', 'toc']] },
    tachometr: { place: 'kabina', say: ['Podle ručičky pořád stojím.', 'Ukazuje mi to dvě stě a předjíždí mě traktor.'],
        clue: ['Kola i motor jsou v pořádku, zlobí jen ukazatel.', 'Když se na palubní desku klepne, ručička poskočí.'],
        scene: 'kabina', part: 'budik', cover: 'kryt', steps: [['Sundat kryt', 'odkryj'], ['Vyndat starý tachometr', 'ven'], ['Očistit konektor', 'prejed', 'spina'], ['Vložit nový tachometr', 'dovnitr'], ['Vyzkoušet ručičku', 'tukni'], ['Vrátit kryt', 'zakryj']] },
    posuvne: { place: 'karoserie', say: ['Dveře do nákladu se zasekly napůl.', 'Boční dveře zavírám ramenem.'],
        clue: ['Zvenku je na kolejnici vidět písek.', 'Dveře drží jen na jednom kolečku.'],
        scene: 'karoserie', part: 'kolecko', steps: [['Vyndat staré kolečko', 'ven'], ['Očistit kolejnici', 'prejed', 'spina'], ['Namazat kolejnici', 'drz', 'mazivo'], ['Nasadit nové kolečko', 'dovnitr'], ['Seřídit dveře', 'toc']] },
    kapalina: { place: 'brzdy', say: ['Pedál je měkký jako houba.', 'Brzdím o kousek dřív, pro jistotu.'],
        clue: ['Destičky jsou dobré, ale pedál jde moc hluboko.', 'Kapalina v nádobce je tmavá.'],
        scene: 'kolo', steps: [['Očistit ventilek', 'prejed', 'spina'], ['Povolit ventilek', 'toc'], ['Vypustit starou kapalinu', 'drz', 'olej'], ['Nalít novou kapalinu', 'drz', 'voda'], ['Utáhnout ventilek', 'toc'], ['Vyzkoušet brzdy', 'tukni']] },
    stabilizator: { place: 'podvozek', say: ['V zatáčkách se auto naklání jako loď.', 'Na kruháku se náklad stěhuje na druhou stranu.'],
        clue: ['Tlumiče drží, ale něco zespodu klepe.', 'Pod autem visí jeden konec tyče.'],
        scene: 'podvozek', part: 'tyc', bolts: 2, steps: [['Povolit matice', 'povol'], ['Vyndat starou tyč', 'ven'], ['Očistit úchyty', 'prejed', 'spina'], ['Nasadit novou tyč', 'dovnitr'], ['Dotáhnout matice', 'utahni'], ['Srovnat tyč', 'toc']] },
    tazne: { place: 'podvozek', say: ['Vozík si žije vlastním životem.', 'Kdykoli zabrzdím, vozík mě pozdraví.'],
        clue: ['Potíže jsou jen s připojeným vozíkem.', 'Vzadu pod autem se viklá celý držák.'],
        scene: 'podvozek', part: 'tazne', bolts: 4, steps: [['Povolit šrouby', 'povol'], ['Sundat staré zařízení', 'ven'], ['Očistit rám', 'prejed', 'spina'], ['Nasadit nové zařízení', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Namazat kouli', 'drz', 'mazivo'], ['Zkusit světla vozíku', 'tukni']] },
    geometrie: { place: 'kola', say: ['Gumy se mi sjíždějí jen z jedné strany.', 'Pustím volant a auto si jede k sousedům.'],
        clue: ['Tlak je všude stejný, ale kola nestojí rovně.', 'Vnější okraj pneumatiky je hladký.'],
        scene: 'kolo', part: 'kolo', steps: [['Změřit úhel kol', 'tukni'], ['Srovnat levé kolo', 'toc'], ['Srovnat pravé kolo', 'toc'], ['Dofoukat pneumatiky', 'drz', 'vzduch'], ['Změřit znovu', 'tukni']] },
    turbo: { place: 'motor', say: ['Do kopce mě předjíždí cyklista.', 'Motor hvízdá, ale nejede.'],
        clue: ['Filtr je čistý, ale motoru chybí vzduch.', 'Od motoru je slyšet hvízdání, které sílí s plynem.'],
        scene: 'motor', part: 'turbo', bolts: 4, steps: [['Připojit diagnostiku', 'tukni'], ['Povolit šrouby', 'povol'], ['Vyndat staré turbo', 'ven'], ['Očistit přírubu', 'prejed', 'spina'], ['Vložit nové turbo', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Zkontrolovat tlak', 'tukni']] },
    parkovani: { place: 'elektrika', say: ['Při couvání pípá, i když za mnou nic není.', 'Při couvání mlčí a potom to bouchne.'],
        clue: ['Pípání začne hned po zařazení zpátečky.', 'Jedno čidlo v nárazníku nereaguje.'],
        scene: 'svetla', part: 'cidlo', steps: [['Připojit diagnostiku', 'tukni'], ['Vyndat staré čidlo', 'ven'], ['Očistit zdířku', 'prejed', 'spina'], ['Vložit nové čidlo', 'dovnitr'], ['Zkusit pípání', 'tukni']] },
    plachta: { place: 'karoserie', say: ['Náklad mi cestou zmokl.', 'Za jízdy to za mnou plácá jako vlajka.'],
        clue: ['Potíž je na boku návěsu.', 'Přezky drží, ale látka má díru.'],
        scene: 'karoserie', part: 'plachta', bolts: 4, steps: [['Sundat starou plachtu', 'ven'], ['Umýt rám', 'prejed', 'spina'], ['Nasadit novou plachtu', 'dovnitr'], ['Napnout plachtu', 'toc'], ['Zapnout přezky', 'utahni']] },
    svetlanavesu: { place: 'elektrika', say: ['Zezadu prý nejsem vůbec vidět.', 'Tahač svítí, návěs ne.'],
        clue: ['Kabel k návěsu je v pořádku.', 'Zadní světlo je uvnitř zamlžené.'],
        scene: 'svetla', part: 'zarovka', cover: 'sklo', steps: [['Sundat sklo', 'odkryj'], ['Vyndat starou žárovku', 'ven'], ['Očistit svorky', 'prejed', 'spina'], ['Vložit novou žárovku', 'dovnitr'], ['Vrátit sklo', 'zakryj'], ['Zkusit rozsvítit', 'tukni']] },
    kapota: { place: 'karoserie', say: ['Kapota už nemá barvu, spíš vzpomínku.', 'Zákazníci si myslí, že máme dvě auta v jednom.'],
        clue: ['Všechno funguje, jen přední část je světlejší.', 'Lak je matný a na dotek drsný.'],
        scene: 'karoserie', paint: 1, steps: [['Přebrousit kapotu', 'prejed', 'skrabanec'], ['Nastříkat základ', 'drz', 'barva'], ['Přebrousit najemno', 'prejed', 'mat'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] },
    vzfiltr: { place: 'motor', say: ['Motor funí, jako by běžel do schodů.', 'Auto zívá víc než já.'], clue: ['Motoru se špatně dýchá.', 'V krabici vepředu něco šustí jako listí.'],
        scene: 'motor', part: 'filtr', cover: 'kryt', steps: [['Sundat víko', 'odkryj'], ['Vyndat starý filtr', 'ven'], ['Vyčistit krabici', 'prejed', 'spina'], ['Vložit nový filtr', 'dovnitr'], ['Vrátit víko', 'zakryj']] },
    kote: { place: 'motor', say: ['Motor mi mňouká. Vážně!', 'Pod kapotou se něco hýbe.'], clue: ['Mňoukání je slyšet, i když motor neběží.', 'Na blatníku jsou malé ťapky.'],
        scene: 'motor', part: 'kote', cover: 'kryt', steps: [['Sundat kryt', 'odkryj'], ['Vyndat kotě ven', 'ven'], ['Utřít ťapky', 'prejed', 'spina'], ['Vrátit kryt', 'zakryj'], ['Nastartovat na zkoušku', 'tukni']] },
    kuna: { place: 'motor', say: ['V noci tam něco dupalo a ráno auto nejelo.', 'Našel jsem pod autem kousek kabelu.'], clue: ['Na motoru jsou otisky tlapek.', 'Jeden kabel má stopy po zubech.'],
        scene: 'motor', part: 'hadice', steps: [['Vyndat prokousaný kabel', 'ven'], ['Utřít otisky tlapek', 'prejed', 'spina'], ['Vložit nový kabel', 'dovnitr'], ['Ofoukat motor', 'drz', 'vzduch'], ['Nastartovat na zkoušku', 'tukni']] },
    radio: { place: 'kabina', say: ['Rádio hraje jen jednu písničku. Pořád dokola.', 'Místo hudby slyším jen praskání.'], clue: ['Anténa je v pořádku, šum jde zevnitř.', 'Displej svítí, jen když se do něj bouchne.'],
        scene: 'kabina', part: 'radio', cover: 'kryt', steps: [['Sundat rámeček', 'odkryj'], ['Vyndat staré rádio', 'ven'], ['Očistit konektor', 'prejed', 'spina'], ['Vložit nové rádio', 'dovnitr'], ['Vrátit rámeček', 'zakryj'], ['Pustit písničku', 'tukni']] },
    kardan: { place: 'podvozek', say: ['Při rozjezdu to pode mnou bouchne.', 'Celá podlaha mi drnčí pod nohama.'], clue: ['Motor běží hladce, buší to až za ním.', 'Dlouhá tyč pod autem má vůli.'],
        scene: 'podvozek', part: 'kardan', bolts: 4, steps: [['Povolit šrouby', 'povol'], ['Sundat starý hřídel', 'ven'], ['Očistit příruby', 'prejed', 'spina'], ['Nasadit nový hřídel', 'dovnitr'], ['Dotáhnout šrouby', 'utahni'], ['Namazat klouby', 'drz', 'mazivo']] },
    kroupy: { place: 'karoserie', say: ['Byla bouřka a auto teď vypadá jako golfový míček.', 'Padaly kroupy velké jako ořechy.'], clue: ['Lak je celý, jen je plný důlků.', 'Ve světle lampy jsou vidět malé stíny.'],
        scene: 'karoserie', paint: 1, steps: [['Vyrovnat důlky', 'prejed', 'dulek'], ['Přebrousit povrch', 'prejed', 'mat'], ['Nastříkat základ', 'drz', 'barva'], ['Nastříkat barvu', 'drz', 'barva'], ['Vyleštit', 'prejed', 'mat']] }
};
const SERVICE_EASY = ['brzdy', 'gumy', 'olej', 'baterie'], SERVICE_LOOK = 4, SERVICE_TIP = 0.1; // první závada je z těchhle, kolik míst je v nabídce, spropitné = díl z ceny práce

const getServiceWork = j => SERVICE_WORK[j.fault];
const getServiceSay = j => { const say = getServiceWork(j).say; return say[Number.isInteger(j.line) ? j.line % say.length : baseHash('říká' + j.id) % say.length]; };
// Dokud se závada hledá, nikde ve hře se neukáže, co to je
const getServiceName = j => j.find ? 'Neví, co mu je' : getServiceFault(j).n;
const getServiceTip = j => Math.round(getServiceFault(j).h * SERVICE_SCALE[j.type][0] * SERVICE_RATE[j.type] * SERVICE_TIP * getServiceTrait(j).tip / 10) * 10;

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
function letMechanicFind(id) { const j = getServiceJob(id); if (j && j.st === 'wait' && j.find) { j.find = 0; j.how = pickCrew(j); saveGame(); } }
function startOwnWork(id, best) { const j = getServiceJob(id); if (!j || !getServiceWork(j) || !startServiceJob(id, best, true)) return false; j.self = 1; j.step = 0; saveGame(); return true; }
function doWorkStep(id) { // jeden krok opravy, po posledním je hotovo
    const j = getServiceJob(id); if (!j || j.st !== 'work' || !j.self) return false; j.step++;
    if (j.step >= getServiceWork(j).steps.length) return finishOwnWork(id); saveGame(); return true;
}
function finishOwnWork(id) { // hráč opravu dodělal, ať v obrázku, nebo ve 3D
    const j = getServiceJob(id); if (!j || j.st !== 'work' || !j.self) return false;
    j.st = 'done'; j.left = 0; j.tip = getServiceTip(j); learnFromJob(j, true); delete j.self; state.service.own = numOr(state.service.own, 0) + 1; saveGame(); return true;
}
function leaveOwnWork(id) { const j = getServiceJob(id); if (j && j.self) { delete j.self; saveGame(); } }
// Když se hráč na opravu dívá, čas práce stojí. Když odejde, dodělá ji mechanik.
const isWatchingWork = j => !!j.self && getActiveTab() === 'workshop' && getServisJob() === j;

// --- Panel ---
function renderServisFind(j, head) {
    const talk = getServiceTrait(j).clue ? 1 : 0, clues = getServiceWork(j).clue, n = j.seen.length + talk, say = n ? clues[Math.min(n, 3) - 1] || 'Zbývá už jen jedno místo.' : '';
    return `${head}<div class="sv-say">${!j.seen.length && getServiceHello(j) ? `<small class="sv-hi">„${getServiceHello(j)}“</small>` : ''}„${getServiceSay(j)}“<small>${say || (state.service.diag ? 'Diagnostika už dvě místa vyškrtla. Prohlédni zbytek.' : 'Co by to mohlo být? Prohlédni auto. Hledání nic nestojí.')}</small></div>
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
