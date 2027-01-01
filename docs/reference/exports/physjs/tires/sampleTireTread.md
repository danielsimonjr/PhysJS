[PhysJS Reference](../../index.md) / [Tires](index.md) / sampleTireTread

# sampleTireTread

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tire-envelope.ts:351`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tire-envelope.ts#L351)

**Usage**

```ts
sampleTireTread(world, options, filter?)
```

`sampleTireTread(world, options, filter?)` samples `strips` equal-width parallel circular tire envelopes distributed across `width` along the positive spin `axle`, returning an array of geometrically loaded `TireTreadSample` entries (`{ index, offset, envelope }`).

## Import

```ts
import { sampleTireTread } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world, finite `center`, non-vertical `axle`, positive `radius`, positive `width` (m), and integer `strips` in `[1, 64]` (`RangeError("expected 1 to 64 tire strips")` otherwise).
- Places strip midpoints symmetrically from `-width/2` toward `+width/2` along `axle`. Unloaded strips (clearing the terrain) are omitted from the returned array.
- Each returned entry reports its zero-based `index` (`0 .. strips - 1`), signed lateral `offset` along `axle` (m), and its `TireEnvelopeContact`.

### TypeScript signatures

```ts
function sampleTireTread(world: World, options: TireTreadOptions, filter?: QueryFilter): TireTreadSample[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, sampleTireEnvelope, sampleTireTread } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample 3 equal-width tread strips across a `0.24 m` wide tire resting on flat ground.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const samples = sampleTireTread(world, {
  center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35, width: 0.24, strips: 3
});
assert.equal(samples.length, 3);
assert.deepEqual(samples.map((s) => Number(s.offset.toFixed(2))), [-0.08, 0, 0.08]);
console.log(samples.length, JSON.stringify(samples.map((s) => Number(s.offset.toFixed(2)))));
```
**Out[1]=**
```text
3 [-0.08,0,0.08]
```

### Scope

On a curb edge that supports only half the tread width, only the loaded strips appear in the result.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const curb = addBody(world, { type: 'static', position: [5, -0.5, 0] });
addCollider(world, curb, { shape: { type: 'box', halfExtents: [5, 0.5, 10] }, density: 1 });
const samples = sampleTireTread(world, {
  center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35, width: 0.24, strips: 4
});
assert.equal(samples.length, 2);
assert.deepEqual(samples.map((s) => s.index), [2, 3]);
console.log(samples.length, JSON.stringify(samples.map((s) => s.index)));
```
**Out[2]=**
```text
2 [2,3]
```

### Properties and Relations

With `strips: 1`, the single strip at `offset = 0` matches `sampleTireEnvelope`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const disc = { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35 };
const envelope = sampleTireEnvelope(world, disc);
const samples = sampleTireTread(world, { ...disc, width: 0.2, strips: 1 });
assert.equal(samples.length, 1);
assert.equal(samples[0].offset, 0);
assert.ok(envelope);
assert.equal(samples[0].envelope.depth, envelope.depth);
const depth = Number(samples[0].envelope.depth.toFixed(4));
assert.equal(depth, 0.02);
console.log(samples[0].offset, depth);
```
**Out[3]=**
```text
0 0.02
```

### Possible Issues

Passing `strips` outside `1..64`, non-integer `strips`, or non-positive `width` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const base = { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.35, width: 0.2, strips: 3 };
const errs = [];
for (const opts of [
  { ...base, strips: 0 },
  { ...base, strips: 65 },
  { ...base, strips: 1.5 },
  { ...base, width: 0 }
]) {
  try { sampleTireTread(world, opts); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError","RangeError"]
```

## See Also

See [`sampleTireEnvelope`](sampleTireEnvelope.md) for single-plane enveloping and [`sampleTireFourPoint`](sampleTireFourPoint.md) for four-point disc queries.

[`sampleTireEnvelope`](sampleTireEnvelope.md) · [`sampleTireFourPoint`](sampleTireFourPoint.md) · [`sampleTireSinglePoint`](sampleTireSinglePoint.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-envelope.ts#L351`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tire-envelope.ts#L351)

<!-- END GENERATED -->
