import { useEffect, useMemo, useState } from "react";
import proj4 from "proj4";
import { CadViewer, type Preview, type MapSettings } from "./CadViewer";
import { prepareCrs } from "./projections";
import { systems } from "./crs";
import type { Inventory } from "./selection";

export function ClusterViewer({
  inventory,
  focus,
  selected,
  de,
  settings,
  all,
}: {
  all: boolean;
  inventory: Inventory;
  focus: string;
  selected: Set<string>;
  de: boolean;
  settings: MapSettings;
}) {
  const crs =
    inventory.crs.source === "local"
      ? undefined
      : systems[inventory.crs.source ?? ""]?.epsg;
  const [loaded, setLoaded] = useState("");

  useEffect(() => {
    let active = true;
    if (crs)
      void prepareCrs(crs)
        .then(() => {
          if (active) setLoaded(crs);
        })
        .catch(() => {
          if (active) setLoaded("");
        });
    return () => {
      active = false;
    };
  }, [crs]);
  const preview = useMemo(() => {
    const p: Preview = {
      preview: [],
      previewMeta: [],
      geographicPreview: [],
      previewLimited: false,
    };
    const project = crs && loaded === crs ? proj4(crs, "EPSG:4326") : null;
    const rows = inventory.entries.filter(
      (e) => e.bounds && (all ? e.cluster : e.cluster === focus),
    );
    // Preserve remote groups even when one dense cluster dominates the drawing.
    const groups = new Map<string, typeof rows>();
    for (const row of rows) {
      const id = row.cluster!;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)!.push(row);
    }
    const max = Math.max(1, Math.floor(1500 / groups.size));
    for (const group of groups.values()) {
      const count = Math.min(max, group.length);
      for (let i = 0; i < count && p.preview.length < 50000; i++) {
        const e = group[Math.floor((i * group.length) / count)];
        const [x, y, X, Y] = e.bounds!;
        const path =
          x === X && y === Y
            ? [[x, y]]
            : [
                [x, y],
                [X, y],
                [X, Y],
                [x, Y],
                [x, y],
              ];
        let geo: number[][] = [];
        if (project && e.plausible) {
          try {
            geo = path.map((pt) => project.forward(pt));
          } catch {
            geo = [];
          }
        }
        p.preview.push(path);
        p.geographicPreview.push(
          geo.every(([lng, lat]) => Math.abs(lng) <= 180 && Math.abs(lat) <= 85)
            ? geo
            : [],
        );
        p.previewMeta.push({
          id: e.id,
          type: e.type,
          layer: e.cluster!,
          handle: e.handle,
          color: selected.has(e.id) ? "#1466cc" : "#cf3c35",
        });
      }
    }
    p.previewLimited = p.preview.length < rows.length;
    return p;
  }, [inventory, focus, all, loaded, crs, selected]);
  return (
    <div className="cluster-view">
      <CadViewer
        cluster
        settings={settings}
        source={preview}
        sourceCrs={
          crs && preview.geographicPreview.some((a) => a.length) ? crs : "XY"
        }
        targetCrs=""
        de={de}
        selected={selected}
        name={all ? (de ? "Alle Gruppen" : "All groups") : focus}
      />
      <small>
        {de
          ? "Objektgrenzen und Ankerpunkte · Blau ausgewählt · Rot ausgeschlossen"
          : "Object bounds and anchors · Blue selected · Red excluded"}
      </small>
    </div>
  );
}
