[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / replayBoxRecording

# replayBoxRecording

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-snapshot.ts:1700`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-snapshot.ts#L1700)

**Usage**

```ts
replayBoxRecording(source, options?)
```

`replayBoxRecording(source, options?)` decodes the initial 64-bit snapshot of a trusted B2RC 3.13 or B3RC 2.2 recording via `decodeBoxSnapshot` and executes its command stream via `replayBoxCommands` in one call.

## Import

```ts
import { replayBoxRecording } from '@danielsimonjr/physjs';
```

## Details

- `source` is a `Uint8Array` (including a Node `Buffer` or `subarray` view) or an `ArrayBuffer`. Header and 64-bit snapshot checks are delegated to `decodeBoxSnapshot`.
- Stage 1 calls `decodeBoxSnapshot(source, { ...options, pairDiscovery: options.pairDiscovery ?? 'groups' })`, importing the initial native image into a fresh world at `time = 0` and `steps = 0` without importing a second broadphase unless `pairDiscovery: 'proxy'` is requested. Stage 2 runs `replayBoxCommands` on a clone of that world with all decoded bindings (`config`, `shapeSlots`, `proxyState`, `sensorState`, `sweepState`, `contactState`, `shapeFilters`, `surfaces`, `bodyFrames`, `pendingMass`, `inactiveGravityScales`, `pendingWorldInertia`, `explosionScales`, `subscriptions`, `fastRotation`, `safetyFactors`, `bodies`, `chains`, `jointState`, `shapeParts`, `continuous`, `hitSpeedThreshold`).
- Accepts the replay options picked from `BoxReplayOptions` (`capacity`, `advance`, `preSolve`, `preContinuous`, `continuousResponse`, `toiRefinement`, `useContactDefaults`, `simplexCache`, `rotationIntegration`, `weldSolver`, `constraintOrder`, `motionLockTiming`, `wheelReplay`, `distanceReplay`, `reportJointReactions`, `reportHitEvents`, `reportContactEvents`, `reportContactImpulses`, `cornerPolicy`, `pairDiscovery`, `materialEdits`, `geometryEdits`, `sensorTiming`, `sensorCallbacks`, `sensorMissReplay`, `sweepOrder`, `sweepCallbacks`, `sleepOrder`, `contactSubscriptions`, `contactCallbacks`, `contactRecycling`, `customFilter`, `frictionCallback`, `restitutionCallback`) plus `integrator`.
- `capacity` (positive safe integer, default `600`) limits the number of retained frames in `history.frames` and prunes older per-frame checkpoint rows, while `hashes` and `queries` retain every StateHash (`bigint`) and evaluated `BoxQuery` in the recording.
- Returns the full `replayBoxCommands` result object: final `world` (whose `world.steps` counts solver steps rather than recorded frames), binding maps, event arrays (`hitEvents`, `contactEvents`, `pairEvents`, `bodyEvents`, `sleepEvents`, `sensorEvents`, `jointEvents`), `hashes`, `queries`, `history`, and per-frame checkpoint maps. Only replay trusted recordings.

### TypeScript signatures

```ts
function replayBoxRecording(source: Source, options?: Pick<BoxReplayOptions, 'capacity' | 'advance' | 'preSolve' | 'preContinuous' | 'continuousResponse' | 'toiRefinement' | 'useContactDefaults' | 'simplexCache' | 'rotationIntegration' | 'weldSolver' | 'constraintOrder' | 'motionLockTiming' | 'wheelReplay' | 'distanceReplay' | 'reportJointReactions' | 'reportHitEvents' | 'reportContactEvents' | 'reportContactImpulses' | 'cornerPolicy' | 'pairDiscovery' | 'materialEdits' | 'geometryEdits' | 'sensorTiming' | 'sensorCallbacks' | 'sensorMissReplay' | 'sweepOrder' | 'sweepCallbacks' | 'sleepOrder' | 'contactSubscriptions' | 'contactCallbacks' | 'contactRecycling' | 'customFilter' | 'frictionCallback' | 'restitutionCallback'> & { readonly integrator?: World['integrator']; }): { fastRotation: Set<bigint>; safetyFactors: Map<bigint, number>; world: World; bodies: Map<bigint, BodyHandle>; shapes: Map<bigint, ColliderHandle>; shapeParts: Map<bigint, ColliderHandle[]>; shapeSlotHistory: Map<number, BoxShapeSlots>; shapeFilters: Map<ColliderHandle, BoxShapeFilter>; shapePartHistory?: Map<number, Map<bigint, ColliderHandle[]>>; filterHistory: Map<number, Map<ColliderHandle, BoxShapeFilter>>; proxyHistory: Map<number, BoxProxyState>; surfaces: Map<ColliderHandle, BoxSurface>; surfaceHistory: Map<number, Map<ColliderHandle, BoxSurface>>; chains: Map<bigint, ChainHandle>; joints: Map<bigint, JointHandle>; constraintOrder?: "box" | "legacy"; reportJointReactions?: boolean; motionLockTiming?: "box" | "physical"; wheelReplay?: "box3d-0.1.0" | "physical"; distanceReplay?: "box2d-3.2.0" | "physical"; wheelWarmStarts: { frame: number; substep: number; jointId: bigint; joint: JointHandle; extraAngularImpulse: readonly number[]; }[]; jointState: Map<bigint, BoxJointState>; jointHistory: Map<number, Map<bigint, BoxJointState>>; bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; massHistory: Map<number, { bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; shapeSlots?: BoxShapeSlots; }>; bodyFrameHistory: Map<number, Map<BodyHandle, BoxBodyFrame>>; history: WorldRecording; hashes: bigint[]; queries: BoxQuery[]; settings: BoxWorldSettings; jointSettings: Map<bigint, BoxJointSettings>; jointEvents: { frame: number; substep?: number; jointId: bigint; joint: JointHandle; force: number; torque: number; }[]; subscriptions: Map<bigint, BoxSubscriptions>; pairEvents: { frame: number; event: PairEvent; retained?: boolean; }[]; subscriptionHistory: Map<number, Map<bigint, BoxSubscriptions>>; contactHistory: Map<number, BoxContactState>; contactCallbacks?: 'box'; contactRecycling?: 'box'; contactImpulseHistory: Map<number, readonly BoxContactImpulse[]>; reportHitEvents?: boolean; hitEvents: BoxHitEvent[]; reportContactEvents?: boolean; contactEvents: BoxContactEvent[]; hitSpeedThreshold: number; hitThresholdHistory: Map<number, number>; sensorHistory: Map<number, Map<ColliderHandle, ColliderHandle[]>>; sensorStateHistory: Map<number, BoxSensorState>; sweepStateHistory: Map<number, BoxSweepState>; bodyEvents: BoxBodyEvent[]; sleepEvents: BoxSleepEvent[]; sensorEvents: BoxSensorEvent[]; explosionScales: Map<bigint, number>; continuous: boolean; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checksum, decodeBoxSnapshot, replayBoxCommands, replayBoxRecording } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode and replay a Box2D recording in one call and verify its final step count and native state hash count.

**In[1]:=**
```ts
const data = readFileSync('functions/tests/fixtures/capture.b2rec');
const run = replayBoxRecording(data);
assert.equal(run.world.dims, 2);
assert.equal(run.world.steps, 10);
assert.equal(run.hashes.length, 6);
assert.equal(run.hashes.every((h) => typeof h === 'bigint'), true);
assert.equal(run.hitEvents.length, 0);
assert.equal(run.contactEvents.length, 0);
console.log(run.world.dims, run.world.steps, run.hashes.length);
```
**Out[1]=**
```text
2 10 6
```

### Scope

`capacity: 1` retains only the latest frame in `history.frames` while still collecting all 14 evaluated queries, and ordered admission options echo back on the result.

**In[2]:=**
```ts
const qData = readFileSync('functions/tests/fixtures/queries.b2rec');
const bounded = replayBoxRecording(qData, { capacity: 1 });
assert.equal(bounded.history.frames.length, 1);
assert.equal(bounded.history.frames[0].index, 9);
assert.equal(bounded.queries.length, 14);
const aData = readFileSync('functions/tests/fixtures/admission-0.b2rec');
const ordered = replayBoxRecording(aData, {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  contactRecycling: 'box',
  reportContactEvents: true,
});
assert.equal(ordered.contactCallbacks, 'box');
assert.equal(ordered.contactRecycling, 'box');
assert.equal(ordered.contactHistory.get(0).filterFrame, 0);
console.log(bounded.history.frames[0].index, bounded.queries.length, ordered.contactHistory.get(0).filterFrame);
```
**Out[2]=**
```text
9 14 0
```

### Properties and Relations

One-call `replayBoxRecording` produces a bit-identical world checksum to staged `decodeBoxSnapshot` + `replayBoxCommands`, and accepts `subarray` views.

**In[3]:=**
```ts
const data = readFileSync('functions/tests/fixtures/populated.b2rec');
const initial = decodeBoxSnapshot(data);
const staged = replayBoxCommands(data, initial.world, initial);
const padded = new Uint8Array(data.length + 20);
padded.set(data, 11);
const direct = replayBoxRecording(padded.subarray(11, -9));
assert.equal(checksum(direct.world), checksum(staged.world));
assert.equal(direct.history.frames.length, 6);
assert.equal(initial.world.steps, 0);
console.log(checksum(direct.world) === checksum(staged.world), direct.history.frames.length);
```
**Out[3]=**
```text
true 6
```

### Possible Issues

Invalid options throw `RangeError` before any command runs (`capacity` is checked after the snapshot is decoded); mid-stream callback faults throw a wrapped opcode `RangeError`.

**In[4]:=**
```ts
const data = readFileSync('functions/tests/fixtures/admission-2.b2rec');
const errOf = (opts) => { try { replayBoxRecording(data, opts); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf({ contactCallbacks: 'box' });
const e2 = errOf({ capacity: 0 });
const e3 = errOf({
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
  customFilter: () => 0,
});
assert.equal(e1, 'RangeError: Box contact callbacks require ordered constraints and creation-time subscriptions');
assert.equal(e2, 'RangeError: capacity must be a positive safe integer');
assert.ok(/^RangeError: Box opcode 0x80 at byte \d+: custom Box filter must return a boolean$/.test(e3));
console.log(e1, '|', e2);
```
**Out[4]=**
```text
RangeError: Box contact callbacks require ordered constraints and creation-time subscriptions | RangeError: capacity must be a positive safe integer
```

## See Also

See [`decodeBoxSnapshot`](decodeBoxSnapshot.md) and [`replayBoxCommands`](replayBoxCommands.md) for the two stages separately, [`inspectBoxRecording`](inspectBoxRecording.md) for framing inspection, [`BoxReplayOptions`](BoxReplayOptions.md), and [`checksum`](../world/checksum.md).

[`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxCommands`](replayBoxCommands.md) · [`inspectBoxRecording`](inspectBoxRecording.md) · [`BoxReplayOptions`](BoxReplayOptions.md) · [`checksum`](../world/checksum.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-snapshot.ts#L1700`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-snapshot.ts#L1700)

<!-- END GENERATED -->
