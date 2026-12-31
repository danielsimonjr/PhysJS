[PhysJS Reference](../../index.md) / [Collision](index.md) / sampleShapeMotion

# sampleShapeMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:402`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L402)

**Usage**

```ts
sampleShapeMotion(m, fraction)
```

`sampleShapeMotion(m, fraction)` evaluates the world position in metres and orientation of a `ShapeMotion` at a normalized fraction of the full supplied motion, along the same rigid or curved path that [`timeOfImpact`](timeOfImpact.md) sweeps.

## Import

```ts
import { sampleShapeMotion } from '@danielsimonjr/physjs';
```

## Details

- `fraction` is a normalized sweep parameter in [0, 1]: 0 is the supplied pose and 1 is the final pose, matching the `fraction` reported by [`timeOfImpact`](timeOfImpact.md). A non-finite, negative or out-of-range fraction is rejected with `RangeError` before any other validation, so a shared simple cache is never read or written by a bad call.
- Returns `{ position, rotation }`: `position` is the world position of the shape origin in metres and keeps 2 components for a 2-D shape and 3 for a 3-D shape; `rotation` is `[angle]` in radians about +z in 2-D, wrapped to (-π, π], or a normalized `[w, x, y, z]` quaternion in 3-D.
- The constant-rate channel follows `displacement` (pivot travel in metres) and `angularDisplacement` (total world rotation over the interval: `[angle]` in 2-D, axis-times-angle in 3 components and radians in 3-D), integrated at constant spin rate about `pivot`, which defaults to the shape origin. Rotations use quaternion exponentials, so a ball orbiting an offset `pivot` follows the exact arc.
- `endRotation` replaces `angularDisplacement` with an absolute final orientation blended by normalized linear interpolation, so intermediate orientations follow the shortest turn on the interpolation arc. `endRotation` and `angularDisplacement` are mutually exclusive and throw `RangeError`, even when `angularDisplacement` is `[0]`.
- `tangents` bends the linear or angular channel with cubic Hermite endpoint derivatives per unit fraction; `trajectory` adds prescribed offsets from a [`MotionProfile`](MotionProfile.md) or abrupt changes through `linearWaypoints`/`angularWaypoints`. `trajectory` or `tangents` combined with `endRotation` throws `RangeError`.
- A centred `circle` or `sphere` does not rotate geometrically, but its frame does: the returned `rotation` still reflects the full spin, while `position` stays at the centre.
- The result is shaped like the pose fields of a `ShapePose`, so `{ shape, ...sampleShapeMotion(m, fraction) }` feeds directly into [`shapeDistance`](shapeDistance.md), [`shapeContact`](shapeContact.md) or another sweep, which is how an impact fraction is converted back into a placed pair.

### TypeScript signatures

```ts
function sampleShapeMotion(m: ShapeMotion, fraction: number): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { sampleShapeMotion, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';
```

### Basic Examples

A half and the full travel of a constant linear displacement.

**In[1]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.5 }, position: [0, 0], displacement: [2, 0] };
console.log(JSON.stringify(sampleShapeMotion(m, 0.5)));
console.log(JSON.stringify(sampleShapeMotion(m, 1)));
```
**Out[1]=**
```text
{"position":[1,0],"rotation":[0]}
{"position":[2,0],"rotation":[0]}
```

A quarter-turn distributed over the interval, sampled a quarter of the way in, gives an eighth-turn frame.

**In[2]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.5 }, angularDisplacement: [Math.PI / 2] };
const s = sampleShapeMotion(m, 0.25);
console.log(JSON.stringify(s.position));
console.log(Number(s.rotation[0].toFixed(6)));
```
**Out[2]=**
```text
[0,0]
0.392699
```

With pivot [0, 0] the shape at [1, 0] orbits the origin and ends a quarter-turn later at [0, 1].

**In[3]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.25 }, position: [1, 0], pivot: [0, 0], angularDisplacement: [Math.PI / 2] };
const r = (x) => Number(x.toFixed(6));
const s = sampleShapeMotion(m, 1);
console.log(JSON.stringify(s.position.map(r)));
```
**Out[3]=**
```text
[0,1]
```

### Scope

In 3-D the rotation comes back as a wxyz quaternion: a sphere spun 0.82 rad about +z, half way through.

**In[4]:=**
```ts
const m = { shape: { type: 'sphere', radius: 0.25 }, angularDisplacement: [0, 0, 0.82] };
const s = sampleShapeMotion(m, 0.5);
console.log(JSON.stringify(s.position));
console.log(JSON.stringify(s.rotation.map((x) => Number(x.toFixed(6)))));
```
**Out[4]=**
```text
[0,0,0]
[0.979061,0,0,0.203567]
```

A cubic Hermite translation path formed by displacement plus tangents, sampled at the peak of the arch.

**In[5]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.25 }, displacement: [4, 0], tangents: { linear: [[4, 4], [4, -4]] } };
console.log(JSON.stringify(sampleShapeMotion(m, 0.5).position));
```
**Out[5]=**
```text
[2,1]
```

### Properties and Relations

LinearWaypoints move the pivot on connected segments: positions stay continuous across the velocity jump at fraction 0.85.

**In[6]:=**
```ts
const m = {
  shape: { type: 'circle', radius: 0.1 },
  trajectory: {
    linearWaypoints: [
      { fraction: 0.2, offset: [-2, 0] },
      { fraction: 0.7, offset: [-2, 0] },
      { fraction: 0.85, offset: [1, 0] },
      { fraction: 1, offset: [-2, 0] }
    ]
  }
};
console.log(JSON.stringify(sampleShapeMotion(m, 0.85).position));
console.log(JSON.stringify(sampleShapeMotion(m, 1).position));
```
**Out[6]=**
```text
[1,0]
[-2,0]
```

The sampled pose at a timeOfImpact fraction is exactly the touching pair, verified by shapeDistance.

**In[7]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [2, 0] };
const b = { shape: ball, position: [2.5, 0] };
const hit = timeOfImpact(a, b);
console.log(Number(hit.fraction.toFixed(6)));
const pose = sampleShapeMotion(a, hit.fraction);
console.log(JSON.stringify(pose.position.map((x) => Number(x.toFixed(6)))));
console.log(Number(shapeDistance({ shape: ball, ...pose }, b).distance.toFixed(6)));
```
**Out[7]=**
```text
0.75
[1.5,0]
0
```

endRotation supplies an absolute final orientation and the midpoint follows the interpolated arc.

**In[8]:=**
```ts
const rotor = { shape: { type: 'rectangle', halfExtents: [1, 0.2] }, endRotation: [Math.PI / 2] };
console.log(Number(sampleShapeMotion(rotor, 0.5).rotation[0].toFixed(6)));
console.log(Number(sampleShapeMotion(rotor, 1).rotation[0].toFixed(6)));
```
**Out[8]=**
```text
0.785398
1.570796
```

A 2-D rotation wraps into (-π, π]: a three-quarter-turn lands at -π/2.

**In[9]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.25 }, angularDisplacement: [(3 * Math.PI) / 2] };
const end = sampleShapeMotion(m, 1);
console.log(Number(end.rotation[0].toFixed(6)));
```
**Out[9]=**
```text
-1.570796
```

### Possible Issues

Exclusive motion channels and out-of-range fractions all throw RangeError before any solve runs.

**In[10]:=**
```ts
const circle = { type: 'circle', radius: 0.5 };
const attempt = (m, f) => {
  try {
    sampleShapeMotion(m, f);
  } catch (e) {
    console.log(e.name);
  }
};
attempt({ shape: circle, endRotation: [Math.PI], angularDisplacement: [Math.PI / 2] }, 0.5);
attempt({ shape: circle, endRotation: [-Math.PI], angularDisplacement: [0] }, 0);
attempt({ shape: circle, displacement: [2, 0], tangents: { linear: [[4, 0], [4, 0]] }, endRotation: [0] }, 0.5);
attempt({ shape: circle }, 1.01);
attempt({ shape: circle }, NaN);
```
**Out[10]=**
```text
RangeError
RangeError
RangeError
RangeError
RangeError
```

## See Also

See [`timeOfImpact`](timeOfImpact.md) for the sweep that defines the same fraction parametrization, [`castShapePair`](castShapePair.md) for a fixed-orientation velocity sweep in seconds, [`shapeDistance`](shapeDistance.md) for the distance query to feed a sampled pose into, and [`MotionTrajectory`](MotionTrajectory.md) and [`MotionTangents`](MotionTangents.md) for the curved-path channels.

[`timeOfImpact`](timeOfImpact.md) · [`castShapePair`](castShapePair.md) · [`shapeDistance`](shapeDistance.md) · [`MotionTrajectory`](MotionTrajectory.md) · [`MotionTangents`](MotionTangents.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L402`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L402)

<!-- END GENERATED -->
