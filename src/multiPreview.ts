import proj4 from "proj4";
import { useEffect, useState } from "react";
import type { Preview } from "./CadViewer";
import { applyFit, type Fit, type XY } from "./controlPoints";
import { prepareCrs } from "./projections";

// Project local drawings only after their fit has been solved. Never combine
// unrelated local coordinate frames, even if they share similar extents.
export function registeredPreview(
  source: Preview,
  fit: Fit,
  crs: string,
): Preview {
  const project = proj4(crs, "EPSG:4326");
  const preview = source.preview.map((line, i) =>
    line.map((p, j) =>
      applyFit(fit, p as XY, source.previewMeta[i].heights?.[j]),
    ),
  );
  const geographicPreview = preview.map((line) => {
    try {
      const path = line.map((p) => project.forward(p));
      return path.every(
        ([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 85,
      )
        ? path
        : [];
    } catch {
      return [];
    }
  });
  // Recompute lengths and areas in the registered target plane.
  const previewMeta = source.previewMeta.map(
    ({ length, area, height, ...m }) => ({
      ...m,
      approximate: m.approximate || m.type === "CIRCLE" || m.type === "ARC",
    }),
  );
  return { ...source, previewMeta, preview, geographicPreview };
}
export function useRegistrationPreview(
  source: Preview | undefined,
  fit: Fit | null,
  crs: string,
) {
  const [mapped, setMapped] = useState<{
    source: Preview;
    fit: Fit;
    crs: string;
    data: Preview;
  }>();
  useEffect(() => {
    let active = true;
    if (source && fit)
      prepareCrs(crs)
        .then(() => {
          if (active)
            setMapped({
              source,
              fit,
              crs,
              data: registeredPreview(source, fit, crs),
            });
        })
        .catch(() => {
          if (active) setMapped(undefined);
        });
    else setMapped(undefined);
    return () => {
      active = false;
    };
  }, [source, fit, crs]);
  return mapped &&
    mapped.source === source &&
    mapped.fit === fit &&
    mapped.crs === crs
    ? mapped.data
    : undefined;
}
