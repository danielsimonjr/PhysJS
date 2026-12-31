[PhysJS Reference](../../index.md) / [World](index.md) / setKinematicOriginTarget

# setKinematicOriginTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L64)

**Usage**

```ts
setKinematicOriginTarget(world, body, edit)
```

`setKinematicOriginTarget(world, body, edit)` queues a change to the pending pose of a `kinematic-position` body's authored origin — absolute position in metres, absolute rotation in radians — applied with contact momentum transfer over the next step.

## Import

```ts
import { setKinematicOriginTarget } from '@danielsimonjr/physjs';
```

## Details

- The edit is stored as a pending command and consumed by the next step: during the step the body moves with capped spin and unlimited linear velocity, and at the endpoint the solver pose snaps to the target and the solver velocities are zeroed. Contacts feel the commanded motion, which is how a moving platform transfers momentum.
- `edit.position` is the absolute authored origin in metres and `edit.rotation` the absolute authored orientation: in a 2-D world a scalar z-axis angle in radians, in a 3-D world a unit quaternion `[w, x, y, z]` (normalized on entry). The mass centre rides rigidly with the origin: the solver stores the composed mass-frame pose, so a collider offset from the origin turns with the commanded rotation.
- A partial edit only changes the fields it names: an omitted `position` or `rotation` retains the pending pose read by `getNextBodyOriginPose`, and an omitted `angularStepLimit` retains the limit already stored in the pending target, or the default `Math.PI / 4` when none is pending. After the step the pending target is cleared, so defaults reset.
- `angularStepLimit` is a maximum rotation per step in radians in `(0, Math.PI]`. It caps the step's angular speed at `angularStepLimit / dt`; the linear part has no cap. A command whose step velocity is not finite throws `RangeError: kinematic target velocity overflow` when the step starts.
- Errors: a non-object `edit` throws `TypeError: kinematic target must be an object; ...`; an unknown field throws `TypeError` naming the field and the known keys `position, rotation, angularStepLimit`; an edit with neither `position` nor `rotation` throws `TypeError: expected a target position or rotation`; an out-of-range limit throws `RangeError: expected angularStepLimit in (0, pi]`.
- The body must be a `kinematic-position` body: any other type throws `RangeError: expected kinematic-position body`, and a stale or foreign handle throws from the handle check. Every rejection happens before the pending target is written, so a failed edit leaves the world unchanged.
- The pending command and the resulting motion are readable: `getNextBodyOriginPose` returns the pending origin pose before the step, `getBodyOriginPose` the pose reached after it, and `getKinematicMotion` the command's linear and angular velocities (a plain `setKinematicTarget` command leaves no motion record).
- Scenario loading routes `kinematicTarget` rows and per-instance overrides through origin commands, `setBodyEnabled` pauses a body together with its pending command, and `setColliderPoses` recentring preserves it. In 3-D the authored quaternion direction is kept: a pure sign flip has no axis and commands no turn.

### TypeScript signatures

```ts
function setKinematicOriginTarget(world: World, body: BodyHandle, edit: KinematicOriginTarget): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, getBodyOriginPose, getKinematicMotion, getNextBodyOriginPose, getPosition, setKinematicOriginTarget, setKinematicTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Move a 2-D platform's origin to [2, 0] and turn it 0.5 rad in one step of 0.5 s: the pose snaps to the target and the read reports the command velocities (1 rad/s under the pi / 2 per-step limit).

**In[1]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicOriginTarget(world, body, { position: [2, 0], rotation: [0.5], angularStepLimit: Math.PI / 2 });
step(world, 0.5);
const pose = getBodyOriginPose(world, body);
const motion = getKinematicMotion(world, body);
console.log(JSON.stringify({
  origin: pose.position.map(round),
  rotation: pose.rotation.map(round),
  centre: getPosition(world, body).map(round),
  linearVelocity: motion.linearVelocity.map(round),
  angularVelocity: motion.angularVelocity.map(round)
}));
```
**Out[1]=**
```text
{"origin":[2,0],"rotation":[0.5],"centre":[2,0],"linearVelocity":[4,0],"angularVelocity":[1]}
```

In a 3-D world the rotation edit takes a full quaternion and the reported spin is an axial vector in rad/s.

**In[2]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
setKinematicOriginTarget(world, body, { position: [0, 2, 0], rotation: [Math.cos(0.15), 0, Math.sin(0.15), 0] });
step(world, 0.5);
const pose = getBodyOriginPose(world, body);
const motion = getKinematicMotion(world, body);
console.log(JSON.stringify({
  origin: pose.position.map(round),
  rotation: pose.rotation.map(round),
  linearVelocity: motion.linearVelocity.map(round),
  angularVelocity: motion.angularVelocity.map(round)
}));
```
**Out[2]=**
```text
{"origin":[0,2,0],"rotation":[0.988771078,0,0.149438132,0],"linearVelocity":[0,4,0],"angularVelocity":[0,0.6,0]}
```

### Scope

A partial edit changes only the named components: a rotation-only edit retains the pending position and reaches both by the end of the step.

**In[3]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
setKinematicOriginTarget(world, body, { position: [2, -3] });
const move = getNextBodyOriginPose(world, body);
setKinematicOriginTarget(world, body, { rotation: [-1] });
const turn = getNextBodyOriginPose(world, body);
step(world, 0.5);
const reached = getBodyOriginPose(world, body);
console.log(JSON.stringify({
  afterMove: { position: move.position.map(round), rotation: move.rotation.map(round) },
  afterTurn: { position: turn.position.map(round), rotation: turn.rotation.map(round) },
  reached: { position: reached.position.map(round), rotation: reached.rotation.map(round) }
}));
```
**Out[3]=**
```text
{"afterMove":{"position":[2,-3],"rotation":[0]},"afterTurn":{"position":[2,-3],"rotation":[-1]},"reached":{"position":[2,-3],"rotation":[-1]}}
```

The command applies to kinematic-position bodies only; a dynamic body throws at once.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
try {
  setKinematicOriginTarget(world, body, { position: [2, 0] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
RangeError: expected kinematic-position body
```

### Properties and Relations

Authored coordinates land the origin; solver coordinates land the centre. With a collider offset 1 m along x, targeting the centre [3, 0] directly and the origin [2, 0] directly produce the same end pose.

**In[5]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const solver = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, solver, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
const authored = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, authored, { density: 1, shape: { type: 'circle', radius: 0.5 }, offset: [1, 0] });
setKinematicTarget(world, solver, [3, 0]);
setKinematicOriginTarget(world, authored, { position: [2, 0] });
step(world, 0.5);
const s = getBodyOriginPose(world, solver);
const a = getBodyOriginPose(world, authored);
console.log(JSON.stringify({
  solverCoords: { origin: s.position.map(round), centre: getPosition(world, solver).map(round) },
  authoredCoords: { origin: a.position.map(round), centre: getPosition(world, authored).map(round) }
}));
```
**Out[5]=**
```text
{"solverCoords":{"origin":[2,0],"centre":[3,0]},"authoredCoords":{"origin":[2,0],"centre":[3,0]}}
```

An omitted angularStepLimit reuses the limit stored in the pending target, while a fresh command falls back to the pi / 4 default: both bodies turn 1 rad in 0.5 s but clamp at different spin rates.

**In[6]:=**
```ts
const round = (v) => Math.round(v * 1e9) / 1e9;
const world = createWorld({ dims: 2, gravity: [0, 0] });
const kept = addBody(world, { type: 'kinematic-position' });
addCollider(world, kept, { density: 1, shape: { type: 'circle', radius: 0.5 } });
const fresh = addBody(world, { type: 'kinematic-position' });
addCollider(world, fresh, { density: 1, shape: { type: 'circle', radius: 0.5 } });
setKinematicOriginTarget(world, kept, { rotation: [1], angularStepLimit: 0.4 });
setKinematicOriginTarget(world, kept, { position: [2, 0] });
setKinematicOriginTarget(world, fresh, { rotation: [1], angularStepLimit: 0.4 });
setKinematicOriginTarget(world, fresh, { position: [2, 0], angularStepLimit: Math.PI / 4 });
step(world, 0.5);
const k = getKinematicMotion(world, kept);
const f = getKinematicMotion(world, fresh);
console.log(JSON.stringify({
  kept: { linearVelocity: k.linearVelocity.map(round), angularVelocity: k.angularVelocity.map(round) },
  fresh: { linearVelocity: f.linearVelocity.map(round), angularVelocity: f.angularVelocity.map(round) }
}));
```
**Out[6]=**
```text
{"kept":{"linearVelocity":[4,0],"angularVelocity":[0.8]},"fresh":{"linearVelocity":[4,0],"angularVelocity":[1.570796327]}}
```

### Possible Issues

An edit naming neither component throws even with a limit, and a limit outside (0, pi] throws; both rejections leave the world byte-identical.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
const hash = checksum(world);
const messages = [];
for (const edit of [{ angularStepLimit: 0.4 }, { rotation: [0.1], angularStepLimit: 0 }]) {
  try {
    setKinematicOriginTarget(world, body, edit);
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
}
messages.push(String(checksum(world) === hash));
console.log(JSON.stringify(messages));
```
**Out[7]=**
```text
["TypeError: expected a target position or rotation","RangeError: expected angularStepLimit in (0, pi]","true"]
```

An unknown field is rejected with the known keys listed.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position' });
addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 0.5 } });
try {
  setKinematicOriginTarget(world, body, { position: [2, 0], duration: 0.5 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
TypeError: kinematic target has no field "duration"; known fields: position, rotation, angularStepLimit
```

## See Also

See [`setKinematicTarget`](setKinematicTarget.md) for the solver-coordinate alternative, [`getNextBodyOriginPose`](getNextBodyOriginPose.md) for the pending pose, [`getBodyOriginPose`](getBodyOriginPose.md) for the pose reached, [`getKinematicMotion`](getKinematicMotion.md) for the commanded velocities, and [`setColliderPoses`](setColliderPoses.md) with [`loadScenario`](loadScenario.md) for edits and scenario rows that preserve or queue these targets.

[`setKinematicTarget`](setKinematicTarget.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`getKinematicMotion`](getKinematicMotion.md) · [`setColliderPoses`](setColliderPoses.md) · [`loadScenario`](../scenarios/loadScenario.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L64)

<!-- END GENERATED -->
