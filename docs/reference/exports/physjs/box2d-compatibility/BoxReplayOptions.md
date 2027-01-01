[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxReplayOptions

# BoxReplayOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-recording.ts:196`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/box-recording.ts#L196)

**Usage**

```ts
interface BoxReplayOptions
```

Settings for replaying a box recording.

## Import

```ts
import type { BoxReplayOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxReplayOptions
```

## Public Members

<a id="member-constraintorder"></a>
- `readonly constraintOrder?: "box" | "legacy"` — 'box' schedules mixed contacts and joints in one ordered frame. Uses Box rotation, deferred CCD and recorded contact settings.
<a id="member-motionlocktiming"></a>
- `readonly motionLockTiming?: "box" | "physical"` — Ordered replay only. Project locked speeds after the first velocity solve. Relaxation can leave a nonzero velocity on a locked axis.
<a id="member-wheelreplay"></a>
- `readonly wheelReplay?: "box3d-0.1.0" | "physical"` — 'physical' applies the cached motor impulse once. Ordered Box3D replay can reproduce 0.1.0's extra impulse, which can exceed the motor torque cap.
<a id="member-distancereplay"></a>
- `readonly distanceReplay?: "physical" | "box2d-3.2.0"` — Reproduce Box2D 3.2.0's retained warm impulses after switching off a loaded distance spring or limit. The default clears inactive channels.
<a id="member-reportjointreactions"></a>
- `readonly reportJointReactions?: boolean` — Include native getter vectors and available planar separation and drive gauges in ordered replay joint checkpoints.
<a id="member-reportcontactimpulses"></a>
- `readonly reportContactImpulses?: boolean` — Record native and physically transferred normal impulses on ordered frames.
<a id="member-reporthitevents"></a>
- `readonly reportHitEvents?: boolean` — Reconstruct native hit events in ordered replay. Ordinary events are unchanged.
<a id="member-reportcontactevents"></a>
- `readonly reportContactEvents?: boolean` — Report native manifold transitions in ordered replay with creation-time subscriptions.
<a id="member-rotationintegration"></a>
- `readonly rotationIntegration?: "box" | "exponential"` — Normalized Euler for native turns or the default exponential map.
<a id="member-fastrotation"></a>
- `readonly fastRotation?: ReadonlySet<bigint>` — Native IDs exempt from the angular speed cap at the start of replay.
<a id="member-simplexcache"></a>
- `readonly simplexCache?: ContactSimplexCache` — Reuse verified sweep features during replay, independent of saved impulses.
<a id="member-materialedits"></a>
- `readonly materialEdits?: readonly BoxMaterialEdit[]` — Indexed Box3D palette assignments captured separately by the host.
<a id="member-geometryedits"></a>
- `readonly geometryEdits?: readonly BoxGeometryEdit[]` — Box3D host-only hull and mesh replacements. These precede palette writes at the same position.
<a id="member-weldsolver"></a>
- `readonly weldSolver?: "box" | "iterative"` — Opt into a single biased weld sweep and post-motion relaxation for both dimensions.
<a id="member-cornerpolicy"></a>
- `readonly cornerPolicy?: ChainCornerPolicy` — Corner ownership for Box2D chains created during replay. Existing bindings are unchanged.
<a id="member-shapeslots"></a>
- `readonly shapeSlots?: BoxShapeSlots` — Shape allocation and chain bindings for Box2D segment IDs.
<a id="member-pairdiscovery"></a>
- `readonly pairDiscovery?: "groups" | "proxy"` — Box3D positive groups honor all overrides by default. Set 'proxy' to model native target pruning.
<a id="member-proxystate"></a>
- `readonly proxyState?: BoxProxyState` — Optional Box3D broadphase state supplied by a decoded image or a retained frame.
<a id="member-continuousresponse"></a>
- `readonly continuousResponse?: "deferred" | "immediate"` — Clip motion after a recorded frame and resolve contacts on the next frame, or split immediately (default).
<a id="member-toirefinement"></a>
- `readonly toiRefinement?: "box" | "conservative"` — Refine fast-body stops within the native tolerance band in deferred replay. In Box2D subtract the unused fraction of gravity after clipping.
<a id="member-sensortiming"></a>
- `readonly sensorTiming?: "box" | "frame-end" | "detection"` — Report at detection (default), frame-end or in native sensor order with deferred sweeps.
<a id="member-sensorcallbacks"></a>
- `readonly sensorCallbacks?: "box" | "pairs"` — 'box' evaluates frame-end overlaps independently for each sensor, including planar float witnesses, spatial leaf bounds and Box3D's 64-point limit on visiting hulls. Requires sensorTiming 'box'. The default 'pairs' mirrors both directions using full geometry.
<a id="member-sensormissreplay"></a>
- `readonly sensorMissReplay?: "box3d-0.1.0" | "physical"` — Reproduce Box3D 0.1.0's zero-fraction reports for missed nonconvex parents in sensorEvents only. Requires Box sensor timing and implies Box sweep callbacks. Physical pairs and geometry remain unchanged.
<a id="member-sweeporder"></a>
- `readonly sweepOrder?: "box" | "legacy"` — 'box' traverses each body's native shape list and target proxy trees. Requires deferred CCD. Implied by sensorTiming 'box'.
<a id="member-sweepcallbacks"></a>
- `readonly sweepCallbacks?: "box" | "handles"` — 'box' visits the target first in customFilter and preContinuous. Filters use the native endpoint boxes plus any actual intermediate impacts. With Box sensor timing, padded misses reserve sensor slots before final clipping. Implies ordered, deferred sweeps.
<a id="member-sleeporder"></a>
- `readonly sleepOrder?: "box" | "legacy"` — Opt into frame-wide Box island sleep, wake and body move reports. Requires deferred CCD and implies sweepOrder 'box'.
<a id="member-sweepstate"></a>
- `readonly sweepState?: BoxSweepState` — Retained sweep ordering for physical-only checkpoints. When using sensorTiming 'box' pass sensorState instead, which includes this data.
<a id="member-sensorstate"></a>
- `readonly sensorState?: BoxSensorState` — Native directional visitors and proxy order retained by sensorTiming 'box'.
<a id="member-contactsubscriptions"></a>
- `readonly contactSubscriptions?: "detection" | "creation"` — Sample solid event switches at each detection (default) or once per native contact lifetime.
<a id="member-contactcallbacks"></a>
- `readonly contactCallbacks?: "box" | "detection"` — 'box' samples the custom filter and discrete preSolve subscriptions once when allocating a solid contact. Sweeps retain the current switches. With Box contact recycling, translating ball pairs can keep empty manifolds across a short approach. Retained ball and supported chain pairs skip preSolve until a full clip. Box2D mixes those pairs at allocation and on fresh clips. Chains require box2d corners. Box3D samples material before preSolve and skips fresh round gaps. Its discrete mesh and height-field contacts mix per retained point and bypass preSolve. Use detection mode to keep a per-triangle veto. Requires ordered constraints and creation-time contact subscriptions.
<a id="member-contactrecycling"></a>
- `readonly contactRecycling?: "box" | "conservative"` — 'box' keeps previously solved convex contacts through short axial gaps and retains effective Box3D materials with transported mesh patches. Requires ordered constraints and creation-time contact subscriptions.
<a id="member-contactstate"></a>
- `readonly contactState?: BoxContactState` — Padded proxies and latched switches from a native image or retained frame.
<a id="member-usecontactdefaults"></a>
- `readonly useContactDefaults?: boolean` — Also apply the Box contact model in recordings with default contact tuning.
<a id="member-precontinuous"></a>
- `readonly preContinuous?: (hit: BoxContinuousImpact) => boolean` — Pure veto of a subscribed sweep. In 3D preSolve supplies the fallback.
<a id="member-surfaces"></a>
- `readonly surfaces?: ReadonlyMap<ColliderHandle, BoxSurface>` — Initial surface motion and user material IDs by PhysJS collider handle.
<a id="member-frictioncallback"></a>
- `readonly frictionCallback?: BoxMixCallback` — Pure symmetric host mixers. Calls can repeat on trial steps.
<a id="member-restitutioncallback"></a>
- `readonly restitutionCallback?: BoxMixCallback` — *Unverified: no doc comment*
<a id="member-shapefilters"></a>
- `readonly shapeFilters?: ReadonlyMap<ColliderHandle, BoxShapeFilter>` — Full-width native filters by PhysJS collider handle.
<a id="member-customfilter"></a>
- `readonly customFilter?: BoxCustomFilter` — Optional pure predicate for otherwise eligible pairs with custom filtering enabled.
<a id="member-bodyframes"></a>
- `readonly bodyFrames?: ReadonlyMap<BodyHandle, BoxBodyFrame>` — Native local mass poses keyed by PhysJS body handle. Missing means identity.
<a id="member-pendingmass"></a>
- `readonly pendingMass?: ReadonlySet<ColliderHandle>` — PhysJS solid handles held out of mass updates until a native rebuild.
<a id="member-inactivegravityscales"></a>
- `readonly inactiveGravityScales?: ReadonlyMap<BodyHandle, number>` — Gravity settings saved for native zero-mass bodies, by PhysJS handle.
<a id="member-pendingworldinertia"></a>
- `readonly pendingWorldInertia?: ReadonlyMap<BodyHandle, readonly number[]>` — Pending Box3D world-space inverse tensors, column-major by PhysJS body.
<a id="member-sensorvisitors"></a>
- `readonly sensorVisitors?: ReadonlyMap<ColliderHandle, readonly ColliderHandle[]>` — Subscribed sensor visitors from a retained frame, in PhysJS handles.
<a id="member-subscriptions"></a>
- `readonly subscriptions?: ReadonlyMap<bigint, BoxSubscriptions>` — Per-shape event settings from a native image.
<a id="member-presolve"></a>
- `readonly preSolve?: (contact: ContactManifold) => boolean` — A pure predicate on subscribed nonsensor pairs. CCD may repeat trial calls.
<a id="member-safetyfactors"></a>
- `readonly safetyFactors?: ReadonlyMap<bigint, number>` — Optional Box2D motion thresholds by native body ID.
<a id="member-config"></a>
- `readonly config?: Readonly<BoxWorldSettings>` — Initial world response settings from the recording image.
<a id="member-explosionscales"></a>
- `readonly explosionScales?: ReadonlyMap<bigint, number>` — Non-unit Box3D explosion multipliers keyed by native shape ID.
<a id="member-bodies"></a>
- `readonly bodies?: ReadonlyMap<bigint, BodyHandle>` — Native stored IDs for bodies present when recording started.
<a id="member-jointstate"></a>
- `readonly jointState?: ReadonlyMap<bigint, BoxJointState>` — Dormant settings and IDs of pre-existing joints returned by decodeBoxSnapshot.
<a id="member-chains"></a>
- `readonly chains?: ReadonlyMap<bigint, ChainHandle>` — Native chain IDs already present in the planar world.
<a id="member-shapeparts"></a>
- `readonly shapeParts?: ReadonlyMap<bigint, readonly ColliderHandle[]>` — IDs for native shapes already in the initial world, including multi-collider surfaces.
<a id="member-hitspeedthreshold"></a>
- `readonly hitSpeedThreshold?: number` — Speed above which enabled shapes report hit events. Default 1 m/s.
<a id="member-continuous"></a>
- `readonly continuous?: boolean` — Initial native continuous-motion switch. Replay sweeps bodies marked as bullets.
<a id="member-capacity"></a>
- `readonly capacity?: number` — Maximum retained frames, including the starting state. Default 600.
<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — PhysJS stepper for positive-duration substeps or ordered frames, e.g. createWasmStepper().

## See Also

[`BoxContactImpulse`](BoxContactImpulse.md) · [`BoxContinuousImpact`](BoxContinuousImpact.md) · [`inspectBoxRecording`](inspectBoxRecording.md) · [`replayBoxCommands`](replayBoxCommands.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-recording.ts#L196`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/box-recording.ts#L196)

<!-- END GENERATED -->
