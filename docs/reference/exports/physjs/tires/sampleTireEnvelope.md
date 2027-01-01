[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireEnvelope

# sampleTireEnvelope

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-envelope.ts:306`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tire-envelope.ts#L306)

**Usage**

```ts
sampleTireEnvelope(world, options, filter?)
```

`sampleTireEnvelope(world, options, filter?)` samples the vertical terrain profile under a 3-D wheel disc and returns an equivalent circular-segment contact at a prescribed hub pose `{ center, axle, radius }` without applying forces or waking bodies, returning `TireEnvelopeContact | undefined`.

## Import

```ts
import { sampleTireEnvelope } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`), finite 3-component `center`, positive `radius`, and non-vertical `axle`. Sensors and disabled colliders are excluded; `filter` can exclude chassis or other bodies.
- Casts 101 vertical rays along the wheel heading, sums the disc/terrain overlap `area` (m²) and converts it to an equivalent radial `depth`. Returns `{ center, forward, lateral, camber, area, depth, hit, supports }`: `hit` is on the support with the largest overlap, and `supports` lists one `{ hit, weight }` per body.
- Returns `undefined` when the disc clears the terrain, the overlap exceeds half the disc, or the hub is at or below the surface under it.

### TypeScript signatures

```ts
function sampleTireEnvelope(world: World, options: TireEnvelopeOptions, filter?: QueryFilter): TireEnvelopeContact | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, sampleTireEnvelope } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample the equivalent envelope depth on flat ground. The result rounds to 0.02 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const env = sampleTireEnvelope(world, { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35 });
assert.ok(env !== undefined);
const depth = Number(env.depth.toFixed(4));
assert.equal(depth, 0.02);
console.log(depth);
```
**Out[1]=**
```text
0.02
```

### Scope

Sample an envelope that overlaps a raised cleat ahead of the wheel. The cleat contributes to the contact.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const cleat = addBody(world, { type: 'static', position: [0, 0.015, 0.12] });
addCollider(world, cleat, { shape: { type: 'box', halfExtents: [1, 0.015, 0.03] }, density: 1 });
const env = sampleTireEnvelope(world, { center: [0, 0.34, 0], axle: [1, 0, 0], radius: 0.35 });
assert.ok(env);
assert.ok(env.supports.some(({ hit }) => hit.body === cleat));
assert.ok(env.depth > 0.01);
const depth = Number(env.depth.toFixed(4));
assert.equal(depth, 0.0162);
console.log(env.depth > 0.01, depth);
```
**Out[2]=**
```text
true 0.0162
```

### Properties and Relations

Returns `undefined` when the disc is above the road or when the road body is excluded.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const high = sampleTireEnvelope(world, { center: [0, 0.5, 0], axle: [1, 0, 0], radius: 0.35 });
const excl = sampleTireEnvelope(world, { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35 }, { excludeBody: ground });
assert.equal(high, undefined);
assert.equal(excl, undefined);
console.log(high, excl);
```
**Out[3]=**
```text
undefined undefined
```

### Possible Issues

Non-positive `radius`, vertical `axle`, or 2-D world throws `RangeError`.

**In[4]:=**
```ts
const w3 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const w2 = createWorld({ dims: 2, gravity: [0, -9.81] });
const errs = [];
for (const fn of [
  () => sampleTireEnvelope(w3, { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0 }),
  () => sampleTireEnvelope(w3, { center: [0, 0.3, 0], axle: [0, 1, 0], radius: 0.35 }),
  () => sampleTireEnvelope(w2, { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0.35 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`sampleTireTread`](sampleTireTread.md) for multi-strip lateral enveloping and [`sampleTireSinglePoint`](sampleTireSinglePoint.md) / [`sampleTireFourPoint`](sampleTireFourPoint.md) for disc contact models.

[`sampleTireTread`](sampleTireTread.md) · [`sampleTireSinglePoint`](sampleTireSinglePoint.md) · [`sampleTireFourPoint`](sampleTireFourPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-envelope.ts#L306`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tire-envelope.ts#L306)

<!-- END GENERATED -->
