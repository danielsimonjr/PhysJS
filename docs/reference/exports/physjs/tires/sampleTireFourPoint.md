[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireFourPoint

# sampleTireFourPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-four-point.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tire-four-point.ts#L137)

**Usage**

```ts
sampleTireFourPoint(world, options, filter?)
```

`sampleTireFourPoint(world, options, filter?)` queries the four-point disc terrain contact model (`forward`, `backward`, `positiveAxle`, `negativeAxle` probes) at a prescribed 3-D wheel pose `{ center, axle, radius, width }`, returning `TireFourPointContact | undefined` without applying forces.

## Import

```ts
import { sampleTireFourPoint } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world, finite `center`, non-vertical `axle`, positive `radius`, and positive `width` (m).
- Evaluates four sequential probes offset by `+-0.1 * radius` along the wheel heading and `+-0.3 * width` along the spin axis, updating the projection normal after each accepted hit.
- Returns `{ center, forward, lateral, camber, depth, hit, samples }` where `depth` is the mean penetration of accepted probes and `hit` is sampled at their average horizontal projection, or `undefined` when no probe contacts terrain.

### TypeScript signatures

```ts
function sampleTireFourPoint(world: World, options: TireFourPointOptions, filter?: QueryFilter): TireFourPointContact | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, sampleTireFourPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample four-point contact on flat ground and inspect all four accepted probes and mean `depth`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const contact = sampleTireFourPoint(world, { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35, width: 0.22 });
assert.ok(contact !== undefined);
assert.equal(contact.samples.length, 4);
assert.deepEqual(contact.samples.map((s) => s.probe), ['forward', 'backward', 'positiveAxle', 'negativeAxle']);
assert.ok(contact.depth > 0 && contact.depth < 0.025);
console.log(contact.samples.length, contact.samples.map((s) => s.probe).join(','));
```
**Out[1]=**
```text
4 forward,backward,positiveAxle,negativeAxle
```

### Scope

Returns `undefined` when the disc is above the terrain.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const miss = sampleTireFourPoint(world, { center: [0, 0.6, 0], axle: [1, 0, 0], radius: 0.35, width: 0.22 });
assert.equal(miss, undefined);
console.log(miss);
```
**Out[2]=**
```text
undefined
```

### Properties and Relations

Mean `depth` equals the arithmetic mean of `samples[i].depth`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const contact = sampleTireFourPoint(world, { center: [0, 0.32, 0], axle: [1, 0, 0], radius: 0.35, width: 0.2 });
const avg = contact.samples.reduce((s, p) => s + p.depth, 0) / contact.samples.length;
assert.ok(Math.abs(contact.depth - avg) < 1e-12);
const depth = Number(contact.depth.toFixed(5));
assert.equal(depth, 0.02653);
console.log(depth, Math.abs(contact.depth - avg) < 1e-12);
```
**Out[3]=**
```text
0.02653 true
```

### Possible Issues

Non-positive `width`, vertical `axle`, or unknown keys throw.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const errs = [];
for (const fn of [
  () => sampleTireFourPoint(world, { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0.35, width: 0 }),
  () => sampleTireFourPoint(world, { center: [0, 0.3, 0], axle: [0, 1, 0], radius: 0.35, width: 0.2 }),
  () => sampleTireFourPoint(world, { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0.35, width: 0.2, strips: 3 })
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

See [`sampleTireSinglePoint`](sampleTireSinglePoint.md), [`sampleTireEnvelope`](sampleTireEnvelope.md), and [`sampleTireTread`](sampleTireTread.md) for alternative tire contact samplers.

[`sampleTireSinglePoint`](sampleTireSinglePoint.md) · [`sampleTireEnvelope`](sampleTireEnvelope.md) · [`sampleTireTread`](sampleTireTread.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-four-point.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tire-four-point.ts#L137)

<!-- END GENERATED -->
