[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireSinglePoint

# sampleTireSinglePoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-single-point.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tire-single-point.ts#L83)

**Usage**

```ts
sampleTireSinglePoint(world, options, filter?)
```

`sampleTireSinglePoint(world, options, filter?)` queries single-point disc contact against a 3-D `+Y`-up world at a prescribed hub pose `{ center, axle, radius }` without applying forces or waking bodies, returning `TireSinglePointContact | undefined`.

## Import

```ts
import { sampleTireSinglePoint } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`), finite 3-component `center`, positive `radius`, and a non-vertical `axle` vector (`hypot(axle[0], axle[2]) > 1e-9`; normalized internally).
- Projects a vertical foot ray below the disc bottom to get the local terrain normal, projects that normal into the wheel plane to compute radial overlap `depth`, then casts a second terrain sample at the projected support to return `{ center, forward, lateral, camber, depth, foot, hit }`.
- Sensors and disabled colliders are always excluded; `filter` (`QueryFilter`) can additionally exclude chassis or other colliders. Returns `undefined` when the disc is above the terrain or misses all supports.

### TypeScript signatures

```ts
function sampleTireSinglePoint(world: World, options: TireEnvelopeOptions, filter?: QueryFilter): TireSinglePointContact | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, sampleTireSinglePoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample a `0.35 m` radius wheel whose hub is `0.33 m` above flat `y = 0` ground (`0.02 m` overlap).

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const contact = sampleTireSinglePoint(world, { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35 });
assert.ok(contact !== undefined);
assert.ok(Math.abs(contact.depth - 0.02) < 1e-12);
assert.ok(Math.abs(contact.camber) < 1e-12);
console.log(Number(contact.depth.toFixed(4)), Number(contact.camber.toFixed(4)));
```
**Out[1]=**
```text
0.02 0
```

### Scope

Returns `undefined` when the wheel is airborne above the ground or filtered out via `excludeBody`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const airborne = sampleTireSinglePoint(world, { center: [0, 0.5, 0], axle: [1, 0, 0], radius: 0.35 });
const filtered = sampleTireSinglePoint(world, { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35 }, { excludeBody: ground });
assert.equal(airborne, undefined);
assert.equal(filtered, undefined);
console.log(airborne, filtered);
```
**Out[2]=**
```text
undefined undefined
```

### Properties and Relations

Tilting `axle` produces a nonzero `camber` angle (rad) relative to the flat terrain normal.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const tilt = 0.1;
const contact = sampleTireSinglePoint(world, {
  center: [0, 0.32, 0], axle: [Math.cos(tilt), Math.sin(tilt), 0], radius: 0.35
});
assert.ok(contact !== undefined && Math.abs(Math.abs(contact.camber) - tilt) < 1e-12);
console.log(Number(Math.abs(contact.camber).toFixed(4)));
```
**Out[3]=**
```text
0.1
```

### Possible Issues

A vertical axle (`[0, 1, 0]`), a 2-D world, or unknown option keys throw.

**In[4]:=**
```ts
const w3 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const w2 = createWorld({ dims: 2, gravity: [0, -9.81] });
const errs = [];
for (const fn of [
  () => sampleTireSinglePoint(w3, { center: [0, 0.3, 0], axle: [0, 1, 0], radius: 0.35 }),
  () => sampleTireSinglePoint(w2, { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0.35 }),
  () => sampleTireSinglePoint(w3, { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0.35, width: 0.2 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`sampleTireFourPoint`](sampleTireFourPoint.md), [`sampleTireEnvelope`](sampleTireEnvelope.md), and [`sampleTireTread`](sampleTireTread.md) for higher-fidelity terrain contact queries.

[`sampleTireFourPoint`](sampleTireFourPoint.md) · [`sampleTireEnvelope`](sampleTireEnvelope.md) · [`sampleTireTread`](sampleTireTread.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-single-point.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tire-single-point.ts#L83)

<!-- END GENERATED -->
