[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / validateSoilLoads

# validateSoilLoads

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:900`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L900)

**Usage**

```ts
validateSoilLoads(world, loads)
```

`validateSoilLoads(world, loads)` validates every `SoilLoad` (`SoilFootprint` or `SoilColliderFootprint`) against `world` without sampling or mutating any soil grid, returning `undefined` when all loads are valid.

## Import

```ts
import { validateSoilLoads } from '@danielsimonjr/physjs';
```

## Details

- Checks `world.dims === 3` (`RangeError('Expected a 3D world')`) and `Array.isArray(loads)` (`TypeError('Expected footprints')`).
- Runs the exact same `footprint(p, world)` validator used by `previewSoil` and `applySoil`: verifies allowed fields, positive `width`/`length`, finite `center`/`yaw` (radians around `+Y`)/`velocity`, valid `shear` properties, live enabled `'dynamic'` body owner for rectangular pads, and valid attached colliders for `SoilColliderFootprint`.
- Has no side effects and requires no `Soil` instance; useful for fail-fast scenario or controller setup checks.

### TypeScript signatures

```ts
function validateSoilLoads(world: World, loads: readonly SoilLoad[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, setBodyEnabled, validateSoilLoads } from '@danielsimonjr/physjs';
```

### Basic Examples

Validate a rectangular body-local `SoilFootprint` on a 3-D dynamic body.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const body = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const res = validateSoilLoads(world, [{ body, center: [0, -0.2, 0], width: 0.4, length: 0.6, yaw: 0.1 }]);
assert.equal(res, undefined);
console.log(res);
```
**Out[1]=**
```text
undefined
```

### Scope

Validate a `SoilColliderFootprint` referencing a live collider attached to the body, as well as an empty load list.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const body = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const col = addCollider(world, body, { shape: { type: 'box', halfExtents: [0.3, 0.1, 0.4] }, density: 1 });
assert.equal(validateSoilLoads(world, [{ body, colliders: [col], width: 0.6 }]), undefined);
assert.equal(validateSoilLoads(world, []), undefined);
console.log('ok', 2);
```
**Out[2]=**
```text
ok 2
```

### Properties and Relations

Validates `SoilContactShear` fields (`areaRatio` in `[0, 1]`, `frictionAngle < pi/2`, positive `shearLength`) before any soil step runs.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const ok = validateSoilLoads(world, [{
  body, center: [0, 0, 0], width: 0.5, length: 0.5,
  shear: { areaRatio: 0.5, cohesion: 100, frictionAngle: 0.4, shearLength: 0.02 },
}]);
assert.equal(ok, undefined);
console.log(ok === undefined);
```
**Out[3]=**
```text
true
```

### Possible Issues

A 2-D world, non-array `loads`, disabled pad owner, or static pad owner throws immediately.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const dyn = addBody(w3, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const wall = addBody(w3, { type: 'static' });
setBodyEnabled(w3, dyn, false);
const errs = [];
for (const fn of [
  () => validateSoilLoads(w2, []),
  () => validateSoilLoads(w3, null),
  () => validateSoilLoads(w3, [{ body: dyn, center: [0, 0, 0], width: 0.5, length: 0.5 }]),
  () => validateSoilLoads(w3, [{ body: wall, center: [0, 0, 0], width: 0.5, length: 0.5 }]),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'RangeError: Expected a 3D world',
  'TypeError: Expected footprints',
  'RangeError: disabled soil pad owner',
  'RangeError: Expected a dynamic soil body',
]);
console.log(errs.length, errs[2]);
```
**Out[4]=**
```text
4 RangeError: disabled soil pad owner
```

## See Also

See [`applySoil`](applySoil.md) and [`previewSoil`](previewSoil.md) for stepping and previewing validated loads, and [`createSoil`](createSoil.md) to create the soil grid.

[`applySoil`](applySoil.md) · [`previewSoil`](previewSoil.md) · [`createSoil`](createSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L900`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L900)

<!-- END GENERATED -->
