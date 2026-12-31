[PhysJS Reference](../../index.md) / [Dynamics](index.md) / effectiveMassAtPoint

# effectiveMassAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L74)

**Usage**

```ts
effectiveMassAtPoint(world, body, point, direction)
```

`effectiveMassAtPoint(world, body, point, direction)` returns the mass in kg that an impulse along the world `direction` meets at the world `point`, including the moment arm about the mass centre; it returns Infinity when the point cannot move along the direction.

## Import

```ts
import { effectiveMassAtPoint } from '@danielsimonjr/physjs';
```

## Details

- For a unit normal `n` equal to the normalized `direction`, the arm `r` equal to `point` minus the centre of mass, the lock-aware per-axis inverse masses `M⁻¹` and the lock-aware world inverse inertia `I⁻¹`, the result is `1 / (n·M⁻¹n + (r × n)·I⁻¹(r × n))` in kg. Every term is squared, so the result is never negative.
- The `direction` is normalized, so any nonzero multiple of a direction gives the same value. A zero direction throws `RangeError: invalid impulse direction`. A non-finite number in `point` or `direction` throws `RangeError` from input validation. A vector with the wrong length for the world (two entries in a 2D world, three in 3D) throws `TypeError`.
- Returns `Infinity` when the inverse is 0: a static body, a kinematic body, or a `point` and `direction` combination with no response — for example a locked translation axis queried at a point whose arm is parallel to the direction, so the moment term is zero too. Throws `RangeError: point response overflow` when the inverse itself is not finite.
- External joints are excluded: the value covers only this body's mass, inertia and axis locks. The read is live, so it reflects `setMassProperties`, `setDensity`, `setAxisLocks` and the body's current rotation immediately.
- In a 2D world the inputs are `[x, y]`, the direction is lifted with z = 0, and the moment term is the scalar z moment. Rotating the body changes the world inverse inertia, so the value changes as the body turns.
- `applyImpulse(world, body, J, point)` raises the impulse-point velocity so that `J·Δv = |J|² / m`; that `m` is the value this function returns. `getBodyMassProperties` returns the two building blocks of the same inverse: `effectiveInverseMass` and `effectiveWorldInverseInertia`.

### TypeScript signatures

```ts
function effectiveMassAtPoint(world: World, body: BodyHandle, point: NumericInput, direction: NumericInput): number
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, applyImpulse, createWorld, effectiveMassAtPoint, getBodyMassProperties, setAxisLocks, setDensity, velocityAtPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

In a 2D world, an impulse through the centre of mass meets the plain mass, and an impulse 2 m away meets 3/7 of that mass; the direction is normalized, so its length does not matter.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 3, inertia: [2], position: [0.5, 0.5] });
const atCentre = effectiveMassAtPoint(world, body, [0.5, 0.5], [0, -3]);
const offCentre = effectiveMassAtPoint(world, body, [2.5, 0.5], [0, -3]);
const scaled = effectiveMassAtPoint(world, body, [2.5, 0.5], [0, -1]);
console.log(
  JSON.stringify({
    atCentre,
    offCentre: Math.round(offCentre * 1e12) / 1e12,
    sameUnderScale: Math.round(scaled * 1e12) / 1e12,
  })
);
```
**Out[1]=**
```text
{"atCentre":3,"offCentre":0.428571428571,"sameUnderScale":0.428571428571}
```

### Scope

In 3D, an impulse at a point 1 m from the mass centre meets the full 2 kg when it points along the arm, and 4/3 kg when it points across it, because the perpendicular arm contributes 1/4 kg⁻¹ m⁻² of inverse inertia about the z axis.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 4], position: [1, 2, 3] });
const alongArm = effectiveMassAtPoint(world, body, [2, 2, 3], [1, 0, 0]);
const acrossArm = effectiveMassAtPoint(world, body, [2, 2, 3], [0, 1, 0]);
console.log(JSON.stringify({ alongArm, acrossArm: Math.round(acrossArm * 1e12) / 1e12 }));
```
**Out[2]=**
```text
{"alongArm":2,"acrossArm":1.333333333333}
```

### Properties and Relations

The value is the reciprocal of the same inverse that getBodyMassProperties reports piecewise: the linear term and the z-moment term on effectiveWorldInverseInertia.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 3, inertia: [2], position: [0.5, 0.5] });
const m = getBodyMassProperties(world, body);
const point = [2.5, 0.5];
const dir = [0, -1];
const mz = (point[0] - 0.5) * dir[1] - (point[1] - 0.5) * dir[0];
const inverse = dir.reduce((s, d, i) => s + d * d * m.effectiveInverseMass[i], 0)
  + mz * m.effectiveWorldInverseInertia[0][0] * mz;
console.log(
  JSON.stringify({
    formula: Math.round((1 / inverse) * 1e12) / 1e12,
    direct: Math.round(effectiveMassAtPoint(world, body, point, [0, -3]) * 1e12) / 1e12,
  })
);
```
**Out[3]=**
```text
{"formula":0.428571428571,"direct":0.428571428571}
```

An impulse J applied at the point raises the point velocity so that the work J·Δv equals |J|² / m, with m the value this function reports.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 3, inertia: [2], position: [0.5, 0.5] });
const point = [2.5, 0.5];
const impulse = [0, -3];
const mass = effectiveMassAtPoint(world, body, point, impulse);
const before = velocityAtPoint(world, body, point);
applyImpulse(world, body, impulse, point);
const delta = velocityAtPoint(world, body, point).map((v, i) => v - before[i]);
const work = impulse.reduce((s, v, i) => s + v * delta[i], 0);
console.log(
  JSON.stringify({
    mass: Math.round(mass * 1e12) / 1e12,
    speedSquaredOverMass: Math.round((9 / mass) * 1e12) / 1e12,
    work: Math.round(work * 1e12) / 1e12,
  })
);
```
**Out[4]=**
```text
{"mass":0.428571428571,"speedSquaredOverMass":21,"work":21}
```

The read is live: an automatic mass frame driven by an offset collider gives the disk mass at its centre and a quarter of a third of it at the point below, and setDensity updates both at once.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, offset: [0, 2], density: 1 });
const atTop = Math.round(effectiveMassAtPoint(world, body, [0, 2], [1, 0]) * 1e12) / 1e12;
const below = Math.round(effectiveMassAtPoint(world, body, [0, 0], [1, 0]) * 1e12) / 1e12;
setDensity(world, collider, 3);
const heavier = Math.round(effectiveMassAtPoint(world, body, [0, 0], [1, 0]) * 1e12) / 1e12;
console.log(JSON.stringify({ atTop, below, afterDensity3: heavier }));
```
**Out[5]=**
```text
{"atTop":3.14159265359,"below":0.349065850399,"afterDensity3":1.047197551197}
```

### Possible Issues

Infinity is unavailability, not a large mass: a static body answers Infinity, and so does a dynamic body queried along its locked axis at the mass centre, where the moment arm is zero; off centre the moment arm still turns the body, so the same locked direction answers 0.32 kg. Note that JSON.stringify turns Infinity into null, so read the value directly.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const ball = addBody(world, { type: 'static' });
const locked = createWorld({ dims: 2 });
const body = addBody(locked, { type: 'dynamic', mass: 3, inertia: [2] });
setAxisLocks(locked, body, { translation: [false, true] });
console.log(
  String(effectiveMassAtPoint(world, ball, [0, 1], [1, 0])),
  String(effectiveMassAtPoint(locked, body, [0, 0], [0, 1])),
  String(effectiveMassAtPoint(locked, body, [2.5, 0.5], [0, 1]))
);
```
**Out[6]=**
```text
Infinity Infinity 0.32
```

A zero direction throws RangeError('invalid impulse direction'), a non-finite entry throws RangeError from validation, and a 3-vector in a 2D world throws TypeError before any physics runs.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const probe = (label, call) => {
  try {
    call();
    console.log(label, 'no error');
  } catch (error) {
    console.log(label, error.constructor.name);
  }
};
probe('zeroDirection', () => effectiveMassAtPoint(world, body, [0.5, 0.5], [0, 0]));
probe('nanDirection', () => effectiveMassAtPoint(world, body, [0.5, 0.5], [0, NaN]));
probe('vectorSize', () => effectiveMassAtPoint(world, body, [0.5, 0.5], [1, 0, 0]));
```
**Out[7]=**
```text
zeroDirection RangeError
nanDirection RangeError
vectorSize TypeError
```

## See Also

See [`getBodyMassProperties`](getBodyMassProperties.md) and [`BodyMassProperties`](BodyMassProperties.md) for the vector form of the same response, [`applyImpulse`](applyImpulse.md) and [`velocityAtPoint`](velocityAtPoint.md) for the actions this value predicts, and [`setAxisLocks`](setAxisLocks.md) and [`setMassProperties`](setMassProperties.md), which change it.

[`getBodyMassProperties`](getBodyMassProperties.md) · [`BodyMassProperties`](BodyMassProperties.md) · [`applyImpulse`](applyImpulse.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`setAxisLocks`](../world/setAxisLocks.md) · [`setMassProperties`](../world/setMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L74)

<!-- END GENERATED -->
