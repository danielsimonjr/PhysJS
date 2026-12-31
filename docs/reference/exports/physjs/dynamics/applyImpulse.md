[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyImpulse

# applyImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:85`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L85)

**Usage**

```ts
applyImpulse(world, body, value, point?)
```

`applyImpulse(world, body, value, point?)` applies an instantaneous impulse in newton seconds (N s) to the body that `handle` names, through its centre of mass or through a world point, changing linear velocity (and, at an offset point, angular velocity) at once.

## Import

```ts
import { applyImpulse } from '@danielsimonjr/physjs';
```

## Details

- The unit is the newton second (N s = kg m/s). The linear change is `dv = J / m`, applied directly to the stored velocity: no `step` and no damping is involved.
- With `point` given, the impulse acts at that world point. The offset `r = point - centreOfMass` produces a moment about the centre of mass of `r x J` (right-hand rule), and the angular change is the world-frame inverse inertia applied to that moment. The moment unit is N s m.
- In a 3-D world `value` and `point` are `[x, y, z]`, and the body's principal inverse inertia (body frame) plus its rotation rotate the angular response. In a 2-D world both are `[x, y]`, lifted to `[x, y, 0]`; the angular response is the scalar change about +z.
- Only dynamic bodies respond. Static and kinematic bodies accept the call silently and do not change. A paused dynamic body (`enabled: false`) still receives the velocity change; the motion holds while it is paused.
- Axis locks apply immediately after the write: locked translation or rotation components of the new velocity are zeroed.
- The call wakes a sleeping body, resets its sleep timer to zero and queues a `wake` event when the body slept.
- Checks run before any write. Throws `TypeError` when `value` or `point` is not an array of the right length for the world dimension, `RangeError` when a component is not a finite number or when the handle is stale or is not from this world, and `RangeError` `impulse overflow` when the resulting velocity is not finite.
- Related: `applyAngularImpulse` (pure spin with zero linear part), `applyForce` / `applyForceAtPoint` (sustained loads consumed by `step`, where `J = F dt`), `velocityAtPoint` (reads the resulting speed of a material point), `explode` (builds radial centre impulses with this call).

### TypeScript signatures

```ts
function applyImpulse(world: World, body: BodyHandle, value: NumericInput, point?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyForce, applyImpulse, createWorld, getAngularVelocity, getLinearVelocity, isSleeping, removeBody, setAxisLocks, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A centre impulse of 4 N s on a 2 kg body changes the velocity by J / m at once, with no step.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
applyImpulse(world, body, [4, 0]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[2,0]
```

In 3-D, an off-centre impulse adds `dv = J / m` and spin from the world-frame inverse inertia applied to `r x J`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 4] });
applyImpulse(world, body, [2, 4, 1], [0, 1, 2]);
console.log(JSON.stringify([getLinearVelocity(world, body), getAngularVelocity(world, body)]));
```
**Out[2]=**
```text
[[1,2,0.5],[-7,2,-0.5]]
```

### Scope

Impulses stack on the stored velocity and need no step.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyImpulse(world, body, [1, 0]);
applyImpulse(world, body, [1, 0]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[3]=**
```text
[2,0]
```

Axis locks project the result at once: locked components of the new velocity are zeroed.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
setAxisLocks(world, body, { translation: [false, true], rotation: true });
applyImpulse(world, body, [1, 2], [0, 1]);
console.log(JSON.stringify({ linear: getLinearVelocity(world, body), angular: getAngularVelocity(world, body) }));
```
**Out[4]=**
```text
{"linear":[1,0],"angular":[0]}
```

Impulsing a sleeping body wakes it and applies the change.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const before = isSleeping(world, body);
applyImpulse(world, body, [1, 0]);
console.log(JSON.stringify({ before, after: isSleeping(world, body), velocity: getLinearVelocity(world, body) }));
```
**Out[5]=**
```text
{"before":true,"after":false,"velocity":[1,0]}
```

### Properties and Relations

An impulse J equals a force F acting for dt with J = F dt: both bodies end at the same velocity.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
applyImpulse(world, a, [2, 0]);
applyForce(world, b, [2, 0]);
step(world, 1);
console.log(JSON.stringify([getLinearVelocity(world, a), getLinearVelocity(world, b)]));
```
**Out[6]=**
```text
[[2,0],[2,0]]
```

The point form adds spin from `r x J` (right-hand rule); at the centre of mass `r` is zero and only the linear part remains.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
applyImpulse(world, a, [2, 0], [0, 1]);
applyImpulse(world, b, [2, 0], [0, 0]);
console.log(JSON.stringify([getLinearVelocity(world, a), getAngularVelocity(world, a), getLinearVelocity(world, b), getAngularVelocity(world, b)]));
```
**Out[7]=**
```text
[[2,0],[-1],[2,0],[0]]
```

### Possible Issues

Static and kinematic bodies accept the call silently but do not respond.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const s = addBody(world, { type: 'static' });
const k = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
applyImpulse(world, s, [100, 0]);
applyImpulse(world, k, [100, 0]);
console.log(JSON.stringify([getLinearVelocity(world, s), getLinearVelocity(world, k)]));
```
**Out[8]=**
```text
[[0,0],[1,0]]
```

Wrong length and non-finite components throw before any write, and a removed body has a stale handle.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (value) => {
  try {
    applyImpulse(world, body, value);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 2, 3]);
attempt([1, NaN]);
console.log(String(world.bodies.fields.linearVelocity[0]));
removeBody(world, body);
try {
  applyImpulse(world, body, [1, 0]);
} catch (e) {
  console.log(e.name);
}
```
**Out[9]=**
```text
TypeError: impulse must be an array of 2 numbers; got [1,2,3]
RangeError: impulse[1] must be a finite number; got NaN
0
RangeError
```

A result outside the finite range throws `impulse overflow` and nothing is written.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyImpulse(world, body, [1e308, 0]);
try {
  applyImpulse(world, body, [1e308, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[10]=**
```text
RangeError: impulse overflow
```

## See Also

See [`applyAngularImpulse`](applyAngularImpulse.md) for a pure spin change, [`applyForceAtPoint`](applyForceAtPoint.md) and [`applyForce`](applyForce.md) for sustained loads consumed by [`step`](step.md), [`velocityAtPoint`](velocityAtPoint.md) to read the resulting speed of a material point, and [`setAxisLocks`](setAxisLocks.md) for the motion restrictions the result is projected onto.

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`applyForce`](applyForce.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`setAxisLocks`](../world/setAxisLocks.md) · [`explode`](explode.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L85`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L85)

<!-- END GENERATED -->
