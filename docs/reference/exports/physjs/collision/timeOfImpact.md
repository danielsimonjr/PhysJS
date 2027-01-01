[PhysJS Reference](../../index.md) / [Collision](index.md) / timeOfImpact

# timeOfImpact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:421`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L421)

**Usage**

```ts
timeOfImpact(a, b, options?)
```

`timeOfImpact(a, b, options?)` sweeps two independently translating and rotating shapes over one unit of motion and returns the separation data with the fraction of that motion at first approach, or `undefined` when the supplied motions miss over `[0, maxFraction]`.

## Import

```ts
import { timeOfImpact } from '@danielsimonjr/physjs';
```

## Details

- The sweep parameter is a fraction of the full supplied motion, not seconds. Each `ShapeMotion` supplies the start pose (`shape`, `position`, `rotation`) and `displacement`, the linear travel of the pivot in metres. `rotation` is `[angle]` in radians about +z in 2-D, or a `[w, x, y, z]` quaternion in 3-D.
- Two fields can set the turn. `angularDisplacement` is the total world rotation in radians (`[angle]` in 2-D, or axis times angle in 3-D); it has a constant rate and includes full turns. `endRotation` is an absolute final orientation, in the same form as `rotation`; its normalized linear interpolation takes the shortest arc. `tangents` (Hermite endpoint derivatives) or `trajectory` (offsets from the constant-rate path) then bend the path that `displacement` and `angularDisplacement` define.
- `endRotation` is exclusive with `angularDisplacement`, `tangents` and `trajectory`. `tangents` and `trajectory` are exclusive with each other in the same motion. `pivot` is the initial centre of rotation in world coordinates and defaults to `position`.
- `maxFraction` ends the closed search interval in `[0,1]` and defaults to one. The returned `fraction` is always a fraction of the full motion, not of the shortened interval. A contact beyond `maxFraction` returns `undefined`.
- `targetDistance` sets the desired non-negative gap in metres reached at first approach (default 0, touching). `linearSlop` is the Box-style core clearance in metres, typically 0.005; it is exclusive with `targetDistance`. Its target separation is `max(linearSlop - radii, -linearSlop)`, where `radii` is the sum of the two sweep radii, so rounded shapes stop at a small overlap. A final pose within `linearSlop / 4` of that target also counts as a hit.
- `stopAtPenetration` defaults to true and returns an initial touch or penetration even when the pair is stationary or separating. When it is false, an initial contact that is closing still returns fraction 0, and an initial contact that is not closing is ignored. Shapes on straight paths with fixed orientations then return `undefined`. For a rotating or curved motion the search continues: it ignores the contact while the shapes separate, and it can return a later hit when they close again, either after they were apart or while they still overlap.
- With `stopAtPenetration: false`, a later hit after an initial penetration is not always the first return contact. The search can step over the part of the path where the shapes are apart. It can then report a later pose that already overlaps, with a negative `separation` and `initialOverlap` false, or miss the return and give `undefined`. If the return matters, start a second query from a pose where the shapes are apart.
- The result adds `fraction` and `initialOverlap` to the `ShapeDistance` fields: `distance` (unsigned, metres, zero on contact or penetration), `separation` (signed gap), `normal` (world unit vector from A toward B) and `pointA`/`pointB` (world witnesses at the time of impact). `initialOverlap` is true only for initial penetration beyond the collision tolerance of 1e-9 m, independent of `targetDistance`.
- The search is iterative, so compare results with a tolerance. If you swap the arguments, the fraction agrees within that tolerance. When the closest points are unique, the witnesses swap and `normal` flips. Parallel faces, edges or capsules can give other witnesses. Cores that coincide at the start, such as concentric circles, are an exception, because they have no unique normal. The spin of a ball about its own centre does not change the impact.
- `cache` accepts a `SimplexCache` reused across samples and successive queries. A query that throws leaves the supplied cache unchanged; a completed query updates it, also when the shapes miss.
- Throws `RangeError` for `maxFraction` outside `[0,1]`, a negative or non-finite `targetDistance`, a non-positive or non-finite `linearSlop`, `linearSlop` combined with `targetDistance`, conflicting motion fields, a 2-D `endRotation` opposite to the start orientation, a zero quaternion, non-finite components, mismatched shape dimensions, two half-spaces, or a search that does not converge. Throws `TypeError` for a non-boolean `stopAtPenetration`, a vector of the wrong length, or a `cache` that `createSimplexCache()` did not make.
- Companions: [`castShapePair`](castShapePair.md) sweeps fixed-orientation shapes over seconds and also returns local witnesses, [`sampleShapeMotion`](sampleShapeMotion.md) evaluates a `ShapeMotion` along the same path, and [`shapeDistance`](shapeDistance.md)/[`shapeContact`](shapeContact.md) are static queries.

### TypeScript signatures

```ts
function timeOfImpact(a: ShapeMotion, b: ShapeMotion, options?: ImpactOptions): ShapeImpact | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { castShapePair, sampleShapeMotion, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';
```

### Basic Examples

Two circles of radius 0.5 m have centres 4 m apart, so the gap is 3 m. A displacement of 3 m closes it at fraction 1, with contact at x = 3.5.

**In[1]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [3, 0] };
const b = { shape: ball, position: [4, 0] };
const hit = timeOfImpact(a, b);
const json = JSON.stringify({ normal: hit.normal, pointA: hit.pointA, pointB: hit.pointB });
assert.equal(hit.fraction, 1);
assert.deepEqual(JSON.parse(json), { normal: [1, 0], pointA: [3.5, 0], pointB: [3.5, 0] });
console.log(hit.fraction);
console.log(json);
```
**Out[1]=**
```text
1
{"normal":[1,0],"pointA":[3.5,0],"pointB":[3.5,0]}
```

An already-overlapping stationary pair reports fraction 0 with initialOverlap true.

**In[2]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const hit = timeOfImpact({ shape: ball, position: [0, 0] }, { shape: ball, position: [0.75, 0] });
assert.equal(hit.fraction, 0);
assert.equal(hit.distance, 0);
assert.ok(Math.abs(hit.separation + 0.25) < 1e-12);
assert.equal(hit.initialOverlap, true);
console.log(hit.fraction, hit.distance, hit.initialOverlap);
```
**Out[2]=**
```text
0 0 true
```

A displacement of 4 m closes the 3 m gap at fraction 0.75. An interval that ends at 0.5 misses it.

**In[3]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [4, 0] };
const b = { shape: ball, position: [4, 0] };
assert.ok(Math.abs(timeOfImpact(a, b).fraction - 0.75) < 1e-9);
const short = timeOfImpact(a, b, { maxFraction: 0.5 });
assert.equal(short, undefined);
console.log(short);
```
**Out[3]=**
```text
undefined
```

### Scope

The same problem in 3-D with two spheres: one call, no world, and witnesses with three components.

**In[4]:=**
```ts
const sphere = { type: 'sphere', radius: 0.5 };
const a = { shape: sphere, position: [0, 0, 0], displacement: [3, 0, 0] };
const b = { shape: sphere, position: [4, 0, 0] };
const hit = timeOfImpact(a, b);
const json = JSON.stringify({ normal: hit.normal, pointA: hit.pointA });
assert.equal(hit.fraction, 1);
assert.deepEqual(JSON.parse(json), { normal: [1, 0, 0], pointA: [3.5, 0, 0] });
console.log(hit.fraction);
console.log(json);
```
**Out[4]=**
```text
1
{"normal":[1,0,0],"pointA":[3.5,0,0]}
```

A ball orbits the origin from +x toward +y through one full turn. It reaches the stationary ball at the analytic angle π/2 - 2 asin(0.1), where the centres are 0.4 m apart.

**In[5]:=**
```ts
const ball = { type: 'circle', radius: 0.2 };
const sample = { shape: ball, position: [2, 0], angularDisplacement: [2 * Math.PI], pivot: [0, 0] };
const other = { shape: ball, position: [0, 2] };
const hit = timeOfImpact(sample, other);
const expected = (Math.PI / 2 - 2 * Math.asin(0.1)) / (2 * Math.PI);
assert.ok(Math.abs(hit.fraction - expected) < 1e-8);
console.log(Math.abs(hit.fraction - expected) < 1e-8);
```
**Out[5]=**
```text
true
```

### Properties and Relations

Swapping the arguments solves the same contact: the fraction is unchanged, the normal flips and the witnesses swap.

**In[6]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [3, 0] };
const b = { shape: ball, position: [4, 0] };
const hit = timeOfImpact(a, b);
const reverse = timeOfImpact(b, a);
const json = JSON.stringify({ normal: reverse.normal, pointA: reverse.pointA, pointB: reverse.pointB });
assert.equal(hit.fraction, 1);
assert.equal(reverse.fraction, 1);
assert.deepEqual(JSON.parse(json), { normal: [-1, 0], pointA: [3.5, 0], pointB: [3.5, 0] });
console.log(reverse.fraction);
console.log(json);
```
**Out[6]=**
```text
1
{"normal":[-1,0],"pointA":[3.5,0],"pointB":[3.5,0]}
```

A displacement of 7 m over the full motion matches a cast of 7 m/s over the default 1 s interval of castShapePair.

**In[7]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const hit = timeOfImpact({ shape: ball, position: [0, 0], displacement: [7, 0] }, { shape: ball, position: [8, 0] });
const cast = castShapePair({ shape: ball, position: [0, 0], velocity: [7, 0] }, { shape: ball, position: [8, 0] });
assert.equal(hit.fraction, 1);
assert.equal(cast.timeOfImpact, 1);
console.log(hit.fraction, cast.timeOfImpact);
```
**Out[7]=**
```text
1 1
```

targetDistance puts the hit at the requested stand-off: a rising floor meets a falling ball with a 0.125 m gap.

**In[8]:=**
```ts
const floor = { shape: { type: 'halfSpace2d', normal: [0, 1] }, displacement: [0, 0.25] };
const drop = { shape: { type: 'circle', radius: 0.25 }, position: [0, 1.5], displacement: [0, -2] };
const hit = timeOfImpact(floor, drop, { targetDistance: 0.125 });
const json = JSON.stringify({ pointA: hit.pointA, pointB: hit.pointB });
assert.ok(Math.abs(hit.fraction - 0.5) < 1e-9);
assert.ok(Math.abs(hit.distance - 0.125) < 1e-9);
assert.deepEqual(JSON.parse(json), { pointA: [0, 0.125], pointB: [0, 0.25] });
console.log(hit.fraction, hit.distance);
console.log(json);
```
**Out[8]=**
```text
0.5 0.125
{"pointA":[0,0.125],"pointB":[0,0.25]}
```

sampleShapeMotion evaluates the same path, so the poses sampled at the hit fraction touch.

**In[9]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [3, 0] };
const b = { shape: ball, position: [4, 0] };
const hit = timeOfImpact(a, b);
const at = (m) => ({ shape: m.shape, ...sampleShapeMotion(m, hit.fraction) });
const json = JSON.stringify(at(a).position);
const gap = shapeDistance(at(a), at(b)).distance;
assert.deepEqual(JSON.parse(json), [3, 0]);
assert.ok(gap < 1e-9);
console.log(json);
console.log(gap < 1e-9);
```
**Out[9]=**
```text
[3,0]
true
```

A spinning cube starts 0.3 m deep in a block and moves away. By default the query stops at fraction 0 with `initialOverlap` true. With `stopAtPenetration: false` the separating overlap is ignored until the cube is clear, and the result is `undefined`.

**In[10]:=**
```ts
const block = { shape: { type: 'box', halfExtents: [1, 1, 1] } };
const cube = { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, position: [1.2, 0, 0], displacement: [1, 0, 0], angularDisplacement: [0, 0, 1.5] };
const stopped = timeOfImpact(cube, block);
const ignored = timeOfImpact(cube, block, { stopAtPenetration: false });
assert.equal(stopped.fraction, 0);
assert.equal(stopped.initialOverlap, true);
assert.ok(Math.abs(stopped.separation + 0.3) < 1e-9);
assert.equal(ignored, undefined);
console.log(stopped.fraction, stopped.initialOverlap, stopped.separation.toFixed(4));
console.log(ignored);
```
**Out[10]=**
```text
0 true -0.3000
undefined
```

Two circles touch at the start. The first one moves away on a curved path and comes back. By default the result is the touch at fraction 0. With `stopAtPenetration: false` it is the return contact, at the root (13 - sqrt(89)) / 4 of the path equation.

**In[11]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const loop = { shape: ball, position: [1, 0], displacement: [-0.2, 0], tangents: { linear: [[2, 0], [-2, 0]] } };
const start = timeOfImpact(loop, { shape: ball });
const later = timeOfImpact(loop, { shape: ball }, { stopAtPenetration: false });
const expected = (13 - Math.sqrt(89)) / 4;
assert.equal(start.fraction, 0);
assert.ok(Math.abs(later.fraction - expected) < 1e-6);
assert.equal(later.initialOverlap, false);
console.log(start.fraction, later.fraction.toFixed(4), later.initialOverlap);
```
**Out[11]=**
```text
0 0.8915 false
```

### Possible Issues

Invalid option values throw before the solve with the documented error types.

**In[12]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0] };
const b = { shape: ball, position: [2, 0] };
const messages = [];
const attempt = (options) => {
  try {
    timeOfImpact(a, b, options);
  } catch (e) {
    messages.push(e.message);
    console.log(e.name);
  }
};
attempt({ maxFraction: -1 });
attempt({ maxFraction: 1.1 });
attempt({ maxFraction: NaN });
attempt({ targetDistance: -1 });
attempt({ targetDistance: Infinity });
attempt({ linearSlop: 0 });
attempt({ linearSlop: 0.005, targetDistance: 0 });
attempt({ stopAtPenetration: 1 });
assert.deepEqual(messages, [
  'maxFraction must be in [0,1]',
  'maxFraction must be in [0,1]',
  'maxFraction must be in [0,1]',
  'targetDistance must be non-negative and finite',
  'targetDistance must be non-negative and finite',
  'linearSlop must be finite and positive',
  'linearSlop cannot be combined with skin or targetDistance',
  'stopAtPenetration must be boolean',
]);
```
**Out[12]=**
```text
RangeError
RangeError
RangeError
RangeError
RangeError
RangeError
RangeError
TypeError
```

Conflicting rotation fields, non-finite motion vectors and two half-spaces throw RangeError.

**In[13]:=**
```ts
const ball = { type: 'circle', radius: 0.2 };
const a = { shape: ball, position: [0, 0], displacement: [1, 0] };
const b = { shape: ball, position: [2, 0] };
const names = [];
const attempt = (first, second) => {
  try {
    timeOfImpact(first, second);
  } catch (e) {
    names.push(e.name);
    console.log(e.name);
  }
};
attempt({ ...a, endRotation: [0], angularDisplacement: [Math.PI] }, b);
attempt({ ...a, displacement: [0, NaN] }, b);
attempt({ ...a, pivot: [1, Infinity] }, b);
const half = { type: 'halfSpace2d', normal: [0, 1] };
attempt({ shape: half }, { shape: half });
assert.deepEqual(names, ['RangeError', 'RangeError', 'RangeError', 'RangeError']);
```
**Out[13]=**
```text
RangeError
RangeError
RangeError
RangeError
```

With stopAtPenetration false a stationary touch is discarded, but a closing touch still hits at fraction 0, and so does a penetration that gets deeper. An interval of zero length returns undefined for a separated pair.

**In[14]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0] };
const b = { shape: ball, position: [1, 0] };
const touch = timeOfImpact(a, b);
const still = timeOfImpact(a, b, { stopAtPenetration: false });
const closing = timeOfImpact({ ...a, displacement: [1, 0] }, b, { stopAtPenetration: false });
const deeper = timeOfImpact({ ...a, displacement: [0.2, 0] }, { shape: ball, position: [0.75, 0] }, { stopAtPenetration: false });
const apart = timeOfImpact(a, { shape: ball, position: [4, 0] }, { maxFraction: 0 });
assert.equal(touch.fraction, 0);
assert.equal(still, undefined);
assert.equal(closing.fraction, 0);
assert.equal(apart, undefined);
assert.equal(deeper.fraction, 0);
assert.ok(Math.abs(deeper.separation + 0.25) < 1e-9);
console.log(typeof touch);
console.log(still);
console.log(closing.fraction);
console.log(apart);
console.log(deeper.fraction);
```
**Out[14]=**
```text
object
undefined
0
undefined
0
```

After an initial penetration, the later hit can be late. This circle starts 0.25 m deep, which the default query reports at fraction 0. It then clears the other circle and touches it again at fraction (2 + sqrt(2)) / 4, about 0.8536. The query reports a later fraction, with the shapes already overlapped. A second query over the second half of the path starts clear and finds the correct contact. See [PhysJS #260](https://github.com/danielsimonjr/PhysJS/issues/260) and [PhysJS #266](https://github.com/danielsimonjr/PhysJS/issues/266).

**In[15]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const loop = { shape: ball, position: [0.75, 0], tangents: { linear: [[2, 0], [-2, 0]] } };
const start = timeOfImpact(loop, { shape: ball });
const late = timeOfImpact(loop, { shape: ball }, { stopAtPenetration: false });
const expected = (2 + Math.SQRT2) / 4;
assert.equal(start.fraction, 0);
assert.ok(Math.abs(start.separation + 0.25) < 1e-9);
assert.ok(late.fraction > expected + 0.01);
assert.ok(late.separation < -0.01);
assert.equal(late.initialOverlap, false);
// The same path from fraction 0.5 to 1. The endpoint derivatives scale with the half length.
const back = { shape: ball, position: [1.25, 0], displacement: [-0.5, 0], tangents: { linear: [[0, 0], [-1, 0]] } };
const hit = timeOfImpact(back, { shape: ball });
const fraction = 0.5 + 0.5 * hit.fraction;
assert.ok(Math.abs(fraction - expected) < 1e-6);
console.log(late.fraction > expected, late.separation < 0, late.initialOverlap);
console.log(fraction.toFixed(4));
```
**Out[15]=**
```text
true true false
0.8536
```

## See Also

See [`castShapePair`](castShapePair.md) for fixed-orientation sweeps in seconds with local witnesses, [`sampleShapeMotion`](sampleShapeMotion.md) for evaluating the same motion path, [`shapeContact`](shapeContact.md) and [`shapeDistance`](shapeDistance.md) for static queries, and [`createSimplexCache`](createSimplexCache.md) for the reusable simplex cache.

[`castShapePair`](castShapePair.md) · [`sampleShapeMotion`](sampleShapeMotion.md) · [`shapeContact`](shapeContact.md) · [`shapeDistance`](shapeDistance.md) · [`createSimplexCache`](createSimplexCache.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L421`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L421)

<!-- END GENERATED -->
