import { ClusterViewer } from "./ClusterViewer";
import type { MapSettings } from "./CadViewer";
import { keys, label } from "./crs";
import { useMemo, useState } from "react";
import { ExternalLink, Filter, Search } from "lucide-react";
import {
  groupKey,
  initialSelection,
  selectedEntries,
  type Entry,
  type Inventory,
  type Selection,
} from "./selection";

export function PreflightPanel({
  children,
  settings,
  inventory,
  selection,
  onChange,
  busy,
  onReinspect,
  onTarget,
  lang,
}: {
  children?: React.ReactNode;
  settings: MapSettings;
  inventory: Inventory;
  selection: Selection;
  onChange: (v: Selection) => void;
  busy: boolean;
  onTarget: (direction: string) => void;
  onReinspect: (distance: number, direction: string) => void;
  lang: "de" | "en";
}) {
  const de = lang === "de",
    txt = (a: string, b: string) => (de ? a : b);
  const [distance, setDistance] = useState(String(inventory.distance));
  const direction = inventory.crs.direction || "auto";
  const [source, targetKey] = direction.split("-");
  const choices = keys.map((k) => (
    <option key={k} value={k}>
      {label(k)}
    </option>
  ));
  const [focus, setFocus] = useState(
    inventory.clusters.find((c) => c.plausible)?.id ?? inventory.primary ?? "",
  );
  const [allGroups, setAllGroups] = useState(false);
  const [search, setSearch] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(true);
  const [page, setPage] = useState(0);
  const selected = useMemo(
    () => selectedEntries(inventory, selection),
    [inventory, selection],
  );
  const selectedSet = useMemo(
    () => new Set(selected.map((e) => e.id)),
    [selected],
  );
  const exclude = (ids: string[]) =>
    onChange({
      ...selection,
      excludedIds: [...new Set([...selection.excludedIds, ...ids])],
    });
  const duplicateIds = inventory.entries
    .filter((e) => e.duplicateOf)
    .map((e) => e.id);
  const byId = useMemo(
    () => new Map(inventory.entries.map((e) => [e.id, e])),
    [inventory],
  );
  const duplicateFinding = (e: Entry, kept: boolean) => {
    const a = byId.get(e.duplicateOf!)!;
    const where =
      e.duplicateKind === "cross-layer"
        ? txt(` auf Layer ${a.layer}`, ` on layer ${a.layer}`)
        : "";
    return kept
      ? txt(
          `Objekt-Duplikat von #${a.handle}${where} – wird übernommen`,
          `Object duplicate of #${a.handle}${where} – kept`,
        )
      : txt(
          `Objekt-Duplikat von #${a.handle}${where} – wird entfernt`,
          `Object duplicate of #${a.handle}${where} – removed`,
        );
  };
  const duplicatesRemoved = duplicateIds.every((id) =>
    selection.excludedIds.includes(id),
  );
  const toggle = (
    key: "clusters" | "excludedGroups" | "excludedIds",
    value: string,
  ) => {
    const set = new Set(selection[key]);
    set.has(value) ? set.delete(value) : set.add(value);
    onChange({ ...selection, [key]: [...set] });
  };
  const suspectClusters = useMemo(
    () =>
      new Set(
        inventory.clusters.filter((c) => c.suggestedOmit).map((c) => c.id),
      ),
    [inventory],
  );
  const rows = useMemo(
    () =>
      inventory.entries.filter(
        (e) =>
          (!flaggedOnly ||
            !e.plausible ||
            e.reason ||
            suspectClusters.has(e.cluster ?? "")) &&
          (e.layer + " " + e.type + " " + e.handle)
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [inventory, flaggedOnly, search, suspectClusters],
  );
  const maxPage = Math.max(0, Math.ceil(rows.length / 50) - 1),
    currentPage = Math.min(page, maxPage);
  const target = inventory.clusters.find((c) => c.id === focus);
  return (
    <section className="panel preflight" id="step-2">
      <h2>
        <span className="step">02</span>
        {txt("Vorprüfung & Importauswahl", "Preflight & import selection")}
        <Filter size={17} />
      </h2>
      <p className="muted">
        {txt(
          "Die Datei wird zunächst nur lokal eingelesen und geprüft. Erst deine Auswahl wird transformiert. Auffällig bedeutet nicht automatisch falsch – nichts wird ungefragt gelöscht.",
          "The file is initially read and checked locally. Only your selection is transformed. Suspicious does not mean invalid — nothing is removed without your choice.",
        )}
      </p>
      <div
        className={
          inventory.crs.source && !inventory.crs.mixed
            ? "crs-detect"
            : "review-warning"
        }
      >
        <strong>
          {inventory.crs.mode === "manual"
            ? txt(
                "CRS aus Auswahl oder Dateiname",
                "CRS from selection or filename",
              )
            : inventory.crs.source
              ? txt("CRS-Vorschlag", "Suggested CRS")
              : txt(
                  "Koordinatensystem nicht erkannt",
                  "Coordinate system not detected",
                )}
        </strong>
        <p>
          {source === "local"
            ? txt(
                "Lokales XY in Metern. Die Lage ergibt sich aus den Passpunkten. Ein Zielwechsel beginnt eine neue Zuordnung.",
                "Local XY in metres. Control points define the location. Changing target starts a new registration.",
              )
            : txt(
                "Vorschlag prüfen. Ohne Zonenpräfix wird UTM32 angenommen. DB_REF und DHDN haben ähnliche Werte. Z bleibt unverändert.",
                "Verify the suggestion. Unprefixed UTM defaults to zone 32. DB_REF and DHDN have similar ranges. Z is unchanged.",
              )}
          {source !== "local" &&
            inventory.crs.mixed &&
            txt(
              " Mehrere Koordinatenbereiche gefunden.",
              " Mixed coordinate ranges detected.",
            )}
        </p>
        <label className="crs-choice">
          {txt("Quelle", "Source")}
          <select
            disabled={busy}
            value={source}
            onChange={(e) =>
              onReinspect(
                inventory.distance,
                e.target.value === "auto"
                  ? "auto"
                  : e.target.value + "-" + (targetKey || "utm"),
              )
            }
          >
            <option value="auto">
              {txt("Automatisch erkennen", "Detect automatically")}
            </option>
            <option value="local">
              {txt("Lokales XY · Passpunkte", "Local XY · control points")}
            </option>
            {choices}
          </select>
        </label>
        {targetKey && (
          <label className="crs-choice">
            {txt("Ziel", "Target")}
            <select
              disabled={busy}
              value={targetKey}
              onChange={(e) => onTarget(source + "-" + e.target.value)}
            >
              {choices}
            </select>
          </label>
        )}
        {source !== "local" && (
          <button
            disabled={busy}
            className="secondary"
            onClick={() => onReinspect(inventory.distance, "local-utm")}
          >
            {txt(
              "Über Passpunkte georeferenzieren",
              "Georeference with control points",
            )}
          </button>
        )}
      </div>
      {children}
      <div className="stats">
        <div>
          <strong>{inventory.total.toLocaleString(lang)}</strong>
          <span>{txt("Objekte gefunden", "Objects found")}</span>
        </div>
        <div>
          <strong>{inventory.pointCount.toLocaleString(lang)}</strong>
          <span>POINT</span>
        </div>
        <div>
          <strong>{selected.length.toLocaleString(lang)}</strong>
          <span>{txt("zur Übernahme", "selected")}</span>
        </div>
      </div>
      <label className="selection-check">
        <input
          type="checkbox"
          checked={!selection.excludePoints}
          disabled={busy}
          onChange={(e) =>
            onChange({ ...selection, excludePoints: !e.target.checked })
          }
        />
        <span>
          <strong>
            {txt(
              "Einzelne POINT-Objekte mitnehmen",
              "Include standalone POINT objects",
            )}
          </strong>
          <small>
            {txt(
              "Gilt auch für POINTs in aufgelösten Blöcken. Stützpunkte von Linien, Flächen und Polylinien bleiben erhalten.",
              "Also applies to POINTs inside decomposed blocks. Vertices of lines, faces and polylines are retained.",
            )}
          </small>
        </span>
      </label>
      {inventory.qgisSymbols.length > 0 && (
        <div className="review-warning">
          <strong>
            {txt("QGIS-Symbolblöcke erkannt", "QGIS symbol blocks detected")}
          </strong>
          <p>
            {inventory.qgisSymbols
              .map(
                (s) =>
                  `${s.count.toLocaleString(lang)} × ${s.block} (≈ ${s.size.toLocaleString(lang, { maximumFractionDigits: 1 })} m)`,
              )
              .join(" · ")}
          </p>
          <p>
            {txt(
              "Das sind Punktsignaturen aus einem QGIS-DXF-Export mit Symbologie. Ihre Größe ergibt sich aus Symbolgröße und Symbologie-Maßstab, nicht aus dem Plan; sie erscheinen daher als große Kreise. Empfehlung: in QGIS erneut mit Symbologiemodus „Keine Symbologie“ exportieren, dann bleiben Punkte POINT-Objekte.",
              "These are point markers from a QGIS DXF export with symbology. Their size follows the symbol size and symbology scale, not the drawing, so they appear as large circles. Recommendation: re-export from QGIS with symbology mode “No symbology” so points remain POINT objects.",
            )}
          </p>
          <label className="selection-check">
            <input
              type="checkbox"
              checked={selection.symbolsAsPoints}
              disabled={busy}
              onChange={(e) =>
                onChange({ ...selection, symbolsAsPoints: e.target.checked })
              }
            />
            <span>
              <strong>
                {txt(
                  "QGIS-Symbole in Punkte umwandeln",
                  "Convert QGIS symbols to points",
                )}
              </strong>
              <small>
                {txt(
                  "Jedes Symbol wird als POINT an seinem Einfügepunkt (inkl. Z, Layer und Farbe) exportiert; Kreis und Füllung entfallen. Die Option „Einzelne POINT-Objekte mitnehmen“ gilt auch für diese Punkte.",
                  "Each symbol is exported as a POINT at its insertion point (incl. Z, layer and colour); circle and fill are dropped. “Include standalone POINT objects” also applies to these points.",
                )}
              </small>
            </span>
          </label>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              exclude(
                inventory.entries.filter((e) => e.qgisSymbol).map((e) => e.id),
              )
            }
          >
            {txt("QGIS-Symbole abwählen", "Exclude QGIS symbols")}
          </button>
        </div>
      )}
      {duplicateIds.length > 0 && (
        <div className="crs-detect">
          <strong>
            {duplicateIds.length.toLocaleString(lang)}{" "}
            {duplicatesRemoved
              ? txt(
                  "exakte Duplikate werden entfernt",
                  "exact duplicates are removed",
                )
              : txt(
                  "exakte Duplikate werden mit übernommen",
                  "exact duplicates are kept",
                )}
          </strong>
          <p>
            {txt(
              `Von mehrfach vorhandenen Objekten übernimmt der Export nur das zuerst gefundene; die weiteren Kopien fehlen in der neuen DXF (${inventory.duplicates.sameLayer} auf gleichem Layer, ${inventory.duplicates.crossLayer} als Kopie auf einem anderen Layer). Die geladene Datei bleibt unverändert, entfernte Kopien stehen im Prüfprotokoll. Vergleich wie im Geodata Inspector: exakt, einschließlich Z, Eigenschaften und aller Stützpunkte, ohne Toleranz; nur die Objektkennung (Handle) zählt nicht. Geprüft werden Modellbereich-Objekte, nicht der Inhalt von Blöcken.`,
              `For objects that occur more than once, the export keeps only the first one found; the further copies are left out of the new DXF (${inventory.duplicates.sameLayer} on the same layer, ${inventory.duplicates.crossLayer} as a copy on another layer). The loaded file stays unchanged; removed copies are listed in the report. Comparison as in Geodata Inspector: exact, including Z, properties and all vertices, without tolerance; only the object handle is ignored. Model-space objects are checked, not block contents.`,
            )}
          </p>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              duplicatesRemoved
                ? onChange({
                    ...selection,
                    excludedIds: selection.excludedIds.filter(
                      (id) => !duplicateIds.includes(id),
                    ),
                  })
                : exclude(duplicateIds)
            }
          >
            {duplicatesRemoved
              ? txt("Duplikate doch übernehmen", "Keep duplicates after all")
              : txt("Duplikate entfernen", "Remove duplicates")}
          </button>
        </div>
      )}
      <div className="preflight-actions">
        <button
          disabled={busy}
          className="secondary"
          onClick={() => onChange(initialSelection(inventory))}
        >
          {txt("Auswahl zurücksetzen", "Reset selection")}
        </button>
        <span>
          {inventory.total - selected.length}{" "}
          {txt("werden nicht übernommen", "not included")}
        </span>
      </div>
      <details className="disclosure" open>
        <summary>
          {txt("Räumliche Gruppen & Ausreißer", "Spatial groups & outliers")} (
          {inventory.clusters.length})
        </summary>
        <p>
          {txt(
            "Wie im Geodata Inspector: Nähe der Objektmittelpunkte, Standard 1.000 m. Ab 60 % Anteil gilt ein Hauptbereich als dominant. Getrennte Projektteile können trotzdem korrekt sein. Block- und Textlagen werden über Ankerpunkte angenähert. Neu prüfen setzt die Auswahl zurück.",
            "Like Geodata Inspector: object-centre proximity, default 1,000 m. A main area is dominant at a 60% share. Separate project areas may still be valid. Block and text positions use approximate anchor points. Rechecking resets the selection.",
          )}
        </p>
        <div className="cluster-distance">
          <label>
            {txt("Clusterabstand (m)", "Cluster distance (m)")}
            <input
              type="number"
              min="1"
              max="100000"
              step="1"
              value={distance}
              disabled={busy}
              onChange={(e) => setDistance(e.target.value)}
            />
          </label>
          <button
            className="secondary"
            disabled={
              busy ||
              !Number.isFinite(Number(distance)) ||
              Number(distance) < 1 ||
              Number(distance) > 100000
            }
            onClick={() => onReinspect(Number(distance), direction)}
          >
            {txt("Neu prüfen", "Recheck")}
          </button>
        </div>
        {!inventory.dominant && inventory.clusters.length > 1 && (
          <p className="review-warning">
            {txt(
              "Kein eindeutiger Hauptbereich. Bitte Gruppen prüfen und selbst wählen.",
              "No unambiguous main area. Review and choose groups yourself.",
            )}
          </p>
        )}
        {inventory.conservative && (
          <p className="review-warning">
            {txt(
              "Sehr dichter Datensatz: Einige Nachbargruppen wurden konservativ zusammengefasst. Keine automatische Ausreißerempfehlung.",
              "Very dense dataset: some neighbouring groups were merged conservatively. No automatic outlier recommendation.",
            )}
          </p>
        )}
        <div className="table-scroll cluster-table">
          <table>
            <thead>
              <tr>
                <th>{txt("Mitnehmen", "Include")}</th>
                <th>{txt("Objekte / Punkte", "Objects / points")}</th>
                <th>{txt("Abstand zum Vorschlag", "Distance to candidate")}</th>
                <th>{txt("Bewertung", "Assessment")}</th>
                <th>{txt("Fokus", "Focus")}</th>
              </tr>
            </thead>
            <tbody>
              {inventory.clusters.map((c) => (
                <tr key={c.id} className={!c.plausible ? "suspect" : ""}>
                  <td>
                    <label>
                      <input
                        type="checkbox"
                        checked={selection.clusters.includes(c.id)}
                        disabled={busy}
                        onChange={() => toggle("clusters", c.id)}
                      />
                      {c.id}
                    </label>
                  </td>
                  <td>
                    {c.count.toLocaleString(lang)} /{" "}
                    {c.points.toLocaleString(lang)}
                  </td>
                  <td>
                    {(c.distance / 1000).toLocaleString(lang, {
                      maximumFractionDigits: 2,
                    })}{" "}
                    km
                  </td>
                  <td>
                    {!c.plausible
                      ? txt("CRS prüfen", "Check CRS")
                      : c.id === inventory.primary
                        ? txt("Hauptbereich-Kandidat", "Main-area candidate")
                        : txt(
                            "Entfernter Bereich · prüfen",
                            "Remote area · review",
                          )}
                  </td>
                  <td>
                    <button
                      className={
                        !allGroups && focus === c.id
                          ? "focus-button active"
                          : "focus-button"
                      }
                      onClick={() => {
                        setAllGroups(false);
                        setFocus(c.id);
                      }}
                    >
                      {txt("Anzeigen", "Show")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {inventory.entries.some((e) => e.cluster === null) && (
          <label className="selection-check">
            <input
              disabled={busy}
              type="checkbox"
              checked={selection.clusters.includes("unlocated")}
              onChange={() => toggle("clusters", "unlocated")}
            />
            {txt(
              "Objekte ohne bestimmbare Lage versuchen",
              "Attempt objects without a measurable location",
            )}
          </label>
        )}
        {target && (
          <>
            {inventory.clusters.length > 1 && (
              <label className="selection-check">
                <input
                  type="checkbox"
                  checked={allGroups}
                  onChange={(e) => setAllGroups(e.target.checked)}
                />
                {txt("Alle Gruppen vergleichen", "Compare all groups")}
              </label>
            )}
            <ClusterViewer
              all={allGroups}
              key={focus}
              settings={settings}
              inventory={inventory}
              selected={selectedSet}
              focus={focus}
              de={de}
            />
            <button
              className="secondary"
              disabled={busy || allGroups}
              onClick={() => onChange({ ...selection, clusters: [focus] })}
            >
              {txt(
                "Nur diesen räumlichen Bereich übernehmen",
                "Keep only this spatial area",
              )}
            </button>
          </>
        )}
        {inventory.inflation !== null && inventory.inflation >= 10 && (
          <p className="review-warning">
            {txt(
              "Gesamtausdehnung aufgebläht um Faktor",
              "Overall extent inflated by factor",
            )}{" "}
            {inventory.inflation.toLocaleString(lang, {
              maximumFractionDigits: 1,
            })}
            .
          </p>
        )}
        {inventory.zeroZCount > 0 && (
          <p>
            {inventory.zeroZCount}{" "}
            {txt(
              "Objekte auf Z=0 neben deutlich höheren Objekten – nur Prüfhilfe, keine automatische Löschung.",
              "objects at Z=0 alongside elevated objects — review hint only, never automatic removal.",
            )}
          </p>
        )}
      </details>
      <details className="disclosure">
        <summary>
          {txt("Layer & Objekttypen auswählen", "Choose layers & entity types")}{" "}
          ({inventory.groups.length})
        </summary>
        <p>
          {txt(
            "Filter beziehen sich auf Modellbereich-Objekte. Ein Block bleibt eine gemeinsame Auswahl.",
            "Filters apply to model-space objects. A block remains one selection unit.",
          )}
        </p>
        <div className="group-list">
          {inventory.groups.map((g) => (
            <label key={groupKey(g.layer, g.type)}>
              <input
                type="checkbox"
                disabled={busy}
                checked={
                  !selection.excludedGroups.includes(groupKey(g.layer, g.type))
                }
                onChange={() =>
                  toggle("excludedGroups", groupKey(g.layer, g.type))
                }
              />
              <span>{g.layer}</span>
              <code>{g.type}</code>
              <b>{g.count.toLocaleString(lang)}</b>
            </label>
          ))}
        </div>
      </details>
      <details className="disclosure">
        <summary>
          {txt(
            "Einzelobjekte prüfen / abwählen",
            "Review / exclude individual objects",
          )}
        </summary>
        <div className="inspection-search">
          <Search size={15} />
          <input
            aria-label={txt("Objekte suchen", "Search objects")}
            placeholder={txt("Layer, Typ oder Handle", "Layer, type or handle")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          <label>
            <input
              type="checkbox"
              checked={flaggedOnly}
              onChange={(e) => {
                setFlaggedOnly(e.target.checked);
                setPage(0);
              }}
            />
            {txt("Nur auffällige", "Suspicious only")}
          </label>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{txt("Mitnehmen", "Include")}</th>
                <th>Handle / Layer</th>
                <th>{txt("Befund", "Finding")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(currentPage * 50, currentPage * 50 + 50).map((e) => {
                const filtered =
                  !selection.clusters.includes(e.cluster ?? "unlocated") ||
                  selection.excludedGroups.includes(
                    groupKey(e.layer, e.type),
                  ) ||
                  (selection.excludePoints && e.type === "POINT");
                return (
                  <tr key={e.id}>
                    <td>
                      <label>
                        <input
                          type="checkbox"
                          checked={selectedSet.has(e.id)}
                          disabled={busy || filtered}
                          onChange={() => toggle("excludedIds", e.id)}
                        />
                        {e.type}
                      </label>
                    </td>
                    <td>
                      #{e.handle} · {e.layer}
                    </td>
                    <td>
                      {e.duplicateOf
                        ? duplicateFinding(e, selectedSet.has(e.id))
                        : e.reason ||
                          (suspectClusters.has(e.cluster ?? "")
                            ? txt(
                                "Entfernter Bereich / manuell prüfen",
                                "Remote area / manual review",
                              )
                            : txt(
                                "Keine räumliche Auffälligkeit erkannt",
                                "No spatial anomaly detected",
                              ))}
                      {filtered &&
                        ` · ${txt("bereits gefiltert", "already filtered")}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="preflight-actions">
          <button
            className="secondary"
            disabled={currentPage === 0}
            aria-label={txt("Vorherige Seite", "Previous page")}
            onClick={() => setPage(currentPage - 1)}
          >
            ←
          </button>
          <span>
            {rows.length} {txt("Treffer", "matches")} · {currentPage + 1}/
            {maxPage + 1}
          </span>
          <button
            className="secondary"
            disabled={currentPage === maxPage}
            aria-label={txt("Nächste Seite", "Next page")}
            onClick={() => setPage(currentPage + 1)}
          >
            →
          </button>
        </div>
      </details>
      {(inventory.audit.repairs > 0 ||
        inventory.audit.errors > 0 ||
        inventory.audit.recovered) && (
        <p className="review-warning">
          {txt("DXF-Recovery / Audit:", "DXF recovery / audit:")}{" "}
          {inventory.audit.repairs} {txt("Reparaturen", "repairs")},{" "}
          {inventory.audit.errors}{" "}
          {txt(
            "Befunde. Details stehen im Exportprotokoll.",
            "findings. Details are included in the export report.",
          )}
        </p>
      )}
      <a className="continue-link" href="#step-3">
        {txt(
          "Auswahl passt? Weiter zu Schritt 03: Transformieren ↓",
          "Selection looks right? Continue to step 03: transform ↓",
        )}
      </a>
      <a
        className="cleaner-link"
        href="https://geodata-inspector-cleaner.netlify.app/"
        target="_blank"
        rel="noreferrer"
      >
        {txt(
          "Für weitergehendes Cleanup: Geodata Inspector & Cleaner",
          "For advanced cleanup: Geodata Inspector & Cleaner",
        )}
        <ExternalLink size={13} />
      </a>
    </section>
  );
}
