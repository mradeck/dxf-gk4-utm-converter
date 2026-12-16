import proj4 from "proj4";
import catalog from "../catalog.json";

export const systems = Object.entries(catalog).map(([key, s]) => ({
  ...s,
  key,
  id: "EPSG:" + s.code,
}));
export const systemFor = (id: string) => systems.find((s) => s.id === id);
function register(grid: boolean) {
  for (const s of systems) {
    if (s.code === 3857 || (s.shift === "grid") !== grid) continue;
    const datum = grid
      ? " +nadgrids=BETA2007"
      : s.shift
        ? " +towgs84=" + s.shift
        : "";
    proj4.defs(s.id, s.proj + datum + " +units=m +no_defs");
  }
}
register(false);
export function installGrid(data: ArrayBuffer) {
  if (data.byteLength !== 83712) throw new Error("BeTA2007");
  proj4.nadgrid("BETA2007", data);
  register(true);
}
let loading: Promise<void> | undefined;
export async function prepareCrs(id: string) {
  if (systemFor(id)?.shift === "grid") {
    loading ??= fetch("./grids/BETA2007.gsb")
      .then((r) => r.arrayBuffer())
      .then(installGrid)
      .catch((e) => {
        loading = undefined;
        throw e;
      });
    await loading;
  }
}

let current: File | undefined;
export async function customDefinition(crs: string, file: File) {
  const system = systemFor(crs);
  if (!system || system.shift !== "grid") throw new Error(crs);
  if (current !== file) {
    proj4.nadgrid("custom", await file.arrayBuffer());
    current = file;
  }
  return system.proj + " +nadgrids=custom +units=m +no_defs";
}
