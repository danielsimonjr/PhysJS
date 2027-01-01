[PhysJS Reference](../../index.md) / [Core Types](index.md) / JointRecord

# JointRecord

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/joint.ts:199`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/core/src/types/joint.ts#L199)

**Usage**

```ts
interface JointRecord
```

A stored joint. Local vectors are in each body's frame.

## Import

```ts
import type { JointRecord } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointRecord
```

## Public Members

<a id="member-type"></a>
- `readonly type: "fixed" | "distance" | "rope" | "screw" | "spring" | "motor" | "mover" | "pogo" | "generic" | "hinge" | "universal" | "spherical" | "pulley" | "gear" | "rackPinion" | "filter" | "wheel" | "cylindrical" | "revolute" | "prismatic" | "planar" | "pointOnLine" | "pointOnPlane" | "parallel"` — Joint type.
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — First body.
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — Second body.
<a id="member-localanchora"></a>
- `readonly localAnchorA: readonly [number, number, number]` — Anchor in body A's frame.
<a id="member-localanchorb"></a>
- `readonly localAnchorB: readonly [number, number, number]` — Anchor in body B's frame.
<a id="member-localaxisa"></a>
- `readonly localAxisA: readonly [number, number, number]` — Joint axis in body A's frame (unit), or zeros.
<a id="member-localaxisb"></a>
- `readonly localAxisB: readonly [number, number, number]` — Joint axis in body B's frame (unit), or zeros.
<a id="member-travelstops"></a>
- `readonly travelStops?: Readonly<Partial<Record<"bump" | "rebound", { readonly length: number; readonly curve: readonly (readonly number[])[]; }>>>` — Optional passive suspension stops, with [deflection in m, force in N] sample pairs.
<a id="member-trackidler"></a>
- `readonly trackIdler?: true | BodyHandle` — Group a translating idler (true) or a linked pivot idler and road arm by carrier.
<a id="member-trackpin"></a>
- `readonly trackPin?: true` — Member of a rigid single-pin route.
<a id="member-idlerramp"></a>
- `readonly idlerRamp?: { readonly initial: number; readonly distance: number; readonly duration: number; readonly elapsed: number; }` — Linear motion of the tensioner rod, advanced only on completed solves.
<a id="member-pinbushing"></a>
- `readonly pinBushing?: { readonly band?: true; readonly integration: "implicit" | "linearized"; readonly stiffness: number; readonly damping: number; readonly tiltStiffness: number; readonly tiltDamping: number; }` — Compliant track hinge. Three translation and two tilt directions are elastic.
<a id="member-bushing"></a>
- `readonly bushing?: { readonly stiffness: readonly number[]; readonly damping: readonly number[]; readonly yieldForce: readonly number[]; readonly offset: readonly number[]; readonly plasticWork: number; }` — An independent elastoplastic spring and viscous damper per generic translation axis.
<a id="member-mimic"></a>
- `readonly mimic?: { readonly joint: JointHandle; readonly multiplier: number; readonly offset: number; readonly backlash?: number; }` — Relative coordinate tracks multiplier * source coordinate + offset.
<a id="member-transmission"></a>
- `readonly transmission?: { readonly kind: "gear"; readonly ratio: number; } | { readonly kind: "pulley"; readonly radiusA: number; readonly radiusB: number; } | { readonly kind: "rackPinion"; readonly pitchRadius: number; }` — Ideal rolling connection between shafts or rack-and-pinion pairs.
<a id="member-pitch"></a>
- `readonly pitch?: number` — Signed helical lead in metres per revolution for `screw` joints.
<a id="member-rotary"></a>
- `readonly rotary?: { readonly limits?: readonly [number, number]; readonly motor?: { readonly speed: number; readonly maxEffort: number; }; readonly servo?: { readonly target: number; readonly stiffness: number; readonly damping: number; readonly maxEffort: number; }; readonly spring?: FrequencySpring & { readonly target: number; }; }` — Optional rotary axis controls for dual-actuated `cylindrical` joints.
<a id="member-localsecondarya"></a>
- `readonly localSecondaryA?: readonly number[]` — Generic joint frame Y direction in body A.
<a id="member-lockedaxes"></a>
- `readonly lockedAxes?: number` — *Unverified: no doc comment*
<a id="member-axiscontrols"></a>
- `readonly axisControls?: Readonly<Partial<Record<"LinX" | "LinY" | "LinZ" | "AngX" | "AngY" | "AngZ", JointAxisControl>>>` — *Unverified: no doc comment*
<a id="member-reference"></a>
- `readonly reference: readonly [number, number, number, number]` — Relative rotation `conj(qA) qB` when the joint was added.
<a id="member-continuousaxis"></a>
- `readonly continuousAxis?: "AngX" | "AngY" | "AngZ"` — Selected generic or spherical twist coordinate, if any.
<a id="member-unwrappedangle"></a>
- `readonly unwrappedAngle?: number` — Last completed step's continuous hinge angle or twist.
<a id="member-collideconnected"></a>
- `readonly collideConnected: boolean` — Whether the bodies collide with each other.
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Omitted when enabled; false while paused via setJointEnabled.
<a id="member-forcethreshold"></a>
- `readonly forceThreshold?: number` — Inclusive reaction force threshold in newtons (>= 0) for emitting `jointThreshold` events.
<a id="member-torquethreshold"></a>
- `readonly torqueThreshold?: number` — Inclusive reaction torque threshold in newton-metres (>= 0) for emitting `jointThreshold` events.
<a id="member-constrainthertz"></a>
- `readonly constraintHertz?: number` — Soft constraint spring frequency in Hz (>= 0).
<a id="member-constraintdampingratio"></a>
- `readonly constraintDampingRatio?: number` — Soft constraint damping ratio (>= 0).
<a id="member-springmodel"></a>
- `readonly springModel?: "force" | "acceleration"` — Integration model for spring joints. Omitted for explicit force loads.
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Spring, elastic rope or wheel stiffness in N/m.
<a id="member-damping"></a>
- `readonly damping: number` — Spring damping, N s/m.
<a id="member-restlength"></a>
- `readonly restLength: number` — Spring, distance, maximum rope length or signed wheel rest offset in metres.
<a id="member-axisspring"></a>
- `readonly axisSpring?: FrequencySpring & { readonly target: number; readonly lower?: number; readonly upper?: number; }` — *Unverified: no doc comment*
<a id="member-linearspring"></a>
- `readonly linearSpring?: FrequencySpring & { readonly cap?: number; }` — *Unverified: no doc comment*
<a id="member-angularspring"></a>
- `readonly angularSpring?: FrequencySpring & { readonly cap?: number; }` — *Unverified: no doc comment*
<a id="member-mover"></a>
- `readonly mover?: { readonly velocity: readonly number[]; readonly cap: readonly number[]; }` — World-frame velocity and component force caps of the centre-of-mass drive.
<a id="member-pogo"></a>
- `readonly pogo?: { readonly normal: readonly number[]; readonly hertz: number; readonly dampingRatio: number; readonly maxTensionForce: number; readonly maxCompressionForce: number; readonly impulse: number; readonly velocity: number; }` — Pogo contact row and its persistent spring state.
<a id="member-coneangle"></a>
- `readonly coneAngle?: number` — *Unverified: no doc comment*
<a id="member-twistlimits"></a>
- `readonly twistLimits?: readonly [number, number]` — *Unverified: no doc comment*
<a id="member-rotationspring"></a>
- `readonly rotationSpring?: { readonly target: readonly number[]; readonly hertz: number; readonly dampingRatio: number; }` — *Unverified: no doc comment*
<a id="member-suspension"></a>
- `readonly suspension?: FrequencySpring` — *Unverified: no doc comment*
<a id="member-axle"></a>
- `readonly axle?: { readonly a: readonly number[]; readonly b: readonly number[]; readonly steeringAngle: number; readonly steeringLimits?: readonly [number, number]; readonly steeringSpring?: FrequencySpring; readonly maxSteeringTorque?: number; }` — Wheel spin axes in body frames and steering command in radians.
<a id="member-maxtorque"></a>
- `readonly maxTorque?: number` — *Unverified: no doc comment*
<a id="member-lineardrive"></a>
- `readonly linearDrive?: { readonly velocity: readonly number[]; readonly cap: number; }` — *Unverified: no doc comment*
<a id="member-angulardrive"></a>
- `readonly angularDrive?: { readonly velocity: readonly number[]; readonly cap: number; }` — *Unverified: no doc comment*
<a id="member-servo"></a>
- `readonly servo?: { readonly sampled?: true; readonly target: number; readonly stiffness: number; readonly damping: number; readonly maxEffort: number; }` — *Unverified: no doc comment*
<a id="member-limits"></a>
- `readonly limits?: readonly [number, number]` — Lower and upper slider or angular stops.
<a id="member-motor"></a>
- `readonly motor?: { readonly speed: number; readonly maxEffort: number; }` — Relative velocity motor and absolute force or torque cap.
<a id="member-breakforce"></a>
- `readonly breakForce?: number` — *Unverified: no doc comment*
<a id="member-breaktorque"></a>
- `readonly breakTorque?: number` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction?: JointReaction & { readonly idlerStopForce?: number; readonly motor?: JointReaction; readonly mimic?: JointReaction; readonly planetary?: JointReaction & { readonly gears?: ReadonlyMap<string, readonly number[]>; }; readonly clutch?: JointReaction & { readonly packs?: ReadonlyMap<string, readonly number[]>; }; readonly shaftGearbox?: JointReaction & { readonly gearboxes?: ReadonlyMap<string, readonly number[]>; }; readonly shaftEngine?: JointReaction & { readonly engines?: ReadonlyMap<string, readonly number[]>; }; readonly torqueConverter?: JointReaction & { readonly converters?: ReadonlyMap<string, readonly number[]>; }; readonly spring?: JointReaction; readonly steering?: JointReaction; }` — World reaction force and pure couple applied to B at its anchor.

## See Also

[`JointAxisControl`](JointAxisControl.md) · [`JointAxisControls`](JointAxisControls.md) · [`JointAxisMotor`](JointAxisMotor.md) · [`JointConstraintTuning`](JointConstraintTuning.md) · [`JointDescriptor`](JointDescriptor.md) · [`JointEventThresholds`](JointEventThresholds.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/joint.ts#L199`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/core/src/types/joint.ts#L199)

<!-- END GENERATED -->
