export type XY = [number, number];
export type Pair = { name: string; source: XY; target: XY; check: boolean };
export type Registration = { pairs: Pair[]; fixed: boolean };
export type Fit = Registration & {
  a: number;
  b: number;
  sourceCenter: XY;
  targetCenter: XY;
  scale: number;
  rotationDegrees: number;
  rms: number;
  residuals: number[];
};
export function applyFit(
  f: Pick<Fit, "a" | "b" | "sourceCenter" | "targetCenter">,
  [x, y]: XY,
): XY {
  const dx = x - f.sourceCenter[0],
    dy = y - f.sourceCenter[1];
  return [
    f.targetCenter[0] + f.a * dx - f.b * dy,
    f.targetCenter[1] + f.b * dx + f.a * dy,
  ];
}

// Orientation-preserving 2D similarity. Center first to retain precision for large CAD offsets.
export function solve(input: Registration): Fit | null {
  const controls = input.pairs.filter((p) => !p.check);
  if (
    controls.length < 2 ||
    input.pairs.some((p) => ![...p.source, ...p.target].every(Number.isFinite))
  )
    return null;
  function center(side: "source" | "target"): XY {
    const sum: XY = [0, 0],
      seen = new Set<string>();
    for (const p of controls) {
      sum[0] += p[side][0];
      sum[1] += p[side][1];
      seen.add(p[side].join(","));
    }
    return seen.size !== controls.length
      ? [NaN, NaN]
      : [sum[0] / controls.length, sum[1] / controls.length];
  }
  const s = center("source"),
    t = center("target");
  let dot = 0,
    cross = 0,
    den = 0;
  for (const p of controls) {
    const x = p.source[0] - s[0],
      y = p.source[1] - s[1],
      u = p.target[0] - t[0],
      v = p.target[1] - t[1];
    dot += x * u + y * v;
    cross += x * v - y * u;
    den += x * x + y * y;
  }
  const divisor = input.fixed ? Math.hypot(dot, cross) : den;
  const a = dot / divisor,
    b = cross / divisor,
    scale = Math.hypot(a, b);
  if (!Number.isFinite(scale) || scale < 1e-10 || den < 1e-12) return null;
  const fit = { a, b, sourceCenter: s, targetCenter: t };
  let square = 0;
  const residuals = input.pairs.map((p) => {
    const [x, y] = applyFit(fit, p.source);
    const d = Math.hypot(x - p.target[0], y - p.target[1]);
    if (!p.check) square += d * d;
    return d;
  });
  return {
    ...input,
    ...fit,
    scale,
    rotationDegrees: (Math.atan2(b, a) * 180) / Math.PI,
    rms: Math.sqrt(square / controls.length),
    residuals,
  };
}
