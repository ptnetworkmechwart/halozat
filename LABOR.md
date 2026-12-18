# NetShift • Mechwart Labor

## Gyorsindítás

Nyisd meg a **NetShift.html** fájlt asztali Chrome-ban, WebGL 2 támogatással. Válassz a **Kis labor**, **Kis iskola** és **Két telephely** pályák közül. Az offline játékhoz a HTML-fájl elegendő. A mentés a böngésző profiljához és a megnyitott fájlhoz kötődhet. Frissítés előtt az **Esc → Mentés fájlba** gombbal mentsd ki a haladást, majd szükség esetén töltsd vissza a fájlt az új példányban.

A webes főmenüben kattints a kívánt pályára. Közös játékban a lobbi pályája indul el. Új pályát a főmenübe visszatérve választhatsz.

| Billentyű | Funkció |
| --- | --- |
| WASD, egér | Mozgás és körülnézés |
| E | Kijelölt eszköz használata, kábelvég csatlakoztatása vagy eszköz lerakása |
| M | Topológia és kábelvizsgáló |
| B | A Kis laborban egy szabad fali aljzat elhelyezése vagy áthelyezése fúrás előtt |
| F | Munkalap |
| T | Kézben tartott telefon |
| Q | Kilépés a rackből a megfogott kábelvéggel. Az egérrel azonnal körülnézhetsz. A teremben újra megnyomva elteszi a kábelt vagy a hordozott tárgyat. |
| X | Kábel eltétele a teremben |
| Esc | Játékmenü a teremben vagy a rackben. Más eszköz használatakor az adott ablak bezárása. |

### Mentés és visszatérés a főmenübe

Nyomd meg az **Esc** billentyűt. A **Folytatás** gombbal vagy újabb Esc lenyomásával ugyanoda térsz vissza. A rackben megfogott kábelvég nálad marad. Közös játékban a társad közben tovább dolgozhat.

Az aktuális pálya neve az Esc menüben látszik. A **Grafika** listában választhatsz az automatikus, az iskolai gépre optimalizált és a részletes megjelenítés közül. A **Betöltés fájlból** csak az aktuális pálya mentését fogadja el. Közös laborban a betöltés a társad játékát is frissíti.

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

### 3D fali szerelés a Kis laborban (béta)

A Kis laborban a terem aljzatától az adminpanelig te építed ki a teljes vezetéket. A kék vonal a kistérképen a tervezett útvonalat mutatja, a sárga pont az aktuális munkapontot. A vezeték csak a szerelés és az ellenőrzés végén használható.

1. **Válassz helyet.** Menj egy szabad, tömör falhoz és nyomj **B**-t. A görgővel válthatsz az adott szint szabad aljzatai között. A földszinten az F1–F8, az emeleten az E1–E8 aljzatok közül választhatsz. A párosított adminport száma a képernyőn látszik. Az egérrel állítsd be a helyet és a magasságot. A zöld előnézetet **E**-vel vagy bal kattintással rögzítsd. Az aljzat a fúrás megkezdéséig áthelyezhető. Ha megfelel az eredeti hely, nézz az aljzatra, és nyomj **E**-t.
2. **Fúrj és véss.** A célkereszttel kövesd a gyűrűt. Amikor zöldre vált, tartsd nyomva a bal egérgombot vagy az **E**-t. Lépésváltáskor engedd fel és nyomd le újra a gombot. A fal mentén a **WASD** gombokkal haladj. Ha a gyűrű lemaradt, térj vissza hozzá. A játék méterben mutatja a haladást.
3. **Haladj a túloldalon is.** A faláttörés jelénél tartsd a szerszámot a jelölt ponton. Ezután az ajtón át menj a következő helyiségbe, és a másik oldalról folytasd a vésést egészen az adminpanelig. A második gépteremből az elsőn keresztül vezet az út, az emeletről pedig a lépcső melletti falon.
4. **Fektesd a csövet és húzd be a kábelt.** A paneltől visszafelé tedd a védőcsövet a teljes horonyba. A terem aljzatától indulva vezesd végig a Cat 6 kábelt az adminpanelig. Visszafelé simítsd el a teljes hornyot.
5. **Kösd be mindkét véget.** Célozz a terem aljzatára, majd válassz eret a **görgővel** vagy az **1–8** billentyűkkel. A bal egérgombbal vagy az **E**-vel üsd be az eret. A súgó a T568B színsorrendet mutatja. Az **R** kioldja az utolsó eret. Az adminoldali aljzatnál is kösd be mind a nyolc eret.
6. **Mérj és szerelj.** Tartsd a tesztert a porton. Hiba esetén az **R** gombbal kezdheted újra a hibás vég bekötését. Sikeres mérés után szereld fel a fedlapot.
7. Ha például az **F2** aljzatot építetted ki, kösd a PC-t egyenes kábellel az **F2** porthoz, az adminszobában pedig az **A2** portot egy szabad switchporthoz. Az **M** térképén ellenőrizd a kapcsolatot.

A **Q** félreteszi a munkát. A folytatáshoz nézz a terem aljzatára vagy az adminpanelen a hozzá tartozó portra, majd nyomj **E**-t. A korábbi változatban már kész összeköttetések megmaradnak. A félkész régi munkáknál a hosszabb nyomvonalat újra ki kell vésni, a már bekötött ereket a játék megőrzi.

### G1 és G2 a két szint között

A **Kis laborban** a lépcsőházon át két független gerincet építhetsz. Mindkét szinten az aranyszínű kereten találod a két rögzített helyet. A **G1** balra, a **G2** jobbra van. Bármelyik szintről indulhatsz.

1. Üres kézzel célozz az egyik sárga jelölésre, majd nyomj **E**-t. Tartsd nyomva a bal egérgombot vagy az **E**-t az első dobozhely kivéséséhez.
2. Vésd végig a hornyot a jelölés mentén a másik szintig. Ott külön vésd ki az azonos számú port helyét is.
3. Visszafelé fektesd le a védőcsövet, előre húzd be a Cat 6 kábelt, majd visszafelé javítsd ki a falat.
4. A kezdőponton, majd a másik szinten kösd be a nyolc eret T568B szerint. Mérj, javítsd az esetleges hibát, és szereld fel a fedlapot.
5. Mindkét szinten csatlakoztasd a helyi switchet a kész gerinc azonos számú portjához. A keret közepére célozva az **E** megmutatja a nyomvonal hosszát és a két vég állapotát. Az **M** térképén külön ellenőrizheted a két ágat.

A **Q** félreteszi a munkát. A folytatáshoz célozz ugyanarra a portszámra bármelyik szinten. A régebbi mentésekben már kábelezett ágak működnek tovább. A Kis iskola és a Burgundia kész gerincet használ.

### Nyomtatott lapok

Sikeres nyomtatás után az **E** gombbal nézd meg a nyomtató tálcáján lévő lapokat. Vedd fel a kívánt lapot, majd nyomj **E**-t egy PC-nél a lerakáshoz. A lapot később ugyanott felveheted. A kék **PAPÍR** feliratú kukánál az **E** kidobja a lapot. A **Q** visszateszi oda, ahonnan felvetted.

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

## Közös labor és tanári nézet

A közös laborhoz a forráscsomag és Node.js is kell. A kibontott **NetShift-forras** könyvtárban futtasd az `npm ci`, majd az `npm run build` parancsot.

- Egy gépen az `npm run coop` indítja a szervert. Nyisd meg a [belépőoldalt](http://127.0.0.1:8787/). Két játékoshoz használj két külön böngészőablakot, eltérő névvel és azonos szobakóddal. A szobát a tanári oldalon kell létrehozni.
- Két géphez az `npm run coop -- --lan` paranccsal indítsd a szervert. A második gépen a terminálban kiírt helyi hálózati címet nyisd meg. Az indítóablak maradjon nyitva. Leállításhoz nyomj Ctrl+C-t.
- A [tanári oldalon](http://127.0.0.1:8787/tanar) az indításkor megjelenő külön kulcs szükséges. A megfigyelő nem foglal játékoshelyet. Látszik a név, az aktuális nézet, a bekötések és a konzolparancsok. A legutóbbi 100 esemény szobánként a szerver memóriájában marad az újraindításig. Valódi jelszót ne írj be.
- A labor a szerver .netshift-rooms mappájába ment, az offline játéktól függetlenül. Ugyanazzal a kóddal folytatható. A két játékos különböző mezőkön végzett módosításai összeolvadnak. Ütközéskor a szerver korábban elfogadott állapota marad meg, és a játék figyelmeztet.
- Kilépéshez használd a **Esc → Kilépés a főmenübe → Mentés és kilépés** gombot. Bezárt ablak után a hely 45 másodperc múlva szabadul fel. Az oldal helyi HTTP-t és szobakódot használ. Csak megbízható helyi hálózaton használd, nyilvános internetre ne tedd ki.

A mozgás és a nézés iránya külön adatfolyamon frissül. A másik játékos mozgását rövid puffer simítja. Frissítéskor mindkét játékos lépjen ki, a gép gazdája indítsa újra a szervert, majd mindketten lépjetek be újra az eredeti szobakóddal.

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

A labor a hálózatot helyben szimulálja. Egy PC-hez egy aktív IP-konfiguráció tartozik. Aktív Wi-Fi esetén ezt a kapcsolatot használja, különben az Ethernetet. A statikus IPv4-útvonalaknál megadhatsz következő ugrást, kilépő interfészt és tartalék útvonalat. A modell az aktív útvonalak közül a leghosszabb illeszkedő előtagot, majd az alacsonyabb adminisztratív távolságot részesíti előnyben. Azonos értékeknél egy utat követ. Az internetkapcsolat az R1 Gi0/1 portjához tartozó szimulált szolgáltatót használja. A számozott standard ACL-ek a NAT-címfordítást szabályozzák. Az IPv6 a közvetlenül csatlakozó hálózatokra és az R1 szimulált külső kapcsolatára terjed ki. Teljes IOS, dinamikus útvonalválasztás, rádióterjedés, valós DHCP-időzítés és teljes csomagszintű szimuláció nincs beépítve.

A kapcsolók VLAN-onként, azonnali újraszámítással választanak gyökeret. A prioritás után az eszköz azonosítója dönt. A portcsatornák logikai összefogást és tagkiesést modelleznek. Az IPv4 HSRP választást, visszavételt és átjáróváltást szimulál. A modell kihagyja a protokollok időzítőit, a tényleges keretenkénti terheléselosztást és az áramtalanítás utáni IOS-újraindítást. Áramkimaradáskor a konfiguráció megmarad. A játékbeli fogyasztások becsült, rögzített értékek. A kábelhosszt az útvonaltervezővel elvezetett egyedi kábeleken ellenőrzi a játék.

## Fejlesztői ellenőrzés

A forrásmappában telepített Node.js és npm mellett futtathatók az alábbi parancsok. Az utolsó hat próbához telepített Chrome is kell. Az npm test elkészíti a HTML-fájlt, majd lefuttatja a hálózati, szerver- és geometriai ellenőrzéseket.

    npm ci
    npm run build
    npm test
    node preview.cjs play6.cjs
    node preview.cjs check.cjs
    node preview.cjs play7.cjs
    node preview.cjs play8.cjs
    node preview.cjs play9.cjs
    node multiplayer.cjs
