# NetShift – Mechwart Labor

A főmenüben kétféle szabállyal játszhatsz. A **Sandbox** szabad építést ad. A **Gazdálkodás** 500 000 Ft virtuális kerettel indul, külön mentéssel. A tanár új lobbi létrehozásakor választhat a kettő közül. Az **I** a webshopot, a **K** a szerszámosládát nyitja. A [beszerzési útmutató](LABOR.md#webshop-és-szerszámosláda) egy rövid páros feladatot is tartalmaz.

Az aktuális [használati útmutató](LABOR.md) tartalmazza a vezérlést, a hálózati gyakorlatokat és az ellenőrző parancsokat. A főoldalról közvetlenül elindíthatod a pályát. Közös játékban a lobbi határozza meg a pályát. A teremben és a rackben az Esc menüben találod a mentést, a betöltést, a grafikát, az újrakezdést és a kilépést. Az **Újrakezdés** megerősítés után felülírja az aktuális pálya automatikus mentését. Közös játékban minden játékos a kezdőhelyre kerül, a kábelek és az eszközbeállítások törlődnek. Az M a topológiát mutatja. A rackből a Q billentyűvel vagy a Vissza gombbal viheted magaddal a megfogott kábelvéget. Az elrakáshoz a teremben nyomj Q-t vagy X-et.

A **J** billentyű, a telefon **Ügyelet** ikonja és az **Esc → Ügyelet és hibajegyek** menüpont ugyanazt a felületet nyitja. Egyedül négy időzített feladat és egy véletlen hiba közül választhatsz. A [tanári ügyeleti verseny](LABOR.md#ügyeleti-verseny) több csapatot indít egyszerre, legfeljebb négy fővel lobbinként.

Az **Esc → Grafika → Részletes** beállítás bekapcsolja az ablakon beeső napfényt, a padló tükröződését, a részletes anyagokat és a térbeli iskolaudvart. A rackeken számozott síneket és működő ventilátorokat látsz. A routerek és switchek aljzatait az egérgörgővel közelről is megvizsgálhatod.

A PC-k ventilátorai a géppel együtt indulnak és állnak le. A monitoron a hálózati állapotot és az IP-címet, a laptopon a konzolkapcsolatot ellenőrizheted. A nyomtató kijelzője mutatja a papírszintet. A **KIADVA** felirat után az **E** gombbal nyisd meg a nyomtatót, majd vedd fel a lapot.

Ha mozgás közben tartósan akadozik a kép, a részletes mód két lépésben csökkentheti a 3D kép belső felbontását. Amikor a gép újra tartósan bírja a terhelést, a felbontás fokozatosan visszaáll. A menük, a topológia és a rack közelnézete végig éles marad. Gyengébb gépen választhatod az **Iskolai gép** módot is. Minden látványelem működik offline is.

A 101-es és 102-es teremben két-két fali konnektor van. Az összes PC bekötéséhez használj elosztót. Új pályán először vedd kézbe az eszköz tápkábelét a **G** gombbal. Vidd a dugót egy szabad 230 V-os aljzathoz, célozz rá, és nyomj **E**-t. A rackben a bal oldali **230 V** panelen választhatsz tápkábelt. Az **L** új négyes elosztót ad, a **V** a célzott elosztót mozgatja. Az **R** forgat, az **E** lerak, a **Q** megszakítja az elhelyezést. Az elosztó vezetékét is vidd el egy fali aljzathoz. A [tápellátási gyakorlatban](LABOR.md#tápellátás-és-áramkimaradás) azt is kipróbálhatod, hogyan hat a hálózatra egy áramszünet.

A [termi VLAN-gyakorlatban](LABOR.md#mini-switch-és-hordozható-laptop) a gépeket helyben kötheted a mini switchre. Az **N** mini switchet ad, a **H** a hordozható laptopot hozza elő. A **G** a tápkábel vagy a töltőkábel felvételére szolgál. A laptop feltöltés után akkumulátorról is működik.

Az **M → Hálózati napló** nézetben portonként követheted a kapcsolat felépülését, az adatforgalmat és a hibákat. A [mérési feladatok](LABOR.md#élő-hálózati-mérések) bemutatják, hogyan derítsd ki, miért késik az első ping, mikor kap címet a PC, és mi történik egy router kiesésekor.

A tanári oldalon a **Fali hálózat** beállítás minden pályán választható. A lobbikban menet közben is átválthatsz a diákok által kiépítendő és az előre szerelt hálózat között.

Az **ISP** aljzathoz bármelyik router GigabitEthernet portját csatlakoztathatod. Az `ip address dhcp` és a `no shutdown` után add meg az alapértelmezett útvonalat. A [gyakorlatban](LABOR.md#ipv4-internet-az-isp-től) a PC-ről a szimulált facebook.com és cisco.com oldalt is elérheted.

Kézi szerelésnél a **B** gombbal helyezhetsz el fali aljzatot. A görgővel válassz szabad portot, nézz a kívánt helyre, majd a zöld jelzésnél nyomj **E**-t. A bal egérgombot nyomva tartva vezesd a szerszámot a falon. A teljes nyomvonalat neked kell kivésned, becsövezned és bekábelezned az adminpanelig. A **Q** félreteszi a munkát. A [részletes útmutató](LABOR.md) a faláttörést, az emeleti útvonalat és a kábeltesztet is bemutatja.

Kézi szereléskor a **G1** és **G2** gerincportot külön kell kiépíteni a két szint között. Célozz a sárga portjelölésre és nyomj **E**-t. Mindkét dobozhelyet és a teljes nyomvonalat te vésed ki. A [gyakorlati útmutató](LABOR.md#g1-és-g2-a-két-szint-között) leírja a bekötést és a mérést.

A kibontott forrásmappából futtasd az `npm ci`, majd az `npm test` parancsot. Ezzel elkészül az önálló HTML-fájl, és lefutnak az automatikus tesztek. Csak az összeállításhoz használd az `npm run build` parancsot. A fájl a `dist/NetShift.html` (és helyben a forráskönyvtár melletti `outputs/NetShift.html`) útvonalra kerül. Az `npm start` (vagy `npm run coop`) indítja a szervert:

- **Főoldal / Co-op lobbi**: `/`
- **Egyjátékos mód (Single Player)**: `/single`
- **Tanári vezérlőpult**: `/tanar` (a kulcs a `TEACHER_KEY` környezeti változóban adható meg)

### Render (OnRender) telepítés

A repó tartalmazza a `render.yaml` Blueprint fájlt, amellyel egy kattintással telepíthető Renderre (Single Player + WebSocket Co-op + előre létrehozott alapértelmezett lobbik):

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/ptnetworkmechwart/halozat)

**Korábbi kiadások dokumentációja** következik. A jelenlegi vezérléshez és a támogatott funkciókhoz a fenti útmutatót használd.

---

# Mechwart Labor

Az aktuális verzió vezérlését, eszközeit és próbafeladatát a [LABOR.md](LABOR.md) tartalmazza. Az alábbi korábbi dokumentáció több távoli elérési módja és küldetése zárolt.

---

# NetShift 4 – Szabad labor, küldetések és ügyelet

Nyisd meg a NetShift.html fájlt asztali Chrome-ban. A 3D terem WebGL 2-t igényel. A játék offline működik. A böngésző ugyanahhoz a fájlhoz és profilhoz tartozó helyi tárhelyén menti a pályákat. Ha a mentés nem elérhető, az ablak fejlécén ezt jelzi a játék. Az újrakezdés csak az aktív pályát állítja alaphelyzetbe.

## Melyik módot válaszd?

- **Szabad labor** · Az üres és az előre konfigurált hálózatnak külön mentése van. A rackben bármely két szabad Ethernet-port között építhetsz kapcsolatot. A konzolokhoz COM–CON kábel kell. A munkalapon módosíthatod a szerver címét és számolhatsz saját VLSM-tervet. A minták a működő labor portjait és címeit használják.
- **Küldetések** · Az első három pályán a munkalap vezeti a hálózat kiépítését vagy javítását. A negyedikben egy működő IPv4-hálózat mellé építesz IPv6-ot. Minden lépés után térj vissza a munkalapra és nyomd meg a Lépés ellenőrzése gombot.
- **Ügyelet** · Kilenc külön hibajegy közül választhatsz. Olvasd el a panaszt, nézd meg a bejelentő gépét, majd hasonlítsd össze egy másik PC-vel. A Tipp kérése gomb sorrendben vizsgálatot, hibaforrást és megoldást mutat. A javítás ellenőrzése a teljes iroda IPv4-kapcsolatát és a bejelentéshez kapcsolódó szolgáltatást ellenőrzi.

## Első kísérlet a szabad laborban

Az üres laborban a racknél keresztkábellel kösd össze a PP 01 és PP 02 aljzatokat. Az 1 és 2 billentyűvel nyisd meg a gépeket a teremnézetből. Mindkét gépnél kösd be a LAN-portot a falba. Adj a két PC-nek 10.1.1.1 és 10.1.1.2 címet, 255.255.255.0 maszkkal. Most hagyd üresen az átjárót és a DNS-t. A PC-01 parancssorában próbáld ki a ping 10.1.1.2 és a ping fe80::102 parancsot. A két gép akkor is elérheti egymást, ha az internetpróba hibát jelez.

## IPv6

A PC IPv6 lapján ellenőrizd a link-local címet, a globális címet, az átjárót és a DNS-adatokat. Az automatikus mód az R1 routerhirdetését követi. A kézi módnál a link-local mezőt üresen is hagyhatod, ekkor a játék automatikusan állítja elő a címet. A negyedik küldetés utolsó lépésében saját link-local címet is meg kell adnod.

| Beállítás a küldetésben | A | M | O | Globális cím | DNS |
| --- | --- | --- | --- | --- | --- |
| SLAAC | 1 | 0 | 0 | A PC képezi a /64 prefixből | A laborban nincs RDNSS |
| SLAAC + stateless DHCPv6 | 1 | 0 | 1 | A PC képezi | DHCPv6 |
| Stateful DHCPv6 | 0 | 1 | 0 | DHCPv6 | DHCPv6 |

Az automatikus átjáró a routerhirdetés küldőjének link-local címe. Ha az A és az M jelzőt is bekapcsolod, megfelelő készlettel két globális cím is megjelenhet. A PC-ken a játék külön IPv4- és IPv6-tesztoldalt használ. A géptermi PC böngészőjében nyisd meg a v6.netshift.test címet, vagy használd az IPv6 lap Webpróba gombját.

A működő laborban az LT-03 az R1-hez csatlakozik. A PC-ken és az R1-en az alábbi parancsokkal ellenőrizhetsz.

    ipconfig /all
    ipconfig /renew6
    ping fe80::1
    ping -6 2001:db8:40::10
    nslookup v6.netshift.test
    ping -6 v6.netshift.test

    show ipv6 interface brief
    show ipv6 interface gi0/0.30
    show ipv6 route
    show ipv6 neighbors
    show ipv6 dhcp pool
    show ipv6 dhcp binding
    show ip dhcp pool
    show interfaces trunk

Az utolsó parancsot a switchek konzolján add ki. A minták elején az enable parancs a felhasználói módból indul. Ha konfigurációs módban vagy, előbb add ki az end parancsot.


## Közlekedés

- WASD mozgás, Shift futás. Egér vagy nyilak a körülnézéshez. Esc a játék menüjéhez vagy az éppen használt eszköz bezárásához. Q a kábel kiviteléhez a rackből.
- E a kijelölt eszközhöz. A feliratokra is kattinthatsz.
- G a tápkábelhez, L az elosztóhoz, F a munkalaphoz, M a topológiához.
- N a mini switchhez, H a hordozható laptophoz. V az áthelyezéshez, R a forgatáshoz, E a lerakáshoz.

## Adminterem

1. A munkalapon nézd meg az adott műszakot és a VLSM-tervet. A rackben kattints a bekötési terv egy sorára. Ez kiemeli a két portot és kiválasztja a kábelt. Kattints a két aljzatra, vagy húzd az elsőtől a másodikhoz a dugót.
2. A patch panelen a PP 01–04 aljzatok az azonos sorszámú PC fali aljzatához vezetnek. A WALL jelzés azt jelenti, hogy a PC oldala még nincs bekötve. A mintafeladatban a szolgáltatói végpont az R1 Gi0/1 portjára kerül.
3. A türkiz konzolkábel egyik végét a laptopok kihelyezett COM adapteréhez, a másikat a kiválasztott eszköz CON portjához csatlakoztasd. Az LT-01, LT-02 és LT-03 külön munkamenetben működik. Az első pályán két hálózati eszköz van, ezért egy laptop szabadon maradhat. A második és a harmadik pályán egyszerre használhatod mindhármat.
4. A már bedugott kábelt kattintással áthelyezheted, jobb kattintással eltávolíthatod. A görgő nagyít. Üres területet húzva mozgatod, a jobb gombot lenyomva forgatod a nézetet. Az Auto-MDIX alapesetben aktív a switcheken.
5. A laptopok konzoljain a Tab segít kiegészíteni a parancsot. A ? és az Enter súgót ad. Több parancssort egyszerre is beilleszthetsz. A konzol az Ethernet-kapcsolattól független.
6. Az R1-en állítsd be az alinterfészeket, a WAN-címet, az alapértelmezett útvonalat és a címfordítást. A munkalap lenyitható példákat tartalmaz a NAT és az opcionális DHCP beállításához. Mentsd el az eszközök konfigurációját is.

## Gépterem

Minden PC-n külön kattints a LAN és a fali aljzat képére. Kérj DHCP-címet, vagy állíts be egyedi kézi címet, maszkot, átjárót és DNS-kiszolgálót. A DNS-hez 1.1.1.1 vagy 8.8.8.8 használható a szimulációban. A Hálózati próba megmutatja, hol akadt el a kapcsolat. A PC-01-ről pingeld a belső szervert és csatlakozz SSH-val a hálózati eszközökhöz. Minden PC Böngésző lapján kattints a Megnyitás gombra a www.netshift.test tesztoldalhoz.

Próbáld ki a PC parancssorát is.

    ipconfig /all
    ipconfig /renew
    ping 1.1.1.1
    nslookup www.netshift.test
    tracert www.netshift.test

Az R1-en a show ip route, show ip dhcp binding, show ip nat statistics és show ip nat translations parancs segít az ellenőrzésben.

## A modell határai

A játék a küldetésekhez szükséges IOS-parancsok egy részét és egy egyszerűsített IPv4- és IPv6-hálózatot modellez. Az internet, a DNS és a tesztwebhely helyi szimuláció. Nem futtat valódi IOS-t, nem küld ki hálózati csomagokat és nem nyit meg külső webhelyeket. A szimulált SSH-hitelesítéshez az admin kulcsa előre be van állítva. A DHCPv4 több készletet és kizárt tartományt, a NAT egy szabványos engedélyező ACL-t és Gi0/1-es túlterhelést támogat. A címfordítási napló egyszerűsített, az időzítések és a kábelek fizikája közelítések. A kapcsolóhurkok kezelését és a teljes protokollkészletet nem modellezi.

Az IPv6-állapotot a játék azonnal újraszámítja. A bérleti idők, a DAD és a szomszédfelderítés egyszerűsítve működnek. A modell egy routerrel, interfészenként egy globális prefixszel, közvetlenül elérhető alhálózatokkal és rögzített ISP-végponttal számol. A link-local forgalom a saját hálózati szegmensén marad. A játékban a DHCPv6 az R1-en fut.

## Fejlesztés

A forrásmappában Node.js és npm szükséges. Az első függőségtelepítéshez internetkapcsolat kell.

    npm ci
    npm test
    npm run build

A build a forrásmappa melletti outputs mappába írja a NetShift.html fájlt. Az app.js a felületet, a world.js és a film.js a 3D jelenetet, a hardware.js a racket, a cableui.js és a physical.js a kábelezést, a sim.js a hálózatot és a parancsértelmezőt, az ipv6.js az IPv6-modellt, a scenarios.js a pályákat, a guides.js a feladatsegédet kezeli.

A böngészős próbák helyben telepített Google Chrome-ot használnak.

    node preview.cjs playDetail.cjs
    node preview.cjs playRack.cjs
    node preview.cjs playEquipment.cjs
    node preview.cjs playDispatch.cjs
    node preview.cjs playShop.cjs
    node playClass.cjs
    node preview.cjs modes.cjs
    node preview.cjs journey.cjs
    node preview.cjs roomtest.cjs
    node preview.cjs walking.cjs

A következő mérés négy rögzített helyről forgatja a kamerát. Nézetenként az FPS-t, a képkockánkénti átlagos rajzolási hívások számát és az átlagos háromszögszámot írja ki. Összehasonlításhoz használd ugyanazt a gépet és ablakméretet.

    W=1280 H=800 node preview.cjs benchDetail.cjs

A Three.js és a beágyazott betűkészletek licencszövegét a build a HTML végére illeszti.
