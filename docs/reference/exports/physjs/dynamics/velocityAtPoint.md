[PhysJS Reference](../../index.md) / [Dynamics](index.md) / velocityAtPoint

# velocityAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L34)

**Usage**

```ts
velocityAtPoint(world, body, point)
```

`velocityAtPoint(world, body, point)` returns the world-space velocity in m/s of a material point rigidly attached to the body at the world point `point`, computed as `v + omega x r` from the stored linear and angular velocity, with `r = point - body position`.

## Import

```ts
import { velocityAtPoint } from '@danielsimonjr/physjs';
```

## Details

- The exact form is `v_p = v + omega x r` with `r = point - bodyPose(world, body).position`, all in world space. The unit of every returned component is m/s and the angular velocity unit is rad/s. The value is read straight from the stored velocity fields: no `step`, no damping and no write to the world is involved.
- In a 3-D world `point` is `[x, y, z]` and the result is the 3-component `v + omega x r`. In a 2-D world `point` is `[x, y]`, lifted to the plane `z = 0`; the stored angular velocity is the scalar about `+z` lifted to `omega = [0, 0, omega]`, so the tangential term is `omega z-hat x r` and the result is the 2-component `[x, y]`.
- The point is an arbitrary world point and is not restricted to the body's colliders: the read extrapolates the rigid motion beyond the shape. At the body's own position `r` is zero and the result equals `getLinearVelocity(world, body)`.
- Every body type can be read. A static body stores zero velocity and reads back zeros; a kinematic body reads back its driven linear and angular motion. The read is pure: it writes no field and does not wake a sleeping body. Note that entering sleep itself zeroes the body's stored velocities, so a sleeping body reads back zeros.
- Checks run before the read. Throws `TypeError` when `point` is not an array of exactly `world.dims` numbers (for example `point must be an array of 2 numbers; got [1,0,0]` in a 2-D world), `RangeError` when a component is not a finite number, and `RangeError: body handle <handle> is stale or not from this world` for the handle of a removed body or a handle belonging to a different world.
- Related: `applyImpulse` and `applyForceAtPoint` are the write side of the same `r x` moment algebra, `effectiveMassAtPoint` builds the point-impulse effective mass on the same body quantities, `worldPoint` / `localPoint` convert points between world and body frames, and `getLinearVelocity` is the `r = 0` case.

### TypeScript signatures

```ts
function velocityAtPoint(world: World, body: BodyHandle, point: NumericInput): number[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyImpulse, createWorld, getAngularVelocity, getLinearVelocity, isSleeping, removeBody, sleepBody, velocityAtPoint, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

In 3-D the reading is the linear velocity plus the spin term `omega x r`: a body translating along x and spinning about +z reads at `[1, 0, 0]` as `[2, 3, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  position: [0, 0, 0],
  linearVelocity: [1, 2, 0],
  angularVelocity: [0, 0, 3],
});
console.log(JSON.stringify(velocityAtPoint(world, body, [1, 0, 0])));
```
**Out[1]=**
```text
[1,5,0]
```

In a 2-D world the same algebra runs on the plane: the tangential term is `omega z-hat x r` and the result has two components.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  position: [0, 0],
  linearVelocity: [2, 0],
  angularVelocity: [3],
});
console.log(JSON.stringify(velocityAtPoint(world, body, [1, 0])));
```
**Out[2]=**
```text
[2,3]
```

### Scope

The read works on every body type: a kinematic body reads back its driven motion, a static body reads back zeros, and neither call changes state.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const kinematic = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
const pinned = addBody(world, { type: 'static' });
console.log(JSON.stringify([velocityAtPoint(world, kinematic, [0, 1]), velocityAtPoint(world, pinned, [5, 5])]));
```
**Out[3]=**
```text
[[1,0],[0,0]]
```

Entering sleep zeroes the stored velocities by design, so a sleeping body reads back zeros; the read itself does not wake it.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0] });
sleepBody(world, body);
console.log(JSON.stringify({
  at: velocityAtPoint(world, body, [1, 0]),
  sleeping: isSleeping(world, body),
  stored: getLinearVelocity(world, body),
}));
```
**Out[4]=**
```text
{"at":[0,0],"sleeping":true,"stored":[0,0]}
```

### Properties and Relations

At the body's own position `r` is zero and the reading equals the stored linear velocity; away from it the spin term adds `omega x r`, which for a fixed `omega` rotates with `r`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  position: [3, 4],
  linearVelocity: [2, 0],
  angularVelocity: [3],
});
console.log(JSON.stringify([velocityAtPoint(world, body, [3, 4]), getLinearVelocity(world, body), velocityAtPoint(world, body, [4, 4]), velocityAtPoint(world, body, [4, 5])]));
```
**Out[5]=**
```text
[[2,0],[2,0],[2,3],[-1,3]]
```

The write and read sides share the same `r x` algebra: an impulse `J` at a point gives `dv = J / m`, spin `inverse inertia applied to r x J`, and the point reading jumps by `dv + dw x r`.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  mass: 2,
  inertia: [4],
  position: [2, 0],
  rotation: [Math.PI / 2],
});
const point = worldPoint(world, body, [1, 0]);
applyImpulse(world, body, [4, 0], point);
console.log(JSON.stringify([getLinearVelocity(world, body), getAngularVelocity(world, body), velocityAtPoint(world, body, point)]));
```
**Out[6]=**
```text
[[2,0],[-1],[3,0]]
```

### Possible Issues

The point must hold exactly `world.dims` finite numbers: shorter, longer and non-finite inputs throw before the read.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (point) => {
  try {
    velocityAtPoint(world, body, point);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1]);
attempt([1, 0, 0]);
attempt([1, NaN]);
console.log(JSON.stringify(velocityAtPoint(world, body, [0, 0])));
```
**Out[7]=**
```text
TypeError: point must be an array of 2 numbers; got [1]
TypeError: point must be an array of 2 numbers; got [1,0,0]
RangeError: point[1] must be a finite number; got NaN
[0,0]
```

The handle must still be alive in this world: a removed body has a stale handle and a handle from another world reads nothing.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  velocityAtPoint(world, body, [0, 0]);
} catch (e) {
  console.log(e.name);
}
```
**Out[8]=**
```text
RangeError
```

## See Also

See [`applyImpulse`](applyImpulse.md) and [`applyForceAtPoint`](applyForceAtPoint.md) for the write side of the same moment algebra, [`effectiveMassAtPoint`](effectiveMassAtPoint.md) for the point-impulse effective mass, [`worldPoint`](worldPoint.md) and [`localPoint`](localPoint.md) for frame conversion, and [`getLinearVelocity`](getLinearVelocity.md) for the centre-of-mass case.

[`applyImpulse`](applyImpulse.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`effectiveMassAtPoint`](effectiveMassAtPoint.md) · [`worldPoint`](worldPoint.md) · [`localPoint`](localPoint.md) · [`getLinearVelocity`](../world/getLinearVelocity.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L34)

<!-- END GENERATED -->
