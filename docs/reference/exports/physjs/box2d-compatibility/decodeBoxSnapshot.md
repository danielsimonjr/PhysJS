[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / decodeBoxSnapshot

# decodeBoxSnapshot

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-snapshot.ts:1592`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-snapshot.ts#L1592)

**Usage**

```ts
decodeBoxSnapshot(source, options?)
```

`decodeBoxSnapshot(source, options?)` imports the initial 64-bit native image and geometry registry of a trusted B2RC 3.13 or B3RC 2.2 recording into a fresh PhysJS world and returns all decoded native bindings for `replayBoxCommands`.

## Import

```ts
import { decodeBoxSnapshot } from '@danielsimonjr/physjs';
```

## Details

- `source` is a `Uint8Array` (including a Node `Buffer` or `subarray` view) or an `ArrayBuffer`. Header checks match `inspectBoxRecording`; in addition, the snapshot must carry the 64-bit pointer marker (`data[17] === 8` in 2-D, `data[8] === 8` in 3-D) with `snapshotBytes >= 16` (`RangeError: expected a 64-bit Box snapshot`), and the command stream must start with a StateHash record (opcode `0xf1`, 12-byte payload; `RangeError: missing initial Box state hash`) carrying a nonzero one-based native world slot (`RangeError: invalid native world ID`).
- All replay options (`cornerPolicy`, `weldSolver`, `constraintOrder`, `contactSubscriptions`, `contactCallbacks`, `contactRecycling`, `sensorTiming`, `sensorCallbacks`, `sensorMissReplay`, `sweepOrder`, `sweepCallbacks`, `toiRefinement`, `sleepOrder`, `motionLockTiming`, `wheelReplay`, `distanceReplay`, `reportJointReactions`, `reportHitEvents`, `reportContactEvents`) are validated before restoring the image. `pairDiscovery` is not validated here; `replayBoxCommands` rejects an invalid value. `integrator` is checked up front only for ordered replay, which requires semi-implicit Euler. Errors thrown during image restoration are wrapped as `RangeError: Box snapshot: <message>` with `cause`.
- The returned `world` has `world.dims` matching the recording (`2` or `3`), starts at `world.time === 0` and `world.steps === 0` (the native step counter is recorded in `config.stepIndex` as a `bigint`), and carries the recorded gravity (m/s²) and solver settings.
- The returned object carries the native bindings and settings (`bodies`, `shapes`, `shapeParts`, `chains`, `joints`, `jointState`, `bodyFrames`, `pendingMass`, `inactiveGravityScales`, `pendingWorldInertia`, `shapeFilters`, `surfaces`, `subscriptions`, `explosionScales`, `fastRotation`, `safetyFactors`, `continuous`, `hitSpeedThreshold`, `config`) plus mode-dependent checkpoints (`contactState`, `sweepState`, `sensorState`, `shapeSlots`, `proxyState`) and echoes of enabled options.
- The returned object can be passed directly as `options` to `replayBoxCommands(source, initial.world, initial)`; `decodeBoxSnapshot` never advances `initial.world`, and `replayBoxCommands` clones it so `initial.world` remains untouched. Only decode trusted recordings.

### TypeScript signatures

```ts
function decodeBoxSnapshot(source: Source, options?: Pick<BoxReplayOptions, 'cornerPolicy' | 'contactSubscriptions' | 'contactCallbacks' | 'contactRecycling' | 'weldSolver' | 'constraintOrder' | 'motionLockTiming' | 'wheelReplay' | 'distanceReplay' | 'reportJointReactions' | 'reportHitEvents' | 'reportContactEvents' | 'pairDiscovery' | 'sensorTiming' | 'sensorCallbacks' | 'sensorMissReplay' | 'sweepOrder' | 'sweepCallbacks' | 'toiRefinement' | 'sleepOrder'> & { readonly integrator?: World['integrator']; }): { joints: Map<bigint, JointHandle>; jointState: Map<bigint, BoxJointState>; world: World; bodies: Map<bigint, BodyHandle>; chains: Map<bigint, ChainHandle>; cornerPolicy?: ChainCornerPolicy; weldSolver?: "box" | "iterative"; constraintOrder?: "box" | "legacy"; bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; shapeFilters: Map<ColliderHandle, BoxShapeFilter>; shapeParts: Map<bigint, ColliderHandle[]>; shapeSlots?: BoxShapeSlots; surfaces: Map<ColliderHandle, BoxSurface>; proxyState?: BoxProxyState; sleepOrder?: 'box'; sensorState?: BoxSensorState; sensorTiming?: 'box'; sweepState?: BoxSweepState; sweepOrder?: 'box'; contactState?: BoxContactState; contactSubscriptions?: 'creation'; shapes: Map<bigint, ColliderHandle>; explosionScales: Map<bigint, number>; subscriptions: Map<bigint, BoxSubscriptions>; fastRotation: Set<bigint>; safetyFactors: Map<bigint, number>; continuous: boolean; hitSpeedThreshold: number; config: { gravity: number[]; hitSpeedThreshold: number; restitutionThreshold: number; restitutionIterations: number | undefined; maxLinearSpeed: number; contactSpeed: number; contactHertz: number; contactDampingRatio: number; contactRecycleDistance: number; stepIndex: bigint; inverseSubstep: number; sleeping: boolean; warmStart: boolean; continuous: boolean; speculative: boolean | undefined; restitutionPropagation: boolean | undefined; }; pairDiscovery?: "groups" | "proxy"; toiRefinement?: "box" | "conservative"; contactCallbacks?: 'box'; contactRecycling?: 'box'; sensorCallbacks?: "box" | "pairs"; sensorMissReplay?: "box3d-0.1.0" | "physical"; sweepCallbacks?: "box" | "handles"; reportContactEvents?: boolean; reportHitEvents?: boolean; reportJointReactions?: boolean; motionLockTiming?: "box" | "physical"; wheelReplay?: "box3d-0.1.0" | "physical"; distanceReplay?: "box2d-3.2.0" | "physical"; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checksum, decodeBoxSnapshot, getBodyType, getCollider, getLinearVelocity, inspectBoxRecording, isSleeping, replayBoxCommands, replayBoxRecording } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a populated B2RC recording into a fresh 2-D world at `time = 0`, `steps = 0` and inspect its restored bodies, collider material, and `config`.

**In[1]:=**
```ts
const data = readFileSync('functions/tests/fixtures/populated.b2rec');
const initial = decodeBoxSnapshot(data);
const sensor = initial.bodies.get(25769869313n);
const asleep = initial.bodies.get(21474902017n);
const ball = getCollider(initial.world, initial.shapes.get(12884967426n));
assert.equal(initial.world.dims, 2);
assert.equal(initial.world.steps, 0);
assert.equal(initial.world.time, 0);
assert.equal(initial.bodies.size, 6);
assert.equal(initial.shapes.size, 7);
assert.equal(initial.config.stepIndex, 1n);
assert.deepEqual(initial.config.gravity, [0, -3]);
assert.equal(getBodyType(initial.world, sensor), 'kinematic-velocity');
assert.ok(Math.abs(getLinearVelocity(initial.world, sensor)[1] - 0.5) < 1e-12);
assert.equal(isSleeping(initial.world, asleep), true);
assert.equal(ball.density, 2);
assert.equal(ball.friction, 0.375);
assert.equal(ball.restitution, 0.5);
console.log(initial.bodies.size, initial.shapes.size, initial.config.stepIndex.toString(), ball.friction);
```
**Out[1]=**
```text
6 7 1 0.375
```

### Scope

Decode from a `subarray` window and request ordered creation-time admission checkpoints (`contactState.filterFrame === 0`).

**In[2]:=**
```ts
const data = readFileSync('functions/tests/fixtures/admission-0.b2rec');
const padded = new Uint8Array(data.length + 20);
padded.set(data, 11);
const ordered = decodeBoxSnapshot(padded.subarray(11, -9), {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
});
assert.equal(ordered.constraintOrder, 'box');
assert.equal(ordered.contactSubscriptions, 'creation');
assert.equal(ordered.contactCallbacks, 'box');
assert.equal(ordered.reportContactEvents, true);
assert.equal(ordered.contactState.filterFrame, 0);
console.log(ordered.constraintOrder, ordered.contactCallbacks, ordered.contactState.filterFrame);
```
**Out[2]=**
```text
box box 0
```

### Properties and Relations

Passing the decoded object to `replayBoxCommands` leaves `initial.world` untouched and matches `replayBoxRecording` bit-for-bit.

**In[3]:=**
```ts
const data = readFileSync('functions/tests/fixtures/populated.b2rec');
const initial = decodeBoxSnapshot(data);
const startHash = checksum(initial.world);
const staged = replayBoxCommands(data, initial.world, initial);
const direct = replayBoxRecording(data);
assert.equal(checksum(initial.world), startHash);
assert.equal(initial.world.steps, 0);
assert.equal(staged.history.frames.length, 6);
assert.equal(checksum(staged.world), checksum(direct.world));
console.log(initial.world.steps, staged.history.frames.length, checksum(staged.world) === checksum(direct.world));
```
**Out[3]=**
```text
0 6 true
```

### Possible Issues

Invalid options, non-64-bit snapshots, and missing initial state hashes throw `RangeError` before any body imports.

**In[4]:=**
```ts
const data = readFileSync('functions/tests/fixtures/capture.b2rec');
const errOf = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const bit32 = new Uint8Array(data); bit32[17] = 4;
const noHash = data.subarray(0, 32 + inspectBoxRecording(data).snapshotBytes);
const errs = [
  errOf(() => decodeBoxSnapshot(data, { constraintOrder: 'box', integrator: 'angular-momentum' })),
  errOf(() => decodeBoxSnapshot(data, { contactCallbacks: 'box' })),
  errOf(() => decodeBoxSnapshot(bit32)),
  errOf(() => decodeBoxSnapshot(noHash)),
];
assert.deepEqual(errs, [
  'RangeError: Box rotation integration requires semi-implicit Euler',
  'RangeError: Box contact callbacks require ordered constraints and creation-time subscriptions',
  'RangeError: expected a 64-bit Box snapshot',
  'RangeError: missing initial Box state hash',
]);
console.log(errs.length);
```
**Out[4]=**
```text
4
```

## See Also

See [`inspectBoxRecording`](inspectBoxRecording.md) for framing inspection without decoding, [`replayBoxCommands`](replayBoxCommands.md) to execute the command stream over the decoded world, [`replayBoxRecording`](replayBoxRecording.md) for the combined one-call pipeline, [`BoxReplayOptions`](BoxReplayOptions.md), and [`checksum`](../world/checksum.md).

[`inspectBoxRecording`](inspectBoxRecording.md) · [`replayBoxCommands`](replayBoxCommands.md) · [`replayBoxRecording`](replayBoxRecording.md) · [`BoxReplayOptions`](BoxReplayOptions.md) · [`checksum`](../world/checksum.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-snapshot.ts#L1592`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-snapshot.ts#L1592)

<!-- END GENERATED -->
