# DXF Coordinate Forge

[English](README.md) · **Deutsch** · [App öffnen](https://dxf-coordinate-forge.netlify.app/)

Die App prüft und bereinigt DXF-Dateien lokal im Browser. Quelle und Ziel sind unabhängig wählbar. Der [Katalog](catalog.json) enthält 78 projizierte Koordinatensysteme.

## Ablauf

1. DXF bis 25 MB öffnen. Beim ersten Start lädt der Browser die CAD-Laufzeit von jsDelivr. Die Datei bleibt lokal. Die optionale OSM-Karte übermittelt den sichtbaren Kartenausschnitt an den Kartenanbieter.
2. Quelle und Ziel prüfen. Hinweise im Dateinamen und Wertebereiche liefern einen Vorschlag. Bei UTM ohne Zonenangabe ist 32 voreingestellt. Für 25833 → 25832 oder die Gegenrichtung beide Systeme ausdrücklich wählen.
3. Dubletten prüfen. Weitere Kopien sind standardmäßig abgewählt, auch über Layer hinweg. Gruppen, Punkte und einzelne Objekte lassen sich ausschließen. Für reine Bereinigung dasselbe System als Quelle und Ziel wählen.
4. Transformieren, Auslassungen und Vorschau prüfen, neue DXF und JSON-Bericht herunterladen. Der Export enthält den Modellbereich. Blöcke werden aufgelöst, Kurven angenähert. Layouts und nicht unterstützte Objekte entfallen. R2000 hat zusätzliche Einschränkungen bei Farben und Netzen.

## Lokale Zeichnungen

In Schritt 02 „Lokales XY · Passpunkte“ und das Zielsystem wählen. Bei `lok_KS` im Dateinamen wird dieser Modus vorgeschlagen. Links im Plan und rechts auf der Karte denselben Punkt wählen oder vermessene Koordinaten in Metern eingeben. Mindestens zwei weit auseinanderliegende Paare übernehmen. Die 2D-Helmert-Transformation bestimmt Verschiebung, Drehung und einen einheitlichen Maßstab. Der Maßstab lässt sich auf 1 festhalten. Im voreingestellten 2D-Modus bleiben Höhen unverändert.

Für **2D + Höhenversatz** beide Höhen je Paar angeben. Der Mittelwert aus Zielhöhe minus Quellhöhe verschiebt alle Höhen, auch Z = 0. **3D-Helmert** bestimmt räumliche Drehung, Verschiebung und einheitlichen Maßstab aus mindestens drei nicht kollinearen XYZ-Paaren. Möglichst gut verteilte Punkte verwenden. Der Punktfang liest die DXF-Höhe. Gemessene Zielhöhen in Metern mit einheitlichem Höhenbezug eintragen. Kartenklicks liefern nur XY. Beide Verfahren führen keinen Höhenbezugswechsel aus. ΔZ entspricht berechneter minus gemessener Höhe. RMS XY und RMS Z schließen Kontrollpunkte aus.

Vorschau prüfen und möglichst ein drittes Paar mit „Nur Kontrolle“ zurückhalten. Seine Abweichung geht weder in die Berechnung noch in den RMS ein. Zwei Paare können auch bei falscher Lage perfekt passen. Kartenklicks sind Näherungen. Ein Zielwechsel löscht die Zuordnung. DXF und JSON-Bericht herunterladen, um Ergebnis und Passpunkte zu sichern.

## DXF- und Kartenviewer

In der Vorprüfung zeigt die Karte eine Stichprobe der Objektgrenzen und Ankerpunkte. Blau steht für ausgewählte, Rot für ausgeschlossene Objekte. Du kannst einzelne Gruppen fokussieren oder alle vergleichen. Gruppen ohne plausible Kartenlage bleiben im Plan sichtbar. Der OpenStreetMap-Schalter gilt für beide Viewer.

Das Raster zeigt oben die Ostwerte, rechts die Nordwerte und unten den Abstand im jeweiligen Koordinatensystem. Der Abstand folgt dem Zoom. Über „Raster“ lässt sich der Rahmen ausblenden.

Nach dem Einlesen erscheint die Quelle, nach der Umrechnung das Ergebnis. Zwischen beiden Ansichten kannst du wechseln. „Plan“ zeigt die DXF ohne Kartenprojektion, „Karte“ die georeferenzierte Lage. „Alles zeigen“ passt den Ausschnitt an die sichtbaren Objekte an. Vollbild, Beschriftungen und einzelne Layer verändern nur die Ansicht. „Nur Auswahl“ folgt der Exportauswahl.

Die Vorschau zeigt bis zu 50.000 Geometrien. Die Quelle zeigt unter anderem Punkte, Linien, Bögen, Flächen und Texte. Ausgelassene Objekte wie Blockreferenzen werden gezählt. Im Ergebnis erscheinen auch aufgelöste Blöcke. Die DHDN-Quellansicht nutzt BeTA2007. Bei eigenem Gitter das Ergebnis prüfen.

OpenStreetMap lässt sich vor dem Import abschalten. Für Bayern steht die ALKIS-Parzellarkarte mit vier Darstellungen und eigener Deckkraft zur Verfügung. Aktive Kartendienste erhalten IP-Adresse und Ausschnitt. Quellen sind [OpenStreetMap](https://www.openstreetmap.org/copyright) und die [Bayerische Vermessungsverwaltung](https://www.ldbv.bayern.de/produkte/weitere/opendata.html) unter [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0).

## Geodäsie

X ist der Ostwert, Y der Nordwert in Metern. Bei DHDN-Datumswechseln verwendet die App BeTA2007 oder ein passendes eigenes NTv2-Gitter. BeTA2007 bietet geotopografische Genauigkeit im Dezimeterbereich. Historische Näherungen können um Meter abweichen. Gültigkeitsgebiet und unabhängige Kontrollpunkte prüfen.

DB_REF und DHDN sind anhand der Werte allein nicht unterscheidbar. Für die Bahn DB_REF GK2–5 wählen (EPSG 5682–5685, sieben Parameter). Dateinamen mit EPSG 9928–9935 wählen nur den horizontalen Anteil. Z bleibt unverändert. Eine GNTRANS-Höhenumrechnung ist nicht enthalten.

## Entwicklung

Mit `npm ci` installieren und mit `npm run dev` starten. `npm test` prüft unter anderem die WebAssembly-Laufzeit. `npm run build` erzeugt die statischen Dateien in `dist/`. Die [englische Anleitung](README.md#tests) beschreibt die Python-Tests. [Lizenz](LICENSE) und [Drittanbieter](public/THIRD-PARTY-NOTICES.txt).

## Mehrere DXFs und Sammelexport

Dateien gleichzeitig oder nacheinander hinzufügen. Das Auge neben jedem Dateinamen steuert die Sichtbarkeit in Plan und Karte. Im Converter wählt ein Klick auf den Dateinamen die Zeichnung zur Bearbeitung. Der Sammelexport berücksichtigt ihre jeweilige Objektauswahl.

DATAflor-Objekte vom Typ `DFDTMVISPOINT` mit eindeutiger XYZ-Position werden beim Sammelexport zu normalen 3D-Punkten. Koordinatengleiche Punkte bleiben erhalten. Die grafische Höhenbeschriftung wird nicht übernommen.

Unter „Sammelexport“ mindestens zwei Dateien anhaken, ein gemeinsames Ziel-CRS wählen und „DXFs zusammenführen“ starten. Die Auswahl ist unabhängig von der Sichtbarkeit. Lokale Zeichnungen zuerst über Passpunkte zuordnen. Dateien mit unterschiedlichen Höhenbezügen vorher abgleichen.

Das Ergebnis ist eine R2018-Modellraum-DXF in Metern. Präfixe wie `D01$0$` trennen gleichnamige Layer der Quelldateien. Der JSON-Bericht ordnet Kennungen und Auslassungen den Dateien zu. Es findet keine dateiübergreifende Dublettensuche statt.

In Karte und Plan zeigt der Mauszeiger bis sieben Pixel neben sichtbarer DXF-Geometrie Datei, Layer, Objekttyp und horizontale XY-Länge. Geschlossene Umrisse zeigen Umfang und Fläche. Näherungswerte sind mit ≈ markiert.

Bei 3D-Polylinien zeigt die Mausinfo zusätzlich die räumliche Gesamtlänge und die interpolierte Höhe am nächsten Punkt des Segments. Die Steigung in Zeichenrichtung beträgt 100 × ΔZ / horizontale Segmentlänge. Senkrechte Segmente zeigen den Höhenbereich und einen Strich für die Steigung. Alle Angaben gelten für Zeichnungen in Metern.

## Versionierung

Die Version folgt dem Schema `JJ.MM.Hauptversion.Subversion` (aktuell `26.12.1.3`). Kleine Funktionen und Fehlerkorrekturen erhöhen die Subversion. Große Funktionen oder eine ausdrückliche Anweisung erhöhen die Hauptversion und setzen die Subversion auf 0. Ein Push allein ändert die Version nicht.
