import { test } from "node:test";
import assert from "node:assert/strict";
import { solve, applyFit } from "../src/controlPoints.ts";

const pair = (x, y, error = 0, check = false) => ({
  name: "P",
  source: [4448600 + x, 5377200 + y],
  target: [691000 - 2 * y + error, 5350000 + 2 * x],
  check,
});
const base = [pair(-10, 0), pair(10, 0)];
test("rotation and scale at a large offset, with independent check", () => {
  const fit = solve({ pairs: [...base, pair(0, 5, 0.1, true)], fixed: false });
  assert.deepEqual(applyFit(fit, [4448601, 5377205]), [690990, 5350002]);
  assert.equal(fit.rotationDegrees, 90);
  assert.equal(fit.scale, 2);
  assert.equal(fit.rms, 0);
  assert.ok(Math.abs(fit.residuals[2] - 0.1) < 1e-8);
});
test("unit scale retains rotation and exposes disagreement", () => {
  const fit = solve({ pairs: base, fixed: true });
  assert.equal(fit.scale, 1);
  assert.equal(fit.rms, 10);
  assert.equal(fit.rotationDegrees, 90);
});
test("multiple controls contribute equally to least squares", () => {
  const fit = solve({ pairs: [...base, pair(0, 0, 3)], fixed: false });
  assert.deepEqual(fit.residuals, [1, 1, 2]);
  assert.equal(fit.rms, Math.sqrt(2));
});
test("insufficient, coincident or non-finite controls cannot be used", () => {
  for (const pairs of [
    [],
    [base[0], pair(0, 0, 0, true)],
    [...base, base[0]],
    [...base, pair(NaN, 1)],
    [...base, { ...pair(2, 2), target: base[0].target }],
  ])
    assert.equal(solve({ pairs, fixed: false }), null);
});
