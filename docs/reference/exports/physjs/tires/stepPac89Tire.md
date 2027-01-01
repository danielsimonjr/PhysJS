[PhysJS Reference](../../index.md) / [Tires](index.md) / stepPac89Tire

# stepPac89Tire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:294`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tires.ts#L294)

**Usage**

```ts
stepPac89Tire(tire, input, bristles, dt)
```

One PAC89 step. Carry next as longitudinal and lateral road-frame displacements in metres, including during reverse and standstill.

## Import

```ts
import { stepPac89Tire } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepPac89Tire(tire: Pac89Model, input: TireInput, bristles: readonly number[], dt: number): { rollingTorque: number; next: Pair; slipRatio: number; slipAngle: number; longitudinalForce: number; lateralForce: number; aligningMoment: number; utilization: number; effectiveRadius?: number; deflection?: number; camber?: number; overturningMoment?: number; longitudinalSaturation?: number; lateralSaturation?: number; longitudinalRelaxationLength?: number; lateralRelaxationLength?: number; relaxedSlipRatio?: number; relaxedSlipAngle?: number; }
```

## See Also

[`evaluateTire`](evaluateTire.md) · [`stepPac02Tire`](stepPac02Tire.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`TireForces`](TireForces.md) · [`TireInput`](TireInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L294`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tires.ts#L294)

<!-- END GENERATED -->
