[PhysJS Reference](../../index.md) / [Tires](index.md) / stepTMsimpleTire

# stepTMsimpleTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:283`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tires.ts#L283)

**Usage**

```ts
stepTMsimpleTire(tire, input, bristles, dt)
```

One TMsimple tire update. Feed next back as the two tread displacements in metres.

## Import

```ts
import { stepTMsimpleTire } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepTMsimpleTire(tire: TMsimpleModel, input: TireInput, bristles: readonly number[], dt: number): { rollingTorque: number; next: Pair; slipRatio: number; slipAngle: number; longitudinalForce: number; lateralForce: number; aligningMoment: number; utilization: number; effectiveRadius?: number; deflection?: number; camber?: number; overturningMoment?: number; longitudinalSaturation?: number; lateralSaturation?: number; longitudinalRelaxationLength?: number; lateralRelaxationLength?: number; relaxedSlipRatio?: number; relaxedSlipAngle?: number; }
```

## See Also

[`evaluateTire`](evaluateTire.md) · [`stepPac02Tire`](stepPac02Tire.md) · [`stepPac89Tire`](stepPac89Tire.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`TireForces`](TireForces.md) · [`TireInput`](TireInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L283`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tires.ts#L283)

<!-- END GENERATED -->
