[PhysJS Reference](../../index.md) / [Tires](index.md) / estimateTMsimpleTire

# estimateTMsimpleTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tmsimple.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tmsimple.ts#L39)

**Usage**

```ts
estimateTMsimpleTire(options)
```

`estimateTMsimpleTire(options)` synthesizes a validated `TMsimpleModel`, unloaded wheel `radius` (m), and vertical `tireDamping` (N s/m) from tire category (`"passenger"` or `"truck"`), rated load, mass, section width, aspect ratio, and rim diameter.

## Import

```ts
import { estimateTMsimpleTire } from '@danielsimonjr/physjs';
```

## Details

- Computes `section = width * aspectRatio`, `radius = 0.5 * rimDiameter + section`, `nominalLoad = 0.5 * ratedLoad * pressureRatio^0.8` (default `pressureRatio = 1`), `radialStiffness = ratedLoad / (0.16 * section)`, and `tireDamping = 2 * dampingRatio * sqrt(mass * radialStiffness)` (default `dampingRatio = 0.5`).
- Fits longitudinal and lateral stiffness/peak/sliding pairs at `1x` and `2x` `nominalLoad` using passenger 70-series or truck 80-series reference curve families, with `maxLoad = 3.5 * nominalLoad`, `referenceFriction = 0.8`, `rollingResistance = 0.015`, and rim bottoming at `rimRadius + 0.01 m` with `5 * radialStiffness`.
- Returns `{ radius, tire, tireDamping }` ready for `createVehicle` (`radius`, `tire`, and `suspension.tireDamping`) or standalone `stepTMsimpleTire`. Throws `RangeError` for invalid category, non-positive geometry/load/mass/`pressureRatio`, negative `dampingRatio` or a section too shallow for the rim bottoming stop, and `TypeError` for unknown keys or missing/non-numeric values.

### TypeScript signatures

```ts
function estimateTMsimpleTire(options: TMsimpleEstimateOptions): { radius: number; tire: TMsimpleModel; tireDamping: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { estimateTMsimpleTire } from '@danielsimonjr/physjs';
```

### Basic Examples

Estimate a 215/60R16 passenger tire and inspect its unloaded radius, nominal load, and damping.

**In[1]:=**
```ts
const est = estimateTMsimpleTire({
  category: 'passenger',
  ratedLoad: 6000,
  mass: 12,
  width: 0.215,
  aspectRatio: 0.6,
  rimDiameter: 0.4064
});
assert.ok(Math.abs(est.radius - (0.2032 + 0.215 * 0.6)) < 1e-12);
assert.equal(est.tire.model, 'tmsimple');
assert.equal(est.tire.nominalLoad, 3000);
assert.ok(est.tireDamping > 0);
assert.equal(Number(est.radius.toFixed(4)), 0.3322);
assert.equal(Math.round(est.tireDamping), 1868);
console.log(Number(est.radius.toFixed(4)), est.tire.nominalLoad, Math.round(est.tireDamping));
```
**Out[1]=**
```text
0.3322 3000 1868
```

### Scope

Compare `truck` category and adjusted `pressureRatio` / `dampingRatio`.

**In[2]:=**
```ts
const base = estimateTMsimpleTire({
  category: 'truck', ratedLoad: 25000, mass: 45, width: 0.295, aspectRatio: 0.8, rimDiameter: 0.5715
});
const over = estimateTMsimpleTire({
  category: 'truck', ratedLoad: 25000, mass: 45, width: 0.295, aspectRatio: 0.8, rimDiameter: 0.5715,
  pressureRatio: 1.2, dampingRatio: 0.25
});
assert.ok(over.tire.nominalLoad > base.tire.nominalLoad);
assert.ok(Math.abs(over.tireDamping - 0.5 * base.tireDamping) < 1e-9);
assert.equal(Number((over.tireDamping / base.tireDamping).toFixed(2)), 0.5);
console.log(over.tire.nominalLoad > base.tire.nominalLoad, Number((over.tireDamping / base.tireDamping).toFixed(2)));
```
**Out[2]=**
```text
true 0.5
```

### Properties and Relations

The returned `tire` is frozen, with `maxLoad` at 3.5 times `nominalLoad` and `referenceFriction` 0.8.

**In[3]:=**
```ts
const est = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 5000, mass: 10, width: 0.2, aspectRatio: 0.65, rimDiameter: 0.381
});
assert.equal(Object.isFrozen(est.tire), true);
assert.equal(est.tire.maxLoad, 3.5 * est.tire.nominalLoad);
assert.equal(est.tire.referenceFriction, 0.8);
console.log(Object.isFrozen(est.tire), est.tire.referenceFriction);
```
**Out[3]=**
```text
true 0.8
```

### Possible Issues

Unsupported category, non-positive `ratedLoad`, or unknown option keys throw.

**In[4]:=**
```ts
const base = { category: 'passenger', ratedLoad: 6000, mass: 12, width: 0.215, aspectRatio: 0.6, rimDiameter: 0.4064 };
const errs = [];
for (const opts of [
  { ...base, category: 'racing' },
  { ...base, ratedLoad: 0 },
  { ...base, speedRating: 'H' }
]) {
  try { estimateTMsimpleTire(opts); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`stepTMsimpleTire`](stepTMsimpleTire.md) and [`tmsimpleNormalForce`](tmsimpleNormalForce.md) to evaluate the estimated tire, and [`createVehicle`](../vehicles/createVehicle.md) to mount it.

[`stepTMsimpleTire`](stepTMsimpleTire.md) · [`tmsimpleNormalForce`](tmsimpleNormalForce.md) · [`createVehicle`](../vehicles/createVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmsimple.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tmsimple.ts#L39)

<!-- END GENERATED -->
