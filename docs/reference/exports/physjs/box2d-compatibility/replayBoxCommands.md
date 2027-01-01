[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / replayBoxCommands

# replayBoxCommands

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-recording.ts:1307`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-recording.ts#L1307)

**Usage**

```ts
replayBoxCommands(source, initial, options?)
```

`replayBoxCommands(source, initial, options?)` executes the framed Box2D (`B2RC 3.13`) or Box3D (`B3RC 2.2`) command stream on a private `structuredClone` of `initial`, returning the final world, native bindings, event/query records, and per-frame checkpoint histories while leaving `initial` unchanged.

## Import

```ts
import { replayBoxCommands } from '@danielsimonjr/physjs';
```

## Details

- `source` is a `Uint8Array` or `ArrayBuffer` whose header dimensions must match `initial.dims`; a mismatch throws `RangeError: wrong Box recording dimension` before any command executes. Only replay trusted recordings.
- Execution runs on `structuredClone(initial)`, so `initial` is never mutated. When paired with `decodeBoxSnapshot(source)` (passing `image.world` and `image` as `options`), all pre-existing native bindings (`bodies`, `chains`, `jointState`, `bodyFrames`, `shapeFilters`, `shapeParts`, `surfaces`, `subscriptions`, `config`, etc.) are reused; an empty `createWorld({ dims })` also works when the stream creates all bodies itself.
- `options` accepts `BoxReplayOptions` including `capacity` (default `600`), `advance` (custom stepper such as `createWasmStepper()`), `constraintOrder`, `rotationIntegration`, `weldSolver`, `cornerPolicy`, `pairDiscovery`, `continuousResponse`, `toiRefinement`, `sensorTiming`, `sensorCallbacks`, `sensorMissReplay`, `sweepOrder`, `sweepCallbacks`, `sleepOrder`, `contactSubscriptions`, `contactCallbacks`, `contactRecycling`, `customFilter`, `frictionCallback`, `restitutionCallback`, `preSolve`, `preContinuous`, and diagnostic switches (`reportJointReactions`, `reportHitEvents`, `reportContactEvents`, `reportContactImpulses`).
- Rotations in command payloads are decoded from `(x, y, z, w)` stream floats into PhysJS `[w, x, y, z]` quaternions in 3-D, and from `(cos, sin)` into `[atan2(sin, cos)]` radians about `+z` in 2-D. Ordered replay (`constraintOrder: 'box'`) or `rotationIntegration: 'box'` requires `initial.integrator === 'semi-implicit-euler'`.
- Returns `{ world, bodies, shapes, shapeParts, shapeFilters, surfaces, chains, joints, jointState, wheelWarmStarts, bodyFrames, pendingMass, inactiveGravityScales, pendingWorldInertia, history, hashes, queries, settings, jointSettings, jointEvents, subscriptions, pairEvents, hitEvents, contactEvents, bodyEvents, sleepEvents, sensorEvents, hitSpeedThreshold, explosionScales, continuous, ... }` along with per-frame history maps (`jointHistory`, `massHistory`, `bodyFrameHistory`, `filterHistory`, `surfaceHistory`, `subscriptionHistory`, `sensorHistory`, `contactHistory`, `proxyHistory`, `contactImpulseHistory`, etc.) pruned beyond `capacity` frames.
- Option and header validation throws before any command runs. Errors raised while decoding or executing a specific command are wrapped as `RangeError: Box opcode 0x<hex> at byte <offset>: <cause>` with `cause`, and a stream missing the end marker throws `RangeError: missing Box end marker`.

### TypeScript signatures

```ts
function replayBoxCommands(source: Source, initial: World, options?: BoxReplayOptions): { fastRotation: Set<bigint>; safetyFactors: Map<bigint, number>; world: World; bodies: Map<bigint, BodyHandle>; shapes: Map<bigint, ColliderHandle>; shapeParts: Map<bigint, ColliderHandle[]>; shapeSlotHistory: Map<number, BoxShapeSlots>; shapeFilters: Map<ColliderHandle, BoxShapeFilter>; shapePartHistory?: Map<number, Map<bigint, ColliderHandle[]>>; filterHistory: Map<number, Map<ColliderHandle, BoxShapeFilter>>; proxyHistory: Map<number, BoxProxyState>; surfaces: Map<ColliderHandle, BoxSurface>; surfaceHistory: Map<number, Map<ColliderHandle, BoxSurface>>; chains: Map<bigint, ChainHandle>; joints: Map<bigint, JointHandle>; constraintOrder?: "box" | "legacy"; reportJointReactions?: boolean; motionLockTiming?: "box" | "physical"; wheelReplay?: "box3d-0.1.0" | "physical"; distanceReplay?: "box2d-3.2.0" | "physical"; wheelWarmStarts: { frame: number; substep: number; jointId: bigint; joint: JointHandle; extraAngularImpulse: readonly number[]; }[]; jointState: Map<bigint, BoxJointState>; jointHistory: Map<number, Map<bigint, BoxJointState>>; bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; massHistory: Map<number, { bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; shapeSlots?: BoxShapeSlots; }>; bodyFrameHistory: Map<number, Map<BodyHandle, BoxBodyFrame>>; history: WorldRecording; hashes: bigint[]; queries: BoxQuery[]; settings: BoxWorldSettings; jointSettings: Map<bigint, BoxJointSettings>; jointEvents: { frame: number; substep?: number; jointId: bigint; joint: JointHandle; force: number; torque: number; }[]; subscriptions: Map<bigint, BoxSubscriptions>; pairEvents: { frame: number; event: PairEvent; retained?: boolean; }[]; subscriptionHistory: Map<number, Map<bigint, BoxSubscriptions>>; contactHistory: Map<number, BoxContactState>; contactCallbacks?: 'box'; contactRecycling?: 'box'; contactImpulseHistory: Map<number, readonly BoxContactImpulse[]>; reportHitEvents?: boolean; hitEvents: BoxHitEvent[]; reportContactEvents?: boolean; contactEvents: BoxContactEvent[]; hitSpeedThreshold: number; hitThresholdHistory: Map<number, number>; sensorHistory: Map<number, Map<ColliderHandle, ColliderHandle[]>>; sensorStateHistory: Map<number, BoxSensorState>; sweepStateHistory: Map<number, BoxSweepState>; bodyEvents: BoxBodyEvent[]; sleepEvents: BoxSleepEvent[]; sensorEvents: BoxSensorEvent[]; explosionScales: Map<bigint, number>; continuous: boolean; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checksum, createWasmStepper, createWorld, decodeBoxSnapshot, getBodySolverOptions, replayBoxCommands, replayBoxRecording, seekFrame } from '@danielsimonjr/physjs';
```

### Basic Examples

Replay a Box2D command stream onto an empty 2-D world; `initial` is unchanged and `history.frames` holds the starting state plus each recorded frame.

**In[1]:=**
```ts
const data = readFileSync('functions/tests/fixtures/bullet.b2rec');
const initial = createWorld({ dims: 2, gravity: [0, 0] });
const before = checksum(initial);
const run = replayBoxCommands(data, initial);
assert.equal(run.world !== initial, true);
assert.equal(checksum(initial), before);
assert.equal(run.world.dims, 2);
assert.equal(run.world.steps, 6);
assert.equal(run.history.frames.length, 5);
assert.equal(run.continuous, true);
console.log(run.world.dims, run.world.steps, run.history.frames.length, run.continuous);
```
**Out[1]=**
```text
2 6 5 true
```

### Scope

Seek a replayed frame with `seekFrame` to inspect restored per-body CCD and sleep settings, and verify that `createWasmStepper` matches the default JS stepper.

**In[2]:=**
```ts
const data = readFileSync('functions/tests/fixtures/bullet.b2rec');
const initial = createWorld({ dims: 2, gravity: [0, 0] });
const plain = replayBoxCommands(data, initial);
const fast = replayBoxCommands(data, initial, { advance: createWasmStepper() });
assert.equal(checksum(plain.world), checksum(fast.world));
seekFrame(plain.world, plain.history, 4);
const projectile = [...plain.bodies.values()][1];
const opts = getBodySolverOptions(plain.world, projectile);
assert.equal(plain.world.steps, 6);
assert.equal(opts.ccdEnabled, true);
assert.equal(opts.canSleep, true);
assert.ok(Math.abs(opts.sleepLinearSpeed - 0.1) < 1e-6);
console.log(plain.world.steps, opts.ccdEnabled, opts.sleepLinearSpeed.toFixed(2));
```
**Out[2]=**
```text
6 true 0.10
```

### Properties and Relations

Pairing `decodeBoxSnapshot` with `replayBoxCommands` matches `replayBoxRecording` bit-for-bit and populates frame-0 rows in the joint, mass, body-frame, filter and surface history maps.

**In[3]:=**
```ts
const data = readFileSync('functions/tests/fixtures/populated.b2rec');
const image = decodeBoxSnapshot(data);
const paired = replayBoxCommands(data, image.world, image);
const direct = replayBoxRecording(data);
assert.equal(checksum(paired.world), checksum(direct.world));
assert.equal(paired.history.frames.length, direct.history.frames.length);
assert.equal(paired.jointHistory.has(0), true);
assert.equal(paired.massHistory.has(0), true);
assert.equal(paired.bodyFrameHistory.has(0), true);
assert.equal(paired.filterHistory.has(0), true);
assert.equal(paired.surfaceHistory.has(0), true);
console.log(paired.history.frames.length, checksum(paired.world) === checksum(direct.world));
```
**Out[3]=**
```text
6 true
```

### Possible Issues

Mismatched world dimensions, invalid options, and commands referencing unbound native IDs throw `RangeError` or `TypeError`.

**In[4]:=**
```ts
const data = readFileSync('functions/tests/fixtures/capture.b2rec');
const boundData = readFileSync('functions/tests/fixtures/bound.b2rec');
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const errOf = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf(() => replayBoxCommands(data, w3));
const e2 = errOf(() => replayBoxCommands(data, w2, { rotationIntegration: 'midpoint' }));
const e3 = errOf(() => replayBoxCommands(data, w2, { customFilter: 0 }));
const e4 = errOf(() => replayBoxCommands(boundData, w2));
assert.equal(e1, 'RangeError: wrong Box recording dimension');
assert.equal(e2, 'RangeError: invalid Box rotation integration');
assert.equal(e3, 'TypeError: expected custom Box filter function');
assert.ok(/^RangeError: Box opcode 0x[0-9a-f]+ at byte \d+: unbound native \w+ \d+$/.test(e4));
console.log(e1, '|', e2, '|', e3);
```
**Out[4]=**
```text
RangeError: wrong Box recording dimension | RangeError: invalid Box rotation integration | TypeError: expected custom Box filter function
```

## See Also

See [`decodeBoxSnapshot`](decodeBoxSnapshot.md) to import the initial snapshot, [`replayBoxRecording`](replayBoxRecording.md) for the combined one-call pipeline, [`inspectBoxRecording`](inspectBoxRecording.md), [`seekFrame`](../diagnostics/seekFrame.md), and [`BoxReplayOptions`](BoxReplayOptions.md).

[`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxRecording`](replayBoxRecording.md) · [`inspectBoxRecording`](inspectBoxRecording.md) · [`seekFrame`](../diagnostics/seekFrame.md) · [`BoxReplayOptions`](BoxReplayOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-recording.ts#L1307`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-recording.ts#L1307)

<!-- END GENERATED -->
