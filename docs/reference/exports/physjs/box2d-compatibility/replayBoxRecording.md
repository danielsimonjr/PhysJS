[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / replayBoxRecording

# replayBoxRecording

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-snapshot.ts:1700`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-snapshot.ts#L1700)

**Usage**

```ts
replayBoxRecording(source, options)
```

Decode and replay a complete, trusted recording without a caller-supplied world.

## Import

```ts
import { replayBoxRecording } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function replayBoxRecording(source: Source, options?: Pick<BoxReplayOptions, "capacity" | "advance" | "preSolve" | "preContinuous" | "continuousResponse" | "toiRefinement" | "useContactDefaults" | "simplexCache" | "rotationIntegration" | "weldSolver" | "constraintOrder" | "motionLockTiming" | "wheelReplay" | "distanceReplay" | "reportJointReactions" | "reportHitEvents" | "reportContactEvents" | "reportContactImpulses" | "cornerPolicy" | "pairDiscovery" | "materialEdits" | "geometryEdits" | "sensorTiming" | "sensorCallbacks" | "sensorMissReplay" | "sweepOrder" | "sweepCallbacks" | "sleepOrder" | "contactSubscriptions" | "contactCallbacks" | "contactRecycling" | "customFilter" | "frictionCallback" | "restitutionCallback"> & { readonly integrator?: World["integrator"]; }): { explosionScales: Map<bigint, number>; continuous: boolean; fastRotation: Set<bigint>; safetyFactors: Map<bigint, number>; contactEvents: BoxContactEvent[]; hitSpeedThreshold: number; hitThresholdHistory: Map<number, number>; sensorHistory: Map<number, Map<ColliderHandle, ColliderHandle[]>>; sensorStateHistory: Map<number, BoxSensorState>; sweepStateHistory: Map<number, BoxSweepState>; bodyEvents: BoxBodyEvent[]; sleepEvents: BoxSleepEvent[]; sensorEvents: BoxSensorEvent[]; reportContactEvents: boolean; hitEvents: BoxHitEvent[]; reportHitEvents: boolean; contactImpulseHistory: Map<number, readonly BoxContactImpulse[]>; contactRecycling: "box"; contactCallbacks: "box"; wheelWarmStarts: { frame: number; substep: number; jointId: bigint; joint: JointHandle; extraAngularImpulse: readonly number[]; }[]; jointState: Map<bigint, BoxJointState>; jointHistory: Map<number, Map<bigint, BoxJointState>>; bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; massHistory: Map<number, { shapeSlots: BoxShapeSlots; bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; }>; bodyFrameHistory: Map<number, Map<BodyHandle, BoxBodyFrame>>; history: WorldRecording; hashes: bigint[]; queries: BoxQuery[]; settings: BoxWorldSettings; jointSettings: Map<bigint, BoxJointSettings>; jointEvents: { frame: number; substep?: number; jointId: bigint; joint: JointHandle; force: number; torque: number; }[]; subscriptions: Map<bigint, BoxSubscriptions>; pairEvents: { frame: number; event: PairEvent; retained?: boolean; }[]; subscriptionHistory: Map<number, Map<bigint, BoxSubscriptions>>; contactHistory: Map<number, BoxContactState>; distanceReplay: "physical" | "box2d-3.2.0"; wheelReplay: "box3d-0.1.0" | "physical"; motionLockTiming: "box" | "physical"; reportJointReactions: boolean; constraintOrder: "box" | "legacy"; filterHistory: Map<number, Map<ColliderHandle, BoxShapeFilter>>; proxyHistory: Map<number, BoxProxyState>; surfaces: Map<ColliderHandle, BoxSurface>; surfaceHistory: Map<number, Map<ColliderHandle, BoxSurface>>; chains: Map<bigint, ChainHandle>; joints: Map<bigint, JointHandle>; shapePartHistory: Map<number, Map<bigint, ColliderHandle[]>>; world: World; bodies: Map<bigint, BodyHandle>; shapes: Map<bigint, ColliderHandle>; shapeParts: Map<bigint, ColliderHandle[]>; shapeSlotHistory: Map<number, BoxShapeSlots>; shapeFilters: Map<ColliderHandle, BoxShapeFilter>; }
```

## See Also

[`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-snapshot.ts#L1700`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-snapshot.ts#L1700)

<!-- END GENERATED -->
