# Nightpass Drift

Offline-Driftspiel im Manga-Stil. Autos, Strecke, Bäume, Lautzeichen und Ton entstehen vollständig im Code.

- `nightpass.html`: das ganze Spiel in einer Datei, läuft ohne Internet in jedem aktuellen Browser
- `../public/drift/`: dieselbe Version als installierbare Web-App (nach dem Deploy unter `/drift/`)

Beides wird erzeugt, Änderungen gehören in `src/`:

```bash
npm install
npm test        # Testfahrer fährt alle Autos, trocken und nass, und jedes Duell
npm run build
```

Drei Spielarten: «Drift run» (Zeittore und Punkte; nach Ablauf der Zeit geht es weiter in die Stadt bis zum Parkplatz neben dem Laden, `src/shop.js`), «Infinite» (ohne Uhr und Zeittore, eigene Bestliste; Schluss ist über «Drive home» in der Pause oder wenn das Auto kaputt ist) und «Race» (eins gegen eins gegen einen Bot, Ziel in der Stadt).

Fahrart unter «Settings / Drift» (`free` und `fixed` in `src/physics.js`, `c.fixed` am Auto des Spielers, Gegner fahren immer frei):

New (`free`): Solange Drift gedrückt ist, gibt der Daumen den Winkel stufenlos vor, von ganz links bis ganz rechts. Die Seite wechselt von selbst, sobald der Lenker über die Mitte geht. Das Heck ist träge wie ein Pendel (`turn`, `aim`), darum springt nichts. In die Kurve hinein zieht das Auto wie gewohnt (`pull`, Umkehrung `lock` für die Fahrer am Computer). Auf der Geraden und gegen die Kurve schiebt es nur sanft zur Seite (`soft`), nach einem Umschwung folgt der Weg 1.7 s lang der Strasse (`sway`, `manji`). Jeder weitere Umschwung in Folge (`flick`) zählt mehr Punkte. In der ersten Sekunde eines Drifts nähert sich das Auto der Mauer innen nur weich.

Lenker loslassen bei New (`glide`): Das Auto behält den Winkel und rutscht der Strasse nach, auf der Geraden schnurgerade. In längeren Kurven trägt es einen dabei hinaus. Gibt etwas weniger Punkte je Meter.

Spin (`twirl` in `src/physics.js`): ohne Drift den Lenker abrupt von einem Anschlag zum anderen reissen (höchstens `RIP` = 0,2 s) dreht das Auto einmal ganz herum (360 Grad). Wer den Lenker dort hält, rutscht bei 180 Grad rückwärts, beim Loslassen dreht es fertig. Kommt gleich nach dem Reissen Drift dazu, war es nur Schwung und der Spin bricht ab. Die Geste zählt nur mit Daumen oder Maus (`input.thumb`), auf der Tastatur ist es die Taste E. `spin` ist der Drehwinkel, `head(c)` die Richtung der Nase. Ein 360 dauert gut anderthalb Sekunden (`WHIRL`), dabei schleudert das Auto erst zur einen, dann zur anderen Seite (`fling`), und am Schluss schwingt das Heck nach. Braucht rund 40 km/h, der MadTruck kann es wegen des Anhängers nicht.

Der DeLorean (`src/delo.js`) fährt auf Rädern. Mit dem Knopf «Fly» (Taste F) hebt er auf `HOVER` Meter ab und gleitet über den Verkehr, mit «Land» setzt er wieder auf (`glide` in `src/physics.js`). In der Luft ist er etwas langsamer, dafür gibt es keine Mauern und Regen macht nichts aus.

Zeitsprung (`src/time.js`): Bei 88 Meilen pro Stunde (`JUMP`, 142 km/h) verschwindet er mit zwei Feuerspuren (`vanish` und `appear` in `src/main.js`) und taucht am gleichen Ort in einem anderen Jahr auf, der Reihe nach 1955, 2015, 1885 und 1985 (`ERAS`). Die Kurven bleiben, Landschaft und Himmel wechseln (`Track.shift`). Jeder Sprung gibt 880 Punkte. Danach lädt er 20 Sekunden auf, das zeigt der Balken unter der Jahreszahl neben dem Tacho, grün heisst bereit. Im Himmel-Level wechselt nur der Himmel, mit 40 Sekunden Pause.

Tempo: in den Einstellungen unter «Speed» km/h oder mph, lange Strecken stehen dann in Meilen (`tempo` und `weg` in `src/main.js`). Gerechnet und gespeichert wird immer in Metern.

Zurück in die Garage geht es immer: in der Pause mit «Return to garage» in jeder Spielart (die Punkte bis dahin zählen, ein Rennen verfällt) und beim Ausrollen oder Einparken mit dem gleichen Knopf oben rechts. «Drive home» fährt ausser im Rennen selbst zur Garage.

R32: schwarzes Allrad-Coupé mit vier runden Rückleuchten, der Lack spiegelt (`lack` in `src/fleet.js`, `carMat` in `src/shader.js`). Er fährt wie der dritte Stern vom Pass: knapp hinter AE86 und RX7, im Regen stark, dafür mit kleinem Driftwinkel.

Reihenfolge in der Garage: wie in `CARS` (`src/physics.js`), zuerst die Strassenautos, dann der Twingo, zuletzt der DeLorean mit seinem Special (Knopf «Special» neben «Start run»). Gespeichert wird die `id` des Autos, `carAt` übersetzt ältere Speicherstände mit Nummern.

Skyway (`src/sky.js`), Special des DeLorean. Die ersten 500 m (`TAKE`) fährt er auf Rädern durch die Stadt, dann hebt er ab und fliegt über den Wolken. Die Knoten von `SkyTrack` bleiben am Boden, `lift(s)` ist die Höhe der Flugbahn. In der Luft gibt es keine Mauern und keinen Schaden, Daumen hoch und runter (Pfeiltasten) ändert die Höhe (`soar` in `src/physics.js`), Ringe geben Punkte (100, 200, ... bis 1000 am Stück). Kein Zeitlimit: Pause, «Drive home» geht im Sturzflug zurück in die Stadt zur Garage. Eigener Rekord (`-sky`).

Classic (`fixed`): Der Lenker wählt nur die Seite, das Auto stellt sich von selbst voll quer. Wer ihn in einem Zug hinüberzieht, schwingt das Heck herum (`sweep`, `flick`). Leicht gegenlenken, oder auf der Geraden loslassen, hält den Drift gerade. Voller Gegeneinschlag dreht ihn um.

Explosionen (`fireball`, `Brands` in `src/fx.js`): Blitz, Druckwelle, Feuerball, Feuersäule, schwarzer Rauch und brennende Trümmer. Die Teilchen sind kleine Flächen statt Punkte, weil das iPhone grosse Punkte abschneidet. Im Countdown schalten sich die Scheinwerfer richtig ein (`Flare`), der Schein sitzt in der Mitte der Lampen (`m.lens` in `src/car.js`).

Landschaften (`src/biome.js`, `src/flora.js`): Berg, Kirschblüten, Bambus, Stadt, Strand, Vorstadt (`src/suburb.js`: Häuser, Läden, Wohnblocks, Strommasten, Fussgängerbrücke) und Reisfelder. Jeder Ort geht am Tag und in der Nacht, geschrieben `strand:tag` oder `strand:nacht`. Unter «Settings / Place» schaltet die Liste (`#orte`) für jeden Ort Sonne und Mond einzeln, zuoberst alle auf einmal. Sonne und Mond in den Settings selbst stellen alle gewählten Orte auf Tag oder Nacht. Alle 600 m kommt der nächste (`zones`). In einer gemischten Auswahl kommen die Orte einer Zeit zusammen, mindestens drei am Stück (`BLOCK`), und Tag und Nacht dauern ähnlich lange. Kurven und Punkte sind überall gleich.

Tag (`src/day.js`, `uDay` in `src/shader.js`): `Track.sun(s)` sagt, wie hoch die Sonne steht. Bei gemischten Zeiten geht sie um die Grenze der beiden Orte herum auf oder unter (`DUSK`). Am Strand und ein Stück danach ist die Strecke eben (`Track.calm`), sonst läge das Meer in Kurven über der Strasse. Vor der Stadt am Ziel geht die Sonne unter, dort ist immer Nacht, und die Garage liegt in der Stadt. Am Tag sind Scheinwerfer und Strassenlampen aus, dafür haben die Autos Schatten. Auch 1955 und die Reisfelder vor der Atombombe liegen am Tag. Pixel Art hat dafür eigene Farben (`SUN` in `src/pixel.js`).

Strand (`src/beach.js`) im Stil Frutiger Aero: türkises Meer, Palmen, Sonnenschirme, Segelboote, Delfine, Riesenrad, Regenbogen, Glashäuser, glänzende Hügel und Seifenblasen (`Bubbles`). Dort regnet es nie (`dryBeach` in `src/weather.js`).

Tempo: jedes Bild rechnet genau seine eigene Zeit (`teilen`, `glatte` in `src/main.js`), nie in festen Schritten mit Rest, sonst ruckelt es auch bei 60 Bildern. `regeln` senkt bei langsamen Geräten die Stufe (`STUFEN`, `Real.stufe`) und merkt sie sich. Messen: `tools/leistung` (gleichlauf, regelt, stufen, last, bauzeit, langfahrt).

Unschärfe beim Fahren (`weich`, `schaerfe`, `proben` in `src/main.js`): Auto und nahe Strasse bleiben scharf. DeLorean: `feinNormalen` rechnet die Normalen beim Laden aus der Form, der Schlauch kommt aus `tools/cars/schlauch.py`.

Drohnen-Ansicht (`drohne` in `src/main.js`): folgt der Strasse, taucht unter Galerien ab. Rückwärts: `uVorn` und `dazzle` lassen die Scheinwerfer zur Kamera strahlen.

Filter beim Fahren (`setzFilter` in `src/main.js`, `FARBEN` in `src/lab.js`): ein Filter aus dem Fotomodus oder der eigene Look von dort («Use in game»). Verkehr im Fotomodus aus: `leeren`.

Bremse (`bremse` in `src/main.js`, `druck` und `lastig` in `src/physics.js`): 0 bis 1 statt an/aus, beim Halten steigend, nach oben schieben sofort voll. Leicht gebremst dreht das Auto enger ein.

Einstellungen (`KACHELN` und `options` in `src/main.js`): Kacheln, ein Tipp schaltet zum nächsten Wert. Fahrhilfe unter «Settings / Help» (`HELP`, `guide` und `limit` in `src/physics.js`): Full, Light oder Off.

Fotomodus (`src/photo.js` Kamera, `src/lab.js` Unschärfe, Farben, Filter und Bildformat): alle Regler stehen in `REGLER`. Pixel Art bekommt die Farben vor dem Raster.

Leistung: `tools/leistung/perf.cjs` fährt zwei Mal genau gleich und misst Rechen- und Zeichenzeit, `gleich.py` vergleicht die Bilder. In «Realistic» liegen die Schatten der festen Umgebung in einer gespeicherten Karte (`shade` in `src/real.js`).

Pixel Art ist der Standard, der normale Look ist unter «Settings / Look» (`bild`).

Am Berg (`src/hill.js`) kann jeder 60-m-Abschnitt eine Szene haben: Weiler, Hof mit rot-weissen Tonnen, Rastplatz mit Teehaus, Steinschlag-Galerie oder Schrein (`hill`, `HILL` in `src/biome.js`). Dazu kommen Strommasten und in manchen Kurven erfundene Werbetafeln. Die Häuser kommen aus demselben Bausatz wie in der Vorstadt (`kit` in `src/suburb.js`).

Rastplatz (Berg) und Tankstelle (Vorstadt) liegen links und haben eine echte Einfahrt: `bay` in `src/biome.js` sagt, wie weit die Leitplanke dort zurückweicht, `Track.bay(s)` gibt es an Physik und Kulisse weiter. Wer auf dem Platz bis zum Stillstand bremst, parkt (`rest` in `src/physics.js`): die Uhr steht, an der Tankstelle wird das Auto in höchstens 3.5 s repariert. Lenken oder Drift fährt weiter. Beide kommen nur, wo die Strasse fast gerade ist, davor steht ein Schild.

An der Tankstelle bremst das Auto des Spielers von selbst (`valet`, `arrive` und `park` in `src/physics.js`): Wer auf den Platz fährt oder kurz davor ohne Drift nach links zieht, wird an der Leitplanke vorbei hineingeführt und steht am Schluss gerade vor den Zapfsäulen.

Wetter (`src/weather.js`): klar, Regen oder «Random». Im Wechsel kommt und geht der Regen entlang der Strecke, Tropfen, nasse Strasse, Geräusch und Grip ändern sich weich.

Haarnadeln wie am Pass von Akina (`Track.pins`): ab 720 m, nur am Berg, im Kirschwald und im Bambus, einzeln oder in Ketten, jede mit eigenem Radius (14 bis 33 m), Winkel und eigener Form (`shape`: macht auf, macht zu, doppelter Scheitel). `mood` wechselt zwischen ruhigen und verwinkelten Abschnitten. Auch die übrigen Kurven sind gemischt: Knicke, Schlangenlinien, lange Bögen. `room(i, g)` sagt, wie weit das Gelände neben der Strasse reichen darf, bis die andere Seite der Kurve näher ist. Je Haarnadel gibt es beim nächsten Tor mehr Zeit.

Drei Looks (`localStorage['nightpass.bild']`): `pixel` (`src/pixel.js`), `normal` (Manga) und `retro` (`src/retro.js`), der 2000er-Look wie bei den Rennspielen im Automaten. `uRetro` schaltet in `shader.js` auf Fototexturen, weiches Licht und spiegelnden Lack um, die Muster liegen in einer Kachel (`grit`, `uGrit`). `skin(f)` meldet alles an, was beim Wechsel getauscht wird (Bäume ohne Tusche, Konturen aus, Reifenabdruck). `arcade` gibt Scheiben, Leuchten und Leisten der Autos dort Licht: getönte Scheiben ohne gemalten Innenraum, spiegelndes Lampenglas. `Film` macht danach Leuchten, Bewegungsunschärfe und matte Farben.

Feuer und Explosion (`src/blast.js`): ein eigenes Teilchensystem (`Fire`) mit Flammenzungen, Feuerbällen, die zu Rauch abkühlen, Funken, Schein und Staubring. `bang` ist die Kettenexplosion (Motor, dann Tank mit Feuersäule). `burn` ist das Feuer am Auto: Fahrend brennt nur der Motor, `BAYS` sagt je Auto, wo er sitzt (DeLorean hinten, Kei Truck unter der Ladefläche), und der Wind zieht die Flammen als Schweif nach hinten. Das Wrack brennt ganz.

Fotomodus (`src/photo.js`, `shoot` in `src/main.js`): aus der Pause oder mit der Kamera in der Garage. Alles steht still, ein Finger dreht. Zwei Finger schieben die Kamera frei durch die ganze Welt, Auf- und Zuziehen zoomt und fliegt vor oder zurück (`Eye.roam`), am Computer auch WASD, Q und E. Die Strecke wird um die Kamera herum weitergebaut. Beim Auto bleibt sie vor Häusern und Felswand (`SPACE`), unterwegs gilt `ROAM`. Der Knopf mit dem Auto bringt sie zurück. Bäume drehen sich zur Kamera (`uFace`), und hinter dem Rand der Welt liegt Land (`stage`). Neben dem Gelände läuft der Boden weiter und fällt dann ab (`World.rim`), wo das Meer aufhört, liegt ein Damm (`World.coast`), und die Häuser der Stadt haben Rückwände und Dächer. So sieht die Kamera nie durch die Landschaft. Der Knopf mit Sonne oder Mond (`noon`) schaltet nur für das Foto auf Tag oder Nacht, danach gilt wieder die Zeit der Strecke. Das Bild wird gross gezeichnet und am Handy über das Teilen-Menü gesichert, sonst als Datei.

Vorspann (`src/opening.js`, `overture` und `ground` in `src/main.js`): nur beim Öffnen der App driftet das gewählte Auto nachts die Strasse herunter ins Bild, dazu schlägt der Name ein (`#op`). Es hält genau dort, wo es in der Garage steht, dann fährt die Kamera dorthin. Antippen überspringt ihn. Wer im System weniger Bewegung eingestellt hat, sieht nur Auto und Name. Für Prüfskripte schaltet `localStorage['nightpass.intro'] = false` ihn aus.

Perspektiven (`src/cabin.js`, `ride` in `src/main.js`): Der Kameraknopf neben dem Licht (Taste C) schaltet durch Verfolger, fest hinten über dem Auto, Motorhaube und Fahrer. Die Wahl bleibt gespeichert. `SEATS` sagt je Auto, wo Scheibe, Augen und Kameras sitzen. In der Fahrersicht zeigt `Cabin` ein Cockpit mit Lenkrad und Zeigern, vom eigenen Auto bleibt nur, was vor der Scheibe liegt (`strip`). Start, Ankunft, Garage und Fotomodus zeigen das Auto immer von aussen.

Weit weg vom Start: Zahlen auf der Grafikkarte sind bei 20 km nur noch auf Millimeter genau. Darum hat jedes Netz der Strecke seinen eigenen Nullpunkt (`Buf.mesh` in `src/world.js`), Steigungen im Shader kommen aus `vQ` (Ort ab Kamera) und nie aus `vP`. Prüfen: `tools/weit.cjs` (weisse Punkte) und `tools/tankoben.cjs` (Boden der Tankstelle von oben).

Police Chase (`src/chase.js`, Einstellung «Police», in `src/main.js` heisst sie `cop` und `jagd`): Die Streife holt auf, drängt ab und versperrt vorn den Weg (`copPlan`). Ist sie näher als 13 m, füllt sich der rote Balken, bei weniger als 32 km/h sehr schnell. Voll heisst «Busted». 150 m Vorsprung hängen sie ab, mit der Zeit lässt sie von selbst nach. Danach kommt die nächste, eine Stufe (Heat) stärker, und es gibt Strassensperren (`sperren` in `src/traffic.js`), eine Fahrbahn bleibt immer frei. Im R31 Patrol ist es umgekehrt: Raser verfolgen und stellen (`runnerPlan`). `node test/chase.mjs [autos] [verkehr]` zeigt, wie schwer es für gute, mittlere und schwache Fahrer ist.

Klappscheinwerfer (`box` in `src/fleet.js`): Das Gehäuse wird aus der Form des Deckels abgeleitet. `tools/klappen.cjs` zeigt alle vier Autos offen und zu aus der Nähe. Der Countdown beginnt erst, wenn das erste Bild der Strecke auf der Grafikkarte fertig ist (`bereitet` in `src/main.js`, Prüfung `tools/start.cjs`).

Cockpits (`src/cockpit.js`, Daten in `src/cars/innen.bin`): je Auto der Innenraum des Vorbilds. AE86, FC, Impreza, Miata, Käfer und Twingo stammen aus den Innenräumen der 3D-Dateien (`tools/cars/innen.mjs`: nur was man vom Fahrersitz sieht, Farben aus den Texturen, Licht vorgerechnet mit `licht.mjs`). RX7, R32, Kei Truck, DeLorean und Streifenwagen sind von Hand gebaut (`hand.mjs` mit dem Baukasten `kit.mjs`). `innenpack.mjs` packt alles. `TAFEL` beschreibt die Uhren: Sie müssen vor der Front des Armaturenbretts liegen, sonst verdeckt es sie.

Streifenwagen (`buildStreife` in `src/fleet.js`): Nissan Skyline R31 als Viertürer, von Hand nach Fotos und Werksmassen gebaut (`tools/cars/streife.mjs`, Lampenbild `streife_bild.py`). Der Knopf «Siren» (gleicher Platz wie «Fly», auch Taste F) schaltet Rundumlicht und Sirene (`sirenen` in `src/main.js`, `siren` in `src/audio.js`). `uSir` trägt den Ort des Lichts, `drehlicht` in `src/shader.js` dreht die Strahlen; `rotMat` ist das rote Glas. Beim Gegner und im Verkehr ist die Sirene immer an. Die Schrift auf den Türen gehört zum Vorbild.

Lichtknopf (`flick`): neben der Pause, in der Garage und im Fotomodus, am Computer Taste L. Ohne Knopfdruck schaltet das Licht von selbst: nachts an, am Tag aus. Von Hand geht es zu jeder Zeit an und aus, auch am Tag: mit Schein, Lichtkegel und hellen Rücklichtern. Wer im Fotomodus von Nacht auf Tag wechselt, behält das Licht. Auf dem Foto am Tag leuchten dann auch alle anderen Autos (`others`, `dazzle`): Verkehr, Stau und Gegner. Beim Fahren am Tag bleiben sie ohne Licht. Mit dem nächsten Start gilt wieder das.

Ton (`src/engine.js` rechnet, `src/audio.js` klingt): Jedes Auto hat seinen eigenen Motor (`ENGINES`: Zündfolge, Auspuff, Turbo, Kompressor), aus einzelnen Zündungen berechnet. `Motor` schaltet durch fünf Gänge und reagiert auf Gas, Steigung, Drift und Bremse, die Anzeige im Spiel zeigt dieselbe Drehzahl. `Tyres` macht aus Winkel, Tempo, Nässe und Untergrund Quietschen, Schaben, Zischen oder Knirschen. In der Stadt und in der Galerie hallt es, am Strand nicht.

Automodelle (`src/model.js`, `src/fleet.js`, `src/miata.js`, `src/delo.js`): Form und Lampen kommen aus 3D-Modellen von Sketchfab. Autoren und Lizenzen stehen in `src/cars/README.md` und im Spiel unter «Settings / Credits». `tools/cars` macht aus den GLB-Dateien `src/cars/cars.bin`: `cfg.mjs` ordnet jedes Material einem Teil und einer Farbe zu, `cull.mjs` wirft weg, was man von aussen nie sieht, `conv.mjs` verkleinert auf rund 8000 Dreiecke, `pack.mjs` packt alles in eine Datei. Die Lampen vorn und hinten sind Bilder der Originale (`lampen.js`, `lamps.py`), beim Bremsen glüht das Rot (`pictures`). Klappscheinwerfer sind eigene Teile (`pods`).

Garage: der Tofu Shop (`src/tofu.js`, Umwandler `tools/cars/shop.mjs`) steht in der Stadt am Ende jeder Fahrt, dein Auto parkt in der Einfahrt zwischen den zwei Häusern. In der Garage steht es davor (`SHOW`, `STAND`), beim Ziehen dreht sich das Auto, die Kamera bleibt auf der Strasse (`SEE`, `dreh` in `src/main.js`).

Häuser (`src/houses.js`, Dateien `src/cars/haus.bin` und `haus.webp`, Umwandler `tools/haus`): 16 Gebäude und ein Torii aus 3D-Dateien für Stadt (`FRONT` in `src/city.js`) und Vorstadt (`HOMES`, `SHOPS`, `BLOCKS` in `src/suburb.js`). `place` stellt ein Haus gerade an die Strasse und rückt es in Kurven zurück. Im Bild sind Wände auf .66 gedämpft, Helles leuchtet nachts; die Deckung sagt, was am Tag wieder Glas wird (.75 Fenster, .88 Schaufenster). Material: `cityMat(…, 2)`.

Wald von Akina (`src/wald.js`): dicht wie auf den Luftbildern der GSI, Reihen von vorn nach hinten. Die fernen Hänge sind ein geschlossenes Blätterdach (`dach` in `src/akina.js`, `kronenMat` in `src/shader.js`).

3D-Bäume (`src/baum3d.js`, `baumMat` in `src/shader.js`, gebacken mit `tools/baum3d`): nah stehen in «Realistic» und «2000s» echte Bäume (Poly Haven, CC0), ab `uNah` ein Bild vom gleichen Baum. `board` in `src/world.js` stellt sie automatisch überall hin, wo ein grosser Baum neben der Strasse steht. Pixel bleibt gemalt.

Schluss von Akina (`valley` in `src/akina.js`, Szene `ziel` in `src/hill.js`): die Gerade am Ortseingang von Ikaho mit dem Parkplatz vor dem kleinen Museum und den Autos der Zuschauer, danach dunkle Strasse.

Tankstellen gibt es in den Orten aus `TANKS` (`src/biome.js`), etwa alle 1,2 km eine; `Track.station` sucht je Zone den geradesten Abschnitt mit Platz, `profile` macht die linke Seite dort eben.

Tankstelle (`buildTank` in `src/suburb.js`, Dateien `src/cars/tank.bin` und `tank.webp`, Umwandler `tools/tank`): 886 statt 467 868 Dreiecke, die Einzelheiten sind Fotos des Modells. Ecken mit vierfacher Farbe gelten im Material `cityMat(…, 2)` als beleuchtet, Ecken mit Blau 0 sind Boden mit eigener Helligkeit und eigenem Licht. `uDach` wirft das Dachlicht in «Realistic» auf die Autos.

Akina (`src/akina.js`): die echte Präfekturstrasse 33 am Haruna im Massstab 1:1, unter «Settings / Race» statt «Random road». Mittellinie und Laserhöhen kommen von der GSI (`tools/cars/haruna1_hol.py` holt die Strassen, `haruna2_weg.py` zieht den Weg vom See nach Ikaho und fragt die Höhen ab, `haruna3_bau.py 1500` macht daraus `ROUTE`, `haruna4_dem.py` das Gelände `DEM`). Nur Kehren unter 13,6 m Radius sind aufgeweitet, höchstens 3 m neben der echten Strasse. Die Strecke kommt immer wieder an sich selbst vorbei, darum sucht `room` den Platz neben der Strasse in der ganzen Karte, `ridge` in `src/world.js` baut das Gelände zwischen zwei Strassen, `hill` legt unter alles einen durchgehenden Berg, damit nirgends ein Loch zu sehen ist, und `near` lädt die Strasse nebenan mit. Tag oder Nacht kommt von den gewählten Orten, die Bestzeit wird getrennt gespeichert.

Look «Realistic» (`src/real.js`, Lichtrechnung der Materialien in `src/realglsl.js`): Szene in echter Helligkeit (HDR), beleuchtet von echten HDRI (Poly Haven, CC0, aufbereitet mit `tools/hdri/env.py`: Tag, bedeckt, Abendrot, Mondnacht, Stadt bei Nacht). Jedes Material hat eigene Rauheit, feine Unebenheiten aus der Kachel `uGrit`, Blätter lassen Licht durch. Danach folgen Schattenkarte, Verdeckung in Ecken (`ao`), Spiegelungen auf Nassem (`ssr`), Licht in der Luft (`vol`), Leuchten, Bewegungsunschärfe (halbe Belichtung, das eigene Auto bleibt scharf) und Film-Finish. Umgeschaltet wird mit `looks` (setzt `REAL` in allen Materialien). In der Konsole schaltet `nightpass.state.real.off = { ao: true }` einen Effekt aus und `.only = 'schatten'` alle anderen (Namen: schatten, ao, spiegel, luft, bewegung, leuchten, film).

Echte Bäume und Oberflächen (`src/natur.js`, Bilder in `src/natur`, Umwandler `tools/natur`): Tannen, Laubbäume, Büsche und Gras sind von 3D-Modellen von Poly Haven (CC0) abfotografiert, als Farbe und als Normale mit Verdeckung. `PICK` in `src/realglsl.js` macht aus den drei gemalten Tafeln sechs Bäume und zwei Büsche, die Kirschbäume sind umgefärbte Laubbäume. Asphalt, Gras, Fels und Steinmauer sind Fotos mit Normale und Rauheit (`relief`). Geladen wird das erst, wenn «Realistic» gewählt ist. Auspuffflamme: `Flame` in `src/fx.js`, eine Fläche entlang des Strahls und eine zur Kamera.

Strand: in Pixel und 2000s aus `src/beach.js` (Glas, Blasen), in «Realistic» aus `src/kueste.js` mit 3D-Palmen (`palme`), Dünengras und normalen Häusern. `gemalt` und `echtNur` in `src/shader.js` schalten die Teile je Look. Bilder dazu macht `tools/natur/strand.py`. Himmel: `tools/hdri/himmel.py` speichert Verlauf und Wolken getrennt, `unpack` in `src/real.js` setzt sie feiner als mit 8 Bit zusammen.

Höhe auf dem iPhone: `resize` misst `#mass` statt `innerHeight`, denn iOS meldet mitten im Spiel falsche Werte. Nachgestellt in `tools/natur/balken.cjs`.

Tageslicht: Helligkeit, Kontrast und Farbe sind an Standbildern echter Fahrszenen abgeglichen (`tools/natur/messen.py` misst Helligkeit, Sättigung, Strasse, Grün, Himmel). Hohes Gras am Strassenrand (`wildMat`) und das Wolkenmeer im Geheimlevel (`meerMat`, `wolkenmeer` in `src/sky.js`) gibt es nur in «Realistic», `gemalt` blendet dort die gemalten Wolken aus.

Tempo: ist das Gerät zu langsam, rechnet «Realistic» mit weniger Bildpunkten (`fluid` in `src/main.js`). Gemessen bei 390 x 844 auf dem Prozessor, vom langsamsten zum schnellsten: Schatten 93 ms, Bewegungsunschärfe 51, Verdeckung 14, Spiegelungen 10, Leuchten 7, Film 6, Licht in der Luft 5, die Szene selbst 322. Auf einer Grafikkarte ist alles viel schneller, es zählt das Verhältnis. Die Schatten brauchten zuerst 600 ms: jetzt zeichnet die Schattenkarte mit einem leeren Material (`casters`).

Verkehr (`src/traffic.js`, Modelle in `src/truck.js`, Plakate auf dem Kastenwagen in `src/img/ads.webp`): Autos kommen rechts entgegen und fahren links langsamer in die gleiche Richtung, nicht im Rennen. Zwei von fünf sind weisse Kastenwagen, dazu blaue Mini-Pritschen (`FLEET` in `src/physics.js`) und die anderen Autos aus der Garage, der DeLorean nie. Unter «Settings / Traffic» Off, Low (knapp 2 Autos pro Kilometer), Medium (gut 4) oder High (gut 7, bis zu fünf zugleich). Es bleibt immer eine Fahrbahn frei (`fair`). Nur bei High gibt es selten, etwa alle 4 km, einen Stau auf einer der beiden Fahrbahnen (`JAM`, gezeichnet von `src/crowd.js`), die Warnung oben sagt die freie Seite. Ein harter Zusammenstoss macht bis 42 % Schaden, danach raucht der Motor. Raucht er schon vorher, explodiert das Auto bei einem Frontalunfall und der Lauf ist zu Ende. Bei einem leichteren Unfall fängt es Feuer und fährt brennend zur Garage.

Schaden: Aufpralle summieren sich (`harm` in `src/physics.js`). Ab 40 % raucht der Motor, bei 100 % fährt das Auto im Notlauf zur Garage, im Rennen ins Ziel. Gefahren wird links, das Lenkrad ist rechts. Der Miata schliesst bei Regen das Verdeck.

Autowerte stehen in `src/physics.js` (`CARS`), Aussehen in `src/car.js` (Schrift in `src/font/`), Streckenaufbau in `src/track.js`, Gegner und Rennablauf in `src/race.js`, die Stadt in `src/city.js`. `node test/duel.mjs` zeigt, wie ausgeglichen die Duelle sind.

Der Zeitsprung des DeLorean geht nur auf Rädern (`flux` in `main.js`), nicht in der Luft und nicht im Skyway. `thrust(k)` in `src/delo.js` lässt Licht aus den Düsen schiessen.