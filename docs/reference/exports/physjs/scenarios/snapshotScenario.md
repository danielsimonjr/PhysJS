[PhysJS Reference](../../index.md) / [Scenarios](index.md) / snapshotScenario

# snapshotScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario-snapshot.ts:451`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/scenario-snapshot.ts#L451)

**Usage**

```ts
snapshotScenario(scene)
```

`snapshotScenario(scene)` serializes the initial `Scenario` document, binary `World` snapshot, and all live named scenario subsystem states (controllers, hydraulics, hydraulic rail, shell tires, fluid coupling, soils, chains, voxel grids, soft bodies, separations, soft clusters, cluster joints, and reduced mechanisms) into a single version-1 binary `ArrayBuffer` envelope.

## Import

```ts
import { snapshotScenario } from '@danielsimonjr/physjs';
```

## Details

- Returns an `ArrayBuffer` encoded with `magic: 'PHYSJS-SCENARIO'` and `version: 1` via `encodeEnvelope`, embedding `new Uint8Array(snapshot(scene.world))` alongside the subsystem state maps.
- Validates that all named bindings declared in `scene.scenario` (bodies, chains, voxel grids, soils, dynamic vehicle chassis, shell tires, hydraulics, rail/hose/machines, fluid boundaries, soft skins, soft clusters, cluster joints, and soft separation history) are still intact before encoding; throws a `RangeError` if any binding was removed or altered outside the scenario API.
- Optional subsystem fields (`hydraulics`, `hydraulicRail`, `reduced`, `shellTires`, `fluid`, `soils`, `chains`, `voxelGrids`, `separations`, `softBodies`, `softClusters`, `softClusterJoints`) are included only when present in `scene`.
- Does not advance or mutate `scene.world`; pair with `restoreScenario` to resume an exact independent copy of the entire scenario.

### TypeScript signatures

```ts
function snapshotScenario(scene: LoadedScenario): ArrayBuffer
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { checksum, createScenario, getPosition, removeBody, restoreScenario, snapshotScenario, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a scenario, capture a binary scenario checkpoint, and verify the returned `ArrayBuffer` restores to the same world checksum.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -10] },
  assets: [{ id: 'ball', body: { type: 'dynamic', mass: 1 } }],
  instances: [{ id: 'b1', asset: 'ball', position: [0, 5] }],
});
step(scene.world, 0.1);
const buf = snapshotScenario(scene);
assert.ok(buf instanceof ArrayBuffer);
assert.ok(buf.byteLength > 0);
const restored = restoreScenario(buf);
assert.equal(checksum(restored.world), checksum(scene.world));
assert.deepEqual(getPosition(restored.world, restored.bodies.get('b1')), getPosition(scene.world, scene.bodies.get('b1')));
console.log(buf instanceof ArrayBuffer, buf.byteLength > 0, checksum(restored.world) === checksum(scene.world));
```
**Out[1]=**
```text
true true true
```

### Scope

Capture a scenario containing a hydraulic actuator and verify the updated hydraulic state survives round-trip restoration.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'base', body: { type: 'static' } },
    { id: 'piston', body: { type: 'dynamic', mass: 5 } },
  ],
  instances: [
    { id: 'a', asset: 'base', position: [0, 0] },
    { id: 'b', asset: 'piston', position: [1, 0] },
  ],
  hydraulics: [{
    id: 'h1',
    bodyA: 'a',
    bodyB: 'b',
    anchorA: [0, 0],
    anchorB: [0, 0],
    referenceLength: 1,
    options: { supply: 2e7, tank: 1e5 },
    state: { spool: 0.25, pressures: [2e6, 1e6] },
  }],
});
const buf = snapshotScenario(scene);
const resumed = restoreScenario(buf);
const hState = resumed.hydraulics.get('h1').state;
assert.equal(hState.spool, 0.25);
assert.deepEqual(Array.from(hState.pressures), [2e6, 1e6]);
assert.equal(hState.pressures[0], 2000000);
console.log(hState.spool, Array.from(hState.pressures));
```
**Out[2]=**
```text
0.25 [2000000,1000000]
```

### Properties and Relations

`snapshotScenario` leaves `scene.world` unchanged and is deterministic: two consecutive checkpoints of the same scene produce identical byte arrays.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{ id: 'box', body: { type: 'dynamic', mass: 2 } }],
  instances: [{ id: 'k', asset: 'box', position: [1, 2] }],
});
const before = checksum(scene.world);
const a = new Uint8Array(snapshotScenario(scene));
const b = new Uint8Array(snapshotScenario(scene));
assert.equal(checksum(scene.world), before);
assert.equal(a.length, b.length);
assert.equal(a.every((v, i) => v === b[i]), true);
console.log(a.length === b.length, checksum(scene.world) === before);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Removing a named scenario body from `scene.world` breaks the scenario binding invariant and causes `snapshotScenario` to throw.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{ id: 'box', body: { type: 'dynamic', mass: 1 } }],
  instances: [{ id: 'b1', asset: 'box', position: [0, 0] }],
});
removeBody(scene.world, scene.bodies.get('b1'));
let threw = false;
try {
  snapshotScenario(scene);
} catch (err) {
  threw = err instanceof RangeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`restoreScenario`](restoreScenario.md) to resume a checkpoint, [`snapshot`](../world/snapshot.md) for raw `World` snapshots, and [`serializeScenario`](serializeScenario.md) for initial conditions.

[`restoreScenario`](restoreScenario.md) · [`snapshot`](../world/snapshot.md) · [`serializeScenario`](serializeScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario-snapshot.ts#L451`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/scenario-snapshot.ts#L451)

<!-- END GENERATED -->
