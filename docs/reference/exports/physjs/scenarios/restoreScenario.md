[PhysJS Reference](../../index.md) / [Scenarios](index.md) / restoreScenario

# restoreScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario-snapshot.ts:495`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/scenario-snapshot.ts#L495)

**Usage**

```ts
restoreScenario(data)
```

`restoreScenario(data)` decodes a binary `PHYSJS-SCENARIO` checkpoint produced by `snapshotScenario` (as an `ArrayBuffer` or `Uint8Array`) into a fresh `LoadedScenario` with an independent `World` and restored controller, hydraulic, tire, fluid, soil, and soft-body states.

## Import

```ts
import { restoreScenario } from '@danielsimonjr/physjs';
```

## Details

- Decodes `data` with `decodeEnvelope` and verifies `magic === 'PHYSJS-SCENARIO'`, `version === 1`, `world instanceof Uint8Array`, and `controllers instanceof Map`; throws a `RangeError` (`'invalid scenario checkpoint'`) otherwise.
- Reconstructs the initial topology via `createScenario(saved.scenario)`, restores `scene.world` from `saved.world` via `restore`, and then validates and restores every saved subsystem in dependency order (reduced mechanisms, bindings/chains, hydraulics and rail, shell tires, fluid, voxel grids, soft-body separations, soft bodies, soft clusters, cluster joints, soils, and controllers).
- Each call returns an independent `LoadedScenario` with its own typed arrays and maps; stepping the restored scene does not mutate the original scene or the checkpoint buffer.
- Expects a trusted checkpoint. A truncated buffer, a wrong envelope, or mismatched subsystem counts or bindings throw a `RangeError` (a `TypeError` for some malformed inner fields). The envelope carries no integrity checksum, so altered bytes that still decode to valid values restore without an error.

### TypeScript signatures

```ts
function restoreScenario(data: ArrayBuffer | Uint8Array): LoadedScenario
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { checksum, createScenario, getPosition, restoreScenario, snapshot, snapshotScenario, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Resume a saved `ArrayBuffer` checkpoint and continue stepping with identical trajectory to the live scene.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -10] },
  assets: [{ id: 'puck', body: { type: 'dynamic', mass: 2 } }],
  instances: [{ id: 'p', asset: 'puck', position: [1, 8], linearVelocity: [2, 0] }],
});
step(scene.world, 0.1);
const checkpoint = snapshotScenario(scene);
const resumed = restoreScenario(checkpoint);
step(scene.world, 0.1);
step(resumed.world, 0.1);
assert.equal(checksum(resumed.world), checksum(scene.world));
assert.deepEqual(getPosition(resumed.world, resumed.bodies.get('p')), getPosition(scene.world, scene.bodies.get('p')));
assert.deepEqual(getPosition(resumed.world, resumed.bodies.get('p')).map((v) => Number(v.toFixed(4))), [1.4, 7.7]);
console.log(checksum(resumed.world) === checksum(scene.world), getPosition(resumed.world, resumed.bodies.get('p')).map((v) => Number(v.toFixed(4))));
```
**Out[1]=**
```text
true [1.4,7.7]
```

### Scope

`restoreScenario` accepts a `Uint8Array` view as well as an `ArrayBuffer`, and can restore the same checkpoint multiple times independently.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -10] },
  assets: [{ id: 'ball', body: { type: 'dynamic', mass: 1 } }],
  instances: [{ id: 'b', asset: 'ball', position: [0, 4] }],
});
const bytes = new Uint8Array(snapshotScenario(scene));
const branchA = restoreScenario(bytes);
const branchB = restoreScenario(bytes);
step(branchA.world, 0.2);
const posA = getPosition(branchA.world, branchA.bodies.get('b'));
const posB = getPosition(branchB.world, branchB.bodies.get('b'));
assert.ok(posA[1] < posB[1]);
assert.equal(posB[1], 4);
assert.equal(Number(posA[1].toFixed(4)), 3.6);
console.log(Number(posA[1].toFixed(4)), posB[1]);
```
**Out[2]=**
```text
3.6 4
```

### Properties and Relations

Re-snapshotting a freshly restored scenario yields a byte-identical `ArrayBuffer`.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 3, gravity: [0, -9.81, 0] },
  assets: [{ id: 'crate', body: { type: 'dynamic', mass: 3 } }],
  instances: [{ id: 'c1', asset: 'crate', position: [0, 5, 0] }],
});
step(scene.world, 0.05);
const snap1 = new Uint8Array(snapshotScenario(scene));
const resumed = restoreScenario(snap1);
const snap2 = new Uint8Array(snapshotScenario(resumed));
assert.equal(snap1.length, snap2.length);
assert.equal(snap1.every((v, i) => v === snap2[i]), true);
console.log(snap1.length === snap2.length, snap1.every((v, i) => v === snap2[i]));
```
**Out[3]=**
```text
true true
```

### Possible Issues

Passing a raw `snapshot(world)` buffer (instead of `snapshotScenario(scene)`) throws a `RangeError` because the envelope magic is not `'PHYSJS-SCENARIO'`.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{ id: 'b', body: { type: 'static' } }],
  instances: [{ id: 'g', asset: 'b' }],
});
let rejected = false;
try {
  restoreScenario(snapshot(scene.world));
} catch (err) {
  rejected = err instanceof RangeError;
}
assert.equal(rejected, true);
console.log(rejected);
```
**Out[4]=**
```text
true
```

## See Also

See [`snapshotScenario`](snapshotScenario.md) to create a checkpoint, [`restore`](../world/restore.md) for raw `World` snapshots, and [`createScenario`](createScenario.md).

[`snapshotScenario`](snapshotScenario.md) · [`restore`](../world/restore.md) · [`createScenario`](createScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario-snapshot.ts#L495`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/scenario-snapshot.ts#L495)

<!-- END GENERATED -->
