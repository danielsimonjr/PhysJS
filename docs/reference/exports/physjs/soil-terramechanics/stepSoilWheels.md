[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / stepSoilWheels

# stepSoilWheels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:889`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L889)

**Usage**

```ts
stepSoilWheels(soil, wheels, dt, validate?)
```

`stepSoilWheels(soil, wheels, dt, validate?)` advances the deformable `soil` grid by `dt` seconds under a batch of rigid cylindrical `SoilWheel` treads, optionally letting `validate(contacts)` abort before committing, and returns one `SoilContact` per wheel.

## Import

```ts
import { stepSoilWheels } from '@danielsimonjr/physjs';
```

## Details

- Evaluates all `SoilWheel` treads simultaneously via `wheelPad` and `integrate(..., commit = true, validate)` using the SCM wheel shear accumulation model (scalar shear travel opposing instantaneous slip velocity).
- If `validate` is provided, it is invoked with the computed `contacts` array before any soil buffer (`sinkage`, `rut`, `pressure`, `shear`, `rest`, `time`) is mutated. If `validate` throws, `soil` remains completely untouched.
- Passing `wheels = []` unloads all previously active cells so they rebound elastically to `rut` while advancing `soil.time` by `dt`. Throws `TypeError('Expected wheels')` if `wheels` is not an array.

### TypeScript signatures

```ts
function stepSoilWheels(soil: Soil, wheels: readonly SoilWheel[], dt: number, validate?: (contacts: readonly SoilContact[]) => void): SoilContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilHeight, soilSample, stepSoilWheels } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a spinning rigid wheel on deformable soil and verify rut formation, upward support, and forward traction.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 20, rows: 20, cellSize: 0.1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const [c] = stepSoilWheels(soil, [{ center: [0, 0.26, 0], axis: [0, 0, 1], radius: 0.3, width: 0.2, velocity: [0.5, 0, 0], angularVelocity: [0, 0, -5] }], 0.01);
const s = soilSample(soil, 0.05, 0.05);
assert.ok(c.normalForce > 0 && c.force[0] > 0);
assert.ok(s.rut > 0);
assert.equal(soil.time, 0.01);
console.log(c.normalForce.toFixed(1), c.force[0].toFixed(1), s.rut.toFixed(4));
```
**Out[1]=**
```text
744.7 140.7 0.0321
```

### Scope

Use the `validate` callback to reject a step atomically before `soil` is modified.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 20, rows: 20, cellSize: 0.1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
let msg = '';
try {
  stepSoilWheels(soil, [{ center: [0, 0.26, 0], axis: [0, 0, 1], radius: 0.3, width: 0.2 }], 0.01, (contacts) => {
    if (contacts[0].normalForce > 100) throw new Error('overload');
  });
} catch (e) {
  msg = e.message;
}
assert.equal(msg, 'overload');
assert.equal(soil.time, 0);
assert.equal(soilHeight(soil, 0.05, 0.05), 0);
console.log(msg, soil.time, soilHeight(soil, 0.05, 0.05));
```
**Out[2]=**
```text
overload 0 0
```

### Properties and Relations

A `covered(x, z)` callback masks out soil samples already claimed by another support (returning `true` everywhere yields zero contact area).

**In[3]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 20, rows: 20, cellSize: 0.1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const [c] = stepSoilWheels(soil, [{ center: [0, 0.26, 0], axis: [0, 0, 1], radius: 0.3, width: 0.2, covered: () => true }], 0.01);
assert.equal(c.area, 0);
assert.equal(c.normalForce, 0);
assert.equal(soil.time, 0.01);
console.log(c.area, c.normalForce, soil.time);
```
**Out[3]=**
```text
0 0 0.01
```

### Possible Issues

A `covered` callback returning a non-boolean or a non-positive `dt` throws without committing to `soil`.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 10, rows: 10, cellSize: 0.2,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const errs = [];
try { stepSoilWheels(soil, [{ center: [0, 0.26, 0], axis: [0, 0, 1], radius: 0.3, width: 0.2, covered: () => 1 }], 0.01); } catch (e) { errs.push(e.name + ': ' + e.message); }
try { stepSoilWheels(soil, [], 0); } catch (e) { errs.push(e.name); }
assert.equal(errs[0], 'TypeError: wheel coverage must be boolean');
assert.equal(errs[1], 'RangeError');
assert.equal(soil.time, 0);
console.log(errs[0], '|', soil.time);
```
**Out[4]=**
```text
TypeError: wheel coverage must be boolean | 0
```

## See Also

See [`previewSoilWheels`](previewSoilWheels.md) to evaluate wheel contacts without mutating `soil`, [`stepSoil`](stepSoil.md) for rectangular footprints, and [`createSoil`](createSoil.md) to build the terrain.

[`previewSoilWheels`](previewSoilWheels.md) · [`stepSoil`](stepSoil.md) · [`applySoil`](applySoil.md) · [`createSoil`](createSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L889`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L889)

<!-- END GENERATED -->
