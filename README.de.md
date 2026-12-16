# DXF Coordinate Forge

[English](README.md) · **Deutsch** · [App öffnen](https://dxf-coordinate-forge.netlify.app/)

Die App prüft und bereinigt DXF-Dateien lokal im Browser. Quelle und Ziel sind unabhängig wählbar. Der [Katalog](catalog.json) enthält 78 projizierte Koordinatensysteme.

## Ablauf

1. DXF bis 25 MB öffnen. Beim ersten Start lädt der Browser die CAD-Laufzeit von jsDelivr. Die Datei bleibt lokal. Die optionale OSM-Karte übermittelt den sichtbaren Kartenausschnitt an den Kartenanbieter.
2. Quelle und Ziel prüfen. Hinweise im Dateinamen und Wertebereiche liefern einen Vorschlag. Bei UTM ohne Zonenangabe ist 32 voreingestellt. Für 25833 → 25832 oder die Gegenrichtung beide Systeme ausdrücklich wählen. Lokale Systeme vorab georeferenzieren.
3. Dubletten prüfen. Weitere Kopien sind standardmäßig abgewählt, auch über Layer hinweg. Gruppen, Punkte und einzelne Objekte lassen sich ausschließen. Für reine Bereinigung dasselbe System als Quelle und Ziel wählen.
4. Transformieren, Auslassungen und Vorschau prüfen, neue DXF und JSON-Bericht herunterladen. Der Export enthält den Modellbereich. Blöcke werden aufgelöst, Kurven angenähert. Layouts und nicht unterstützte Objekte entfallen. R2000 hat zusätzliche Einschränkungen bei Farben und Netzen.

## Geodäsie

X ist der Ostwert, Y der Nordwert in Metern. Bei DHDN-Datumswechseln verwendet die App BeTA2007 oder ein passendes eigenes NTv2-Gitter. BeTA2007 bietet geotopografische Genauigkeit im Dezimeterbereich. Historische Näherungen können um Meter abweichen. Gültigkeitsgebiet und unabhängige Kontrollpunkte prüfen.

DB_REF und DHDN sind anhand der Werte allein nicht unterscheidbar. Für die Bahn DB_REF GK2–5 wählen (EPSG 5682–5685, sieben Parameter). Dateinamen mit EPSG 9928–9935 wählen nur den horizontalen Anteil. Z bleibt unverändert. Eine GNTRANS-Höhenumrechnung ist nicht enthalten.

## Entwicklung

Mit `npm ci` installieren und mit `npm run dev` starten. `npm test` prüft unter anderem die WebAssembly-Laufzeit. `npm run build` erzeugt die statischen Dateien in `dist/`. Die [englische Anleitung](README.md#tests) beschreibt die Python-Tests. [Lizenz](LICENSE) und [Drittanbieter](public/THIRD-PARTY-NOTICES.txt).
