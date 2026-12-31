[PhysJS Reference](../../index.md) / [World](index.md) / getBodyOriginPose

# getBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:72`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mass-frame.ts#L72)

**Usage**

```ts
getBodyOriginPose(world, body)
```

`getBodyOriginPose(world, body)` returns the world pose of the body's original (authored) frame: `position` in m and `rotation` as `[angle]` in 2D or `[w, x, y, z]` in 3D, the frame that collider offsets, chain vertices and voxel grids resolve against, while `getPosition` and `getRotation` report the solver frame.

## Import

```ts
import { getBodyOriginPose } from '@danielsimonjr/physjs';
```

## Details

- Only a body created with `massFrame: 'automatic'` stores a frame. Any other body, including one in the default `'principal'` mode, has no frame, so the call returns the body's solver pose unchanged and coincides with `getPosition` and `getRotation`.
- Units and projection: `position` is in m, `[x, y]` in a 2D world and `[x, y, z]` in 3D. `rotation` is one angle in radians about +z, normalized to (-pi, pi], in 2D, or a `[w, x, y, z]` unit quaternion in 3D.
- For a body with a frame the solver pose that `getPosition` and `getRotation` report is this pose composed with `getBodyMassFrame`: the centre of mass sits at origin position plus the origin rotation applied to the frame position, and the solver axes are the origin axes turned by the frame rotation. `getBodyOriginPose` is the inverse change of basis that recovers the authored pose from the solver pose.
- Collider offsets and rotations, chain vertices, voxel grid origins and authored joint coordinates all resolve in the original frame; `getColliderPlacement` reads them back. Contact, sensor and point queries on the collider records use the solver frame instead.
- `setBodyOriginPose(world, body, position, rotation)` moves the original frame as a unit with the centre of mass following the stored arm. `setKinematicOriginTarget` drives the original frame as a motion target for kinematic bodies. `targetOrigin` converts a pending solver-frame target back to it.
- The frame and the original poses are part of a world `snapshot`, and JSON and YAML scenarios replay author-space edits in the original frame, so restored or reloaded bodies report the same pose.
- The handle is checked through `requireSlot`, so a removed or foreign handle throws `RangeError: body handle N is stale or not from this world`.
- The call is pure inspection: it writes no field and wakes no body, and the returned arrays are detached copies, so writing into them changes nothing.

### TypeScript signatures

```ts
function getBodyOriginPose(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getBodyOriginPose, getPosition, removeBody, setBodyOriginPose, setKinematicOriginTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Two point masses off centre move the solver centre of mass to [11, 0] while the original frame stays at the authored pose [10, 0]. Arrays round to 1e-6.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const part = { shape: { type: 'circle', radius: 0.5 }, density: 1 };
addCollider(world, body, { ...part, offset: [-2, 0], massOverride: 1 });
addCollider(world, body, { ...part, offset: [2, 0], massOverride: 3 });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const pose = getBodyOriginPose(world, body);
console.log(
  JSON.stringify({
    origin: r(pose.position),
    rotation: r(pose.rotation),
    com: r(getPosition(world, body)),
  })
);
```
**Out[1]=**
```text
{"origin":[10,0],"rotation":[0],"com":[11,0]}
```

In a 3D world an automatic body whose parts push the centre of mass still reports its authored pose, with a full `[w, x, y, z]` quaternion. Arrays round to 1e-6.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [1, -0.8, 1.4] });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [0.3, 0.2, -0.1] });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const pose = getBodyOriginPose(world, body);
console.log(JSON.stringify({ position: r(pose.position), rotation: r(pose.rotation) }));
```
**Out[2]=**
```text
{"position":[1,-0.8,1.4],"rotation":[1,0,0,0]}
```

### Scope

A body without `massFrame: 'automatic'` stores no frame, so the call returns its solver pose directly: `[x, y]` plus an angle in 2D and `[x, y, z]` plus a quaternion in 3D. Arrays round to 1e-6.

**In[3]:=**
```ts
const w2 = createWorld({ dims: 2 });
const b2 = addBody(w2, { type: 'dynamic', mass: 2, inertia: [3], position: [4, -1], rotation: [0.6] });
const w3 = createWorld({ dims: 3 });
const b3 = addBody(w3, {
  type: 'dynamic',
  mass: 2,
  inertia: [1, 2, 3],
  position: [4, -1, 2],
  rotation: [Math.cos(0.3), 0, 0, Math.sin(0.3)],
});
const r = (a) => a.map((x) => Number(x.toFixed(6)));
console.log(
  JSON.stringify([
    { position: r(getBodyOriginPose(w2, b2).position), rotation: r(getBodyOriginPose(w2, b2).rotation) },
    { position: r(getBodyOriginPose(w3, b3).position), rotation: r(getBodyOriginPose(w3, b3).rotation) },
  ])
);
```
**Out[3]=**
```text
[{"position":[4,-1],"rotation":[0.6]},{"position":[4,-1,2],"rotation":[0.955336,0,0,0.29552]}]
```

### Properties and Relations

`setBodyOriginPose` moves the original frame as a unit; the stored mass arm follows it, so the centre of mass keeps its [1, 0] offset from the new origin and lands at [6, 1]. Arrays round to 1e-6.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const part = { shape: { type: 'circle', radius: 0.5 }, density: 1 };
addCollider(world, body, { ...part, offset: [-2, 0], massOverride: 1 });
addCollider(world, body, { ...part, offset: [2, 0], massOverride: 3 });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
setBodyOriginPose(world, body, [5, 1], [0]);
const pose = getBodyOriginPose(world, body);
console.log(JSON.stringify({ origin: r(pose.position), rotation: r(pose.rotation), com: r(getPosition(world, body)) }));
```
**Out[4]=**
```text
{"origin":[5,1],"rotation":[0],"com":[6,1]}
```

A kinematic origin target moves the original frame: after the step the pose sits at [3, 0] and the centre of mass keeps its [1, 0] arm at [4, 0]. Arrays round to 1e-6.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
setKinematicOriginTarget(world, body, { position: [3, 0] });
step(world, 0.25);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
console.log(JSON.stringify({ origin: r(getBodyOriginPose(world, body).position), com: r(getPosition(world, body)) }));
```
**Out[5]=**
```text
{"origin":[3,0],"com":[4,0]}
```

### Possible Issues

A removed or foreign handle is stale and throws instead of returning the authored pose.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  getBodyOriginPose(world, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[6]=**
```text
RangeError: body handle 0 is stale or not from this world
```

The returned pose is a detached copy: writing into it is silently discarded and the next call still reads the stored frame. Arrays round to 1e-6.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [3, 0] });
const pose = getBodyOriginPose(world, body);
pose.position[0] = 99;
const fresh = getBodyOriginPose(world, body);
console.log(JSON.stringify({ fresh: fresh.position.map((x) => Number(x.toFixed(6))), mutated: pose.position[0] }));
```
**Out[7]=**
```text
{"fresh":[10,0],"mutated":99}
```

## See Also

See [`getBodyMassFrame`](getBodyMassFrame.md) for the relative solver frame this pose undoes, [`setBodyOriginPose`](setBodyOriginPose.md) to move the original frame as a unit, [`setKinematicOriginTarget`](setKinematicOriginTarget.md) to drive it as a kinematic motion target, [`getColliderPlacement`](getColliderPlacement.md) for authored collider coordinates, and [`getPosition`](getPosition.md) and [`getRotation`](getRotation.md) for the solver frame.

[`getBodyMassFrame`](getBodyMassFrame.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`getPosition`](getPosition.md) · [`getRotation`](getRotation.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L72`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mass-frame.ts#L72)

<!-- END GENERATED -->
