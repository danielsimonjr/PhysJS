[PhysJS Reference](../../index.md) / [World](index.md) / getBodyMassFrame

# getBodyMassFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mass-frame.ts#L57)

**Usage**

```ts
getBodyMassFrame(world, body)
```

`getBodyMassFrame(world, body)` returns the pose of the solver's centre-of-mass, principal-axis frame expressed in the body's original (authored) frame: `position` in m and `rotation` as an angle in 2D or a quaternion in 3D.

## Import

```ts
import { getBodyMassFrame } from '@danielsimonjr/physjs';
```

## Details

- `position` is in m, in the axes of the original body frame. `rotation` is `[angle]` in radians about +z in a 2D world, or `[w, x, y, z]` in 3D. In 2D the angle is always 0: planar refits only recentre and never rotate.
- Only a body created with `massFrame: 'automatic'` stores a frame. Any other body, including one in the default `'principal'` mode, reports the identity: `[0, 0]` and `[0]` in 2D, `[0, 0, 0]` and `[1, 0, 0, 0]` in 3D.
- Every mass edit of a dynamic automatic body re-runs the frame: `addCollider`, `addColliders`, `setColliderMass`, `setDensity`, `setColliderShapes`, `removeCollider` and `setAdditionalMass` recentre it and preserve its world linear and angular velocities. The accumulated torque is transported to the new centre, so a moment about a fixed world point survives the edit.
- The call is pure inspection: it writes no field, wakes nothing and returns fresh arrays, so writing into the returned object changes nothing.
- `position` is not a world coordinate and does not feed `getPosition` alone, which reports the solver frame. Recover the world centre of mass as `getBodyOriginPose(world, body).position` plus that rotation applied to `position`.
- The handle is checked through `requireSlot`, so a removed or foreign handle throws `RangeError: body handle N is stale or not from this world`.
- Companions: `getBodyOriginPose` gives the original frame in world coordinates, `setBodyOriginPose` moves it as a unit, `getColliderPlacement` reads authored collider offsets, and `getBodyMassProperties` reads the inertia about the solver frame.

### TypeScript signatures

```ts
function getBodyMassFrame(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getBodyMassFrame, getBodyOriginPose, getPosition, removeBody, setBodyOriginPose, setColliderMass } from '@danielsimonjr/physjs';
```

### Basic Examples

Two point masses off centre push the solver frame to x = 1 m inside the original frame; the origin stays at [10, 0] and the world centre of mass lands at [11, 0]. Arrays round to 1e-6.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const part = { shape: { type: 'circle', radius: 0.5 }, density: 1 };
addCollider(world, body, { ...part, offset: [-2, 0], massOverride: 1 });
addCollider(world, body, { ...part, offset: [2, 0], massOverride: 3 });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const frame = getBodyMassFrame(world, body);
console.log(
  JSON.stringify({
    position: r(frame.position),
    rotation: r(frame.rotation),
    com: r(getPosition(world, body)),
    origin: r(getBodyOriginPose(world, body).position),
  })
);
```
**Out[1]=**
```text
{"position":[1,0],"rotation":[0],"com":[11,0],"origin":[10,0]}
```

### Scope

A body without `massFrame: 'automatic'` stores no frame, so the call returns the identity in the world's projection: an angle `[0]` in 2D and a quaternion `[1, 0, 0, 0]` in 3D.

**In[2]:=**
```ts
const w2 = createWorld({ dims: 2 });
const b2 = addBody(w2, { type: 'dynamic', mass: 2, inertia: [3] });
const w3 = createWorld({ dims: 3 });
const b3 = addBody(w3, { type: 'dynamic', mass: 2, inertia: [1, 2, 3] });
console.log(JSON.stringify([getBodyMassFrame(w2, b2), getBodyMassFrame(w3, b3)]));
```
**Out[2]=**
```text
[{"position":[0,0],"rotation":[0]},{"position":[0,0,0],"rotation":[1,0,0,0]}]
```

### Properties and Relations

`setBodyOriginPose` moves the original frame while the solver centre of mass follows the frame arm; the later mass edit rebalances the frame to [0, 0] and pulls the centre of mass back to the origin. Arrays round to 1e-6.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const part = { shape: { type: 'circle', radius: 0.5 }, density: 1 };
const right = addCollider(world, body, { ...part, offset: [2, 0], massOverride: 3 });
addCollider(world, body, { ...part, offset: [-2, 0], massOverride: 1 });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
setBodyOriginPose(world, body, [5, 1], [0]);
const moved = {
  frame: r(getBodyMassFrame(world, body).position),
  origin: r(getBodyOriginPose(world, body).position),
  com: r(getPosition(world, body)),
};
setColliderMass(world, right, 1);
const balanced = {
  frame: r(getBodyMassFrame(world, body).position),
  origin: r(getBodyOriginPose(world, body).position),
  com: r(getPosition(world, body)),
};
console.log(JSON.stringify({ moved, balanced }));
```
**Out[3]=**
```text
{"moved":{"frame":[1,0],"origin":[5,1],"com":[6,1]},"balanced":{"frame":[0,0],"origin":[5,1],"com":[5,1]}}
```

The returned object is detached: writing into it does not change the body, and the next call still reads the stored frame.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 2 }, density: 1, offset: [3, 0] });
const frame = getBodyMassFrame(world, body);
frame.position[0] = 99;
const fresh = getBodyMassFrame(world, body);
console.log(JSON.stringify({ fresh: fresh.position.map((x) => Number(x.toFixed(6))), mutated: frame.position[0] }));
```
**Out[4]=**
```text
{"fresh":[3,0],"mutated":99}
```

### Possible Issues

A removed or foreign handle is stale and throws instead of returning an identity frame.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  getBodyMassFrame(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[5]=**
```text
RangeError: body handle 0 is stale or not from this world
```

The call cannot rescue an unbalanced default `'principal'` compound: the balance error fires at attach time, before any frame exists.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic' });
try {
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[6]=**
```text
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
```

## See Also

See [`getBodyOriginPose`](getBodyOriginPose.md) and [`setBodyOriginPose`](setBodyOriginPose.md) for the original frame in world coordinates, [`getColliderPlacement`](getColliderPlacement.md) for authored collider offsets, [`getBodyMassProperties`](getBodyMassProperties.md) for the inertia about the solver frame, and [`addBody`](addBody.md) for the `massFrame` option.

[`getBodyOriginPose`](getBodyOriginPose.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`addBody`](addBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mass-frame.ts#L57)

<!-- END GENERATED -->
