[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / box3DContactHooks

# box3DContactHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-patch.ts:1474`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/box-patch.ts#L1474)

**Usage**

```ts
box3DContactHooks(world, options?)
```

Build Box3D-style contact hooks for a 3-D sequential solver. The hooks group triangle contacts into mesh patches and can schedule joints in a persistent graph.

## Import

```ts
import { box3DContactHooks } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world whose `solver.options.frictionModel` is not `'cone'`; otherwise throws `RangeError: expected a 3D sequential contact solver`.
- Configures `contactResponse` with `hertz` (default `30` Hz), `dampingRatio` (default `10`), `maxSpeed` (default `3` m/s), `frictionAfterMotion: true`, `restitutionIterations: 1`, `propagate: false`, and `substeps` (default `1`, positive safe integer) internal solves per discrete contact update. Out-of-range contact response fields throw `RangeError: invalid contact response`; invalid substep counts throw `RangeError: invalid Box3D substep count`.
- `meshes` groups live triangle colliders into meshes; each group must be a nonempty array of distinct live `triangle` colliders on a single body. A non-array `meshes` throws `TypeError: expected mesh groups`, an empty or non-array group throws `RangeError: expected a nonempty mesh`, and any duplicate, missing, non-triangle, or cross-body handle throws `RangeError: expected distinct live mesh triangles on one body`. Rebuild the hooks after adding or removing mesh members; vertex edits via `setTriangleMeshVertices` preserve membership.
- `orderedJoints` (default `false`, boolean) schedules whole joints and contacts in a persistent Box3D graph across `substeps` passes so `box3DJointEvents` can report solved joint loads. `maxLinearSpeed` (optional finite number `> 0`, in m/s) caps body linear speed after each substep (`RangeError: invalid maximum linear speed` otherwise).
- `movingSupports` (default `false`), `recycleSolids` (default `false`), `oneSided` (default `false`), and `identifyEdges` (default `true`) control moving-mesh patch transport, bounded two-body hull/sphere/capsule patch recycling, back-face triangle culling in the solve, and shared-sphere / near-flat edge resolution. Any non-boolean value for these switches or `orderedJoints` throws a `TypeError`.
- `persistMovingPatches` (default `false`) co-rotates cached patch normals with their moving support and reuses contact clusters independently. A rejected or missing triangle forces a new clip for its cluster.
- A non-boolean `persistMovingPatches` throws `TypeError: expected a boolean persistMovingPatches setting`. If `persistMovingPatches` is `true` and `movingSupports` is false or omitted, the call throws `RangeError: persistMovingPatches requires movingSupports`.
- `splitResponse` controls material averaging. A mesh patch has one material average only in `'merged'` mode (the default). `'cluster'` averages by contact slope or normal. `'material'` averages by material, belt velocity, or `userMaterialId` zone.
- Any other `splitResponse` value throws `RangeError: invalid splitResponse mode`.
- `frictionCallback` and `restitutionCallback` accept optional `Box3DMixCallback` functions `(valueA, materialIdA, valueB, materialIdB) => number` for custom mixing on live pairs and mesh patches; a non-function value throws `TypeError`.
- With `orderedJoints: true`, shaft couplings (planetaries, clutches, torque converters), unsupported joint types and mimic joints throw `RangeError`; with `orderedJoints: true` or `substeps > 1`, per-body additional solver or PGS iterations also throw `RangeError`.
- Validation runs at hook construction before any step executes, leaving `world` unmodified if an error is thrown.

### TypeScript signatures

```ts
function box3DContactHooks(world: World, options?: Box3DContactOptions): StepHooks
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addJoint, addTriangleMesh, box3DContactHooks, box3DJointEvents, checksum, createWorld, getLinearVelocity, setAxisLocks, setSurfaceVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Register a two-triangle floor mesh and step a dynamic box onto it, verifying the 4-point patched contact footprint.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, -10, 0] });
const floor = addBody(w, { type: 'static' });
const mesh = addTriangleMesh(w, floor, [[-1, 0, -1], [-1, 0, 1], [1, 0, -1], [1, 0, 1]], [0, 1, 2, 2, 1, 3]);
const box = addBody(w, { type: 'dynamic', mass: 1, position: [0, 0.205, 0], linearVelocity: [0, -1, 0] });
addCollider(w, box, { density: 1000, shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] } });
const hooks = box3DContactHooks(w, { meshes: [mesh.handles] });
const solved = [];
step(w, 0.01, { ...hooks, postSolve: (p) => solved.push(p) });
assert.equal(solved.length, 4);
console.log(solved.length);
```
**Out[1]=**
```text
4
```

Two coplanar mesh triangles with distinct conveyor speeds mix into one patch that drives the box at the corner-weighted mean speed of 0.3 m/s.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'dynamic', mass: 1, position: [-0.15, 0.205, 0], linearVelocity: [0, -2, 0] });
const ground = addBody(w, { type: 'static' });
const mesh = addTriangleMesh(w, ground, [[-1, 0, -1], [-1, 0, 1], [1, 0, -1], [1, 0, 1]], [0, 1, 2, 2, 1, 3], { friction: 1 });
addCollider(w, body, { density: 1, friction: 1, shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] } });
setAxisLocks(w, body, { rotation: true });
setSurfaceVelocity(w, mesh.handles[0], [0.2, 0, 0]);
setSurfaceVelocity(w, mesh.handles[1], [0.6, 0, 0]);
const hooks = box3DContactHooks(w, { meshes: [mesh.handles] });
step(w, 0.01, hooks);
const vx = getLinearVelocity(w, body)[0];
assert.ok(Math.abs(vx - 0.3) < 1e-6);
console.log(vx.toFixed(4));
```
**Out[2]=**
```text
0.3000
```

### Scope

With `orderedJoints: true`, whole joints are scheduled in the Box3D graph and reported by `box3DJointEvents`, whereas `orderedJoints: false` yields 0 joint events.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false, warmStart: true, contactRecycleDistance: 0.05, contactMargin: 0.05 } });
const bodies = [0, 1, 2, 3].map((i) =>
  addBody(w, { type: i ? 'dynamic' : 'static', mass: 1, position: [i, 0, 0], linearVelocity: [i === 2 ? -4 : i === 3 ? -5 : 0, 0, 0] })
);
for (const b of bodies) addCollider(w, b, { shape: { type: 'sphere', radius: 0.5 }, density: 1, friction: 0 });
const joint = addJoint(w, { type: 'fixed', bodyA: bodies[0], bodyB: bodies[1], anchorA: [1, 0, 0] });
addJoint(w, { type: 'distance', bodyA: bodies[2], bodyB: bodies[3], anchorA: [2, 0, 0], anchorB: [3, 0, 0], restLength: 1 });
step(w, 0.01, box3DContactHooks(w, { orderedJoints: false }));
const plainCount = box3DJointEvents(w).length;
step(w, 0.01, box3DContactHooks(w, { orderedJoints: true }));
const events = box3DJointEvents(w);
const labels = events.map((e) => (e.joint === joint ? 'fixed' : 'distance'));
assert.equal(plainCount, 0);
assert.equal(events.length, 2);
assert.deepEqual(labels, ['fixed', 'distance']);
console.log(plainCount, labels.join(','));
```
**Out[3]=**
```text
0 fixed,distance
```

### Properties and Relations

Default contact response fields (`hertz = 30`, `dampingRatio = 10`, `maxSpeed = 3`) are returned on the hook object, and an invalid option throws without modifying `world`.

**In[4]:=**
```ts
const w = createWorld({ dims: 3 });
addBody(w, { type: 'static' });
const hooks = box3DContactHooks(w, { maxLinearSpeed: 50 });
assert.equal(hooks.contactResponse.hertz, 30);
assert.equal(hooks.contactResponse.dampingRatio, 10);
assert.equal(hooks.contactResponse.maxSpeed, 3);
assert.equal(hooks.maxLinearSpeed, 50);
const before = checksum(w);
let outcome = '';
try {
  box3DContactHooks(w, { maxSpeed: NaN });
} catch (e) {
  outcome = e.name + ': ' + e.message;
}
const unchanged = checksum(w) === before;
assert.equal(outcome, 'RangeError: invalid contact response');
assert.equal(unchanged, true);
console.log(hooks.contactResponse.hertz, hooks.maxLinearSpeed, outcome, unchanged);
```
**Out[4]=**
```text
30 50 RangeError: invalid contact response true
```

### Possible Issues

2-D worlds, empty/duplicate/non-triangle meshes, and non-boolean or non-function options are rejected at construction.

**In[5]:=**
```ts
const w2 = createWorld({ dims: 2 });
const w3 = createWorld({ dims: 3 });
const floor = addBody(w3, { type: 'static' });
const mesh = addTriangleMesh(w3, floor, [[-1, 0, -1], [-1, 0, 1], [1, 0, -1], [1, 0, 1]], [0, 1, 2, 2, 1, 3]);
const [first] = mesh.handles;
const probe = addBody(w3, { type: 'dynamic' });
const sphere = addCollider(w3, probe, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
const errOf = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const errs = [
  errOf(() => box3DContactHooks(w2)),
  errOf(() => box3DContactHooks(w3, { meshes: [[]] })),
  errOf(() => box3DContactHooks(w3, { meshes: [[first], [first]] })),
  errOf(() => box3DContactHooks(w3, { meshes: [[first, sphere]] })),
  errOf(() => box3DContactHooks(w3, { identifyEdges: 0 })),
  errOf(() => box3DContactHooks(w3, { frictionCallback: 1 })),
];
assert.deepEqual(errs, [
  'RangeError: expected a 3D sequential contact solver',
  'RangeError: expected a nonempty mesh',
  'RangeError: expected distinct live mesh triangles on one body',
  'RangeError: expected distinct live mesh triangles on one body',
  'TypeError: expected a boolean edge setting',
  'TypeError: expected a function frictionCallback',
]);
console.log(errs.length);
```
**Out[5]=**
```text
6
```

## See Also

See [`addTriangleMesh`](../collision/addTriangleMesh.md) and [`setTriangleMeshVertices`](../collision/setTriangleMeshVertices.md) for mesh setup and edits, [`setSurfaceVelocity`](../world/setSurfaceVelocity.md) for conveyor surfaces, [`Box3DContactOptions`](Box3DContactOptions.md) for the option fields, [`box3DJointEvents`](../dynamics/box3DJointEvents.md) for `orderedJoints` diagnostics, [`box2DContactHooks`](../dynamics/box2DContactHooks.md) for the 2-D analogue, [`setContactRecycleDistance`](../collision/setContactRecycleDistance.md) for recycling thresholds, and [`step`](../world/step.md) to execute the hooks.

[`addTriangleMesh`](../collision/addTriangleMesh.md) · [`setTriangleMeshVertices`](../collision/setTriangleMeshVertices.md) · [`setSurfaceVelocity`](../world/setSurfaceVelocity.md) · [`box3DJointEvents`](../dynamics/box3DJointEvents.md) · [`box2DContactHooks`](../dynamics/box2DContactHooks.md) · [`setContactRecycleDistance`](../collision/setContactRecycleDistance.md) · [`step`](../world/step.md) · [`Box3DContactOptions`](Box3DContactOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-patch.ts#L1474`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/box-patch.ts#L1474)

<!-- END GENERATED -->
