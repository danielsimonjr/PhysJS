[PhysJS Reference](../../index.md) / [Tires](index.md) / TireForces

# TireForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tires.ts:73`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tires.ts#L73)

**Usage**

```ts
interface TireForces
```

Forces returned by the tire model.

## Import

```ts
import type { TireForces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireForces
```

## Public Members

<a id="member-slipratio"></a>
- `readonly slipRatio: number` — *Unverified: no doc comment*
<a id="member-slipangle"></a>
- `readonly slipAngle: number` — Radians. Positive for rightward slip.
<a id="member-longitudinalforce"></a>
- `readonly longitudinalForce: number` — Force on the vehicle in the forward and right directions, N.
<a id="member-lateralforce"></a>
- `readonly lateralForce: number` — *Unverified: no doc comment*
<a id="member-aligningmoment"></a>
- `readonly aligningMoment: number` — Moment about the road normal, N m.
<a id="member-utilization"></a>
- `readonly utilization: number` — Fraction of the available tangential force used, [0,1].
<a id="member-effectiveradius"></a>
- `readonly effectiveRadius?: number` — Loaded rolling radius, m, for TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala.
<a id="member-deflection"></a>
- `readonly deflection?: number` — Geometric or estimated radial compression (m).
<a id="member-camber"></a>
- `readonly camber?: number` — Axle tilt above the road (rad), with TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tread width.
<a id="member-overturningmoment"></a>
- `readonly overturningMoment?: number` — Couple about the forward contact axis (N m).
<a id="member-rollingtorque"></a>
- `readonly rollingTorque?: number` — Signed PAC02 or Chrono Fiala rolling moment (N m).
<a id="member-longitudinalsaturation"></a>
- `readonly longitudinalSaturation?: number` — PAC02 pure-slip force fractions before combined-slip weighting.
<a id="member-lateralsaturation"></a>
- `readonly lateralSaturation?: number` — *Unverified: no doc comment*
<a id="member-longitudinalrelaxationlength"></a>
- `readonly longitudinalRelaxationLength?: number` — PAC02 fitted relaxation lengths at this load and tilt, m.
<a id="member-lateralrelaxationlength"></a>
- `readonly lateralRelaxationLength?: number` — *Unverified: no doc comment*
<a id="member-relaxedslipratio"></a>
- `readonly relaxedSlipRatio?: number` — Transported PAC02 ratio and angle (rad) used in the force law. slipRatio and slipAngle remain the kinematic commands.
<a id="member-relaxedslipangle"></a>
- `readonly relaxedSlipAngle?: number` — *Unverified: no doc comment*

## See Also

[`evaluateTire`](evaluateTire.md) · [`stepPac02Tire`](stepPac02Tire.md) · [`stepPac89Tire`](stepPac89Tire.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`TireInput`](TireInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L73`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tires.ts#L73)

<!-- END GENERATED -->
