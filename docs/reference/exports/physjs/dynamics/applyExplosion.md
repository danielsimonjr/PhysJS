[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyExplosion

# applyExplosion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/explosion.ts:221`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/explosion.ts#L221)

**Usage**

```ts
applyExplosion(world, options)
```

`applyExplosion(world, options)` applies one blast impulse to each enabled solid collider of a dynamic body whose surface is within reach of `options.position`, and returns one `ExplosionHit` for each impulse. The impulse is proportional to the projected cross-section of the shape and acts at the nearest surface point, so an off-centre blast also gives spin.

## Import

```ts
import { applyExplosion } from '@danielsimonjr/physjs';
```

## Details

- `ExplosionOptions` has three required fields. `position` is the blast centre in world coordinates (m), with 2 components in a 2-D world and 3 in a 3-D world. `radius` is the distance of full strength (m, zero or more). `impulsePerLength` is the impulse per unit of projected cross-section: N s/m in 2-D and N s/m^2 in 3-D. A positive value pushes outward and a negative value pulls inward.
- `ExplosionOptions` has four optional fields. `falloff` is the extra distance over which the blast fades (m, default 0). `filter` is a `QueryFilter` that selects the colliders to push. `occlusion` lets static solids block the blast (default `false`). `wake` lets the blast reach sleeping bodies (default `true`).
- The strength depends on the distance `d` from `position` to the surface of the shape, not to its centre. `attenuation` is 1 for `d <= radius` and `(radius + falloff - d) / falloff` between `radius` and `radius + falloff`. At the end of the falloff and beyond it there is no hit. With `falloff: 0` the blast has full strength up to `radius` and stops there.
- The impulse is `impulsePerLength * crossSection * attenuation`, in N s, along the line from `position` to the nearest surface point. `crossSection` is the width (m, 2-D) or the area (m^2, 3-D) of the silhouette of the shape in that direction, with its rounding radius included.
- An `ExplosionHit` has the handles `body` and `collider`, the world `point` at which the impulse acts, the world `impulse` vector (N s), `crossSection`, and `attenuation` in the range (0, 1]. `point` and `impulse` have 2 components in 2-D and 3 in 3-D.
- The result has one entry per collider, not per body, in ascending order of collider handle. A body with two colliders in reach gets two impulses. When nothing is in reach, the result is an empty array.
- Each impulse goes through `applyImpulse`, so the linear and angular velocity change at the call, without a step. The arm runs from the centre of mass to `point`. Call the function once per blast, not once per step.
- When `position` is on or inside a shape, the attenuation is 1 and the impulse acts at the centre of the shape, in the direction from `position` to that centre. When the two points coincide, the direction is the local +x axis of the body.
- Sensors, half-spaces, disabled colliders, disabled bodies, and static and kinematic bodies get no impulse. `filter: { excludeSensors: false }` does not change this. A flat `triangle` that the blast sees exactly edge-on has a cross-section of zero and gives no hit.
- With `occlusion: true`, a ray goes from `position` to the point of action. If the ray meets a solid collider of a static body, the collider behind it gets no impulse. Dynamic and kinematic bodies do not block the blast. `filter` does not apply to this ray.
- With `wake: true`, a sleeping body that is hit wakes up. With `wake: false`, a body that sleeps at the call gets no impulse and continues to sleep. Awake bodies are pushed in both cases.
- Throws `RangeError` for a negative or non-finite `radius` or `falloff`, for `radius + falloff` equal to zero, for a non-finite `impulsePerLength`, and for a non-finite component of `position`. Throws `TypeError` when `options` is not an object or has an unknown field, when `position` has the wrong length, and when `occlusion` or `wake` is not boolean.
- All option checks run before the first impulse, so rejected options do not change the world. A velocity that overflows during the blast throws `RangeError: impulse overflow`; the colliders before it in the order keep their impulses.
- `explode` is the simpler function: it measures to the centre of mass, ignores the size of the shape, acts at the centre of mass, and so gives no spin. Its `occlusion` is on by default; here it is off by default.

### TypeScript signatures

```ts
function applyExplosion(world: World, options: ExplosionOptions): ExplosionHit[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, applyExplosion, createWorld, explode, getAngularVelocity, getLinearVelocity, getMass, isSleeping, sleepBody } from '@danielsimonjr/physjs';
```

### Basic Examples

A disc of radius 0.5 m has its centre 2 m from the blast, so its surface is at 1.5 m. A full-strength radius of 1 m and a falloff of 2 m give an attenuation of 0.75. The disc is 1 m wide, so the impulse is 7.5 N s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [2, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hits = applyExplosion(world, { position: [0, 0], radius: 1, falloff: 2, impulsePerLength: 10 });
const [hit] = hits;
const speed = getLinearVelocity(world, body)[0];
assert.equal(hits.length, 1);
assert.equal(hit.body, body);
assert.ok(Math.abs(hit.point[0] - 1.5) < 1e-9);
assert.ok(Math.abs(hit.attenuation - 0.75) < 1e-9);
assert.ok(Math.abs(hit.crossSection - 1) < 1e-9);
assert.ok(Math.abs(hit.impulse[0] - 7.5) < 1e-9);
assert.ok(Math.abs(speed - 7.5 / (Math.PI / 4)) < 1e-9);
console.log(hit.point[0].toFixed(4), hit.attenuation.toFixed(4), hit.crossSection.toFixed(4), hit.impulse[0].toFixed(4));
console.log(speed.toFixed(4));
```
**Out[1]=**
```text
1.5000 0.7500 1.0000 7.5000
9.5493
```

A blast below the right part of a 4 m by 1 m plank pushes it up and turns it counterclockwise. The impulse is 12 N s at an arm of 1 m, so the 4 kg plank gets 3 m/s and 36/17 rad/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const plank = addBody(world, { type: 'dynamic' });
addCollider(world, plank, { shape: { type: 'rectangle', halfExtents: [2, 0.5] }, density: 1 });
const [hit] = applyExplosion(world, { position: [1, -1], radius: 1, impulsePerLength: 3 });
const lift = getLinearVelocity(world, plank)[1];
const spin = getAngularVelocity(world, plank)[0];
assert.ok(Math.abs(getMass(world, plank) - 4) < 1e-9);
assert.ok(Math.abs(hit.point[0] - 1) < 1e-9 && Math.abs(hit.point[1] + 0.5) < 1e-9);
assert.ok(Math.abs(hit.impulse[1] - 12) < 1e-9);
assert.ok(Math.abs(lift - 3) < 1e-9);
assert.ok(Math.abs(spin - 36 / 17) < 1e-9);
console.log(hit.point.map((x) => x.toFixed(4)).join(' '), hit.impulse[1].toFixed(4));
console.log(lift.toFixed(4), spin.toFixed(4));
```
**Out[2]=**
```text
1.0000 -0.5000 12.0000
3.0000 2.1176
```

In 3-D the cross-section is an area. A 1 m cube that faces the blast shows 1 m^2, so 10 N s/m^2 gives 10 N s.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', position: [2, 0, 0] });
addCollider(world, body, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const [hit] = applyExplosion(world, { position: [0, 0, 0], radius: 2, impulsePerLength: 10 });
const speed = getLinearVelocity(world, body)[0];
assert.ok(Math.abs(hit.crossSection - 1) < 1e-9);
assert.equal(hit.impulse.length, 3);
assert.ok(Math.abs(hit.impulse[0] - 10) < 1e-9);
assert.ok(Math.abs(speed - 10) < 1e-9);
console.log(hit.crossSection.toFixed(4), hit.impulse.length, hit.impulse[0].toFixed(4), speed.toFixed(4));
```
**Out[3]=**
```text
1.0000 3 10.0000 10.0000
```

### Scope

`falloff` extends the reach. The surface of the disc is at 1.5 m: a radius of 1 m alone does not reach it, a falloff of 1 m gives half strength, and a radius of 2 m gives full strength.

**In[4]:=**
```ts
const attenuation = (options) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const body = addBody(world, { type: 'dynamic', position: [2, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  const hits = applyExplosion(world, { position: [0, 0], impulsePerLength: 1, ...options });
  return hits.length === 0 ? 0 : hits[0].attenuation;
};
const without = attenuation({ radius: 1 });
const half = attenuation({ radius: 1, falloff: 1 });
const full = attenuation({ radius: 2 });
assert.equal(without, 0);
assert.ok(Math.abs(half - 0.5) < 1e-9);
assert.equal(full, 1);
console.log(without, half.toFixed(4), full);
```
**Out[4]=**
```text
0 0.5000 1
```

A static wall stands between the blast and the disc. By default the blast goes through it and gives 1 hit; with `occlusion: true` there are 0 hits.

**In[5]:=**
```ts
const count = (options) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const wall = addBody(world, { type: 'static', position: [1, 0] });
  addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.1, 1] }, density: 1 });
  const body = addBody(world, { type: 'dynamic', position: [3, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  return applyExplosion(world, { position: [0, 0], radius: 4, impulsePerLength: 1, ...options }).length;
};
const through = count({});
const blocked = count({ occlusion: true });
assert.equal(through, 1);
assert.equal(blocked, 0);
console.log(through, blocked);
```
**Out[5]=**
```text
1 0
```

A sleeping body wakes by default. With `wake: false` the blast skips it: 0 hits, and the body continues to sleep.

**In[6]:=**
```ts
const blast = (options) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const body = addBody(world, { type: 'dynamic', position: [2, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  sleepBody(world, body);
  const hits = applyExplosion(world, { position: [0, 0], radius: 2, impulsePerLength: 1, ...options });
  return [hits.length, isSleeping(world, body)];
};
const byDefault = blast({});
const quiet = blast({ wake: false });
assert.deepEqual(byDefault, [1, false]);
assert.deepEqual(quiet, [0, true]);
console.log(JSON.stringify(byDefault), JSON.stringify(quiet));
```
**Out[6]=**
```text
[1,false] [0,true]
```

A negative `impulsePerLength` pulls, and `filter` selects who is pushed. Of two discs in reach, only the one that the filter keeps moves, at 5 N s toward the centre.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const [right, left] = [2, -2].map((x) => {
  const body = addBody(world, { type: 'dynamic', position: [x, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  return body;
});
const hits = applyExplosion(world, { position: [0, 0], radius: 3, impulsePerLength: -5, filter: { excludeBody: left } });
const pull = hits[0].impulse[0];
const still = getLinearVelocity(world, left)[0];
assert.equal(hits.length, 1);
assert.equal(hits[0].body, right);
assert.ok(Math.abs(pull + 5) < 1e-9);
assert.equal(still, 0);
console.log(hits.length, pull.toFixed(4), still);
```
**Out[7]=**
```text
1 -5.0000 0
```

### Properties and Relations

The impulse scales with the projected size. Two discs with their surfaces at the same distance of 0.5 m and radii of 0.25 m and 1 m get impulses of 2 and 8 N s.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const place = (radius, x) => {
  const body = addBody(world, { type: 'dynamic', position: [x, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius }, density: 1 });
};
place(0.25, 0.75);
place(1, -1.5);
const hits = applyExplosion(world, { position: [0, 0], radius: 1, impulsePerLength: 4 });
const sizes = hits.map((h) => Math.hypot(...h.impulse));
assert.equal(hits.length, 2);
assert.ok(Math.abs(sizes[0] - 2) < 1e-9);
assert.ok(Math.abs(sizes[1] - 8) < 1e-9);
console.log(sizes.map((x) => x.toFixed(4)).join(' '));
```
**Out[8]=**
```text
2.0000 8.0000
```

`explode` acts at the centre of mass, so the same off-centre blast gives a spin of 0 rad/s. `applyExplosion` gives the plank a positive spin.

**In[9]:=**
```ts
const spinAfter = (blast) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const plank = addBody(world, { type: 'dynamic' });
  addCollider(world, plank, { shape: { type: 'rectangle', halfExtents: [2, 0.5] }, density: 1 });
  blast(world);
  return getAngularVelocity(world, plank)[0];
};
const central = spinAfter((world) => explode(world, [1, -1], 4, 3));
const surface = spinAfter((world) => applyExplosion(world, { position: [1, -1], radius: 1, impulsePerLength: 3 }));
assert.equal(central, 0);
assert.ok(Math.abs(surface - 36 / 17) < 1e-9);
console.log(central, surface.toFixed(4));
```
**Out[9]=**
```text
0 2.1176
```

A body with two colliders in reach gives 2 hits. The sum of their impulses equals the change of momentum of the body.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addColliders(world, body, [-1, 1].map((x) => ({ shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [x, 0] })));
const hits = applyExplosion(world, { position: [0, -3], radius: 5, impulsePerLength: 1 });
const total = hits.reduce((sum, h) => sum + h.impulse[1], 0);
const momentum = getMass(world, body) * getLinearVelocity(world, body)[1];
assert.equal(hits.length, 2);
assert.ok(hits.every((h) => h.body === body));
assert.ok(Math.abs(total - momentum) < 1e-9);
assert.ok(Math.abs(total - 6 / Math.sqrt(10)) < 1e-9);
console.log(hits.length, total.toFixed(4), momentum.toFixed(4));
```
**Out[10]=**
```text
2 1.8974 1.8974
```

### Possible Issues

With `occlusion: true`, a blast centre exactly on the surface of a static floor is blocked, because the ray starts in contact with the floor: 0 hits. Raise the centre by 0.1 m to get 1 hit.

**In[11]:=**
```ts
const count = (height) => {
  const world = createWorld({ dims: 2 });
  const floor = addBody(world, { type: 'static', position: [0, -0.5] });
  addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [5, 0.5] }, density: 1 });
  const body = addBody(world, { type: 'dynamic', position: [2, 0.5] });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  return applyExplosion(world, { position: [0, height], radius: 3, impulsePerLength: 1, occlusion: true }).length;
};
const onFloor = count(0);
const raised = count(0.1);
assert.equal(onFloor, 0);
assert.equal(raised, 1);
console.log(onFloor, raised);
```
**Out[11]=**
```text
0 1
```

A blast at the exact centre of a shape has no outward direction, so it uses the local +x axis of the body. A body turned by pi/2 is pushed along world +y with 10 N s.

**In[12]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', rotation: [Math.PI / 2] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const [hit] = applyExplosion(world, { position: [0, 0], radius: 1, impulsePerLength: 10 });
const [jx, jy] = hit.impulse;
assert.ok(Math.abs(jx) < 1e-9);
assert.ok(Math.abs(jy - 10) < 1e-9);
console.log(Math.abs(jx) < 1e-9, jy.toFixed(4));
```
**Out[12]=**
```text
true 10.0000
```

Rejected options throw before any impulse, so the velocity of the body stays 0.

**In[13]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [1, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const messages = [];
const attempt = (options) => {
  try {
    applyExplosion(world, { position: [0, 0], radius: 1, impulsePerLength: 5, ...options });
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt({ radius: -1 });
attempt({ radius: 0 });
attempt({ falloff: Infinity });
attempt({ impulsePerLength: NaN });
attempt({ occlusion: 1 });
attempt({ power: 2 });
const speed = getLinearVelocity(world, body)[0];
assert.deepEqual(messages, [
  'RangeError: explosion radius must be finite and nonnegative',
  'RangeError: explosion radius + falloff must be positive',
  'RangeError: explosion falloff must be finite and nonnegative',
  'RangeError: explosion impulsePerLength must be finite',
  'TypeError: explosion occlusion must be boolean',
  'TypeError: explosion options has no field "power"; known fields: position, radius, falloff, impulsePerLength, filter, occlusion, wake',
]);
assert.equal(speed, 0);
console.log(messages.join('\n'));
console.log(speed);
```
**Out[13]=**
```text
RangeError: explosion radius must be finite and nonnegative
RangeError: explosion radius + falloff must be positive
RangeError: explosion falloff must be finite and nonnegative
RangeError: explosion impulsePerLength must be finite
TypeError: explosion occlusion must be boolean
TypeError: explosion options has no field "power"; known fields: position, radius, falloff, impulsePerLength, filter, occlusion, wake
0
```

Handles in a filter or in a hit hold no world identity. A handle from another world can resolve to an unrelated live object: here `excludeBody` gets a body of world `other`, and the blast silently skips the body of `world`, with 0 hits.

**In[14]:=**
```ts
const other = createWorld({ dims: 2 });
const foreign = addBody(other, { type: 'dynamic' });
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [1, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const options = { position: [0, 0], radius: 1, impulsePerLength: 5 };
const skipped = applyExplosion(world, { ...options, filter: { excludeBody: foreign } }).length;
const pushed = applyExplosion(world, options).length;
assert.equal(foreign, body);
assert.equal(skipped, 0);
assert.equal(pushed, 1);
console.log(foreign === body, skipped, pushed);
```
**Out[14]=**
```text
true 0 1
```

## See Also

See [`explode`](explode.md) for a blast that acts at the centre of mass, [`applyImpulse`](applyImpulse.md) for one impulse at a point, [`queryAabb`](../collision/queryAabb.md) and [`raycast`](../collision/raycast.md) for the queries that find and occlude the colliders, and [`sleepBody`](../world/sleepBody.md) for the sleep state.

[`explode`](explode.md) · [`applyImpulse`](applyImpulse.md) · [`queryAabb`](../collision/queryAabb.md) · [`raycast`](../collision/raycast.md) · [`sleepBody`](../world/sleepBody.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/explosion.ts#L221`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/explosion.ts#L221)

<!-- END GENERATED -->
