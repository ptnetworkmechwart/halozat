# NetShift • Mechwart Labor

## Gyorsindítás

Nyisd meg a **NetShift.html** fájlt asztali Chrome-ban, WebGL 2 támogatással. Válassz a **Kis labor**, **Kis iskola** és **Két telephely** pályák közül. Az offline játékhoz a HTML-fájl elegendő. A mentés a böngésző profiljához és a megnyitott fájlhoz kötődhet. Frissítés előtt az **Esc → Mentés fájlba** gombbal mentsd ki a haladást, majd szükség esetén töltsd vissza a fájlt az új példányban.

A webes főmenüben kattints a kívánt pályára. Közös játékban a lobbi pályája indul el. Új pályát a főmenübe visszatérve választhatsz.

| Billentyű | Funkció |
| --- | --- |
| I | Webshop, raktárkészlet, bizonylatok |
| K | Szerszámosláda |
| WASD, egér | Mozgás és körülnézés |
| E | Kijelölt eszköz használata, kábelvég csatlakoztatása vagy eszköz lerakása |
| M | Topológia és kábelvizsgáló |
| B | Kézi szerelésnél egy szabad hálózati aljzat elhelyezése vagy áthelyezése fúrás előtt |
| F | Munkalap |
| T | Kézben tartott telefon |
| G | A célzott eszköz vagy elosztó szabad tápkábelének felvétele |
| Q | Kilépés a rackből a megfogott kábelvéggel. Az egérrel azonnal körülnézhetsz. A teremben újra megnyomva elteszi a kábelt vagy a hordozott tárgyat. |
| L | Új négyes elosztó elővétele |
| N | Új mini switch elhelyezése |
| H | A hordozható laptop elővétele vagy áthelyezése |
| V | A célzott elosztó, mini switch vagy hordozható laptop áthelyezése |
| R | Elhelyezéskor forgatás, a lerakott elosztóra nézve ki- és bekapcsolás |
| X | Kábel eltétele vagy üres, kihúzott elosztó elrakása |
| Esc | Játékmenü a teremben vagy a rackben. Más eszköz használatakor az adott ablak bezárása. |

### Tápellátás és áramkimaradás

A falon **230 V** felirat jelöli a konnektorokat. A 101-es és 102-es gépteremben két-két aljzat jut négy-négy PC-re. A négy gép egyidejű használatához tegyél le elosztót. Az F és E betűvel jelölt hálózati portokba UTP-kábel kerül.

Új pályán a PC-k, laptopok, szerverek, nyomtatók, routerek, switchek, AP-k és a vezeték nélküli router kihúzott dugóval indulnak. A hálózati kábelt áram nélkül is csatlakoztathatod. A kapcsolat csak az eszközök indítása után épül fel.

1. Nézz az eszközre és nyomj **G**-t, vagy nézz a szabad dugóra és nyomj **E**-t. A kikapcsolt, kihúzott gépnél az **E** is felveszi a vezetéket. A rackben a bal oldali **230 V** panelen válaszd ki az eszközt. A telefonhoz az eszközszekrényben válaszd a **Töltőkábel felvétele** gombot.
2. Vidd el a dugót egy szabad aljzathoz ugyanabban a helyiségben. A kijelzőn látod, meddig ér a 4 méteres vezeték. Célozd meg az aljzatot és nyomj **E**-t. A narancssárga fény indítást jelez, a zöld üzemkész állapotot. Ha közben a gépre nézel és megnyomod az **E**-t, láthatod az indítás menetét.
3. Kihúzáshoz célozz a bedugott csatlakozóra és nyomj **E**-t. A dugó a kezedben marad, így átviheted másik aljzathoz. A **Q** elengedi a dugót, a kábel visszakerül az eszközhöz.

**Négyes elosztó**

- Nyomj **L**-t, vagy válaszd ki a négyes elosztót a kábeldobozból. Nézz egy üres padlórészre, az **R** gombbal forgasd, majd az **E** gombbal tedd le.
- Áthelyezéshez nézz az elosztóra, és nyomj **V**-t. A kék előnézet szabad helyet jelez. Az **E** vagy a bal egérgomb véglegesíti a helyet, a **Q** megszakítja a műveletet. A bekötések és a kapcsoló állása megmaradnak. Ha a 7 méteres tápkábel vagy valamelyik 4 méteres készülékvezeték túl rövid, a játék pirossal jelzi, hogy oda nem teheted az elosztót.
- Nézz az elosztóra, nyomj **G**-t, és a narancssárga, 7 méteres tápkábelt vidd egy fali konnektorhoz. Az **E** bedugja. A játékban az elosztók egymásba nem csatlakoztathatók.
- A gépek vezetékeit egyesével vidd el a négy aljzathoz. A kapcsoló az **R** gombbal működik. Próbáld ki, melyik eszköz áll le, ha kihúzod az elosztót. Az összes vezeték kihúzása után az **X** elrakja az elosztót.

**Telefon.** A játékban a teljes töltés 10 másodpercig tart, az akkumulátor 30 percig működik. Kézbevételkor a töltő lecsatlakozik. A telefon a **T** gombbal nyitható meg. A **Q** visszateszi a szekrénybe.

**Áramkörök.** A földszint és az emelet külön áramkör. A kéttelephelyes pályán Burgundiának is van saját áramköre. A játék áramkörönként a Kis laborban 2300 W, a többi pályán 3600 W felett oldja le a biztosítékot. Az **M → Hálózati napló** mutatja a csatlakoztatott eszközök összesített névleges terhelését. Húzz ki annyi fogyasztót, hogy a terhelés a határ alá kerüljön. A helyi rack elosztóján kattints a **Visszakapcsolás** gombra, vagy üres kézzel nézz egy szabad fali konnektorra, és nyomj **E**-t. A bedugva maradt eszközök újraindulnak.

**Páros feladat.** Mentsétek a switch konfigurációját a `write memory` paranccsal, majd változtassátok meg a nevét mentés nélkül. Az egyik játékos egy PC-n indítson folyamatos pinget egy másik elérhető gépre. A társa húzza ki a közös switch tápkábelét, majd dugja vissza. A hálózati kábelek a helyükön maradnak. Mérjétek meg, mikor tér vissza az első válasz. Miért hosszabb a kiesés a switch 40 másodperces indításánál? Ellenőrizzétek, melyik név maradt meg.

A játékállás megőrzi az elosztók helyét, a kapcsolók állását, a csatlakozásokat, az indítási időket és a leoldott biztosítékokat. A régi mentés asztali konnektorait a játék fali konnektorokra és elosztókra cseréli. Egyedi elrendezésnél ellenőrizd a vezetékeket, mert ha elfogynak az aljzatok, a fennmaradó gépeket kézzel kell újrakötni. A kábelezés passzív elemeihez külön tápellátás nem szükséges.

### Mini switch és hordozható laptop

Mindhárom pályán négy mini switch (SW101–SW104) és egy hordozható konzollaptop (LT-05) áll rendelkezésedre. Az eszközszekrényből vagy a teremben az **N** és a **H** gombbal veheted elő őket.

1. Nézz egy szabad padlórészre. A kék előnézet jelzi, hogy elfér az állvány. Az **R** forgat, az **E** lerak, a **Q** megszakítja az elhelyezést.
2. Mindkét eszköznél vedd fel a vezetéket a **G** gombbal, majd dugd be egy fali konnektorba vagy elosztóba az **E** gombbal. A switch 40 másodperc alatt indul el. A laptop lemerülve indul, a teljes töltés 10 másodpercig tart, az üzemidő 30 perc. A laptop a töltő kihúzása után is működik.
3. Nyisd meg az **E** gombbal a mini switch előlapját. Kattints a türkiz **CON** portra, majd menj a laptophoz és az **E** után kattints a **COM** aljzatra. Nyisd meg a konzolt. A laptop csak a ténylegesen hozzá csatlakoztatott eszközt kezeli.
4. A mini switch **Fa0/1** és **Fa0/2** portját kösd két PC LAN-portjához. Az üres switchport kiválasztásakor kézbe kapod a kábel másik végét. A foglalt portra üres kézzel kattintva kihúzhatod a kábelt.
5. A **Gi0/1** uplinket vezesd az admin switch **Gi0/1** portjához. Használhatod a terem **F2** aljzatát és az adminoldali **A2** párját is. Ha a tanár kézi szerelést választott, előbb készítsd el a fali szakaszt.
6. Az alábbi példában a két PC a 20-as VLAN-ba kerül. Add ki a parancsokat az LT-05 konzolján.

```text
enable
configure terminal
vlan 20
exit
interface range fa0/1-2
switchport mode access
switchport access vlan 20
exit
interface gi0/1
switchport mode trunk
switchport trunk allowed vlan 20
end
write memory
show vlan brief
show interfaces trunk
```

Az admin switchen is hozd létre a 20-as VLAN-t, és az uplinken engedélyezd ugyanazt a VLAN-t. Ha több VLAN-t használsz, mindkét oldalon egyezzen a szükséges VLAN-ok listája. Az egyes tantermi PC-k access portjait elég a mini switchen beállítani.

**Ellenőrzés** – Adj a két tantermi gépnek `10.0.20.1` és `10.0.20.2` címet, egy admin switchhez csatlakozó harmadik gépnek pedig `10.0.20.3` címet. Mindhárom maszkja `255.255.255.0` legyen. A harmadik gép portja is a 20-as VLAN-hoz tartozzon. Várd meg a portok felkapcsolását, majd az első gépről pingeld a másik kettőt. Húzd ki az uplinket és ismételd meg a próbát. A második gép továbbra is elérhető marad, a harmadikhoz megszakad az út.

**Áthelyezés** – A `write memory` paranccsal mentsd a switch konfigurációját, mielőtt áramtalanítod. Húzd ki az eszköz összes kábelét, nézz rá és nyomj **V**-t. A laptopot a **H** gombbal is átviheted másik terembe. A töltöttség megmarad.

### Mentés és visszatérés a főmenübe

Nyomd meg az **Esc** billentyűt. A **Folytatás** gombbal vagy újabb Esc lenyomásával ugyanoda térsz vissza. A rackben megfogott kábelvég nálad marad. Közös játékban a társad közben tovább dolgozhat.

Az aktuális pálya neve az Esc menüben látszik. A **Betöltés fájlból** csak az aktuális pálya mentését fogadja el. Közös laborban a betöltés a társad játékát is frissíti.

Az **Esc → Grafika** menüben játék közben is válthatsz. A böngésző megjegyzi a választást.

- Az **Automatikus** mód a képkockasebességhez igazítja a képminőséget.
- Az **Iskolai gép** mód kisebb felbontásban rajzolja ki a termet. Az **M** gombbal megnyitott topológia éles marad.
- A **Részletes** mód erősebb grafikus kártyához készült. Az ablakon át látszik az udvar, a napfény árnyékokat vet, a padló pedig finoman tükrözi a környezetet. Ezt a módot külön kell kiválasztanod.

A szekrények közelnézetében görgővel nagyíthatsz, a jobb egérgombot lenyomva tartva elfordíthatod a nézetet. A részletes módban a router soros WAN-aljzatán két sor érintkező és két oldalsó rögzítőcsavar látszik. Az Ethernet-aljzatban nyolc érintkezőt, a konzolport körül türkiz keretet találsz. A szekrény ventilátorai akkor indulnak el, ha legalább egy beépített eszköz áramot kap.

Az **Esc → Újrakezdés → Pálya újrakezdése** az aktuális pályát állítja vissza. A játék kihúzza a kábeleket, kikapcsolja az eszközöket, eltávolítja az elosztókat, és törli a saját eszközbeállításokat és szereléseket. A kezdőhelyre kerülsz. Az automatikus mentés felülíródik, ezért ha később folytatnád a munkát, előbb válaszd a **Mentés fájlba** gombot. A többi pálya mentése, a hang és a grafika megmarad. Közös játékban az újrakezdés minden játékosra érvényes, a tanár fali hálózati beállítása megmarad.

A **Kilépés a főmenübe** gomb és az Esc menüben lévő **×** is rákérdez a mentésre. A **Mentés és kilépés** letölt egy saját `.netshift.json` fájlt. A **Kilépés mentés nélkül** kihagyja a letöltést. Az automatikus mentések és a közös labor módosításai megmaradnak. A **Mégse** gombbal visszaléphetsz. Online játékban kilépés után újra választhatsz az egyéni és a közös játék között. Az önálló HTML-fájlban a pályaválasztó nyílik meg.

A böngészőlap bezárásakor a böngésző saját figyelmeztetése jelenhet meg. Ha külön fájlt szeretnél, maradj az oldalon, majd válaszd a mentést.

### Kábel átvitele a rackből egy PC-hez

1. Menj a rackhez, nyomj **E**-t, válassz egyenes kábelt, majd kattints egy szabad switchportra, például az **SW1 Fa0/4** aljzatra.
2. Nyomd meg a **Q** billentyűt, vagy kattints a **Vissza** gombra. A teremben a kézben tartott csatlakozó mellett az induló port nevét is látod.
3. Menj a PC-hez, nyomj **E**-t, és kattints a LAN-aljzatra. Az **M** gombbal ellenőrizd a kapcsolatot a térképen.
4. Átkötéshez a rackben kattints a már foglalt portra. A másik vég a helyén marad. Mielőtt kilépsz, a **Mégse** visszaállítja az eredeti kötést. Ha már kivitted a szabad véget a terembe, a **Q** vagy az **X** elteszi a kábelt. A korábbi kötéshez ilyenkor az eredeti portra kell visszadugni.

A PC-k alkalmazásai egy sorban, szűk kijelzőn két sorban jelennek meg. A tálcáról közvetlenül átválthatsz másik alkalmazásra. A rendszer csökkentett mozgás beállításával a legtöbb kísérő animáció kikapcsolható.

A WR1 **Portok** gombjával válthatsz a WAN-aljzat és a négy LAN-aljzat között.

### Burgundia, Wi-Fi és topológia

A Két telephely pályán az adminszobából a lépcső melletti dupla ajtón át indulj Burgundia felé. Kint fordulj balra, majd az épület sarkánál kövesd az átjárót.

A WR1 alapvető hatótávolsága a játékban 10 méter. A falak és a födémek gyengítik a jelet. Az eszközszekrényből vedd ki az AP3 vagy AP4 eszközt, célozd meg a kívánt helyiségben az **AP TARTÓ** feliratú lapot, majd nyomj **E**-t. Kösd az AP LAN-portját a hálózatra. A **Config → Port 1** alatt az SSID, a védelem és a 3–12 méter között állítható hatótáv is megadható.

Az **M** megnyitja a külön nagy felbontásban kirajzolt topológiát. Kis grafikán is használhatod a **Nagyítás +** gombot, majd görgethetsz a részletekhez.

### 3D fali szerelés (béta)

Kézi szerelés esetén a terem aljzatától az adminpanelig te építed ki a teljes vezetéket. A kék vonal a kistérképen a tervezett útvonalat mutatja, a sárga pont az aktuális munkapontot. A vezeték csak a szerelés és az ellenőrzés végén használható.

1. **Válassz helyet.** Menj egy szabad, tömör falhoz és nyomj **B**-t. A görgővel válthatsz az adott szint szabad aljzatai között. A földszinten az F1–F8, az emeleten az E1–E8 aljzatok közül választhatsz. A párosított adminport száma a képernyőn látszik. Az egérrel állítsd be a helyet és a magasságot. A zöld előnézetet **E**-vel vagy bal kattintással rögzítsd. Az aljzat a fúrás megkezdéséig áthelyezhető. Ha megfelel az eredeti hely, nézz az aljzatra, és nyomj **E**-t.
2. **Fúrj és véss.** A célkereszttel kövesd a gyűrűt. Amikor zöldre vált, tartsd nyomva a bal egérgombot vagy az **E**-t. Lépésváltáskor engedd fel és nyomd le újra a gombot. A fal mentén a **WASD** gombokkal haladj. Ha a gyűrű lemaradt, térj vissza hozzá. A játék méterben mutatja a haladást.
3. **Haladj a túloldalon is.** A faláttörés jelénél tartsd a szerszámot a jelölt ponton. Ezután az ajtón át menj a következő helyiségbe, és a másik oldalról folytasd a vésést egészen az adminpanelig. A második gépteremből az elsőn keresztül vezet az út, az emeletről pedig a lépcső melletti falon.
4. **Fektesd a csövet és húzd be a kábelt.** A paneltől visszafelé tedd a védőcsövet a teljes horonyba. A terem aljzatától indulva vezesd végig a Cat 6 kábelt az adminpanelig. Visszafelé simítsd el a teljes hornyot.
5. **Kösd be mindkét véget.** Célozz a terem aljzatára, majd válassz eret a **görgővel** vagy az **1–8** billentyűkkel. A bal egérgombbal vagy az **E**-vel üsd be az eret. A súgó a T568B színsorrendet mutatja. Az **R** kioldja az utolsó eret. Az adminoldali aljzatnál is kösd be mind a nyolc eret.
6. **Mérj és szerelj.** Tartsd a tesztert a porton. Hiba esetén az **R** gombbal kezdheted újra a hibás vég bekötését. Sikeres mérés után szereld fel a fedlapot.
7. Ha például az **F2** aljzatot építetted ki, kösd a PC-t egyenes kábellel az **F2** porthoz, az adminszobában pedig az **A2** portot egy szabad switchporthoz. Az **M** térképén ellenőrizd a kapcsolatot.

A **Q** félreteszi a munkát. A folytatáshoz nézz a terem aljzatára vagy az adminpanelen a hozzá tartozó portra, majd nyomj **E**-t. A korábbi változatban már kész összeköttetések megmaradnak. A félkész régi munkáknál a hosszabb nyomvonalat újra ki kell vésni, a már bekötött ereket a játék megőrzi.

### G1 és G2 a két szint között

Kézi szereléskor a lépcsőházon át két független gerincet építhetsz. Mindkét szinten az aranyszínű kereten találod a két rögzített helyet. A **G1** balra, a **G2** jobbra van. Bármelyik szintről indulhatsz.

1. Üres kézzel célozz az egyik sárga jelölésre, majd nyomj **E**-t. Tartsd nyomva a bal egérgombot vagy az **E**-t az első dobozhely kivéséséhez.
2. Vésd végig a hornyot a jelölés mentén a másik szintig. Ott külön vésd ki az azonos számú port helyét is.
3. Visszafelé fektesd le a védőcsövet, előre húzd be a Cat 6 kábelt, majd visszafelé javítsd ki a falat.
4. A kezdőponton, majd a másik szinten kösd be a nyolc eret T568B szerint. Mérj, javítsd az esetleges hibát, és szereld fel a fedlapot.
5. Mindkét szinten csatlakoztasd a helyi switchet a kész gerinc azonos számú portjához. A keret közepére célozva az **E** megmutatja a nyomvonal hosszát és a két vég állapotát. Az **M** térképén külön ellenőrizheted a két ágat.

A **Q** félreteszi a munkát. A folytatáshoz célozz ugyanarra a portszámra bármelyik szinten. A régebbi mentésekben már kábelezett ágak működnek tovább. Egyjátékos módban a Kis laborban kézi szereléssel, a másik két pályán kész gerinccel indulsz.

### Nyomtatott lapok

Sikeres nyomtatás után az **E** gombbal nézd meg a nyomtató tálcáján lévő lapokat. Vedd fel a kívánt lapot, majd nyomj **E**-t egy PC-nél a lerakáshoz. A lapot később ugyanott felveheted. A kék **PAPÍR** feliratú kukánál az **E** kidobja a lapot. A **Q** visszateszi oda, ahonnan felvetted.

## Élő hálózati mérések

Az **M → Hálózati napló** megmutatja a csatlakoztatott portokat és a legutóbbi 80 eseményt. Szűrj az eszköz nevére. A **Nézet megállítása** rögzíti a kijelzett adatokat, miközben a labor tovább működik. Közös játékban az egyik diák figyelheti a naplót, amíg a másik módosítja a konfigurációt.

### Mennyi idő alatt áll fel egy port?

1. Használj működő, vezetékes PC-t. Jegyezd fel az átjáróját az `ipconfig /all` paranccsal és keresd meg a PC switchportját a topológián.
2. A switchen válaszd ki ezt a portot. Az alábbi példában ez a Fa0/1.

       enable
       configure terminal
       interface fa0/1
       shutdown
       no shutdown
       end
       show spanning-tree

3. Mérd meg a naplóban az egyeztetéstől a Forwarding állapotig eltelt időt. A klasszikus STP-ben az egyeztetést 15 másodperc Listening és 15 másodperc Learning követi. A kapcsolat jelzőfénye már azelőtt világíthat, hogy átmenne a ping.
4. Ugyanezen a **PC-hez vezető** porton interfészmódban add ki a `spanning-tree portfast` parancsot. Ismételd meg a leállítást és indítást. Melyik két szakasz maradt el? A kapcsolók közötti összeköttetésen hagyd meg a hurokvédelmet.

### Hogyan keresd meg egy kiesés okát?

- **Címkérés.** A PC-n add ki az `ipconfig /release` és az `ipconfig /renew` parancsot. A naplóban keresd a DISCOVER, OFFER, REQUEST és ACK üzeneteket. Próbáld meg kikapcsolt DHCP-szolgáltatással is. Három sikertelen próbálkozás után a cím nélküli PC 169.254-es címet választ, majd 15 másodperc múlva újra próbálkozik. A router DHCP-készletében a `lease 0 0 2` kétperces bérletet állít be.
- **ARP és MAC.** A PC-n írd be az `arp -d *` parancsot. Pingeld az átjárót, majd nézd meg az `arp -a` és a switchen a `show mac address-table` eredményét. Hasonlítsd össze az első és a további válaszidőket. DNS-vizsgálathoz pingelj egy beállított nevet, majd próbáld ki az `ipconfig /displaydns` és az `ipconfig /flushdns` parancsot.
- **Kiesés.** Az alábbi HSRP-gyakorlatban indíts `ping -t 10.1.1.254` mérést a PC-n, majd a társad húzza ki az aktív router kábelét. A játékban az átvétel 10 másodpercig tart. A `Ctrl+C` leállítja a mérést és kiírja az összesítést. Az `arp -a` kimenetében ellenőrizd, változott-e a virtuális átjáró MAC-címe.
- **Lassú kapcsolat.** A `copytest 10.0.2.10 20` egy 20 MB-os próbaátvitelt modellez. Használj elérhető célt. Az egyik oldalon állíts be `speed 100` és `duplex half`, a másikon `speed 100` és `duplex full` értéket. Figyeld meg a sebességet, a `show interfaces counters` és a `show logging` kimenetét. Végül mindkét oldalon állítsd vissza a `speed auto` és `duplex auto` beállítást.
- **Újraindítás.** Mentsd a router beállításait a `copy running-config startup-config` paranccsal. Módosítsd az eszköz nevét mentés nélkül, majd add ki a `reload` parancsot. Indulás után ellenőrizd, melyik név maradt meg. A játékállás mentése és az IOS indítókonfigurációjának mentése külön művelet.
- **Wi-Fi.** Állíts be két AP-t azonos SSID-vel és jelszóval. Sétálj köztük a telefonnal, figyeld a jelszintet és azt, melyik AP-hoz csatlakozik. Hasonlítsd össze az azonos csatornán működő AP-kat a 2,4 GHz-es sáv 1-es és 11-es csatornájára állított párral.

### Dinamikus útvonalak két routerrel

A lentebbi kétrouteres gyakorlatban használj működő interfészeket, a távoli LAN-okhoz vezető statikus útvonalakat hagyd ki. Mindkét routeren add ki az alábbi parancsokat.

    enable
    configure terminal
    router ospf 1
    network 10.0.0.0 0.255.255.255 area 0
    end
    show ip ospf neighbor
    show ip route ospf

A szomszédság felépülése után keresd a FULL állapotot. Az összekötő interfészen csak az egyik oldalon állíts be `ip ospf hello-interval 2` értéket. Figyeld az útvonalakat a holtidő lejárta előtt és után. A `no ip ospf hello-interval` visszaállítja az alapértéket.

## Hálózati gyakorlatok

### STP és EtherChannel

Két switchen kösd össze a Gi0/1 és Gi0/2 portokat, majd csatlakoztasd a laptopokat konzolkábellel. A konzolon megfigyelheted az eredményt. Két független párhuzamos linken az egyik port BLK lesz. Az alábbi példa az SW1 konzoljára való.

    enable
    configure terminal
    vlan 10
    exit
    spanning-tree vlan 10 root primary
    interface range gi0/1 - 2
    switchport mode trunk
    channel-group 1 mode active
    exit
    interface port-channel 1
    switchport trunk allowed vlan 1,10
    end
    show spanning-tree vlan 10
    show etherchannel summary
    show lacp neighbor

Az SW2-n cseréld a primary szót secondary, az active szót passive értékre. A két tag közös logikai portként jelenik meg. Húzd ki az egyik kábelt, és figyeld meg a másik tagot. A P jelzi az aktív tagot, az s a felfüggesztett portot, a D a kiesett portot.

A PAgP-próbához mindkét oldalon lépj vissza az interfésztartományba, töröld a korábbi beállítást a **no channel-group 1** paranccsal, majd használd az egyik oldalon a **channel-group 1 mode desirable**, a másikon a **channel-group 1 mode auto** parancsot. A **show pagp neighbor** mutatja a partnert. Két passive vagy két auto oldal nem kezdeményez. Az LACP és a PAgP egymással nem tárgyal.

### HSRP és DHCP-relé

A rack **Eszközök** menüjében szerelj be egy második routert. Egy switchen hozz létre VLAN 10-et, a routerekhez vezető portokat állítsd trunk módba, a PC portját access VLAN 10-be. Az R1-en add ki a következő parancsokat.

    enable
    configure terminal
    interface gi0/0
    no shutdown
    interface gi0/0.10
    encapsulation dot1Q 10
    ip address 10.1.1.1 255.255.255.0
    standby 5 ip 10.1.1.254
    standby 5 priority 120
    standby 5 preempt
    end
    show standby brief

Az R2-n a saját IP-cím legyen 10.1.1.2 és a prioritás 90. A közös virtuális cím maradjon 10.1.1.254. A PC címe lehet 10.1.1.3/24 ezzel az átjáróval. Húzd ki az R1 hálózati kábelét, majd csatlakoztasd újra. A **preempt** hatását az aktív szerep visszavételén látod. Fizikai interfészes próbához az alinterfész és az encapsulation sorokat hagyd ki, a két switchportot állítsd access VLAN 10-be.

Az **ip helper-address 10.2.1.2** az alinterfészen is működik, ha ez az SRV-01 címe, a szerver mindkét irányban elérhető és van DHCP-készlete a 10.1.1.0/24 hálózathoz. A készlet átjárójának a virtuális címet add meg. Valódi tartalék útvonalhoz mindkét routeren állítsd be a szerver elérését és a relét, majd tesztelj a PC-n az **ipconfig /renew** paranccsal.

## IPv4-internet az ISP-től

Kösd össze a Rack 01 **ISP (WAN)** aljzatát egyenes UTP-vel bármelyik router szabad GigabitEthernet portjával. A példában a külső port Gi0/1, a belső Gi0/0. A felhasznált routeren ellenőrizd a portok számozását.

```text
enable
configure terminal
interface gi0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
interface gi0/1
 ip address dhcp
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 198.51.100.1
end
show dhcp lease
show ip interface brief
show ip route
```

A link felépülése után várj néhány másodpercet. A külső port a **198.51.100.2/30** címet kapja. Az átjáró **198.51.100.1**. Az alapértelmezett útvonalat `ip route 0.0.0.0 0.0.0.0 dhcp` alakban is felveheted. Az ISP-kábel kihúzásakor a dinamikus cím eltűnik, újracsatlakozáskor a router újra kéri. A `write memory` a DHCP-beállítást menti.

A belső hálózatra csatlakozó PC-nek állíts be `192.168.10.2` címet, `255.255.255.0` maszkot, `192.168.10.1` átjárót és `1.1.1.1` vagy `8.8.8.8` DNS-t. A PC-n próbáld ki az `nslookup cisco.com`, a `ping facebook.com` és a `curl https://cisco.com` parancsot. A böngészőben nyisd meg a két könyvjelzőt.

A NetShift helyi tesztoldalakat jelenít meg. A `facebook.com`, `cisco.com`, `google.com`, `wikipedia.org`, `youtube.com`, `microsoft.com`, `github.com` és `netshift.test` címek `www.` előtaggal is működnek. A játékban a DHCP-s ISP automatikusan kezeli a címfordítást, amíg nem állítasz be kézi NAT-ot. Kézi NAT esetén az inside és az outside portot, az ACL-t és az overload interfészt is be kell állítanod.

**Hibakeresés.** Töröld az alapértelmezett útvonalat. Ellenőrizd külön az ISP átjáróját és a külső IP-címet. Ezután állítsd vissza az útvonalat, töröld a PC DNS-címét és ürítsd a gyorsítótárat az `ipconfig /flushdns` paranccsal. Melyik esetben működik még az IP-címes elérés?

## Webshop és szerszámosláda

**Sandbox** módban kötelező feladat, pénzkeret és várakozás nélkül építkezhetsz mindhárom pályán. A fizikai feltételek, az áramellátás és az eszközök férőhelyei továbbra is számítanak. A korábbi egyjátékos mentések itt folytathatók.

**Gazdálkodás** módban pályánként külön mentés és 500 000 Ft virtuális pénz jár. Az induló eszközökön felül nyolc UTP- és két konzolkábelt kapsz. A tanár a lobbi létrehozásakor választhatja ezt a szabályt. A csapat közös keretet és raktárt használ. Az újrakezdés visszaállítja a kezdőkészletet és a pénzt. Az ügyeleti feladat alatt az eredeti készlet és egyenleg félre van téve, a kör lezárásakor visszakapod.

1. Az **I** billentyűvel, a telefon **Webshop** ikonjával vagy az Esc menüből nyisd meg a boltot. A plusz és mínusz gombokkal állítsd össze a kosarat. Az árak a játékhoz kitalált összegek.
2. A rendeléskor a játék levonja az összeget. Öt másodperc múlva megjelenik a doboz az adminterem eszközszekrényének alsó polcán. Nézz rá közelről, majd nyomj **E**-t. A szekrényből is átveheted. Egyszerre egy rendelés lehet úton. Átvétel előtt a lemondás visszaadja a teljes árat.
3. A mini switchet az **N**, a konzollaptopot a **H**, az elosztót az **L** gombbal helyezheted el. Az AP és a Wi-Fi-router a szekrényben, a kábelek a kábeldobozban, a routerek és switchek a rack **Eszközök** menüjében érhetők el.
4. Áthelyezésért nem kell újra fizetni. Ha kiszerelsz egy rackeszközt vagy kihúzol egy kábelt, újra felhasználhatod. Az **1 db vissza** a szabad vásárolt készletből egy darab árát írja jóvá. A **Bizonylatok** az utolsó 25 műveletet tartja meg. Közös játékban a fájlbetöltés a lobbi meglévő keretével és készletével ellenőrzi a betöltendő hálózatot.

### Szerszámok

A **K** gomb mindkét változatban használható. A szerszámok a labor aktuális hálózatával dolgoznak.

- A kábelteszter a kábel típusából mutatja az érintkezők sorrendjét. A kapcsolat állapotát és az esetleges hibát külön jelzi.
- A kábelkereső végigköveti az aljzatokat. A külön megrajzolt padlókábeleket 20 másodpercre sárgán kiemeli.
- A krimpelőfogóval egy meglévő UTP-kábel egyik végét kötheted át. Az első vég T568B. Válaszd ki a nyolc eret sorrendben. A T568B egyenes, a T568A keresztkábelt ad. A hibás sorrendet javítani kell a krimpelés előtt.
- A címkenyomtató legfeljebb 18 karakteres szöveget helyez a kábelre. A címke az **M** topológián is megjelenik.
- A multiméter a szimulált fali aljzatok és elosztók feszültségét, az áramkör terhelését és a megszakító állapotát mutatja.

**Páros feladat.** Rendeljetek egy mini switchet, egy rack switchet és két elosztót. Az egyik diák vegye át a csomagot, a másik telepítse az eszközöket. Ellenőrizzétek a betápot, nevezzétek el az uplinket, majd keressétek meg a topológián. Ha egy elosztó fölösleges, adjátok vissza. A végén 418 000 Ft marad.

## Közös labor és tanári nézet

A közös laborhoz a forráscsomag és Node.js is kell. A kibontott **NetShift** könyvtárban futtasd az `npm ci`, majd az `npm run build` parancsot.

- Egy gépen az `npm run coop` indítja a szervert. Nyisd meg a [belépőoldalt](http://127.0.0.1:8787/). Egy lobbiban legfeljebb négyen játszhattok. Minden játékos külön böngészőablakot használjon, eltérő névvel és azonos szobakóddal. A szobát a tanári oldalon kell létrehozni.
- Több géphez az `npm run coop -- --lan` paranccsal indítsd a szervert. A többi gépen a terminálban kiírt helyi hálózati címet nyisd meg. Az indítóablak maradjon nyitva. Leállításhoz nyomj Ctrl+C-t.
- A [tanári oldalon](http://127.0.0.1:8787/tanar) az indításkor megjelenő külön kulcs szükséges. A megfigyelő nem foglal játékoshelyet. Látszik a név, az aktuális nézet, a bekötések és a konzolparancsok. A legutóbbi 120 esemény szobánként a szerver memóriájában marad az újraindításig. Valódi jelszót ne írj be.
- A labor a szerver .netshift-rooms mappájába ment, az offline játéktól függetlenül. Ugyanazzal a kóddal folytatható. A játékosok különböző mezőkön végzett módosításai összeolvadnak. Ütközéskor a szerver korábban elfogadott állapota marad meg, és a játék figyelmeztet.
- Kilépéshez használd a **Esc → Kilépés a főmenübe → Mentés és kilépés** gombot. Bezárt ablak után a hely 45 másodperc múlva szabadul fel. Az oldal helyi HTTP-t és szobakódot használ. Csak megbízható helyi hálózaton használd, nyilvános internetre ne tedd ki.

### Ügyeleti verseny

1. A tanári vezérlőpulton hozz létre lobbikat. Csapatonként legfeljebb négy diák csatlakozhat. Az **Ügyeleti verseny** alatt jelöld be azokat a csapatokat, amelyeknek ugyanazt a feladatot szánod.
2. Válassz feladatot és időkeretet (1–60 perc), majd kattints a **Közös indítás** gombra. A véletlen hibát is egyszer sorsolja ki a szerver az összes kijelölt csapatnak. A saját pálya állapotát félreteszi. Mindhárom térképen az első négy PC és a PRT-01 vesz részt a gyakorlatban, előre szerelt fali hálózattal.
3. A diákok a teremben a **J** billentyűvel, a telefon **Ügyelet** ikonjával vagy az Esc menüből érik el a hibajegyeket. Választhatnak szerepet és megoszthatják a méréseiket. A szerepek a munkamegosztást segítik, mindenki szerelhet és konfigurálhat. A visszaszámlálás a menüben és kijelentkezés után is folytatódik.
4. Menet közben a kijelölt csapatoknak az **Új hiba a futó körbe** gombbal adhatsz újabb feladatot. Egy hibát körönként egyszer lehet kiküldeni. A PC-02 DNS- és DHCP-hibája külön körbe kerüljön. Azonos körülményekhez jelöld ki az összes versenyző csapatot.
5. A rangsor a szerver által mért állapotot követi. A pontszám sikeres teljesítéskor vagy az idő lejártakor rögzül. A **Jelentés letöltése** a még megnyitott körök eredményét, a szerepeket, az üzeneteket és az aktuális körből a szerver memóriájában megmaradt eseményeket adja ki. A jelentést a **Saját labor visszaállítása** előtt töltsd le. Az utóbbi gomb visszahozza a korábbi hálózatot és a tanári falbeállítást.

| Feladat | Tanári megoldókulcs |
| --- | --- |
| Első munkanap | PC-03 kábelének pótlása, PRT-01 feltöltése és tesztoldal |
| Iskolai ügyelet | SW1 trunk VLAN-listája, R1 DHCP-készlete és PC-02 bérlete |
| Leállt a külső kapcsolat | R1 alapértelmezett útvonala, PC-04 VLAN-ja, PC-03 kábele |
| Érettségi előtt 30 perccel | PC-01 tápellátása, PC-02 DNS-beállítása, PC-04 VLAN-ja és tesztnyomtatás |

A PC-k egyenként 160 pontot érnek, ha elérik a belső szervert és működik az internetes névfeloldás. A DHCP-jegynél a PC-02 automatikus címkérését is ellenőrzi a játék. A nyomtatóért további 160 pont jár. A papírhibánál ténylegesen nyomtass tesztlapot egy PC-ről a `print 172.16.8.119` paranccsal. A már működő eszközök az első pillanattól pontot érnek. Az időbónusz legfeljebb 200 pont, kizárólag mind az öt ellenőrzés teljesítésekor. Egy tipp 40 pontba kerül. A pontszám csapatszintű.

Egyéni játékban a feladatonkénti legjobb sikeres eredmény adja az XP-t. A rang 600, 1600 és 3200 pontnál változik. A **Vissza a saját laborba** gombbal lezárható a gyakorlás. A fájlba exportált hálózat önálló gyakorlópéldány, az óra és a pontozás az automatikus mentésben marad meg.

### Tanári beállítás a fali hálózathoz

A **/tanar → Új lobbi létrehozása → Fali hálózat** listában válassz a két lehetőség közül. Az öt gyors lobbi is ezt a beállítást kapja.

- **Fúrás és kábelezés a diákoknak** esetén az F1–F8, E1–E8 és G1–G2 vezetékeket a diákok építik ki és tesztelik a 3D térben.
- **Előre kiépített fali portok** esetén az aljzatpárok azonnal használhatók. A diákoknak az eszközök tápkábeleit és az UTP-kábeleket továbbra is be kell dugniuk.

A lobbik kártyáján menet közben is átválthatsz. Minden diák ugyanazt a beállítást kapja, a félkész munkák megmaradnak. Kézi szerelésre visszaváltva csak a már elkészített szakaszok továbbítanak adatot. A választást mentés betöltése, pálya-visszaállítás és a szerver újraindítása után is a lobbi határozza meg.

A mozgás és a nézés iránya külön adatfolyamon frissül. A másik játékos mozgását rövid puffer simítja. Frissítéskor minden játékos lépjen ki, a gép gazdája indítsa újra a szervert, majd lépjetek be újra az eredeti szobakóddal.

## Kábelezés és konzol

A teremben nézz közvetlenül a kiválasztott eszközre. A játék legfeljebb **1,35 méter** vízszintes távolságból jelzi a célkereszthez legközelebb eső eszközt. Az **E** és az egérkattintás ugyanazt a közelséget és célzást igényli. Fali aljzatnál nézz le, a magasra szerelt AP-nál nézz fel.

A rack a teljes szélességet kitölti. A jobb felső **Eszközök** menüben éred el a beépítést, a kiszerelést és az Auto-MDIX beállítást. A porttérkép, a feladatsegítség és a kábelpárok listája kikerült a rackből. A szerver soros kábelét csak az eszköznél lehet fizikailag kihúzni.

A kábeldobozból vegyél ki egy vezetéket. Menj az első eszközhöz, nyomd meg az E-t, és kattints az aljzatra. A másik véget vidd a célporthoz. A laptop COM-portjáról türkiz konzolkábellel a router, a switch vagy az SRV-01 CON-portjához csatlakozhatsz. A szerver soros konzolján a services, leases és netstat parancsokat próbáld ki. A szerver LAN-portja külön Ethernet-kábelt igényel.

Az **M → Kábelvizsgáló** nézet a passzív aljzatokon át is követi az összeköttetést. Az E5 az A13-hoz tartozik. Ha az egyik oldal hiányzik, piros jelzés mutatja a nyitott végpontot. Adj egyedi címkét a kábelnek, például EM-PC09. Az UP működő fizikai kapcsolatot jelez. A helyes VLAN-t, átjárót és DNS-t külön kell ellenőrizned.

Az adminszobában az 01, 03, 04, 10 és 11 jelű rackbe is tehetsz routert és switchet. A rackben nyisd meg a bővítési lehetőségeket. Szekrényenként öt aktív eszköz fér el. Az emeleti rack száma a Kis laborban és a Kis iskolában 02. A Két telephely pályán az emeleten a 05, Burgundiában a 02 jelű szekrényt keresd.

Mindhárom pálya négy további emeleti gépet kapott (PC17–PC20). Így a Kis laborban 16, az iskolában 20, a Két telephely pályán 18 munkaállomás van. A kiválasztott PC és a szerver áthelyezéséhez előbb húzd ki a kábeleket. Az eszköz eltávolítása a hozzá tartozó vezetékeket is eltávolítja.

### Parancsok és gyorsbillentyűk

A laptop konzolján a **?** az adott módhoz ad súgót. A **Tab** kiegészíti az egyértelmű parancsot. A **Ctrl+Z** visszatér a privilegizált módba. A rackben a Ctrl+Z a kábelezés visszavonása.

Az alábbi példával egyszerre állíthatsz be több trunk portot egy switchen. Üres laborban próbáld ki, mert a VLAN-listát az összes kijelölt porton módosítja.

    enable
    configure terminal
    vlan 10,20-22,30
    interface range fa0/1-4, fa0/8, gi0/1-2
    switchport mode trunk
    switchport trunk allowed vlan 10,20-22
    switchport trunk allowed vlan add 30
    switchport trunk allowed vlan remove 21
    do show interfaces fa0/1 switchport
    end
    show running-config | section interface FastEthernet0/1
    show interfaces description
    show vlan id 10

Az engedélyezett lista most `10,20,22,30`. A `default interface range fa0/1-4, fa0/8, gi0/1-2` konfigurációs módban visszaállítja a kijelölt portok alapértékeit. A `copy running-config startup-config` után Enterrel fogadd el az alapértelmezett fájlnevet.

A routeren a `show ip route static`, a `show ip dhcp binding`, a `show ip nat translations`, a `show access-lists` és a `show ipv6 interface brief` segít ellenőrizni a beállításokat. A `show` kimenetén az `include`, `exclude`, `begin` és `section` egyszerű szövegszűrők használhatók.

## Gyakorlat két routerrel

A PC és az R1 Gi0/0, az R1 Gi0/1 és az R2 Gi0/1, illetve az R2 Gi0/0 és a szerver közötti közvetlen Ethernet-kapcsolatokhoz válassz keresztkábelt. Két laptopról külön konzollal állítsd be a routereket.

### R1

    enable
    configure terminal
    interface gi0/0
    ip address 10.0.1.1 255.255.255.0
    ip helper-address 10.0.2.10
    no shutdown
    exit
    interface gi0/1
    ip address 10.0.12.1 255.255.255.252
    no shutdown
    exit
    ip route 10.0.2.0 255.255.255.0 10.0.12.2
    end
    show ip route

### R2

    enable
    configure terminal
    interface gi0/0
    ip address 10.0.2.1 255.255.255.0
    no shutdown
    exit
    interface gi0/1
    ip address 10.0.12.2 255.255.255.252
    no shutdown
    exit
    ip route 10.0.1.0 255.255.255.0 10.0.12.1
    end
    show ip route

### SRV-01 és PC

A szerver címe 10.0.2.10, a maszk 255.255.255.0, az átjáró 10.0.2.1 legyen. Kapcsold be a DHCP-t, és adj hozzá készletet a 10.0.1.0/24 hálózathoz. Az első cím 10.0.1.50, az utolsó 10.0.1.60, az átjáró 10.0.1.1, a DNS 10.0.2.10 legyen. Kapcsold be a HTTP-t és a DNS-t. Hozz létre A rekordot az iskola.lan névvel és a 10.0.2.10 címmel.

A munkaállomáson futtasd a következő parancsokat.

    ipconfig /renew
    tracert 10.0.2.10
    nslookup iskola.lan
    curl http://iskola.lan

Az ellenpróbához töröld az R2 visszaútját a no ip route 10.0.1.0 255.255.255.0 10.0.12.1 paranccsal konfigurációs módban. A webpróbának és az új DHCP-kérésnek is meg kell hiúsulnia. Állítsd vissza az útvonalat, majd ismételd meg a tesztet.

### Tartalék útvonal kipróbálása

Az előző gyakorlat Ethernet-kapcsolata mellé kösd össze az R1 és R2 Se0/0/0 portját soros kábellel. Az R1 legyen a DCE vég. Az R1 konfigurációs módjában add ki az alábbiakat.

    interface serial 0/0/0
    ip address 10.0.13.1 255.255.255.252
    clock rate 64000
    no shutdown
    exit
    ip route 10.0.2.0 255.255.255.0 serial 0/0/0 120
    end

Az R2-n a soros cím legyen **10.0.13.2**, a maszk maradjon azonos. Használd a `no shutdown` parancsot, a DTE végen hagyd el a `clock rate` sort. Kilépés után globális konfigurációs módban állítsd be a visszautat az `ip route 10.0.1.0 255.255.255.0 serial 0/0/0 120` paranccsal.

Az R1-en állítsd le a Gi0/1 interfészt a `shutdown` paranccsal. A `do show ip route static` kimenetében most a soros útnak kell látszania 120-as adminisztratív távolsággal. A PC-n próbáld ki a `tracert -d 10.0.2.10` és a `ping -4 -n 2 -l 40 10.0.2.10` parancsot. Az R1 Gi0/1 portján a `no shutdown` állítja vissza az elsődleges kapcsolatot.

## A modell határai

A labor a hálózatot helyben szimulálja. Egy PC-hez egy aktív IP-konfiguráció tartozik. Aktív Wi-Fi esetén ezt a kapcsolatot használja, különben az Ethernetet. A statikus IPv4-útvonalaknál megadhatsz következő ugrást, kilépő interfészt és tartalék útvonalat. A modell az aktív útvonalak közül a leghosszabb illeszkedő előtagot, majd az alacsonyabb adminisztratív távolságot részesíti előnyben. Azonos értékeknél egy utat követ. Az internetkapcsolat az R1 Gi0/1 portjához tartozó szimulált szolgáltatót használja. A számozott standard ACL-ek a NAT-címfordítást szabályozzák. Az IPv6 a közvetlenül csatlakozó hálózatokra és az R1 szimulált külső kapcsolatára terjed ki. Az IOS-parancsok egy része érhető el. Az IPv4 OSPF routerenként egy folyamatot és azonos költségű összeköttetéseket kezel.

A már bekötött pálya stabil állapotból indul. Új csatlakozás, átkonfigurálás vagy újraindítás után a játék időzíti az állapotváltásokat. Az indulási idők, a gyors STP, a DHCP, az OSPF és a HSRP oktatási célú közelítések. A kapcsolók VLAN-onként választanak gyökeret. A portcsatornák a tagkiesést és az egyeztetést modellezik. A forgalmi számlálók a szimulált méréseket követik. A rádióterjedés, a torlódás, a hurok okozta veszteség és a fogyasztás becsült érték. A kábelhosszt az útvonaltervezővel elvezetett egyedi kábeleken ellenőrzi a játék.

## Fejlesztői ellenőrzés

A forrásmappában telepített Node.js és npm mellett futtathatók az alábbi parancsok. A böngészős próbákhoz telepített Chrome is kell. Az npm test elkészíti a HTML-fájlt, majd lefuttatja a hálózati, szerver- és geometriai ellenőrzéseket.

    npm ci
    npm run build
    npm test
    node preview.cjs play6.cjs
    node preview.cjs check.cjs
    node preview.cjs play7.cjs
    node preview.cjs play8.cjs
    node preview.cjs play9.cjs
    node preview.cjs play10.cjs
    node preview.cjs playLive.cjs
    node preview.cjs playPower.cjs
    node multiplayer.cjs
