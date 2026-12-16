import { dxfHover } from "./dxfHover";
import { dxfMetrics, spatialMetrics } from "./dxfMetrics";
import proj4 from "proj4";
import { coordinateGrid } from "./coordinateGrid";
import { prepareCrs, customDefinition } from "./projections";
export type MapSettings = { osm: boolean; setOsm: (v: boolean) => void };
import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { systems } from "./crs";
import {
  Crosshair,
  Eye,
  EyeOff,
  Layers,
  Map as MapIcon,
  Maximize,
  Minimize,
} from "lucide-react";
import { useViewerFullscreen } from "./useViewerFullscreen";

export type Preview = {
  preview: number[][][];
  geographicPreview: number[][][];
  previewMeta: {
    id: string;
    handle: string;
    type: string;
    layer: string;
    color: string | null;
    spatial?: boolean;
    heights?: number[];
    length?: number;
    area?: number;
    approximate?: boolean;
    height?: number;
    text?: string | null;
  }[];
  previewLimited: boolean;
  skipped?: number;
};
const wmsUrl = "https://geoservices.bayern.de/od/wms/alkis/v1/parzellarkarte";
const styles = ["farbe", "grau", "umr_gelb", "umr_schwarz"];
const light = (hex: string) =>
  [1, 3, 5].reduce(
    (s, i, k) =>
      s + parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k],
    0,
  ) > 190;
type Overlay = {
  id: number;
  name: string;
  data?: Preview;
  crs?: string;
  selected: Set<string>;
};
type Props = {
  overlays?: Overlay[];
  hiddenFiles?: number[];
  activeVisible?: boolean;
  fileList?: React.ReactNode;
  cluster?: boolean;
  customGrid?: File | null;
  settings: MapSettings;
  source?: Preview;
  result?: Preview;
  sourceCrs: string;
  targetCrs: string;
  de: boolean;
  error?: string;
  name: string;
  selected: Set<string>;
};

export function CadViewer({
  overlays,
  hiddenFiles,
  activeVisible = true,
  fileList,
  cluster,
  settings,
  customGrid,
  source,
  result,
  sourceCrs,
  targetCrs,
  de,
  error,
  name,
  selected,
}: Props) {
  const t = (a: string, b: string) => (de ? a : b);
  const full = useViewerFullscreen();
  const node = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const [original, setOriginal] = useState(false),
    [drawing, setDrawing] = useState(false);
  const [show, setShow] = useState(true),
    [labels, setLabels] = useState(false),
    [onlySelection, setOnlySelection] = useState(false);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const { osm, setOsm } = settings;
  const [grid, setGrid] = useState(true);
  const [alkis, setAlkis] = useState(false),
    [style, setStyle] = useState(styles[0]);
  const [opacity, setOpacity] = useState(75),
    [base, setBase] = useState(100),
    [tileError, setTileError] = useState(false);
  const [fit, setFit] = useState(0);
  const isResult = !!result && !original;
  const data = isResult ? result : source;
  const hasMap = !!data?.geographicPreview.some((p) => p.length);
  const geographic = hasMap && !drawing;
  const crs = isResult ? targetCrs : sourceCrs;
  useEffect(() => {
    setOriginal(false);
  }, [result]);
  useEffect(() => {
    if (cluster) return;
    setHidden(new Set());
    setOnlySelection(false);
    setShow(true);
  }, [source]);
  const [planProjection, setPlanProjection] = useState<{
    crs: string;
    definition: string;
  }>();
  useEffect(() => {
    if (geographic || !overlays?.length || !crs.startsWith("EPSG:")) return;
    let active = true;
    (isResult && customGrid
      ? customDefinition(crs, customGrid)
      : prepareCrs(crs).then(() => crs)
    )
      .then((definition) => {
        if (active) setPlanProjection({ crs, definition });
      })
      .catch(() => {
        if (active) setPlanProjection(undefined);
      });
    return () => {
      active = false;
    };
  }, [geographic, crs, customGrid, isResult, !!overlays?.length]);
  const features = useMemo(() => {
    if (!data) return [];
    const origin = geographic ? [0, 0] : (data.preview[0]?.[0] ?? [0, 0]);
    const project =
      !geographic && planProjection?.crs === crs
        ? proj4("EPSG:4326", planProjection.definition)
        : null;
    function collect(view: Preview, ids: Set<string>, extra?: Overlay) {
      const convert = !geographic && extra && extra.crs !== crs;
      if (convert && !project) return [];
      const paths =
        geographic || convert ? view.geographicPreview : view.preview;
      return view.previewMeta.flatMap((m, i) => {
        if (!paths[i]?.length || (!isResult && onlySelection && !ids.has(m.id)))
          return [];
        try {
          const coords = paths[i].map((p) => {
            const [x, y] = convert ? project!.forward(p) : p;
            return [y - origin[1], x - origin[0]] as L.LatLngTuple;
          });
          if (!coords.every(([y, x]) => Number.isFinite(x + y))) return [];
          return [
            {
              ...m,
              fileId: extra?.id,
              file: extra?.name ?? name,
              ...(cluster || m.length != null || view.preview[i].length < 2
                ? {}
                : dxfMetrics(view.preview[i])),
              ...(m.spatial ? spatialMetrics(view.preview[i], m.heights) : {}),
              originalLayer: m.layer,
              layer: extra ? extra.id + " · " + m.layer : m.layer,
              coords,
            },
          ];
        } catch {
          return [];
        }
      });
    }
    const others = crs.startsWith("EPSG:")
      ? (overlays?.flatMap((o) =>
          o.data && o.crs?.startsWith("EPSG:")
            ? collect(o.data, o.selected, o)
            : [],
        ) ?? [])
      : [];
    return [...others, ...collect(data, selected)];
  }, [
    data,
    geographic,
    onlySelection,
    selected,
    isResult,
    overlays,
    crs,
    planProjection,
    name,
    cluster,
  ]);
  const layers = useMemo(() => {
    const colors = new Map<string, string | null>();
    for (const f of features)
      if (!colors.has(f.layer)) colors.set(f.layer, f.color);
    return [...colors];
  }, [features]);
  const visible = useMemo(
    () =>
      features.filter(
        (f) =>
          (f.fileId == null
            ? activeVisible
            : !hiddenFiles?.includes(f.fileId)) &&
          !hidden.has(f.layer) &&
          (labels || f.text == null),
      ),
    [features, hidden, labels, activeVisible, hiddenFiles],
  );
  const bounds = useMemo(() => {
    const b = L.latLngBounds([]);
    for (const f of visible.length ? visible : features)
      for (const p of f.coords) b.extend(p);
    return b;
  }, [visible, features]);
  const latest = useRef(bounds);
  latest.current = bounds;
  const ready = !!data?.preview.length;
  useEffect(() => {
    if (!ready || !node.current) return;
    const m = L.map(node.current, {
      crs: geographic ? L.CRS.EPSG3857 : L.CRS.Simple,
      preferCanvas: true,
      minZoom: geographic ? 1 : -18,
      maxZoom: geographic ? 26 : 16,
      zoomSnap: 0.25,
    });
    map.current = m;
    if (geographic) L.control.scale({ imperial: false }).addTo(m);
    let wasHidden = !node.current.clientWidth;
    const observer = new ResizeObserver(() => {
      m.invalidateSize({ pan: true });
      const hidden = !m.getContainer().clientWidth;
      if (wasHidden && !hidden) setFit((n) => n + 1);
      wasHidden = hidden;
    });
    observer.observe(node.current);
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, [ready, geographic]);
  useEffect(() => {
    const b = latest.current;
    if (b.isValid())
      map.current?.fitBounds(b, {
        padding: [34, 34],
        maxZoom: geographic ? 22 : 9,
        animate: false,
      });
    else map.current?.setView([0, 0], 2);
  }, [data, fit, geographic, onlySelection, planProjection]);
  useEffect(() => {
    const m = map.current;
    if (!m || !grid || !data) return;
    let active = true,
      remove: (() => void) | undefined;
    const origin = geographic ? undefined : data.preview[0]?.[0];
    void (
      geographic && isResult && customGrid
        ? customDefinition(crs, customGrid)
        : prepareCrs(crs).then(() => crs)
    )
      .then((definition) => {
        if (active) remove = coordinateGrid(m, crs, origin, definition);
      })
      .catch(() => {
        if (active && geographic) remove = coordinateGrid(m, "EPSG:4326");
      });
    return () => {
      active = false;
      remove?.();
    };
  }, [grid, data, geographic, crs, customGrid, isResult]);
  const tiles = useRef<L.TileLayer | null>(null),
    parcels = useRef<L.TileLayer | null>(null);
  useEffect(() => {
    const m = map.current;
    if (!m || !geographic || !osm) return;
    const layer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxNativeZoom: 19,
        maxZoom: 26,
        zIndex: 1,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    ).addTo(m);
    tiles.current = layer;
    return () => {
      layer.remove();
      tiles.current = null;
    };
  }, [geographic, osm, ready]);
  useEffect(() => {
    setTileError(false);
    const m = map.current;
    if (!m || !geographic || !alkis) return;
    const layer = L.tileLayer.wms(wmsUrl, {
      layers: "by_alkis_parzellarkarte_" + style,
      format: "image/png",
      transparent: true,
      version: "1.1.1",
      maxNativeZoom: 22,
      maxZoom: 26,
      zIndex: 2,
      attribution:
        '© Bayerische Vermessungsverwaltung · <a href="https://www.ldbv.bayern.de/produkte/weitere/opendata.html">LDBV</a> · <a href="https://www.govdata.de/dl-de/by-2-0">dl-de/by-2-0</a>',
    });
    layer.on("tileerror", () => setTileError(true));
    layer.addTo(m);
    parcels.current = layer;
    return () => {
      layer.off("tileerror");
      layer.remove();
      parcels.current = null;
    };
  }, [geographic, alkis, style, ready]);
  useEffect(() => {
    tiles.current?.setOpacity(base / 100);
    parcels.current?.setOpacity(opacity / 100);
  }, [base, opacity, geographic, osm, alkis, style, ready]);
  useEffect(() => {
    const m = map.current;
    if (!m || !show) return;
    const group = L.layerGroup().addTo(m);
    for (const f of visible) {
      const color = f.color ?? (geographic ? "#202733" : "#4171a0");
      const label = document.createElement("span");
      label.textContent = f.type + " · " + f.layer + " · #" + f.handle;
      if (f.text != null) {
        const el = document.createElement("span");
        el.textContent = f.text;
        el.style.color = color;
        L.marker(f.coords[0], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "cad-label",
            html: el,
            iconSize: [110, 20],
          }),
        }).addTo(group);
        continue;
      }
      if (light(color) && f.coords.length > 1)
        L.polyline(f.coords, {
          color: "#333",
          weight: 4,
          opacity: 0.6,
          interactive: false,
        }).addTo(group);
      const layer =
        f.coords.length === 1
          ? L.circleMarker(f.coords[0], {
              radius: 2.5,
              color: light(color) ? "#333" : color,
              fillColor: color,
              fillOpacity: 0.85,
              weight: 1,
            })
          : L.polyline(f.coords, { color, weight: 2, opacity: 0.9 });
      if (cluster) layer.bindTooltip(label);
      layer.addTo(group);
    }
    const detach = cluster
      ? undefined
      : dxfHover(
          m,
          visible.map((f) => ({ ...f, layer: f.originalLayer })),
          de,
        );
    return () => {
      detach?.();
      group.remove();
    };
  }, [show, visible, geographic, ready, de, cluster]);
  const toggle = (
    title: string,
    value: boolean,
    change: (v: boolean) => void,
  ) => (
    <label>
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => change(e.target.checked)}
      />
      {title}
    </label>
  );
  return (
    <section
      ref={full.ref}
      id={cluster ? "cluster-preview" : "preview"}
      className={"preview-panel cad-viewer" + (full.active ? " cad-full" : "")}
    >
      <div className="preview-toolbar">
        <div className="tabs">
          <button
            className={!geographic ? "active" : ""}
            onClick={() => setDrawing(true)}
          >
            <Layers size={15} />
            {t("Plan", "Drawing")}
          </button>
          <button
            disabled={!hasMap}
            className={geographic ? "active" : ""}
            onClick={() => setDrawing(false)}
          >
            <MapIcon size={15} />
            {t("Karte", "Map")}
          </button>
        </div>
        {ready && (
          <div className="tabs">
            <button
              title={t("DXF anzeigen", "Show DXF")}
              aria-pressed={show}
              onClick={() => setShow(!show)}
            >
              {show ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
            <button onClick={() => setFit((x) => x + 1)}>
              <Crosshair size={16} />
              {t("Alles zeigen", "Fit all")}
            </button>
            <button title={t("Vollbild", "Fullscreen")} onClick={full.toggle}>
              {full.active ? <Minimize size={16} /> : <Maximize size={16} />}
            </button>
          </div>
        )}
      </div>
      {ready && (
        <div className="cad-info">
          {result && source && (
            <select
              aria-label={t("Ansicht", "View")}
              value={isResult ? "out" : "in"}
              onChange={(e) => setOriginal(e.target.value === "in")}
            >
              <option value="in">{t("Quelle", "Source")}</option>
              <option value="out">{t("Ergebnis", "Result")}</option>
            </select>
          )}
          <strong title={name}>{name}</strong>
          <span className="chip">{crs}</span>
          <span>
            {show ? visible.length : 0} {t("Elemente", "features")} ·{" "}
            {layers.length} {t("Layer", "layers")}
          </span>
        </div>
      )}
      <div className="viewport">
        {ready ? (
          <>
            <div
              ref={node}
              className={"map" + (geographic ? "" : " cad-plan")}
            />
            <span className="north">N ↑</span>
          </>
        ) : (
          <div className="empty">
            <Crosshair size={42} />
            <p>
              {error
                ? t("Vorschau nicht verfügbar", "Preview unavailable")
                : data
                  ? t("Keine darstellbare Geometrie", "No displayable geometry")
                  : t("DXF für die Vorschau laden", "Load a DXF to preview")}
            </p>
          </div>
        )}
      </div>
      {!ready && (
        <div className="map-options">
          {toggle("OpenStreetMap", osm, setOsm)}
          <small>
            {t(
              "Bei aktiver Karte erhält der Anbieter ab der Vorschau IP-Adresse und Kartenausschnitt.",
              "When enabled, the map provider receives your IP and map extent as soon as the preview opens.",
            )}
          </small>
        </div>
      )}
      {ready && fileList}
      {ready && (
        <div className="map-options">
          {geographic && (
            <>
              {toggle("OpenStreetMap", osm, setOsm)}
              {osm && (
                <label>
                  OSM
                  <input
                    aria-label="OSM"
                    type="range"
                    value={base}
                    onChange={(e) => setBase(+e.target.value)}
                  />
                  {base}%
                </label>
              )}
              {toggle("ALKIS Bayern", alkis, setAlkis)}
              {alkis && (
                <>
                  <select
                    aria-label="ALKIS"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                  >
                    {styles.map((s, i) => (
                      <option value={s} key={s}>
                        {
                          (de
                            ? ["Farbe", "Grau", "Umriss gelb", "Umriss schwarz"]
                            : [
                                "Colour",
                                "Grey",
                                "Yellow outline",
                                "Black outline",
                              ])[i]
                        }
                      </option>
                    ))}
                  </select>
                  <label>
                    ALKIS
                    <input
                      aria-label="ALKIS"
                      type="range"
                      value={opacity}
                      onChange={(e) => setOpacity(+e.target.value)}
                    />
                    {opacity}%
                  </label>
                </>
              )}
              {tileError && (
                <small role="alert">
                  {t(
                    "ALKIS konnte nicht geladen werden.",
                    "ALKIS could not be loaded.",
                  )}
                </small>
              )}
            </>
          )}
          {toggle(t("Raster", "Grid"), grid, setGrid)}
          {!cluster &&
            toggle(t("DXF-Beschriftungen", "DXF labels"), labels, setLabels)}
          {!cluster &&
            !isResult &&
            toggle(
              t("Nur Auswahl", "Selection only"),
              onlySelection,
              setOnlySelection,
            )}
          {!cluster && (
            <details>
              <summary>
                {t("DXF-Layer", "DXF layers")} · {layers.length}
              </summary>
              <div className="cad-layers">
                {layers.map(([layer, color]) => (
                  <label key={layer}>
                    <input
                      type="checkbox"
                      checked={!hidden.has(layer)}
                      onChange={() =>
                        setHidden((old) => {
                          const next = new Set(old);
                          if (next.has(layer)) next.delete(layer);
                          else next.add(layer);
                          return next;
                        })
                      }
                    />
                    <i style={{ background: color || "var(--ink)" }} />
                    {layer}
                  </label>
                ))}
              </div>
            </details>
          )}
          {!!data?.skipped && (
            <small>
              {data.skipped}{" "}
              {t("in der Quellansicht ausgelassen", "omitted in source view")}
            </small>
          )}
          {geographic &&
            data &&
            data.geographicPreview.some((p) => !p.length) && (
              <small>
                {t(
                  "Objekte außerhalb des CRS-Bereichs nur im Plan sichtbar.",
                  "Out-of-range objects appear in drawing view only.",
                )}
              </small>
            )}
          {data?.previewLimited && (
            <small>
              {t(
                "Vorschau gekürzt. Export bleibt vollständig ausgewählt.",
                "Preview shortened. Export selection unchanged.",
              )}
            </small>
          )}
          {geographic &&
            !isResult &&
            Object.values(systems).some(
              (s) => s.epsg === sourceCrs && s.shift === "grid",
            ) && (
              <small>
                {t(
                  "Quellansicht bei DHDN mit BeTA2007. Ein eigenes Gitter gilt für die Umrechnung.",
                  "DHDN source preview uses BeTA2007. Custom grids apply to the conversion.",
                )}
              </small>
            )}
          {geographic && (
            <small>
              {t(
                "Aktive Kartendienste erhalten IP-Adresse und Kartenausschnitt. Die DXF bleibt lokal.",
                "Active map services receive your IP and map extent. The DXF stays local.",
              )}
            </small>
          )}
        </div>
      )}
    </section>
  );
}
