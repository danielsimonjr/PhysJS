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

- `fraction` is a normalized sweep parameter in [0, 1]: 0 is the supplied pose and 1 is the final pose, matching the `fraction` reported by [`timeOfImpact`](timeOfImpact.md). A non-finite or out-of-range fraction throws `RangeError` before the motion is validated.
- Returns `{ position, rotation }`: `position` is the world position of the shape origin in metres and has 2 components for a 2-D shape and 3 for a 3-D shape; `rotation` is `[angle]` in radians about +z in 2-D, or a normalized `[w, x, y, z]` quaternion in 3-D. A positive angle turns +x toward +y. The 2-D angle is wrapped into [-π, π), so an exact half turn is reported as -π. The sign of the quaternion is not made canonical: `q` and `-q` are the same orientation.
- The constant-rate channel follows `displacement` (pivot travel in metres) and `angularDisplacement` (total world rotation over the interval: `[angle]` in 2-D, or axis times angle in radians with 3 components in 3-D). The rotation has a constant rate and includes full turns; it does not take the shortest arc. The centre of rotation is `pivot`, which moves with `displacement` and defaults to `position`. A shape with an offset `pivot` and no displacement follows an exact circular arc.
- `endRotation` replaces `angularDisplacement` with an absolute final orientation. The path is a normalized linear interpolation, so it takes the shortest arc and its angular rate is not constant. A 2-D `endRotation` opposite to the start orientation throws `RangeError`; use `angularDisplacement` for a planar half turn. `endRotation` and `angularDisplacement` are mutually exclusive and throw `RangeError`, even when `angularDisplacement` is `[0]`.
- `tangents` bends the linear or angular channel with cubic Hermite endpoint derivatives per unit fraction; `trajectory` adds offsets to the constant-rate path, either from a [`MotionProfile`](MotionProfile.md) or as connected segments through `linearWaypoints`/`angularWaypoints`. `trajectory` and `tangents` are mutually exclusive, and either one combined with `endRotation` throws `RangeError`.
- A `circle` or `sphere` that turns about its own centre does not change geometrically, but its frame does: the returned `rotation` still reflects the full spin.
- The result has the pose fields of a `ShapePose`, so `{ shape, ...sampleShapeMotion(m, fraction) }` feeds directly into [`shapeDistance`](shapeDistance.md), [`shapeContact`](shapeContact.md) or another sweep. Use this to convert an impact fraction back into a placed pair.

### TypeScript signatures

```ts
function sampleShapeMotion(m: ShapeMotion, fraction: number): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { sampleShapeMotion, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';
```

### Basic Examples

Half and then the full travel of a constant linear displacement of 2 m.

**In[1]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.5 }, position: [0, 0], displacement: [2, 0] };
const half = JSON.stringify(sampleShapeMotion(m, 0.5));
const full = JSON.stringify(sampleShapeMotion(m, 1));
assert.deepEqual(JSON.parse(half), { position: [1, 0], rotation: [0] });
assert.deepEqual(JSON.parse(full), { position: [2, 0], rotation: [0] });
console.log(half);
console.log(full);
```
**Out[1]=**
```text
{"position":[1,0],"rotation":[0]}
{"position":[2,0],"rotation":[0]}
```

A quarter turn distributed over the interval, sampled a quarter of the way in, gives one sixteenth of a turn, which is π/8 rad.

**In[2]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.5 }, angularDisplacement: [Math.PI / 2] };
const s = sampleShapeMotion(m, 0.25);
assert.ok(s.position.every((x) => Math.abs(x) === 0));
assert.ok(Math.abs(s.rotation[0] - Math.PI / 8) < 1e-12);
console.log(JSON.stringify(s.position));
console.log(Number(s.rotation[0].toFixed(6)));
```
**Out[2]=**
```text
[0,0]
0.392699
```

With pivot [0, 0] the shape at [1, 0] orbits the origin. A positive quarter turn takes it from +x to +y, so it ends at [0, 1].

**In[3]:=**
```ts
const m = { shape: { type: 'circle', radius: 0.25 }, position: [1, 0], pivot: [0, 0], angularDisplacement: [Math.PI / 2] };
const r = (x) => Number(x.toFixed(6));
const s = sampleShapeMotion(m, 1);
assert.ok(Math.abs(s.position[0]) < 1e-12);
assert.ok(Math.abs(s.position[1] - 1) < 1e-12);
assert.ok(Math.abs(s.rotation[0] - Math.PI / 2) < 1e-12);
console.log(JSON.stringify(s.position.map(r)));
```
**Out[3]=**
```text
[0,1]
```

### Scope

In 3-D the rotation comes back as a [w, x, y, z] quaternion. A sphere spun 0.82 rad about +z has turned 0.41 rad half way through, so the components are cos(0.205) and sin(0.205).

**In[4]:=**
```ts
const m = { shape: { type: 'sphere', radius: 0.25 }, angularDisplacement: [0, 0, 0.82] };
const s = sampleShapeMotion(m, 0.5);
const expected = [Math.cos(0.205), 0, 0, Math.sin(0.205)];
assert.ok(s.position.every((x) => Math.abs(x) === 0));
assert.equal(s.rotation.length, 4);
assert.ok(s.rotation.every((x, i) => Math.abs(x - expected[i]) < 1e-12));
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
const peak = JSON.stringify(sampleShapeMotion(m, 0.5).position);
assert.deepEqual(JSON.parse(peak), [2, 1]);
assert.ok(sampleShapeMotion(m, 0.4).position[1] < 1);
assert.ok(sampleShapeMotion(m, 0.6).position[1] < 1);
console.log(peak);
```
**Out[5]=**
```text
[2,1]
```

### Properties and Relations

`linearWaypoints` move the pivot on connected segments: the position stays continuous across the velocity jump at fraction 0.85.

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
const knot = JSON.stringify(sampleShapeMotion(m, 0.85).position);
const end = JSON.stringify(sampleShapeMotion(m, 1).position);
assert.deepEqual(JSON.parse(knot), [1, 0]);
assert.deepEqual(JSON.parse(end), [-2, 0]);
for (const t of [0.85 - 1e-6, 0.85 + 1e-6])
  assert.ok(Math.abs(sampleShapeMotion(m, t).position[0] - 1) < 1e-4);
console.log(knot);
console.log(end);
```
**Out[6]=**
```text
[1,0]
[-2,0]
```

The poses sampled at a timeOfImpact fraction touch within the collision tolerance. The 1.5 m gap closes at fraction 0.75 of a 2 m displacement.

**In[7]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const a = { shape: ball, position: [0, 0], displacement: [2, 0] };
const b = { shape: ball, position: [2.5, 0] };
const hit = timeOfImpact(a, b);
const pose = sampleShapeMotion(a, hit.fraction);
const gap = shapeDistance({ shape: ball, ...pose }, b).distance;
assert.ok(Math.abs(hit.fraction - 0.75) < 1e-9);
assert.ok(Math.abs(pose.position[0] - 1.5) < 1e-9);
assert.ok(gap < 1e-9);
console.log(Number(hit.fraction.toFixed(6)));
console.log(JSON.stringify(pose.position.map((x) => Number(x.toFixed(6)))));
console.log(Number(gap.toFixed(6)));
```
**Out[7]=**
```text
0.75
[1.5,0]
0
```

`endRotation` supplies an absolute final orientation. The midpoint is half of the arc, but the rate is not constant: at fraction 0.25 the angle is atan(1/3), not π/8.

**In[8]:=**
```ts
const rotor = { shape: { type: 'rectangle', halfExtents: [1, 0.2] }, endRotation: [Math.PI / 2] };
const at = (t) => sampleShapeMotion(rotor, t).rotation[0];
assert.ok(Math.abs(at(0.25) - Math.atan(1 / 3)) < 1e-12);
assert.ok(Math.abs(at(0.5) - Math.PI / 4) < 1e-12);
assert.ok(Math.abs(at(1) - Math.PI / 2) < 1e-12);
console.log(Number(at(0.5).toFixed(6)));
console.log(Number(at(1).toFixed(6)));
```
**Out[8]=**
```text
0.785398
1.570796
```

A 2-D rotation wraps into [-π, π): three quarters of a turn lands at -π/2, and an exact half turn lands at -π.

**In[9]:=**
```ts
const spin = (angle) =>
  sampleShapeMotion({ shape: { type: 'circle', radius: 0.25 }, angularDisplacement: [angle] }, 1).rotation[0];
const end = spin((3 * Math.PI) / 2);
assert.ok(Math.abs(end + Math.PI / 2) < 1e-12);
assert.ok(Math.abs(spin(Math.PI) + Math.PI) < 1e-12);
console.log(Number(end.toFixed(6)));
```
**Out[9]=**
```text
-1.570796
```

### Possible Issues

Exclusive motion channels and out-of-range fractions all throw `RangeError`.

**In[10]:=**
```ts
const circle = { type: 'circle', radius: 0.5 };
const messages = [];
const attempt = (m, f) => {
  try {
    sampleShapeMotion(m, f);
  } catch (e) {
    messages.push(e.message);
    console.log(e.name);
  }
};
attempt({ shape: circle, endRotation: [Math.PI], angularDisplacement: [Math.PI / 2] }, 0.5);
attempt({ shape: circle, endRotation: [-Math.PI], angularDisplacement: [0] }, 0);
attempt({ shape: circle, displacement: [2, 0], tangents: { linear: [[4, 0], [4, 0]] }, endRotation: [0] }, 0.5);
attempt({ shape: circle }, 1.01);
attempt({ shape: circle }, NaN);
assert.deepEqual(messages, [
  'supply endRotation or angularDisplacement, only one is allowed',
  'supply endRotation or angularDisplacement, only one is allowed',
  'trajectory or tangents cannot be combined with endRotation',
  'fraction must be in [0,1]',
  'fraction must be in [0,1]',
]);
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
