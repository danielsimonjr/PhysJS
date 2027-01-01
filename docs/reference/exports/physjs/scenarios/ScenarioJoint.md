[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioJoint

# ScenarioJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:209`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/scenario.ts#L209)

**Usage**

```ts
interface ScenarioJoint
```

Connection between scenario bodies.

## Import

```ts
import type { ScenarioJoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioJoint
```

## Public Members

<a id="member-initialangle"></a>
- `readonly initialAngle?: number` — Initial displacement for a continuous-angle hinge in the authored pose.
<a id="member-mimic"></a>
- `readonly mimic?: JointMimic` — Follower displacement = multiplier * source displacement + offset.
<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-bodya"></a>
- `readonly bodyA: string` — *Unverified: no doc comment*
<a id="member-bodyb"></a>
- `readonly bodyB: string` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "cylindrical" | "distance" | "filter" | "fixed" | "gear" | "generic" | "hinge" | "motor" | "mover" | "parallel" | "planar" | "pogo" | "pointOnLine" | "pointOnPlane" | "prismatic" | "pulley" | "rackPinion" | "revolute" | "rope" | "screw" | "spherical" | "spring" | "universal" | "wheel"` — Joint type: one of `JOINT_TYPES`.
<a id="member-anchora"></a>
- `readonly anchorA: NumericInput` — Anchor on body A, world frame, metres.
<a id="member-anchorb"></a>
- `readonly anchorB?: NumericInput` — Anchor on body B, world frame. Defaults to `anchorA`.
<a id="member-collideconnected"></a>
- `readonly collideConnected?: boolean` — Whether the two bodies still collide with each other. Defaults to false.
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Whether the joint participates in stepping and body-pair exclusion. Defaults to true.
<a id="member-forcethreshold"></a>
- `readonly forceThreshold?: number` — Inclusive reaction force threshold in newtons (>= 0) for emitting `jointThreshold` events.
<a id="member-torquethreshold"></a>
- `readonly torqueThreshold?: number` — Inclusive reaction torque threshold in newton-metres (>= 0) for emitting `jointThreshold` events.
<a id="member-constrainthertz"></a>
- `readonly constraintHertz?: number` — Soft constraint spring frequency in Hz (>= 0) used when no per-step `jointResponse` overrides it. Matches `hooks.jointResponse`: `0` disables stiffness in ordinary unordered steps and acts as rigid in ordered Box2D/Box3D graphs.
<a id="member-constraintdampingratio"></a>
- `readonly constraintDampingRatio?: number` — Soft constraint damping ratio (>= 0). Requires `constraintHertz`.
<a id="member-springmodel"></a>
- `readonly springModel?: "acceleration" | "explicit" | "force"` — Spring integration model for spring joints: 'explicit' (default), 'force' or 'acceleration'.
<a id="member-lockedaxes"></a>
- `readonly lockedAxes?: number` — Generic joint lock mask, the bitwise OR of JointAxesMask entries. Defaults to zero.
<a id="member-axiscontrols"></a>
- `readonly axisControls?: Readonly<Partial<Record<"AngX" | "AngY" | "AngZ" | "LinX" | "LinY" | "LinZ", JointAxisControl>>>` — Per-axis controls for generic joints or the angular axes of spherical joints.
<a id="member-continuousaxis"></a>
- `readonly continuousAxis?: "AngX" | "AngY" | "AngZ"` — Track turns on this generic or spherical angular coordinate. The other angular coordinates measure swing. Only AngZ is available in 2D.
<a id="member-secondaryaxis"></a>
- `readonly secondaryAxis?: NumericInput` — World Y of a spatial generic frame, or the required journal direction on B of a universal joint. Perpendicular to axis.
<a id="member-ratio"></a>
- `readonly ratio?: number` — External gear pitch radius A divided by pitch radius B.
<a id="member-radiusa"></a>
- `readonly radiusA?: number` — Pulley pitch radii in metres.
<a id="member-radiusb"></a>
- `readonly radiusB?: number` — *Unverified: no doc comment*
<a id="member-rackaxis"></a>
- `readonly rackAxis?: NumericInput` — Rack travel direction in world space for `rackPinion`, perpendicular to the pinion `axis`.
<a id="member-pitchradius"></a>
- `readonly pitchRadius?: number` — Pinion pitch radius in metres (> 0) for `rackPinion`.
<a id="member-pitch"></a>
- `readonly pitch?: number` — Helical lead in metres per full revolution (signed nonzero) for `screw`.
<a id="member-angularlimits"></a>
- `readonly angularLimits?: NumericInput` — Rotary limits (rad) for the angular axis of a `cylindrical` joint.
<a id="member-angularmotorspeed"></a>
- `readonly angularMotorSpeed?: number` — Rotary motor speed (rad/s) for the angular axis of a `cylindrical` joint.
<a id="member-angularmotortarget"></a>
- `readonly angularMotorTarget?: number` — Rotary servo target (rad), stiffness and damping for a `cylindrical` joint.
<a id="member-angularmotorstiffness"></a>
- `readonly angularMotorStiffness?: number` — *Unverified: no doc comment*
<a id="member-angularmotordamping"></a>
- `readonly angularMotorDamping?: number` — *Unverified: no doc comment*
<a id="member-axis"></a>
- `readonly axis?: NumericInput` — World axis for generic (X), hinge, slider, wheel, pogo (default +y), spherical (default +z) or the first universal joint journal on A.
<a id="member-axle"></a>
- `readonly axle?: NumericInput` — Spin axis of a 3D wheel. Perpendicular to the suspension axis.
<a id="member-linearvelocity"></a>
- `readonly linearVelocity?: NumericInput` — World-frame velocity commands on a motor joint, m/s and rad/s.
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: NumericInput` — *Unverified: no doc comment*
<a id="member-maxvelocityforce"></a>
- `readonly maxVelocityForce?: NumericInput` — World x and y force caps (N) for a planar mover.
<a id="member-normal"></a>
- `readonly normal?: NumericInput` — Pogo contact normal in world coordinates and independent pulling and pushing caps (N).
<a id="member-maxtensionforce"></a>
- `readonly maxTensionForce?: number` — *Unverified: no doc comment*
<a id="member-maxcompressionforce"></a>
- `readonly maxCompressionForce?: number` — *Unverified: no doc comment*
<a id="member-impulse"></a>
- `readonly impulse?: number` — Initial pogo impulse (N s) and internal spring speed (m/s).
<a id="member-velocity"></a>
- `readonly velocity?: number` — *Unverified: no doc comment*
<a id="member-targettranslation"></a>
- `readonly targetTranslation?: number` — Spring target (m or rad) independent of the scalar motor.
<a id="member-targetangle"></a>
- `readonly targetAngle?: number` — *Unverified: no doc comment*
<a id="member-lowerspringforce"></a>
- `readonly lowerSpringForce?: number` — Signed distance spring force bounds (N), negative tension and positive compression.
<a id="member-upperspringforce"></a>
- `readonly upperSpringForce?: number` — *Unverified: no doc comment*
<a id="member-linearhertz"></a>
- `readonly linearHertz?: number` — Optional frame spring settings for fixed or vector motor joints.
<a id="member-lineardampingratio"></a>
- `readonly linearDampingRatio?: number` — *Unverified: no doc comment*
<a id="member-angularhertz"></a>
- `readonly angularHertz?: number` — *Unverified: no doc comment*
<a id="member-angulardampingratio"></a>
- `readonly angularDampingRatio?: number` — *Unverified: no doc comment*
<a id="member-maxspringforce"></a>
- `readonly maxSpringForce?: number` — Resultant caps on the motor joint's spring force (N) and torque (N m).
<a id="member-maxspringtorque"></a>
- `readonly maxSpringTorque?: number` — *Unverified: no doc comment*
<a id="member-hertz"></a>
- `readonly hertz?: number` — Spring frequency (Hz) and dimensionless damping ratio.
<a id="member-dampingratio"></a>
- `readonly dampingRatio?: number` — *Unverified: no doc comment*
<a id="member-coneangle"></a>
- `readonly coneAngle?: number` — Spherical swing cone half-angle and lower/upper twist limits in radians.
<a id="member-twistlimits"></a>
- `readonly twistLimits?: NumericInput` — *Unverified: no doc comment*
<a id="member-targetrotation"></a>
- `readonly targetRotation?: NumericInput` — Spherical spring offset [w,x,y,z] relative to the original pose in A's frame.
<a id="member-motorvelocity"></a>
- `readonly motorVelocity?: NumericInput` — Spherical motor's world angular velocity of B relative to A (rad/s).
<a id="member-suspensionhertz"></a>
- `readonly suspensionHertz?: number` — Alternative to wheel stiffness and damping, based on effective suspension mass.
<a id="member-suspensiondampingratio"></a>
- `readonly suspensionDampingRatio?: number` — *Unverified: no doc comment*
<a id="member-steeringlimits"></a>
- `readonly steeringLimits?: NumericInput` — Optional 3D wheel steering bounds (rad), spring frequency, damping ratio and cap (N m).
<a id="member-steeringhertz"></a>
- `readonly steeringHertz?: number` — *Unverified: no doc comment*
<a id="member-steeringdampingratio"></a>
- `readonly steeringDampingRatio?: number` — *Unverified: no doc comment*
<a id="member-maxsteeringtorque"></a>
- `readonly maxSteeringTorque?: number` — *Unverified: no doc comment*
<a id="member-steeringangle"></a>
- `readonly steeringAngle?: number` — Steering target in radians around the 3D suspension axis.
<a id="member-maxtorque"></a>
- `readonly maxTorque?: number` — Maximum alignment torque in N m for a parallel joint.
<a id="member-motortarget"></a>
- `readonly motorTarget?: number` — Servo target (metres or radians), stiffness and optional damping.
<a id="member-motorstiffness"></a>
- `readonly motorStiffness?: number` — A distance servo accepts zero stiffness together with positive damping.
<a id="member-motordamping"></a>
- `readonly motorDamping?: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — Spring stiffness, N/m for spring, elastic rope or wheel and N m/rad for parallel.
<a id="member-damping"></a>
- `readonly damping?: number` — Spring damping, N s/m (spring or wheel). Defaults to 0.
<a id="member-restlength"></a>
- `readonly restLength?: number` — Spring or distance rest length in metres, or signed wheel offset along its axis.
<a id="member-maxlength"></a>
- `readonly maxLength?: number` — Rope length in metres. Defaults to the initial anchor separation.
<a id="member-continuousangle"></a>
- `readonly continuousAngle?: boolean` — Track complete turns on a hinge or revolute joint. Defaults to false.
<a id="member-limits"></a>
- `readonly limits?: NumericInput` — Lower and upper bounds, in metres for sliders and radians for hinges.
<a id="member-motorspeed"></a>
- `readonly motorSpeed?: number` — Speed of B relative to A. Linear drives use m/s, rotary and wheel drives use rad/s.
<a id="member-maxmotorforce"></a>
- `readonly maxMotorForce?: number` — Required with motorSpeed on prismatic, cylindrical and distance joints, N.
<a id="member-maxmotortorque"></a>
- `readonly maxMotorTorque?: number` — Required with motorSpeed on hinge, wheel and revolute joints, N m.
<a id="member-breakforce"></a>
- `readonly breakForce?: number` — Remove this joint after a step exceeding this reaction force, N.
<a id="member-breaktorque"></a>
- `readonly breakTorque?: number` — Remove this joint after a step exceeding this reaction couple, N m.
<a id="member-userdata"></a>
- `readonly userData?: unknown` — Optional application metadata associated with this joint.

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L209`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/scenario.ts#L209)

<!-- END GENERATED -->
