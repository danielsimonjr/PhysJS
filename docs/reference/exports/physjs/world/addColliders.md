[PhysJS Reference](../../index.md) / [World](index.md) / addColliders

# addColliders

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:705`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L705)

**Usage**

```ts
addColliders(world, body, descriptors)
```

`addColliders(world, body, descriptors)` validates every descriptor first, then attaches the whole batch to one body atomically, aggregates the combined mass into the body, wakes the sleepers the new support can reach, and returns one consecutive `ColliderHandle` per descriptor, in order.

## Import

```ts
import { addColliders } from '@danielsimonjr/physjs';
```

## Details

- `descriptors` is an ordered array of `ColliderDescriptor` objects, all attached to the one `body`; each returned handle corresponds to its descriptor in order. `addCollider(world, body, d)` is exactly `addColliders(world, body, [d])[0]`.
- Each descriptor is checked in full before the world changes: object check (`TypeError: collider descriptor must be an object; got <value>`), unknown keys (`TypeError: collider descriptor has no field "<key>"; known fields: ...`), the shape and its parameters for the world's dimensionality, then the geometry and material values. `density` is required and must be a positive scalar (kg/m^2 in a 2-D world, kg/m^3 in a 3-D world); a missing density throws `TypeError: density must be a number; got undefined`.
- Handles for the whole batch are minted in one consecutive run from the world's shared collider counter (`world.colliders.next`; a fresh world starts at 1), and only after every earlier stage has passed. An empty array attaches nothing and returns `[]`.
- On a `dynamic` body the batch's combined mass replaces the explicit `mass` and `inertia` given to `addBody` (they are not merged). The sum runs over every mass-bearing part: geometric mass (density times shape area or volume), a numeric `massOverride`, or the object form adjusted by density. A part marked `contributesMass: false` rides along with no mass, and so does a surface shape (`halfSpace`, `halfSpace2d`) without an object `massOverride`.
- For a non-`automatic` body frame the batch must keep the combined centre of mass on the body origin: the sum of part masses times centres has to cancel (relative tolerance 1e-12), or the call throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false`. In a 3-D world the combined cross inertia must also cancel, or the call throws `RangeError: compound axes must be principal inertia axes; use contributesMass: false for explicit inertia`.
- A body carrying a mass frame recentres instead: the body pose moves onto the combined centre of mass (in a 3-D world also onto the combined principal axes) and every collider's local `offset` and `rotation` is rewritten into the new frame, so all parts - the existing ones included - keep their world-space poses. Without a mass frame the body pose never changes at this call.
- Static and `kinematic-velocity` bodies take no mass: the descriptors are still validated, but the aggregate step is skipped and the body's mass columns and pose stay untouched. A `kinematic-position` body with a recorded mass frame recentres (its mass affects the driven centre, never the inverse response).
- A `halfSpace` or `halfSpace2d` is an ideal surface. On a `dynamic` body it needs an object `massOverride` (the carrier's explicit `{ mass, inertia }`), or the call throws `RangeError: a dynamic half-space requires explicit mass and inertia`. Static and kinematic bodies accept it as a massless surface. A carrier cannot be marked `contributesMass: false` (`RangeError: a half-space carrier must contribute its explicit mass`), and this rejection fires before `massOverride` is read.
- `massOverride.inertia` follows `ColliderMassProperties`: one polar moment in a 2-D world (an array of 1 number), three principal moments in a 3-D world (an array of 3 numbers), in kg m^2. A scalar inertia throws `TypeError: massOverride.inertia must be an array of 1 numbers; got 1` in a 2-D world.
- Mass aggregation does not skip sensors or `enabled: false` parts: a solid, density-bearing sensor still contributes mass. Only an explicit `contributesMass: false` (or a surface shape without an object `massOverride`) excludes a part from the aggregate.
- The body is woken when the batch holds at least one physical part (`enabled` not false, `sensor` not true). If the world currently holds sleeping bodies, the wake list is staged against the complete new geometry before the commit - a bare new support can reach the skin of a sleeping collider - and those bodies are woken with the batch.
- The commit clears the impulses accumulated on the body: a changed mass invalidates the old contact impulses, so contacts re-detect on the next step.
- A body handle that is stale, removed, or from another world throws `RangeError: body handle <N> is stale or not from this world` before the batch is read. A rejected batch (`TypeError` for a wrong type or unknown field, `RangeError` for a bad value or an unbalanced mass) mints no handles and leaves the world unchanged.

### TypeScript signatures

```ts
function addColliders(world: World, body: BodyHandle, descriptors: readonly ColliderDescriptor[]): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addColliders, createWorld, getCollider, getColliderPose, getMass, getPosition, removeBody, removeColliders } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach two boxes to one static platform in a single call, and read the handles and the world pose of the first part back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const platform = addBody(world, { type: 'static' });
const handles = addColliders(world, platform, [
  { shape: { type: 'box', halfExtents: [1, 1, 0.5] }, offset: [-1, 0, 0], density: 1 },
  { shape: { type: 'box', halfExtents: [1, 1, 0.5] }, offset: [1, 0, 0], density: 1 },
]);
console.log(JSON.stringify(handles));
console.log(JSON.stringify([...getColliderPose(world, handles[0]).position]));
console.log(String(getCollider(world, handles[1]).mass));
```
**Out[1]=**
```text
[1,2]
[-1,0,0]
4
```

On a `massFrame: 'automatic'` body the recentring moves the body onto the combined centre of mass and rewrites the local offsets, so both parts keep their world-space poses; the body mass is the sum of the part masses.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const handles = addColliders(world, body, [
  { shape: { type: 'circle', radius: 1 }, density: 1, offset: [0, 0] },
  { shape: { type: 'circle', radius: 1 }, density: 1, offset: [0, 2] },
]);
console.log(JSON.stringify([handles, getPosition(world, body), [...getColliderPose(world, handles[1]).position]]));
console.log([Math.abs(getMass(world, body) - 2 * Math.PI) < 1e-12, JSON.stringify(getCollider(world, handles[1]).offset.slice(0, 2))].join(' '));
```
**Out[2]=**
```text
[[1,2],[0,1],[0,2]]
true [0,1]
```

### Scope

In a 2-D world offsets take `[x, y]` and rotations take `[angle]`; handles keep minting consecutively across calls, and `addCollider` is a one-element batch.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const single = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
const batch = addColliders(world, ground, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [3, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [3, 4] },
]);
const again = addColliders(world, ground, [
  { shape: { type: 'circle', radius: 2 }, density: 1, offset: [8, 0], sensor: true },
]);
console.log(JSON.stringify([single, ...batch, ...again]));
```
**Out[3]=**
```text
[1,2,3,4]
```

A balanced batch on a plain dynamic body aggregates its mass without moving the body: the body mass is the sum of the part masses, recorded per collider.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [-1, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [1, 0] },
]);
console.log(String(getMass(world, body)));
console.log([String(getCollider(world, a).mass + getCollider(world, b).mass === getMass(world, body)), JSON.stringify(getPosition(world, body))].join(' '));
```
**Out[4]=**
```text
8
true [0,0]
```

### Properties and Relations

A mass-bearing batch replaces the explicit `addBody` mass instead of merging with it, while a `contributesMass: false` part rides along massless.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const before = getMass(world, body);
addColliders(world, body, [
  { shape: { type: 'circle', radius: 1 }, density: 1, offset: [0, 0] },
  { shape: { type: 'circle', radius: 1 }, density: 1, offset: [0, 5], contributesMass: false },
]);
console.log([String(before), Math.abs(getMass(world, body) - Math.PI) < 1e-12].join(' '));
```
**Out[5]=**
```text
5 true
```

`removeColliders` recomputes the aggregate the same way: the remaining parts must stay balanced, and the body mass drops to their sum.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [0, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 2, offset: [0, 0] },
]);
console.log(String(getMass(world, body)));
removeColliders(world, [a]);
console.log(String(getMass(world, body)));
```
**Out[6]=**
```text
12
8
```

### Possible Issues

Every descriptor fails on its own rule before any stage mutates the world: a non-array batch, an unknown field, and a missing density are all rejected with the same counter position kept.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const attempt = (descriptors) => {
  try {
    addColliders(world, body, descriptors);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ shape: { type: 'circle', radius: 1 } });
attempt([{ shape: { type: 'circle', radius: 1 }, density: 1, damping: 0.2 }]);
attempt([{ shape: { type: 'circle', radius: 1 } }]);
console.log(JSON.stringify(addColliders(world, body, [{ shape: { type: 'circle', radius: 1 }, density: 1 }])));
```
**Out[7]=**
```text
TypeError: colliders must be an array
TypeError: collider descriptor has no field "damping"; known fields: shape, density, surfaceVelocity, combine, sensor, contactSkin, contactForceThreshold, hitSpeedThreshold, enabled, offset, rotation, massModel, massOverride, fixInternalEdges, contributesMass, oneSided, cornerPolicy, ghostBefore, ghostAfter, activeCollisionTypes, activeEvents, activeHooks, collisionGroups, solverGroups, friction, rollingResistance, rollingFriction, spinningFriction, restitution
TypeError: density must be a number; got undefined
[1]
```

On a plain dynamic body (no mass frame) an off-origin mass-bearing batch throws and mints no handles; the balanced retry then continues the counter from 1.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
try {
  addColliders(world, body, [{ shape: { type: 'circle', radius: 1 }, density: 1, offset: [0, 2] }]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(getMass(world, body)));
console.log(JSON.stringify(addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [-1, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [1, 0] },
])));
```
**Out[8]=**
```text
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
Infinity
[1,2]
```

A half-space on a dynamic body is an ideal surface: without a carrier it throws, a carrier with `contributesMass: false` throws, and a valid carrier's explicit mass replaces the body mass. `inertia` is a one-element array in a 2-D world.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
try {
  addColliders(world, body, [{ shape: { type: 'halfSpace2d', normal: [0, -1] }, density: 1 }]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  addColliders(world, body, [{ shape: { type: 'halfSpace2d', normal: [0, -1] }, density: 1, massOverride: { mass: 2, inertia: [1] }, contributesMass: false }]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const [wall] = addColliders(world, body, [{ shape: { type: 'halfSpace2d', normal: [0, -1] }, density: 1, massOverride: { mass: 2, inertia: [1] } }]);
console.log(String(getMass(world, body)) + ' ' + String(getCollider(world, wall).mass));
```
**Out[9]=**
```text
RangeError: a dynamic half-space requires explicit mass and inertia
RangeError: a half-space carrier must contribute its explicit mass
2 2
```

A stale body handle is rejected before the batch is read, and the world keeps no handles from it.

**In[10]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  addColliders(world, body, [
    { shape: { type: 'sphere', radius: 1 }, density: 1 },
    { shape: { type: 'sphere', radius: 1 }, density: 2 },
  ]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(getCollider(world, 1) ?? 'none');
```
**Out[10]=**
```text
RangeError: body handle 0 is stale or not from this world
none
```

## See Also

See [`addCollider`](addCollider.md) for the one-part form, [`removeColliders`](removeColliders.md) for detaching several parts at once, [`getCollider`](getCollider.md) and [`getColliderPose`](getColliderPose.md) for reading parts back, and [`getMass`](getMass.md) for reading the aggregated body mass.

[`addCollider`](addCollider.md) · [`removeColliders`](removeColliders.md) · [`getCollider`](getCollider.md) · [`getColliderPose`](getColliderPose.md) · [`getMass`](getMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L705`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L705)

<!-- END GENERATED -->
