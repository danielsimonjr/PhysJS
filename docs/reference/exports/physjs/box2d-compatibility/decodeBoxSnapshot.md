[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / decodeBoxSnapshot

# decodeBoxSnapshot

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-snapshot.ts:1592`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-snapshot.ts#L1592)

**Usage**

```ts
decodeBoxSnapshot(source, options)
```

Import the initial image of a trusted B2RC 3.13 or B3RC 2.2 recording. Time and step count start at zero. config.stepIndex records the native counter. Pass the result as options to replayBoxCommands to reuse all native bindings.

## Import

```ts
import { decodeBoxSnapshot } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function decodeBoxSnapshot(source: Source, options?: Pick<BoxReplayOptions, "cornerPolicy" | "contactSubscriptions" | "contactCallbacks" | "contactRecycling" | "weldSolver" | "constraintOrder" | "motionLockTiming" | "wheelReplay" | "distanceReplay" | "reportJointReactions" | "reportHitEvents" | "reportContactEvents" | "pairDiscovery" | "sensorTiming" | "sensorCallbacks" | "sensorMissReplay" | "sweepOrder" | "sweepCallbacks" | "toiRefinement" | "sleepOrder"> & { readonly integrator?: World["integrator"]; }): { distanceReplay: "physical" | "box2d-3.2.0"; wheelReplay: "box3d-0.1.0" | "physical"; motionLockTiming: "box" | "physical"; reportJointReactions: boolean; reportHitEvents: boolean; reportContactEvents: boolean; sweepCallbacks: "box" | "handles"; sensorMissReplay: "box3d-0.1.0" | "physical"; sensorCallbacks: "box" | "pairs"; contactRecycling: "box"; contactCallbacks: "box"; toiRefinement: "box" | "conservative"; pairDiscovery: "groups" | "proxy"; shapes: Map<bigint, ColliderHandle>; explosionScales: Map<bigint, number>; subscriptions: Map<bigint, BoxSubscriptions>; fastRotation: Set<bigint>; safetyFactors: Map<bigint, number>; continuous: boolean; hitSpeedThreshold: number; config: { gravity: number[]; hitSpeedThreshold: number; restitutionThreshold: number; restitutionIterations: number; maxLinearSpeed: number; contactSpeed: number; contactHertz: number; contactDampingRatio: number; contactRecycleDistance: number; stepIndex: bigint; inverseSubstep: number; sleeping: boolean; warmStart: boolean; continuous: boolean; speculative: boolean; restitutionPropagation: boolean; }; contactState: BoxContactState; contactSubscriptions: "creation"; sweepState: BoxSweepState; sweepOrder: "box"; sensorState: BoxSensorState; sensorTiming: "box"; sleepOrder: "box"; proxyState: BoxProxyState; surfaces: Map<ColliderHandle, BoxSurface>; shapeSlots: BoxShapeSlots; bodyFrames: Map<BodyHandle, BoxBodyFrame>; pendingMass: Set<ColliderHandle>; inactiveGravityScales: Map<BodyHandle, number>; pendingWorldInertia: Map<BodyHandle, readonly number[]>; shapeFilters: Map<ColliderHandle, BoxShapeFilter>; shapeParts: Map<bigint, ColliderHandle[]>; constraintOrder: "box" | "legacy"; weldSolver: "box" | "iterative"; joints: Map<bigint, JointHandle>; jointState: Map<bigint, BoxJointState>; cornerPolicy: ChainCornerPolicy; world: World; bodies: Map<bigint, BodyHandle>; chains: Map<bigint, ChainHandle>; }
```

## See Also

[`replayBoxRecording`](replayBoxRecording.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-snapshot.ts#L1592`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-snapshot.ts#L1592)

<!-- END GENERATED -->
