[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / previewSoilWheels

# previewSoilWheels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:875`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/soil.ts#L875)

**Usage**

```ts
previewSoilWheels(soil, wheels, dt)
```

`previewSoilWheels(soil, wheels, dt)` evaluates the soil contact forces, torques, areas, and sinkages for a batch of rigid cylindrical `SoilWheel` treads over `dt` seconds without modifying `soil`.

## Import

```ts
import { previewSoilWheels } from '@danielsimonjr/physjs';
```

## Details

- Each `SoilWheel` specifies world hub `center` (`[x, y, z]`), nonzero axle direction `axis` (normalized internally), positive `radius` (m) and `width` (m), optional hub `velocity` (m/s), optional world `angularVelocity` (rad/s), optional `shear` (`SoilContactShear`), and optional read-only `covered(x, z) => boolean` mask.
- Projects each oriented closed cylinder onto vertical probe rays (`soil.options.samplesPerAxis` per cell axis), evaluates Bekker normal pressure and SCM scalar-travel Janosi-Hanamoto shear traction (opposing instantaneous slip direction), and computes `torque` about the wheel hub `center`.
- Because `commit = false`, `soil` buffers and `soil.time` remain completely unchanged. Throws `TypeError('Expected wheels')` if `wheels` is not an array.

### TypeScript signatures

```ts
function previewSoilWheels(soil: Soil, wheels: readonly SoilWheel[], dt: number): SoilContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, previewSoilWheels, stepSoilWheels } from '@danielsimonjr/physjs';
```

### Basic Examples

Preview a 0.3 m radius, 0.2 m wide rigid wheel sunk 0.04 m into flat soil without advancing `soil.time`.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 20, rows: 20, cellSize: 0.1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const wheel = { center: [0, 0.26, 0], axis: [0, 0, 1], radius: 0.3, width: 0.2 };
const [c] = previewSoilWheels(soil, [wheel], 0.01);
assert.ok(c.area > 0);
assert.ok(c.normalForce > 0);
assert.equal(soil.time, 0);
assert.equal(soil.active.size, 0);
console.log(c.area.toFixed(3), c.normalForce.toFixed(1), soil.time);
```
**Out[1]=**
```text
0.040 744.7 0
```

### Scope

Apply forward-drive spin (`angularVelocity = [0, 0, -5]` rad/s) to preview forward traction force (`+x`) and resisting hub torque.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 20, rows: 20, cellSize: 0.1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const wheel = { center: [0, 0.26, 0], axis: [0, 0, 1], radius: 0.3, width: 0.2, velocity: [0.5, 0, 0], angularVelocity: [0, 0, -5] };
const [c] = previewSoilWheels(soil, [wheel], 0.01);
assert.ok(c.force[0] > 0);
assert.ok(c.torque[2] > 0);
assert.equal(soil.time, 0);
console.log(c.force[0].toFixed(1), c.torque[2].toFixed(1));
```
**Out[2]=**
```text
140.7 36.6
```

### Properties and Relations

`previewSoilWheels` matches the contact returned by `stepSoilWheels` on the same initial soil state.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 20, rows: 20, cellSize: 0.1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const wheels = [{ center: [0, 0.26, 0], axis: [0, 0, 1], radius: 0.3, width: 0.2 }];
const [pre] = previewSoilWheels(soil, wheels, 0.01);
const [stepped] = stepSoilWheels(soil, wheels, 0.01);
assert.deepEqual(pre.force, stepped.force);
assert.deepEqual(pre.torque, stepped.torque);
assert.equal(soil.time, 0.01);
console.log(pre.normalForce === stepped.normalForce, soil.time);
```
**Out[3]=**
```text
true 0.01
```

### Possible Issues

A non-array `wheels` argument, zero axle `axis`, or non-positive `radius` throws.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const errs = [];
for (const fn of [
  () => previewSoilWheels(soil, null, 0.01),
  () => previewSoilWheels(soil, [{ center: [0, 0.2, 0], axis: [0, 0, 0], radius: 0.3, width: 0.2 }], 0.01),
  () => previewSoilWheels(soil, [{ center: [0, 0.2, 0], axis: [0, 0, 1], radius: 0, width: 0.2 }], 0.01),
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError","RangeError"]
```

## See Also

See [`stepSoilWheels`](stepSoilWheels.md) to commit wheel soil deformation, [`previewSoil`](previewSoil.md) for body-local footprints, and [`createSoil`](createSoil.md) to configure `samplesPerAxis`.

[`stepSoilWheels`](stepSoilWheels.md) · [`previewSoil`](previewSoil.md) · [`createSoil`](createSoil.md) · [`soilSample`](soilSample.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L875`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/soil.ts#L875)

<!-- END GENERATED -->
