[PhysJS Reference](../../index.md) / [Collision](index.md) / timeOfImpact

# timeOfImpact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:421`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L421)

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

- The sweep parameter is a fraction of the full supplied motion, not seconds. Each `ShapeMotion` supplies the start pose (`shape`, `position`, `rotation`) plus `displacement` (linear travel of the pivot in metres over the interval) and one rotation form: `angularDisplacement` (total rotation in radians, `[angle]` in 2-D or axis times angle in 3-D), `endRotation` (absolute final orientation, interpolated with normalized lerp), `tangents` (Hermite endpoint derivatives) or `trajectory` (prescribed offsets sampled along the path).
- `endRotation` is exclusive with both `angularDisplacement` and `tangents`/`trajectory`. `tangents` and `trajectory` are exclusive with each other in the same motion. `pivot` offsets the centre of rotation from `position` and defaults to the initial position itself.
- `maxFraction` ends the closed search interval in `[0,1]` and defaults to one. A fraction of one means contact at (or within tolerance of) the end of the interval; anything beyond returns `undefined`.
- `targetDistance` sets the desired non-negative gap in metres reached at first approach (default 0, touching). `linearSlop` is the Box-style core clearance in metres, typically 0.005; it is exclusive with `targetDistance`, converts to a core target through the swept shapes, and lets a final pose still within the root tolerance count as a hit.
- `stopAtPenetration` defaults to true and returns an initial touch or penetration even when the pair is stationary or separating. When false, a hit at fraction 0 that is not closing returns `undefined`.
- The result adds `fraction` and `initialOverlap` to the `ShapeDistance` fields: `distance` (unsigned, metres, zero on contact or penetration), `separation` (signed gap), `normal` (world unit vector from A toward B) and `pointA`/`pointB` (world witnesses). `initialOverlap` is true only for initial penetration beyond collision tolerance, independent of `targetDistance`.
- With only fixed orientations the solve reduces to a relative sweep in the frame translating with `b`; either rotation or a curve/tangents motion promotes the solve to the general world-frame sweep. The answer is symmetric under argument swap: the fraction and contact are identical, the witnesses swap and `normal` flips.
- `cache` accepts a `SimplexCache` reused across samples and successive queries. Options and motions are validated before the solve, and a query that throws leaves the supplied cache statistics unchanged.
- Throws `RangeError` for `maxFraction` outside `[0,1]`, negative or non-finite `targetDistance`, a non-positive or non-finite `linearSlop`, `linearSlop` combined with `targetDistance`, conflicting rotation forms, non-finite vectors, mismatched shape dimensions or two half-spaces; `TypeError` for a non-boolean `stopAtPenetration`.
- Companions: [`castShapePair`](castShapePair.md) sweeps fixed-orientation shapes over seconds and also returns local witnesses, [`sampleShapeMotion`](sampleShapeMotion.md) evaluates a `ShapeMotion` along the same path, and [`shapeDistance`](shapeDistance.md)/[`shapeContact`](shapeContact.md) are static queries.

### TypeScript signatures

```ts
function timeOfImpact(a: ShapeMotion, b: ShapeMotion, options?: ImpactOptions): ShapeImpact | undefined
```

## Examples

Additional imports for these examples

```ts
import { castShapePair, sampleShapeMotion, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';
```

### Basic Examples

A moving circle 4 m from a stationary one touches after a fraction of 1 at x = 3.5.

**In[1]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [3, 0] };
const b = { shape: ball, position: [4, 0] };
const hit = timeOfImpact(a, b);
console.log(hit.fraction);
console.log(JSON.stringify({ normal: hit.normal, pointA: hit.pointA, pointB: hit.pointB }));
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
console.log(hit.fraction, hit.distance, hit.initialOverlap);
```
**Out[2]=**
```text
0 0 true
```

The same approach with a shorter interval misses: the impact lies past maxFraction.

**In[3]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [4, 0] };
const b = { shape: ball, position: [4, 0] };
console.log(timeOfImpact(a, b, { maxFraction: 0.5 }));
```
**Out[3]=**
```text
undefined
```

### Scope

The same two-sphere problem in 3-D: one call, no world, 3-component witnesses.

**In[4]:=**
```ts
const sphere = { type: 'sphere', radius: 0.5 };
const a = { shape: sphere, position: [0, 0, 0], displacement: [3, 0, 0] };
const b = { shape: sphere, position: [4, 0, 0] };
const hit = timeOfImpact(a, b);
console.log(hit.fraction);
console.log(JSON.stringify({ normal: hit.normal, pointA: hit.pointA }));
```
**Out[4]=**
```text
1
{"normal":[1,0,0],"pointA":[3.5,0,0]}
```

A ball orbiting an offset pivot reaches a stationary ball at the analytic angle.

**In[5]:=**
```ts
const ball = { type: 'circle', radius: 0.2 };
const sample = { shape: ball, position: [2, 0], angularDisplacement: [2 * Math.PI], pivot: [0, 0] };
const other = { shape: ball, position: [0, 2] };
const hit = timeOfImpact(sample, other);
const expected = (Math.PI / 2 - 2 * Math.asin(0.1)) / (2 * Math.PI);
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
console.log(reverse.fraction);
console.log(JSON.stringify({ normal: reverse.normal, pointA: reverse.pointA, pointB: reverse.pointB }));
```
**Out[6]=**
```text
1
{"normal":[-1,0],"pointA":[3.5,0],"pointB":[3.5,0]}
```

A displacement of 7 m over one fraction matches a cast of 7 m/s over the 1 s interval of castShapePair.

**In[7]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const hit = timeOfImpact({ shape: ball, position: [0, 0], displacement: [7, 0] }, { shape: ball, position: [8, 0] });
const cast = castShapePair({ shape: ball, position: [0, 0], velocity: [7, 0] }, { shape: ball, position: [8, 0] });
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
console.log(hit.fraction, hit.distance);
console.log(JSON.stringify({ pointA: hit.pointA, pointB: hit.pointB }));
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
console.log(JSON.stringify(at(a).position));
console.log(shapeDistance(at(a), at(b)).distance < 1e-9);
```
**Out[9]=**
```text
[3,0]
true
```

### Possible Issues

Invalid option values throw before the solve with the documented error types.

**In[10]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0] };
const b = { shape: ball, position: [2, 0] };
const attempt = (options) => {
  try {
    timeOfImpact(a, b, options);
  } catch (e) {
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
```
**Out[10]=**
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

Conflicting rotation forms, non-finite motion vectors and two half-spaces throw RangeError.

**In[11]:=**
```ts
const ball = { type: 'circle', radius: 0.2 };
const a = { shape: ball, position: [0, 0], displacement: [1, 0] };
const b = { shape: ball, position: [2, 0] };
const attempt = (motion) => {
  try {
    timeOfImpact(motion, b);
  } catch (e) {
    console.log(e.name);
  }
};
attempt({ ...a, endRotation: [0], angularDisplacement: [Math.PI] });
attempt({ ...a, displacement: [0, NaN] });
attempt({ ...a, pivot: [1, Infinity] });
try {
  const half = { type: 'halfSpace2d', normal: [0, 1] };
  timeOfImpact({ shape: half }, { shape: half });
} catch (e) {
  console.log(e.name);
}
```
**Out[11]=**
```text
RangeError
RangeError
RangeError
RangeError
```

With stopAtPenetration false a stationary touch is discarded, and an empty interval returns undefined for a separated pair.

**In[12]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0] };
const b = { shape: ball, position: [1, 0] };
console.log(typeof timeOfImpact(a, b));
console.log(timeOfImpact(a, b, { stopAtPenetration: false }));
console.log(timeOfImpact({ ...a, displacement: [1, 0] }, b, { stopAtPenetration: false }).fraction);
console.log(timeOfImpact(a, { shape: ball, position: [4, 0] }, { maxFraction: 0 }));
```
**Out[12]=**
```text
object
undefined
0
undefined
```

## See Also

See [`castShapePair`](castShapePair.md) for fixed-orientation sweeps in seconds with local witnesses, [`sampleShapeMotion`](sampleShapeMotion.md) for evaluating the same motion path, [`shapeContact`](shapeContact.md) and [`shapeDistance`](shapeDistance.md) for static queries, and [`createSimplexCache`](createSimplexCache.md) for the reusable simplex cache.

[`castShapePair`](castShapePair.md) · [`sampleShapeMotion`](sampleShapeMotion.md) · [`shapeContact`](shapeContact.md) · [`shapeDistance`](shapeDistance.md) · [`createSimplexCache`](createSimplexCache.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L421`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L421)

<!-- END GENERATED -->
