import catalog from "../catalog.json";
const preferred = [
  "utm",
  "25833",
  "gk4",
  "31467",
  "31466",
  "31469",
  "5682",
  "5683",
  "5684",
  "5685",
  "4647",
  "5650",
];
export const keys = [...new Set([...preferred, ...Object.keys(catalog)])];
export const systems: Record<
  string,
  { name: string; epsg: string; axes: string; shift: string }
> = Object.fromEntries(
  Object.entries(catalog).map(([key, s]) => [
    key,
    { ...s, epsg: "EPSG:" + s.code, axes: "EPSG:" + s.code + " · X / Y" },
  ]),
);
systems.local = { name: "Local XY", epsg: "XY", axes: "X / Y", shift: "" };
export const label = (key: string) =>
  systems[key].epsg + " · " + systems[key].name;
export function fileDirection(name: string) {
  let epsg = name
    .match(/epsg[ _:-]?(\d{4,5})(?!\d)/gi)
    ?.pop()
    ?.replace(/\D/g, "");
  // Compound DB_REF2003/2016 codes: use their horizontal component only.
  if (Number(epsg) >= 9928 && Number(epsg) <= 9935)
    epsg = String(5682 + ((Number(epsg) - 9928) % 4));
  if (!epsg && /(?:^|[_ -])(?:lok[_ -]?ks|lokal|local)(?:[_. -]|$)/i.test(name))
    return "local-utm";
  const zone = name.match(/utm[ _-]?(3[123])(?!\d)/i)?.[1];
  const gk = name.match(/gk[ _-]?([2-5])(?!\d)/i)?.[1];
  const code =
    epsg ||
    (zone
      ? "258" + zone
      : gk
        ? String((/db[_ -]?ref/i.test(name) ? 5680 : 31464) + Number(gk))
        : null);
  const source = keys.find((k) => systems[k].epsg === "EPSG:" + code);
  return source ? source + (source === "utm" ? "-gk4" : "-utm") : "auto";
}
