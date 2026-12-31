[PhysJS Reference](../../index.md) / [Dynamics](index.md) / explode

# explode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L110)

**Usage**

```ts
explode(world, center, radius, peakImpulse, occlusion?)
```

`explode(world, center, radius, peakImpulse, occlusion?)` applies an instantaneous radial impulse to every dynamic body within `radius` metres of `center`, with the impulse magnitude fading linearly from `peakImpulse` N s at the centre to zero at the boundary, and returns the handles of the bodies it moved.

## Import

```ts
import { explode } from '@danielsimonjr/physjs';
```

## Details

- For each dynamic body the offset from the centre is `r = position - center` with distance `d = |r|`. The impulse is `r / d * peakImpulse * (1 - d / radius)` in N s (kg m/s): direction straight away from the centre, magnitude linear in `d`. The velocity change is `dv = J / m` under the body's mass and axis locks, exactly as [`applyImpulse`](applyImpulse.md) with no point; centres of mass are not hit by any torque.
- Bodies with `d >= radius` (on or outside the boundary) and bodies exactly at the centre (`d === 0`, no direction) receive nothing and are not listed.
- Only dynamic bodies are considered. Static and kinematic bodies are ignored, paused dynamic bodies (`enabled: false`) are skipped, and the returned handles follow slot order, that is body creation order.
- Occlusion defaults to `true`: a body is skipped when a [`raycast`](raycast.md) from `center` along `r` reaches a static solid collider before the body, so a wall shields what sits behind it. Pass `occlusion: false` for impulses that pass through geometry. Attach the shielding geometry with [`addCollider`](addCollider.md): the collider descriptor takes a nested `shape` object and a positive `density`, as in `{ shape: { type: 'circle', radius: 0.25 }, density: 1 }`. A body descriptor itself takes no `shape` field.
- The check order is centre first, then `radius > 0 && Number.isFinite(radius) && Number.isFinite(peakImpulse)`: a malformed `center` throws from vector validation (for example `TypeError: center must be an array of 2 numbers` in a 2-D world), and bad `radius` or `peakImpulse` throws `RangeError: invalid explosion parameters` before any body is touched.
- Each impulse is written by [`applyImpulse`](applyImpulse.md), so the per-body side effects match: axis locks project the result, a sleeping body wakes, and a non-finite resulting velocity throws `RangeError: impulse overflow` for that body after the earlier bodies have already been pushed.
- Related: `bodyHandles` lists every live body in the same slot order, `applyImpulse` for one controlled impulse, `applyForce` for sustained loads consumed by `step`.

### TypeScript signatures

```ts
function explode(world: World, center: NumericInput, radius: number, peakImpulse: number, occlusion?: boolean): BodyHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, applyImpulse, bodyHandles, createWorld, explode, getLinearVelocity } from '@danielsimonjr/physjs';
```

### Basic Examples

Two 2 kg bodies at distance 1 from the centre each take an impulse of magnitude 8 * (1 - 1/2) = 4 N s and jump to 2 m/s directly away from it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 2, position: [1, 0] });
const b = addBody(world, { type: 'dynamic', mass: 2, position: [-1, 0] });
const hit = explode(world, [0, 0], 2, 8);
console.log(JSON.stringify([hit, getLinearVelocity(world, a), getLinearVelocity(world, b)]));
```
**Out[1]=**
```text
[[0,1],[2,0],[-2,0]]
```

The falloff is linear: at half the radius the impulse magnitude is half the peak.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [1.5, 0] });
explode(world, [0, 0], 2, 8);
console.log(JSON.stringify([getLinearVelocity(world, a), getLinearVelocity(world, b)]));
```
**Out[2]=**
```text
[[4,0],[2,0]]
```

With occlusion on (the default), a static disc on the sight line shields the body behind it, which receives nothing; with `occlusion: false` the same explosion reaches it.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [-0.5, 0] });
addCollider(world, wall, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const behind = addBody(world, { type: 'dynamic', mass: 1, position: [-1, 0] });
const shielded = explode(world, [0, 0], 2, 8);
console.log(JSON.stringify([shielded, getLinearVelocity(world, behind)]));
const open = explode(world, [0, 0], 2, 8, false);
console.log(JSON.stringify([open, getLinearVelocity(world, behind)]));
```
**Out[3]=**
```text
[[],[0,0]]
[[1],[-4,0]]
```

### Scope

In a 3-D world the impulses push along the full world offset from the centre.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 2, position: [1, 0, 0] });
const hit = explode(world, [0, 0, 0], 2, 8);
console.log(JSON.stringify([hit, getLinearVelocity(world, a)]));
```
**Out[4]=**
```text
[[0],[2,0,0]]
```

Static and kinematic bodies are never listed and never move; the return list names dynamic bodies only.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const s = addBody(world, { type: 'static' });
const k = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0] });
const d = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
const hit = explode(world, [0, 0], 2, 8);
console.log(JSON.stringify([bodyHandles(world), hit, getLinearVelocity(world, s), getLinearVelocity(world, k)]));
```
**Out[5]=**
```text
[[0,1,2],[2],[0,0],[1,0]]
```

A paused dynamic body (`enabled: false`) is skipped by the explosion while a direct impulse still takes effect on it.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const paused = addBody(world, { type: 'dynamic', mass: 2, position: [1, 0], enabled: false });
const active = addBody(world, { type: 'dynamic', mass: 2, position: [-1, 0] });
const hit = explode(world, [0, 0], 2, 8);
console.log(JSON.stringify([hit, getLinearVelocity(world, paused), getLinearVelocity(world, active)]));
applyImpulse(world, paused, [2, 0]);
console.log(JSON.stringify(getLinearVelocity(world, paused)));
```
**Out[6]=**
```text
[[1],[0,0],[-2,0]]
[1,0]
```

### Properties and Relations

The explosion impulse equals a manual `applyImpulse` of `unit(r) * peakImpulse * (1 - d / radius)`: both bodies end at the same velocity.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
explode(world, [0, 0], 2, 8);
const pushed = getLinearVelocity(world, a);
const other = createWorld({ dims: 2, gravity: [0, 0] });
const b = addBody(other, { type: 'dynamic', mass: 1, position: [1, 0] });
applyImpulse(other, b, [4, 0]);
console.log(JSON.stringify([pushed, getLinearVelocity(other, b)]));
```
**Out[7]=**
```text
[[4,0],[4,0]]
```

The return list is in slot order, so it matches `bodyHandles(world)` filtered down to the affected dynamic bodies.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'static' });
addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
addBody(world, { type: 'dynamic', mass: 1, position: [-1, 0] });
const hit = explode(world, [0, 0], 2, 8);
console.log(JSON.stringify([hit, bodyHandles(world).filter((h) => h !== 0)]));
```
**Out[8]=**
```text
[[1,2],[1,2]]
```

### Possible Issues

A body exactly at the centre has no push direction (`d === 0`) and a body exactly at the boundary is out (`d >= radius`): both get nothing.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const at = addBody(world, { type: 'dynamic', mass: 1 });
const edge = addBody(world, { type: 'dynamic', mass: 1, position: [2, 0] });
const inner = addBody(world, { type: 'dynamic', mass: 1, position: [1.5, 0] });
const hit = explode(world, [0, 0], 2, 8);
console.log(JSON.stringify([hit, getLinearVelocity(world, at), getLinearVelocity(world, edge), getLinearVelocity(world, inner)]));
```
**Out[9]=**
```text
[[2],[0,0],[0,0],[2,0]]
```

A non-positive or non-finite radius, or a non-finite peak impulse, throws before any body moves; a `center` of the wrong length is caught by vector validation.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1 });
for (const [center, radius, peak] of [
  [[0, 0], 0, 8],
  [[0, 0], -2, 8],
  [[0, 0], Infinity, 8],
  [[0, 0], 2, NaN],
  [[0, 0, 0], 2, 8],
]) {
  try {
    explode(world, center, radius, peak);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[10]=**
```text
RangeError: invalid explosion parameters
RangeError: invalid explosion parameters
RangeError: invalid explosion parameters
RangeError: invalid explosion parameters
TypeError: center must be an array of 2 numbers; got [0,0,0]
```

## See Also

See [`applyImpulse`](applyImpulse.md), which writes each radially directed impulse, [`addCollider`](addCollider.md) for the solid geometry the occlusion ray sees, [`raycast`](raycast.md) for the static-hit query behind the occlusion test, [`bodyHandles`](bodyHandles.md) for the full slot-ordered handle list the scan walks, and [`applyForce`](applyForce.md) for sustained loads instead of one-off impulses.

[`applyImpulse`](applyImpulse.md) · [`addCollider`](../world/addCollider.md) · [`raycast`](../collision/raycast.md) · [`bodyHandles`](bodyHandles.md) · [`applyForce`](applyForce.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L110)

<!-- END GENERATED -->
