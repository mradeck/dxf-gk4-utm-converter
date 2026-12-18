import { useRegistrationPreview } from "./multiPreview";
import { RegistrationEditor } from "./RegistrationEditor";
import { solve, type Registration } from "./controlPoints";
import { DxfMerge, DrawingEye } from "./DxfMerge";
import { systems, fileDirection, keys, label } from "./crs";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownToLine,
  ArrowRight,
  Check,
  FileCode2,
  FileSearch,
  Layers,
  ShieldCheck,
  Upload,
  X,
  TriangleAlert,
  ExternalLink,
  LoaderCircle,
} from "lucide-react";
import { CadViewer, type Preview } from "./CadViewer";
import "@fontsource-variable/inter";
import "leaflet/dist/leaflet.css";
import "./style.css";
import { PreflightPanel } from "./PreflightPanel";
import {
  AppFooter,
  CHROME_TEXT,
  ChromeDialogs,
  HeaderInfoActions,
  type ChromeDialog,
  FlagDE,
  FlagGB,
  ThemeIcon,
  applyThemeMode,
  initialLang,
  initialTheme,
  nextTheme,
  saveLang,
  type ThemeMode,
} from "./AppChrome";
import {
  initialSelection,
  selectedEntries,
  type Inventory,
  type Selection,
  type Audit,
} from "./selection";

type Issue = { type: string; handle: string; layer: string; message: string };
type Report = Preview & {
  version: string;
  direction: Direction;
  counts: Record<string, number>;
  layers: string[];
  dxfVersion: string;
  warnings: Record<string, number>;
  blockers: Issue[];
  omitted: (Issue & { id: string; category: string })[];
  audit: Audit;
  requiresConfirmation: boolean;
  successfulSources: number;
  failedSources: number;
  selectedOmissions: number;
  outputEntities: number;
  evaluations: number;
  sourceBounds: number[] | null;
  targetBounds: number[] | null;
  geographicBounds?: [number[], number[]];
  grid: null | { from: string; to: string; subgrids: number; sha256: string };
  samples: { source: number[]; target: number[] }[];
};
type Direction = string;
const VERSION = "26.12.1.2";
const authority =
  "https://www.ldbv.bayern.de/vermessung/utm_umstellung/trans_geofach.html";
const dict = {
  de: {
    subtitle: "Koordinaten für CAD-Pläne",
    chip: "DXF bleibt lokal · OSM-Karte online",
    goodToKnow: "Gut zu wissen",
    eyebrow: "GK · UTM · DB_REF · LOKAL IM BROWSER",
    title: "Neue Koordinaten.",
    title2: "Dein Plan bleibt deiner.",
    intro:
      "DXF prüfen, bereinigen und zwischen deutschen Koordinatensystemen umrechnen. Quelle und Ziel in Schritt 02 wählen.",
    source: "Ausgangssystem",
    target: "Zielsystem",
    local: "Kein Datei-Upload",
    model: "Nur Modellbereich",
    height: "Z bleibt unverändert",
    file: "Deine DXF-Datei",
    step1: "Datei auswählen & prüfen",
    drop: "DXF hier ablegen",
    browse: "oder Datei auswählen",
    fileHint: "ASCII & binäre DXF · bis 25 MB",
    demo: "Mit Beispielplan ausprobieren",
    step2: "Transformation festlegen",
    stepPreflight: "Vorprüfung & Auswahl",
    flow: "Ablauf",
    nextLabel: "Nächster Schritt",
    next1a:
      "DXF-Datei in Schritt 01 ablegen oder auswählen – oder den Beispielplan ausprobieren.",
    next23:
      "Schritt 02: Vorauswahl kontrollieren (standardmäßig ist alles ausgewählt). Danach in Schritt 03 auf „Auswahl transformieren“ klicken.",
    next4:
      "Schritt 04: Ergebnis in der Vorschau kontrollieren und „DXF herunterladen“ klicken.",
    nextBlocked:
      "Export gesperrt: Prüfmeldungen in Schritt 04 beachten, Eingaben korrigieren und erneut prüfen.",
    lockedPreflight:
      "Erscheint, sobald die Datei in Schritt 01 mit „Datei prüfen“ eingelesen wurde.",
    lockedTransform:
      "Verfügbar nach der Vorprüfung. Das Gitter kann bereits jetzt gewählt werden.",
    lockedResult: "Erscheint nach „Auswahl transformieren“ in Schritt 03.",
    method: "Transformationsgitter",
    beta: "BeTA2007 · deutschlandweit · in der App enthalten",
    custom: "Eigenes NTv2-Gitter (.gsb)",
    grid: "Gitterdatei auswählen",
    gridHint: "Bessel/DHDN → GRS80/ETRS89 · bis 256 MB",
    tolerance: "Kurven-Segmentierung",
    format: "DXF-Format der Ausgabe",
    formatHelp:
      "R2018 ist der Standard. R2000 (AutoCAD 2000) für ältere CAD-, GIS- oder Vermessungsprogramme: True-Color-Farben werden dort auf die nächstliegende der 255 AutoCAD-Farben abgebildet, Transparenz entfällt, MESH-Netze sind nicht darstellbar und werden mit Hinweis ausgelassen.",
    analyze: "Auswahl transformieren",
    inspecting: "Objekte zählen und räumliche Gruppen prüfen …",
    cancel: "Abbrechen",
    runtime: "Browser-Rechenkern wird geladen …",
    libraries: "CAD- und Geodäsie-Bibliotheken werden geladen …",
    processing: "Geometrien prüfen und transformieren …",
    initialLoad:
      "Beim ersten Start werden Bibliotheken vom CDN geladen. Deine DXF- und Gitterdateien verlassen den Browser nicht.",
    notice: "Das richtige Gitter entscheidet über die Genauigkeit.",
    betaNotice:
      "BeTA2007 ist für Geotopographie gedacht: Dezimeterbereich, keine zugesicherte Katastergenauigkeit.",
    customNotice:
      "Ein eigenes Gitter verbessert die Genauigkeit nur, wenn es fachlich zu deinen Ausgangsdaten passt. Die App prüft das Format, nicht die vermessungstechnische Qualität.",
    authority: "Hinweise des Landesamts",
    retired:
      "BY-KanU wird seit Ende 2024 vom LDBV nicht mehr bereitgestellt. Vorhandene Gitter nur mit geklärter Eignung und Nutzungsberechtigung einsetzen.",
    ready: "Prüfung abgeschlossen",
    blocked: "Export gesperrt",
    entities: "Quellobjekte",
    layers: "Layer",
    exportObjects: "Exportobjekte",
    duplicatesRemoved: "Objekt-Duplikate entfernt",
    report: "Prüfprotokoll",
    download: "DXF herunterladen",
    noCrs: "Bitte in Schritt 02 das Quellsystem wählen.",
    summary: "Ergebnis prüfen & herunterladen",
    changes: "Was sich beim Export ändert",
    technical: "Technische Prüfmeldungen",
    support: "Unterstützung & Grenzen",
    more: "Weitere Apps",
    contact: "Hilfe / Bugreport / Kontakt",
    imprint: "Impressum",
    made: "Ein Werkzeug von Michael Radeck",
    privacy: "Lokal verarbeitet. Keine Analyse-Tracker.",
    methodHelp:
      "EPSG beschreibt das Koordinatensystem, nicht das konkrete Transformationsverfahren. NTv2 enthält ortsabhängige Verschiebungen zwischen DHDN und ETRS89. Objekte außerhalb der Gitterabdeckung werden ausgelassen und im Protokoll aufgeführt. UTM → GK4 nutzt dasselbe Gitter in Gegenrichtung. Es gibt keinen stillen Ersatz durch eine ungenauere Methode.",
    toleranceHelp:
      "Bögen, Kreise, Splines und Polylinien werden als 3D-Polylinien exportiert. Die Einstellung steuert die Segmentierung (Standard 5 mm); sie ist keine Aussage zur absoluten Lagegenauigkeit. Geraden werden bei Bedarf zusätzlich unterteilt. Flächen und Netze behalten ihre Topologie; ihre Innenflächen werden nicht verdichtet.",
    fileHelp:
      "Vollständige Meterkoordinaten mit X als Ostwert und Y als Nordwert. Lokale Systeme in Schritt 02 über Passpunkte zuordnen.",
    crsHelp:
      "UTM mit oder ohne Zonenpräfix auswählen. DB_REF explizit wählen. Keine Höhenumrechnung.",
    limits:
      "Unterstützt: Punkte, Linien, 2D-/3D-Polylinien, Bögen, Kreise, Ellipsen, Splines, Texte, ebene Schraffuren, 3D-Flächen/Netze, gleichmäßig skalierte Blöcke sowie darstellbare Bemaßungen/Multileader. Nicht sicher übertragbare Objekte werden protokolliert und nach Bestätigung ausgelassen, etwa XREF, Proxy-/ACIS-Objekte, breite Polylinien, XCLIP und gespiegelte/ungleichmäßig skalierte Blöcke. Ein betroffener Block wird vollständig ausgelassen. Falsche Einheiten, ungültige Gitter, unlesbare Dateien oder fehlerhafte/leere Ausgaben bleiben gesperrt. Keine DWG-Dateien.",
    modelHelp:
      "Es entsteht eine neue DXF (R2018 oder wahlweise R2000) mit Modellbereich, Layern, Linientypen und Textstilen. Papierlayouts, Viewports, Abhängigkeiten, benutzerdefinierte Metadaten und editierbare Block-/Bemaßungslogik werden nicht übernommen. Texte und Bemaßungszahlen werden nicht inhaltlich neu berechnet. CAD-Schriften müssen im Zielprogramm vorhanden sein.",
    newGrid: "Eigenes Gitter erstellen?",
    newGridText:
      "Ein belastbares lokales Gitter benötigt identische Punkte mit bekannten GK- und UTM-Koordinaten sowie unabhängige Kontrollpunkte. Eine feinere Rasterung von BeTA2007 erzeugt keine höhere Genauigkeit. Diese Version importiert Gitter; sie leitet keine neuen Gitter ab.",
    error: "Die Datei konnte nicht verarbeitet werden.",
    warningIntro:
      "Kein verlustfreier CAD-Roundtrip. Vor produktiver Verwendung in CAD öffnen und mit unabhängigen Kontrollpunkten prüfen.",
    app: "DXF Coordinate Forge",
    readyHint:
      "Die unterstützte Geometrie ist als neue DXF zum Herunterladen bereit.",
    invalidHint:
      "Ein grundlegender Fehler verhindert eine sichere Ausgabe. Bitte die aufgelisteten Prüfmeldungen beachten. Einzelne Objektfehler allein sperren den übrigen Export nicht.",
    noSource: "Bitte zuerst eine DXF-Datei auswählen.",
    missingGrid: "Bitte eine NTv2-Gitterdatei auswählen.",
    gridLarge:
      "Gitter größer als 256 MB. Bitte einen kleineren regionalen Ausschnitt verwenden.",
    fileLarge: "Die DXF-Datei darf maximal 25 MB groß sein.",
    reset: "Zurücksetzen",
    supportMail: "E-Mail öffnen",
    mailHint:
      "Öffnet dein E-Mail-Programm. Keine DXF-Datei wird automatisch angehängt.",
    reference: "Koordinaten-Stichprobe",
    noPreview: "Für diese Objekte ist keine Linienvorschau verfügbar.",
  },
  en: {
    subtitle: "Coordinates for CAD drawings",
    chip: "DXF stays local · OSM map online",
    goodToKnow: "Good to know",
    eyebrow: "GK · UTM · DB_REF · IN YOUR BROWSER",
    title: "New coordinates.",
    title2: "Your drawing stays yours.",
    intro:
      "Inspect and clean DXF files and transform between German coordinate systems. Choose source and target in step 02.",
    source: "Source system",
    target: "Target system",
    local: "No file upload",
    model: "Model space only",
    height: "Z stays unchanged",
    file: "Your DXF file",
    step1: "Choose & inspect a drawing",
    drop: "Drop your DXF here",
    browse: "or choose a file",
    fileHint: "ASCII & binary DXF · up to 25 MB",
    demo: "Try the sample drawing",
    step2: "Set the transformation",
    stepPreflight: "Preflight & selection",
    flow: "Workflow",
    nextLabel: "Next step",
    next1a: "Drop or choose a DXF file in step 01 – or try the sample drawing.",
    next23:
      "Step 02: review the preselection (everything is selected by default). Then click “Transform selection” in step 03.",
    next4: "Step 04: check the result in the preview and click “Download DXF”.",
    nextBlocked:
      "Export blocked: review the messages in step 04, fix the input and inspect again.",
    lockedPreflight:
      "Appears once the file has been read with “Inspect file” in step 01.",
    lockedTransform:
      "Available after the preflight. You can already choose the grid now.",
    lockedResult: "Appears after “Transform selection” in step 03.",
    method: "Transformation grid",
    beta: "BeTA2007 · Germany · bundled with the app",
    custom: "Custom NTv2 grid (.gsb)",
    grid: "Choose grid file",
    gridHint: "Bessel/DHDN → GRS80/ETRS89 · up to 256 MB",
    tolerance: "Curve segmentation",
    format: "Output DXF format",
    formatHelp:
      "R2018 is the default. R2000 (AutoCAD 2000) for older CAD, GIS or surveying software: true colours are mapped to the nearest of the 255 AutoCAD colours, transparency is dropped, and MESH entities cannot be stored and are omitted with a note.",
    analyze: "Transform selection",
    inspecting: "Counting objects and checking spatial groups …",
    cancel: "Cancel",
    runtime: "Loading the browser runtime …",
    libraries: "Loading CAD and geodesy libraries …",
    processing: "Checking and transforming geometry …",
    initialLoad:
      "The first run loads libraries from a CDN. Your DXF and grid files never leave your browser.",
    notice: "The right grid determines accuracy.",
    betaNotice:
      "BeTA2007 targets geotopographic data: decimetre-level accuracy, not assured cadastral accuracy.",
    customNotice:
      "A custom grid only improves accuracy when it matches the source data. This app validates its format, not its surveying quality.",
    authority: "Surveying authority guidance",
    retired:
      "The LDBV stopped providing BY-KanU at the end of 2024. Only use existing grids if their suitability and usage rights are established.",
    ready: "Inspection complete",
    blocked: "Export blocked",
    entities: "Source entities",
    layers: "Layers",
    exportObjects: "Output entities",
    duplicatesRemoved: "Object duplicates removed",
    report: "Inspection report",
    download: "Download DXF",
    noCrs: "Select a source CRS in step 02.",
    summary: "Check result & download",
    changes: "What changes during export",
    technical: "Technical inspection messages",
    support: "Support & limitations",
    more: "More apps",
    contact: "Help / bug report / contact",
    imprint: "Legal notice",
    made: "A tool by Michael Radeck",
    privacy: "Locally processed. No analytics trackers.",
    methodHelp:
      "EPSG identifies a coordinate system, not the specific transformation operation. NTv2 stores location-dependent shifts between DHDN and ETRS89. Objects outside grid coverage are omitted and listed in the report. UTM → GK4 applies the same grid in reverse. There is no silent fallback to a less accurate method.",
    toleranceHelp:
      "Arcs, circles, splines and polylines are exported as 3D polylines. This setting controls segmentation (default 5 mm), not absolute positional accuracy. Lines are subdivided where needed. Faces and meshes retain their topology; their interiors are not densified.",
    fileHelp:
      "Use metres, X east and Y north. Match local coordinates using control points in step 02.",
    crsHelp:
      "UTM mit oder ohne Zonenpräfix auswählen. DB_REF explizit wählen. Keine Höhenumrechnung.",
    limits:
      "Supported: points, lines, 2D/3D polylines, arcs, circles, ellipses, splines, text, horizontal hatches, 3D faces/meshes, uniformly scaled blocks and renderable dimensions/multileaders. Objects that cannot be safely converted are reported and omitted after confirmation, including XREF, proxy/ACIS objects, wide polylines, XCLIP and mirrored/non-uniform blocks. An affected block is omitted entirely. Wrong units, invalid grids, unreadable files and invalid/empty outputs still block export. No DWG files.",
    modelHelp:
      "Creates a new DXF (R2018 or optionally R2000) containing model space, layers, line types and text styles. Paper layouts, viewports, dependencies, custom metadata and editable block/dimension logic are not retained. Text content and dimension labels are not recalculated. CAD fonts must be available in the target program.",
    newGrid: "Create a custom grid?",
    newGridText:
      "A reliable local grid requires common points with known GK and UTM coordinates, plus independent check points. Resampling BeTA2007 more finely does not improve accuracy. This version imports grids; it does not derive new grids.",
    error: "The file could not be processed.",
    warningIntro:
      "Not a lossless CAD round trip. Open the result in CAD and check independent control points before production use.",
    app: "DXF Coordinate Forge",
    readyHint: "Supported geometry is ready to download as a new DXF.",
    invalidHint:
      "A fundamental error prevents safe output. Review the listed messages. Individual object failures alone do not block the remaining export.",
    noSource: "Please select a DXF file first.",
    missingGrid: "Please select an NTv2 grid file.",
    gridLarge: "Grid exceeds 256 MB. Please use a smaller regional extract.",
    fileLarge: "DXF files must not exceed 25 MB.",
    reset: "Reset",
    supportMail: "Open email",
    mailHint:
      "Opens your email application. No drawing is automatically attached.",
    reference: "Coordinate sample",
    noPreview: "No line preview available for these entities.",
  },
};
const warnings: Record<string, [string, string]> = {
  curves: [
    "Kurven/Polylinien → segmentierte 3D-Polylinien",
    "Curves/polylines → segmented 3D polylines",
  ],
  blocks: [
    "Blöcke aufgelöst; Attribute als Text",
    "Blocks decomposed; attributes converted to text",
  ],
  dimensions: [
    "Bemaßungen/Multileader als Darstellung; Zahlen nicht neu berechnet",
    "Dimensions/multileaders as display geometry; labels not recalculated",
  ],
  text: [
    "Textpositionen transformiert; Orientierung und Größe lokal angenähert",
    "Text anchors transformed; orientation and size approximated locally",
  ],
  hatches: [
    "Schraffurgrenzen segmentiert; Assoziativität entfernt",
    "Hatch boundaries segmented; associativity removed",
  ],
  faces: [
    "Flächen/Netze: nur Stützpunkte transformiert, keine Innenverdichtung",
    "Faces/meshes: vertices transformed; interiors not densified",
  ],
  units: [
    "Keine Einheit gespeichert: Meter werden angenommen",
    "No stored drawing units: metres assumed",
  ],
  paperspace: [
    "Papierbereich-Objekte nicht übernommen",
    "Paper-space entities not included",
  ],
  metadata: [
    "Objekt-Zusatzdaten werden entfernt",
    "Custom entity data removed",
  ],
  qgisSymbols: [
    "QGIS-Symbolblöcke als Punkte am Einfügepunkt übernommen",
    "QGIS symbol blocks converted to points at their insertion point",
  ],
  r2000Colors: [
    "True-Color-Farben für R2000 auf nächstliegende AutoCAD-Farbe abgebildet",
    "True colours mapped to the nearest AutoCAD colour for R2000",
  ],
  nestedPoints: [
    "POINTs innerhalb von Blöcken bewusst ausgelassen",
    "POINTs inside blocks intentionally omitted",
  ],
};
function Info({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details className="info">
      <summary aria-label={title} title={title}>
        i
      </summary>
      <div className="info-pop">
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </details>
  );
}
function scrollToStep(id: string) {
  document.getElementById(id)?.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
    block: "start",
  });
}
function save(contents: string, name: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
type Session = {
  id: number;
  file: File;
  inventory: Inventory;
  selection: Selection;
  registration: Registration;
  selectedIds: Set<string>;
  registered?: Preview;
  report: Report | null;
  output: string;
  grid: File | null;
  method: string;
  tol: string;
  dxfVersion: string;
};
function App() {
  const [lang, setLang] = useState<"de" | "en">(initialLang);
  const [themeMode, setThemeMode] = useState<ThemeMode>(initialTheme);
  const [chromeDialog, setChromeDialog] = useState<ChromeDialog>("");
  const t = dict[lang];
  const c = CHROME_TEXT[lang];
  const [file, setFile] = useState<File | null>(null);
  const [grid, setGrid] = useState<File | null>(null);
  const [method, setMethod] = useState("beta");
  const [tol, setTol] = useState("0.005");
  const [dxfVersion, setDxfVersion] = useState("R2018");
  const [report, setReport] = useState<Report | null>(null);
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [registration, setRegistration] = useState<Registration>({
    pairs: [],
    fixed: false,
  });
  const [pendingPair, setPendingPair] = useState(false);
  const fit = useMemo(() => solve(registration), [registration]);
  function resetRegistration() {
    setRegistration({ pairs: [], fixed: false });
    setPendingPair(false);
  }
  const [inventoryKey, setInventoryKey] = useState(0);
  const selected = useMemo(
    () => (inventory && selection ? selectedEntries(inventory, selection) : []),
    [inventory, selection],
  );
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("runtime");
  const [error, setError] = useState("");
  const selectedIds = useMemo(
    () => new Set(selected.map((e) => e.id)),
    [selected],
  );
  const [osm, setOsm] = useState(true);
  const [demo, setDemo] = useState(false);
  const [drag, setDrag] = useState(false);
  const worker = useRef<Worker | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const gridInput = useRef<HTMLInputElement>(null);
  const nameRef = useRef("drawing");
  const taskRef = useRef(0);
  useEffect(() => applyThemeMode(themeMode), [themeMode]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `DXF Coordinate Forge v${VERSION} · GK · UTM · DB_REF`;
  }, [lang]);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (inventoryKey) scrollToStep("step-2");
  }, [inventoryKey]);
  useEffect(() => {
    if (report) scrollToStep("preview");
  }, [report]);
  const invalidate = () => {
    setReport(null);
    setError("");
  };
  const serial = useRef(0);
  const [id, setId] = useState(0);
  const [saved, setSaved] = useState<Session[]>([]);
  const [output, setOutput] = useState("");
  const [hidden, setHidden] = useState<number[]>([]);
  const queue = useRef<File[]>([]);
  const destKey = inventory?.crs.direction?.split("-")[1];
  const registered = useRegistrationPreview(
    inventory?.viewer,
    inventory?.crs.source === "local" ? fit : null,
    systems[destKey ?? "utm"].epsg,
  );
  const current: Session | null =
    file && inventory && selection
      ? {
          id,
          file,
          inventory,
          selection,
          registration,
          selectedIds,
          registered,
          report,
          output: report ? output : "",
          grid,
          method,
          tol,
          dxfVersion,
        }
      : null;
  const sessions = (current ? [...saved, current] : [...saved]).sort(
    (a, b) => a.id - b.id,
  );
  function toggleFile(key: number) {
    setHidden((old) =>
      old.includes(key) ? old.filter((i) => i !== key) : [...old, key],
    );
  }
  function activate(next: Session, removeCurrent = false) {
    if (busy || id === next.id) return;
    setSaved(
      sessions.filter(
        (s) => s.id !== next.id && (!removeCurrent || s.id !== id),
      ),
    );
    setId(next.id);
    setFile(next.file);
    setDemo(false);
    setInventory(next.inventory);
    setSelection(next.selection);
    setRegistration(next.registration);
    setPendingPair(false);
    setReport(next.report);
    setOutput(next.output);
    setGrid(next.grid);
    setTol(next.tol);
    setMethod(next.method);
    setDxfVersion(next.dxfVersion);
    setError("");
    nameRef.current = next.file.name.replace(/\.dxf$/i, "");
    setInventoryKey((k) => k + 1);
  }
  function removeFile(key: number) {
    if (key !== id) {
      setSaved((old) => old.filter((s) => s.id !== key));
      return;
    }
    if (saved.length) activate(saved[0], true);
    else {
      setFile(null);
      setInventory(null);
      setSelection(null);
      invalidate();
      resetRegistration();
      setOutput("");
    }
  }
  function choose(files: FileList | null) {
    const inputs = Array.from(files ?? []);
    if (!inputs.length || busy || pendingPair) return;
    if (inputs.some((f) => !/\.dxf$/i.test(f.name))) {
      setError("DXF only / Nur DXF");
      return;
    }
    if (inputs.some((f) => f.size > 25 * 1024 * 1024)) {
      setError(t.fileLarge);
      return;
    }
    queue.current = inputs.slice(1);
    openFile(inputs[0]);
  }
  function openFile(f: File) {
    if (current) setSaved(sessions);
    setId(++serial.current);
    setFile(f);
    setOutput("");
    void inspect(false, f);
  }
  useEffect(() => {
    if (!busy && queue.current.length) {
      if (error) {
        queue.current = [];
        return;
      }
      if (inventory) openFile(queue.current.shift()!);
    }
  }, [inventory, busy, error]);
  const de = lang === "de";
  const mergeItems = useMemo(
    () =>
      sessions.map((s) => {
        const [key, dest] = (s.inventory.crs.direction ?? "").split("-");
        const local = key === "local",
          registration = local ? solve(s.registration) : null;
        const ids = [...s.selectedIds];
        return {
          id: String(s.id),
          name: s.file.name,
          file: s.file,
          crs: local
            ? "LOCAL → " + systems[dest].epsg
            : (systems[key]?.epsg ?? "—"),
          source: key,
          registeredTarget: local ? dest : undefined,
          tolerance: Number(s.tol),
          grid: s.method === "custom" ? s.grid : null,
          options: {
            selectedIds: ids,
            excludePoints: s.selection.excludePoints,
            symbolsAsPoints: s.selection.symbolsAsPoints,
            registration: registration
              ? { ...registration, targetCRS: systems[dest].epsg }
              : undefined,
          },
          problem: !key
            ? de
              ? "Quelle zuweisen"
              : "Assign CRS"
            : local && (!registration || (s.id === id && pendingPair))
              ? de
                ? "Passpunkte fehlen"
                : "Missing control points"
              : !ids.length
                ? de
                  ? "Keine Objekte"
                  : "No objects"
                : undefined,
        };
      }),
    [
      id,
      saved,
      inventory,
      selection,
      registration,
      selectedIds,
      pendingPair,
      method,
      grid,
      tol,
      de,
    ],
  );
  const mergeRevision = useRef({ inputs: [] as unknown[], revision: 0 });
  const inputs = [
    pendingPair,
    ...sessions.flatMap((s) => [
      s.id,
      s.inventory,
      s.selection,
      s.registration,
      s.method,
      s.grid,
      s.tol,
    ]),
  ];
  if (
    inputs.length !== mergeRevision.current.inputs.length ||
    inputs.some((v, i) => v !== mergeRevision.current.inputs[i])
  ) {
    mergeRevision.current = {
      inputs,
      revision: mergeRevision.current.revision + 1,
    };
  }
  const overlays = useMemo(
    () =>
      saved
        .filter(() => !demo)
        .map((s) => {
          const result =
            s.report && !s.report.blockers.length ? s.report : null;
          const crsKey =
            result || s.registered
              ? s.inventory.crs.direction?.split("-")[1]
              : s.inventory.crs.source;
          return {
            id: s.id,
            name: s.file.name,
            data: result ?? s.registered ?? s.inventory.viewer,
            crs: systems[crsKey ?? ""]?.epsg,
            selected: s.selectedIds,
          };
        }),
    [saved, demo],
  );
  const fileList = (
    <div className="file-list">
      {sessions.map((s) => (
        <div key={s.id} className="file-item">
          <DrawingEye
            visible={!hidden.includes(s.id)}
            name={s.file.name}
            de={de}
            toggle={() => toggleFile(s.id)}
          />
          <button
            className="file-name"
            title={s.file.name}
            aria-pressed={id === s.id}
            disabled={busy || pendingPair}
            onClick={() => activate(s)}
          >
            {s.id} · {s.file.name}
          </button>
          <button
            className="remove-file"
            disabled={busy}
            title={de ? "Entfernen" : "Remove"}
            onClick={() => removeFile(s.id)}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
  const cancel = () => {
    queue.current = [];
    taskRef.current++;
    worker.current?.terminate();
    worker.current = null;
    setBusy(false);
    setInventory(null);
    setSelection(null);
    invalidate();
  };
  function getWorker() {
    if (!worker.current) {
      const w = new Worker("/worker.js");
      worker.current = w;
      w.onmessage = ({ data }) => {
        if (worker.current !== w) return;
        if (data.type === "status") setStage(data.key);
        if (data.type === "inventory") {
          setInventory(data.inventory);
          setSelection(initialSelection(data.inventory));
          setInventoryKey((k) => k + 1);
          setBusy(false);
        }
        if (data.type === "result") {
          setOutput(data.output ?? "");
          setReport(data.report);
          setBusy(false);
        }
        if (data.type === "error") {
          setError(data.message);
          setBusy(false);
        }
        if (data.type === "export")
          save(
            data.output,
            `${nameRef.current}_${String(data.target).replace(":", "")}.dxf`,
            "application/dxf",
          );
      };
      w.onerror = (e) => {
        setError(e.message);
        setBusy(false);
        w.terminate();
        worker.current = null;
        setInventory(null);
        setSelection(null);
      };
    }
    return worker.current;
  }
  async function inspect(useDemo = false, chosen: File | null = file) {
    invalidate();
    resetRegistration();
    setInventory(null);
    setSelection(null);
    if (!chosen && !useDemo) {
      setError(t.noSource);
      return;
    }
    setBusy(true);
    setDemo(useDemo);
    if (useDemo) setFile(null);
    setStage("runtime");
    nameRef.current = useDemo
      ? "demo-gk4"
      : chosen!.name.replace(/\.dxf$/i, "");
    const task = ++taskRef.current;
    try {
      const data = useDemo ? null : await chosen!.arrayBuffer();
      if (task !== taskRef.current) return;
      getWorker().postMessage(
        {
          type: "inspect",
          id: useDemo ? 0 : serial.current,
          demo: useDemo,
          file: data,
          direction: useDemo ? "auto" : fileDirection(chosen!.name),
        },
        data ? [data] : [],
      );
    } catch (e) {
      if (task === taskRef.current) {
        setError(String(e));
        setBusy(false);
      }
    }
  }
  function reinspect(distance: number, direction: string) {
    invalidate();
    setBusy(true);
    setStage("inspecting");
    if (direction !== inventory?.crs.direction) resetRegistration();
    else setPendingPair(false);
    getWorker().postMessage({
      type: "reinspect",
      id,
      restore: file,
      distance,
      direction,
    });
  }
  async function run() {
    invalidate();
    if (!inventory || !selection || !selected.length) return;
    if (localMode && (!fit || pendingPair)) return;
    if (!inventory.crs.direction) {
      setError(t.noCrs);
      return;
    }
    if (needsGrid && method === "custom" && !grid) {
      setError(t.missingGrid);
      return;
    }
    setBusy(true);
    setStage("processing");
    const task = ++taskRef.current;
    try {
      const gridData =
        needsGrid && method === "custom" ? await grid!.arrayBuffer() : null;
      if (task !== taskRef.current) return;
      getWorker().postMessage(
        {
          type: "process",
          id,
          restore: file,
          grid: gridData,
          tolerance: Number(tol),
          selection: {
            selectedIds: selected.map((e) => e.id),
            excludePoints: selection.excludePoints,
            symbolsAsPoints: selection.symbolsAsPoints,
            direction: inventory.crs.direction,
            registration:
              localMode && fit ? { ...fit, targetCRS: to.epsg } : undefined,
            dxfVersion,
          },
        },
        gridData ? [gridData] : [],
      );
    } catch (e) {
      if (task === taskRef.current) {
        setError(String(e));
        setBusy(false);
      }
    }
  }
  const blocked = !!report?.blockers.length;
  // Removed duplicate copies are reported in their own tile, not as missing objects.
  const duplicateIds = new Set(
    inventory?.entries.filter((e) => e.duplicateOf).map((e) => e.id),
  );
  const isDuplicate = (o: { id: string; category: string }) =>
    o.category === "selection" && duplicateIds.has(o.id);
  const removedDuplicates = report?.omitted.filter(isDuplicate).length ?? 0;
  const missing = report?.omitted.filter((o) => !isDuplicate(o)) ?? [];
  const partial =
    !!report &&
    (missing.length > 0 ||
      report.audit.errors > 0 ||
      report.audit.repairs > 0 ||
      report.audit.recovered ||
      !!report.warnings.nestedPoints);
  const count = report
    ? Object.values(report.counts).reduce((a, b) => a + b, 0)
    : 0;
  const active = report ? [4] : inventory ? [2, 3] : [1];
  const next = busy
    ? t[stage as "runtime" | "libraries" | "processing" | "inspecting"]
    : !inventory
      ? t.next1a
      : !report
        ? t.next23
        : blocked
          ? t.nextBlocked
          : t.next4;
  const direction: Direction =
    report?.direction ?? inventory?.crs.direction ?? "gk4-utm";
  const [from, to] = direction.split("-").map((k) => systems[k]);
  const localMode = direction.startsWith("local-");
  const needsGrid =
    !localMode && (from.shift === "grid") !== (to.shift === "grid");
  const methodNote = localMode
    ? lang === "de"
      ? "Passpunkte und Höhenmodus in Schritt 02 prüfen."
      : "Check control points and height mode in step 02."
    : lang === "de"
      ? "Horizontale Transformation · Z unverändert. DB_REF über sieben Parameter. Historische Systeme können im Meterbereich abweichen."
      : "Horizontal transformation · Z unchanged. Seven parameters for DB_REF. Historical systems may differ by metres.";
  return (
    <>
      <header className="topbar">
        <a className="brand" href="/" aria-label="DXF Coordinate Forge">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="8 12 48 42" width="22" height="22">
              <g fill="none" stroke="currentColor" strokeWidth="3.4">
                <path d="M15 45V19h25M24 49h25V24M20 39l22-15M33 23h10v10" />
                <circle cx="20" cy="39" r="4" />
              </g>
            </svg>
          </span>
          <span className="brand-copy">
            <span className="brand-title-line">
              <strong>DXF Coordinate Forge</strong>
              <span className="brand-version">v{VERSION}</span>
            </span>
            <small>{t.subtitle}</small>
          </span>
        </a>
        <div className="privacy-chip">
          <span />
          <span>{t.chip}</span>
        </div>
        <nav
          className="top-actions"
          aria-label={lang === "de" ? "App-Menü" : "App menu"}
        >
          <HeaderInfoActions lang={lang} onOpen={setChromeDialog} />
          <button
            className="button button-quiet theme-button"
            type="button"
            onClick={() => setThemeMode(nextTheme(themeMode))}
            aria-label={
              themeMode === "auto"
                ? c.themeAuto
                : themeMode === "light"
                  ? c.themeLight
                  : c.themeDark
            }
            title={
              themeMode === "auto"
                ? c.themeAuto
                : themeMode === "light"
                  ? c.themeLight
                  : c.themeDark
            }
          >
            <ThemeIcon mode={themeMode} />
          </button>
          <button
            className="button button-quiet language-button"
            type="button"
            onClick={() => {
              const next = lang === "de" ? "en" : "de";
              saveLang(next);
              setLang(next);
            }}
            aria-label={c.langToggle}
            title={c.langToggle}
          >
            {lang === "de" ? <FlagDE /> : <FlagGB />}
            <span>{lang.toUpperCase()}</span>
          </button>
        </nav>
      </header>
      <main>
        <section className="hero">
          <div>
            <p className="eyebrow">{t.eyebrow}</p>
            <h1>
              {t.title}
              <br />
              <em>{t.title2}</em>
            </h1>
            <p className="intro">{t.intro}</p>
            <div className="badges">
              <span>
                <ShieldCheck size={15} />
                {t.local}
              </span>
              <span>
                <Layers size={15} />
                {t.model}
              </span>
              <span>
                <Check size={15} />
                {localMode && registration.mode === "spatial"
                  ? "3D-Helmert"
                  : localMode && registration.mode === "offset"
                    ? lang === "de"
                      ? "Z mit Höhenversatz"
                      : "Z offset"
                    : t.height}
              </span>
            </div>
          </div>
          <div className="crs-card">
            <div className="crs-row">
              <span className="crs-dot" />
              <div>
                <small>{t.source}</small>
                <strong>
                  {localMode && lang === "de" ? "Lokales System" : from.name}
                </strong>
                <code>{from.epsg}</code>
              </div>
            </div>
            <div className="crs-link">
              <ArrowDownToLine size={18} />
              <span>
                {localMode
                  ? lang === "de"
                    ? "Passpunkte"
                    : "Control points"
                  : "NTv2 · PROJ"}
              </span>
              <Info title={t.method}>{t.crsHelp}</Info>
            </div>
            <div className="crs-row">
              <span className="crs-dot target" />
              <div>
                <small>{t.target}</small>
                <strong>{to.name}</strong>
                <code>{to.epsg}</code>
              </div>
            </div>
          </div>
        </section>
        <nav className="stepper" aria-label={t.flow}>
          <ol>
            {[t.step1, t.stepPreflight, t.step2, t.summary].map((label, i) => (
              <li
                key={i}
                className={
                  active.includes(i + 1)
                    ? "active"
                    : i + 1 < active[0]
                      ? "done"
                      : ""
                }
              >
                <a href={`#step-${i + 1}`}>
                  <span className="step">
                    {i + 1 < active[0] ? <Check size={11} /> : `0${i + 1}`}
                  </span>
                  {label}
                </a>
              </li>
            ))}
          </ol>
          <p className="next-step" aria-live="polite">
            <strong>{t.nextLabel}:</strong> {next}
          </p>
        </nav>
        <div className="workspace">
          <aside className="controls">
            <section className="panel" id="step-1">
              <h2>
                <span className="step">01</span>
                {t.step1}
                <Info title={t.file}>{t.fileHelp}</Info>
              </h2>
              <button
                disabled={busy || pendingPair}
                className={`dropzone ${drag ? "drag" : ""} ${file ? "has-file" : ""}`}
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  if (!busy && !pendingPair) choose(e.dataTransfer.files);
                }}
              >
                <span className="upload-icon">
                  {file ? <FileCode2 size={26} /> : <Upload size={26} />}
                </span>
                <strong>
                  {file ? (de ? "DXF hinzufügen" : "Add DXF") : t.drop}
                </strong>
                <span>{file ? file.name : t.browse}</span>
                <small>{t.fileHint}</small>
              </button>
              <input
                hidden
                ref={fileInput}
                type="file"
                accept=".dxf"
                multiple
                onChange={(e) => {
                  choose(e.target.files);
                  e.target.value = "";
                }}
              />
              {fileList}
              {sessions.length > 1 && (
                <DxfMerge
                  revision={mergeRevision.current.revision}
                  de={de}
                  selection
                  disabled={busy || pendingPair}
                  items={mergeItems}
                  targets={keys.map((key) => ({ key, label: label(key) }))}
                />
              )}
              <button
                disabled={busy || pendingPair}
                className="demo-button"
                onClick={() => {
                  if (current) setSaved(sessions);
                  setId(0);
                  void inspect(true);
                }}
              >
                {t.demo}
                <ArrowRight size={15} />
              </button>
            </section>
            {needsGrid && (
              <div className="notice">
                <TriangleAlert size={20} />
                <div>
                  <strong>{t.notice}</strong>
                  <p>{method === "beta" ? t.betaNotice : t.customNotice}</p>
                  <a href={authority} target="_blank" rel="noreferrer">
                    {t.authority}
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            )}
          </aside>
          <div className="results">
            {inventory && selection ? (
              <PreflightPanel
                settings={{ osm, setOsm }}
                key={inventoryKey}
                inventory={inventory}
                selection={selection}
                busy={busy}
                lang={lang}
                onReinspect={reinspect}
                onTarget={(direction) => {
                  invalidate();
                  resetRegistration();
                  setInventory({
                    ...inventory,
                    crs: { ...inventory.crs, direction },
                  });
                }}
                onChange={(v) => {
                  setSelection(v);
                  invalidate();
                }}
              >
                {localMode && (
                  <RegistrationEditor
                    key={to.epsg}
                    data={inventory.viewer}
                    crs={to.epsg}
                    de={lang === "de"}
                    busy={busy}
                    settings={{ osm, setOsm }}
                    value={registration}
                    fit={fit}
                    change={(r) => {
                      invalidate();
                      setRegistration(r);
                    }}
                    pending={(v) => {
                      if (v) invalidate();
                      setPendingPair(v);
                    }}
                  />
                )}
              </PreflightPanel>
            ) : (
              <section className="panel preflight" id="step-2">
                <h2>
                  <span className="step">02</span>
                  {t.stepPreflight}
                </h2>
                <p className="muted">{t.lockedPreflight}</p>
              </section>
            )}
            <section className="panel transform" id="step-3">
              <h2>
                <span className="step">03</span>
                {t.step2}
              </h2>
              {needsGrid ? (
                <>
                  <label htmlFor="method">
                    {t.method}
                    <Info title={t.method}>{t.methodHelp}</Info>
                  </label>
                  <select
                    id="method"
                    disabled={busy}
                    value={method}
                    onChange={(e) => {
                      setMethod(e.target.value);
                      invalidate();
                    }}
                  >
                    <option value="beta">{t.beta}</option>
                    <option value="custom">{t.custom}</option>
                  </select>
                  {needsGrid && method === "custom" && (
                    <div className="custom-grid">
                      <button
                        disabled={busy}
                        className="secondary"
                        onClick={() => gridInput.current?.click()}
                      >
                        <Upload size={16} />
                        {grid?.name || t.grid}
                      </button>
                      <small>{t.gridHint}</small>
                      <input
                        hidden
                        ref={gridInput}
                        type="file"
                        accept=".gsb"
                        onChange={(e) => {
                          const g = e.target.files?.[0];
                          invalidate();
                          if (g && g.size > 256 * 1024 * 1024) {
                            setGrid(null);
                            setError(t.gridLarge);
                          } else setGrid(g || null);
                        }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <p>{methodNote}</p>
              )}
              <label htmlFor="tol">
                {t.tolerance}
                <Info title={t.tolerance}>{t.toleranceHelp}</Info>
              </label>
              <select
                id="tol"
                disabled={busy}
                value={tol}
                onChange={(e) => {
                  setTol(e.target.value);
                  invalidate();
                }}
              >
                <option value="0.001">1 mm</option>
                <option value="0.005">5 mm · Standard</option>
                <option value="0.01">1 cm</option>
                <option value="0.05">5 cm</option>
              </select>
              <label htmlFor="dxf-version">
                {t.format}
                <Info title={t.format}>{t.formatHelp}</Info>
              </label>
              <select
                id="dxf-version"
                disabled={busy}
                value={dxfVersion}
                onChange={(e) => {
                  setDxfVersion(e.target.value);
                  invalidate();
                }}
              >
                <option value="R2018">DXF R2018 · Standard</option>
                <option value="R2000">DXF R2000 · AutoCAD 2000</option>
              </select>
              {!inventory && <p className="fine">{t.lockedTransform}</p>}
              {localMode && (
                <p className="fine">
                  {pendingPair
                    ? lang === "de"
                      ? "Offenes Paar übernehmen oder abbrechen."
                      : "Add or cancel the pending pair."
                    : fit
                      ? "RMS XY " +
                        fit.rms.toFixed(3) +
                        " m" +
                        (fit.heightRms != null
                          ? " · RMS Z " + fit.heightRms.toFixed(3) + " m"
                          : "")
                      : lang === "de"
                        ? "Passpunkte in Schritt 02 vervollständigen."
                        : "Complete control points in step 02."}
                </p>
              )}
              <button
                className="primary analyze"
                disabled={
                  busy ||
                  !inventory ||
                  !selected.length ||
                  (localMode && (!fit || pendingPair))
                }
                onClick={() => run()}
              >
                {busy ? (
                  <LoaderCircle size={18} className="spin" />
                ) : (
                  <FileSearch size={18} />
                )}{" "}
                {t.analyze}
                <ArrowRight size={17} />
              </button>
              {busy && (
                <div className="progress" role="status">
                  <div className="progress-track" />
                  <p>
                    {
                      t[
                        stage as
                          "runtime" | "libraries" | "processing" | "inspecting"
                      ]
                    }
                  </p>
                  <button className="text-button" onClick={cancel}>
                    <X size={14} />
                    {t.cancel}
                  </button>
                </div>
              )}
              <p className="fine">{t.initialLoad}</p>
            </section>
            <CadViewer
              fileList={sessions.length > 1 ? fileList : null}
              activeVisible={!hidden.includes(id)}
              hiddenFiles={hidden}
              overlays={overlays}
              customGrid={
                needsGrid && method === "custom" && to.shift === "grid"
                  ? grid
                  : null
              }
              settings={{ osm, setOsm }}
              source={registered ?? inventory?.viewer}
              result={report ?? undefined}
              sourceCrs={
                registered ? to.epsg : inventory?.crs.source ? from.epsg : "—"
              }
              targetCrs={to.epsg}
              de={lang === "de"}
              error={inventory?.viewerError}
              name={demo ? "Demo" : (file?.name ?? "")}
              selected={selectedIds}
            />
            {error && (
              <div className="error-box" role="alert">
                <TriangleAlert size={22} />
                <div>
                  <strong>{t.error}</strong>
                  <pre>{error}</pre>
                </div>
              </div>
            )}
            <section className="panel analysis" id="step-4">
              <h2>
                <span className="step">04</span>
                {t.summary}
                <Info title={t.model}>{t.modelHelp}</Info>
              </h2>
              {!report ? (
                <p className="muted">
                  {t.lockedResult} {t.warningIntro}
                </p>
              ) : (
                <>
                  <div className={`status-title ${blocked ? "blocked" : ""}`}>
                    {blocked ? (
                      <TriangleAlert size={20} />
                    ) : (
                      <ShieldCheck size={20} />
                    )}
                    <strong>{blocked ? t.blocked : t.ready}</strong>
                    <span>{report.dxfVersion}</span>
                  </div>
                  <p className="muted">
                    {blocked ? t.invalidHint : t.readyHint}
                  </p>
                  <div className="stats">
                    <div>
                      <strong>{count.toLocaleString(lang)}</strong>
                      <span>{t.entities}</span>
                    </div>
                    <div>
                      <strong>{report.layers.length}</strong>
                      <span>{t.layers}</span>
                    </div>
                    <div>
                      <strong>
                        {blocked
                          ? "—"
                          : report.outputEntities.toLocaleString(lang)}
                      </strong>
                      <span>{t.exportObjects}</span>
                    </div>
                    {removedDuplicates > 0 && (
                      <div className="stat-duplicates">
                        <strong>
                          {removedDuplicates.toLocaleString(lang)}
                        </strong>
                        <span>{t.duplicatesRemoved}</span>
                      </div>
                    )}
                  </div>
                  <div className="entity-tags">
                    {Object.entries(report.counts).map(([name, n]) => (
                      <span key={name}>
                        {name} <b>{n}</b>
                      </span>
                    ))}
                  </div>
                  {blocked && (
                    <div className="issues">
                      <h3>{t.technical}</h3>
                      {report.blockers.map((issue, i) => (
                        <div key={i}>
                          <strong>
                            {issue.type} · #{issue.handle} · {issue.layer}
                          </strong>
                          <p>{issue.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {partial && (
                    <div className="omission-box">
                      <h3>
                        <TriangleAlert size={18} />
                        {lang === "de"
                          ? "Teil-Export: Objekte fehlen"
                          : "Partial export: objects omitted"}
                      </h3>
                      <p>
                        {lang === "de"
                          ? `${report.selectedOmissions - removedDuplicates} Quellobjekte abgewählt · ${report.failedSources} nicht sicher transformierbar · ${report.successfulSources} Quellobjekte verarbeitet.`
                          : `${report.selectedOmissions - removedDuplicates} source objects excluded · ${report.failedSources} could not be safely transformed · ${report.successfulSources} source objects processed.`}
                      </p>
                      {(report.audit.errors > 0 ||
                        report.audit.repairs > 0 ||
                        report.audit.recovered) && (
                        <p>
                          {lang === "de"
                            ? "Die Datei wurde mit Recovery/Audit eingelesen. Dabei können weitere Inhalte repariert oder entfernt worden sein."
                            : "The file was loaded using recovery/audit. Additional content may have been repaired or removed."}{" "}
                          {report.audit.repairs} / {report.audit.errors}.
                        </p>
                      )}
                      <details className="disclosure">
                        <summary>
                          {lang === "de"
                            ? "Ausgelassene Objekte & Audit anzeigen"
                            : "Show omitted objects & audit"}{" "}
                          ({missing.length})
                        </summary>
                        <p>
                          {lang === "de"
                            ? "Hier max. 50 Einträge; vollständige Objektliste im Prüfprotokoll."
                            : "Up to 50 entries here; full object list in the inspection report."}
                        </p>
                        <div className="omission-list">
                          {missing.slice(0, 50).map((o, i) => (
                            <p key={i}>
                              <strong>
                                {o.type} · #{o.handle} · {o.layer}
                              </strong>
                              <br />
                              {o.category === "selection"
                                ? lang === "de"
                                  ? "Bewusst abgewählt"
                                  : "Intentionally excluded"
                                : o.message}
                            </p>
                          ))}
                          {report.audit.findings.slice(0, 50).map((o, i) => (
                            <p key={`audit${i}`}>{o.message}</p>
                          ))}
                        </div>
                      </details>
                    </div>
                  )}
                  <details className="disclosure" open>
                    <summary>{t.changes}</summary>
                    <p>{t.modelHelp}</p>
                    <ul>
                      {Object.entries(report.warnings).map(([key, n]) => (
                        <li key={key}>
                          {warnings[key]?.[lang === "de" ? 0 : 1] || key}{" "}
                          <b>({n})</b>
                        </li>
                      ))}
                    </ul>
                  </details>
                  <details className="disclosure">
                    <summary>{t.reference}</summary>
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>{from.axes}</th>
                            <th>{to.axes}</th>
                            <th>Z</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.samples.slice(0, 3).map((s, i) => (
                            <tr key={i}>
                              <td>
                                {s.source
                                  .slice(0, 2)
                                  .map((n) => n.toFixed(3))
                                  .join(" / ")}
                              </td>
                              <td>
                                {s.target
                                  .slice(0, 2)
                                  .map((n) => n.toFixed(3))
                                  .join(" / ")}
                              </td>
                              <td>{s.target[2].toFixed(3)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                  <div className="download-row">
                    <button
                      className="primary"
                      disabled={blocked || busy}
                      onClick={() =>
                        save(
                          output,
                          nameRef.current +
                            "_" +
                            to.epsg.replace(":", "") +
                            ".dxf",
                          "application/dxf",
                        )
                      }
                    >
                      <ArrowDownToLine size={18} />
                      {t.download}
                    </button>
                    <button
                      className="secondary"
                      onClick={() => {
                        const {
                          preview,
                          geographicPreview,
                          previewMeta,
                          ...r
                        } = report;
                        void preview;
                        void geographicPreview;
                        void previewMeta;
                        save(
                          JSON.stringify(
                            {
                              ...r,
                              preflight: {
                                distance: inventory?.distance,
                                total: inventory?.total,
                                selected: selected.length,
                                selection,
                              },
                              file: nameRef.current,
                              gridName: !needsGrid
                                ? null
                                : method === "beta"
                                  ? "BETA2007.gsb"
                                  : grid?.name,
                              createdAt: new Date().toISOString(),
                              scope: t.modelHelp,
                              warning: t.warningIntro,
                            },
                            null,
                            2,
                          ),
                          `${nameRef.current}_report.json`,
                          "application/json",
                        );
                      }}
                    >
                      {t.report}
                    </button>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
        <section className="knowledge">
          <div>
            <p className="eyebrow">{t.goodToKnow}</p>
            <h2>{t.support}</h2>
            <p>{t.limits}</p>
            <p>
              {t.retired} <a href={authority}>{t.authority} ↗</a>
            </p>
          </div>
          <div>
            <h3>{t.newGrid}</h3>
            <p>{t.newGridText}</p>
            <details className="disclosure">
              <summary>{t.contact}</summary>
              <p>{t.mailHint}</p>
              <a
                href={`mailto:michael.radeck@email.de?subject=${encodeURIComponent(`DXF Coordinate Forge v${VERSION} – ${lang === "de" ? "Hilfe / Bugreport" : "Help / bug report"}`)}`}
              >
                {t.supportMail} ↗
              </a>
            </details>
          </div>
        </section>
      </main>
      <AppFooter
        lang={lang}
        version={VERSION}
        note={t.privacy}
        onOpen={setChromeDialog}
      />
      <ChromeDialogs
        lang={lang}
        version={VERSION}
        dialog={chromeDialog}
        onClose={() => setChromeDialog("")}
      />
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
