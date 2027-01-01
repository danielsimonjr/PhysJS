[PhysJS Reference](../../index.md) / [Tires](index.md) / stepPac02Tire

# stepPac02Tire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:307`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tires.ts#L307)

**Usage**

```ts
stepPac02Tire(tire, input, bristles, dt, previousSlip)
```

One PAC02 exchange with longitudinal and lateral road-frame displacement memory in metres. For a transient tire, pass [0,0] as the fifth argument initially and nextSlip thereafter. Carry next as the independent bristle memory.

## Import

```ts
import { stepPac02Tire } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepPac02Tire(tire: Pac02Model, input: TireInput, bristles: readonly number[], dt: number, previousSlip?: readonly number[]): { nextSlip: readonly [number, number]; rollingTorque: number; next: Pair; slipRatio: number; slipAngle: number; longitudinalForce: number; lateralForce: number; aligningMoment: number; utilization: number; effectiveRadius?: number; deflection?: number; camber?: number; overturningMoment?: number; longitudinalSaturation?: number; lateralSaturation?: number; longitudinalRelaxationLength?: number; lateralRelaxationLength?: number; relaxedSlipRatio?: number; relaxedSlipAngle?: number; }
```

## See Also

[`evaluateTire`](evaluateTire.md) · [`stepPac89Tire`](stepPac89Tire.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`TireForces`](TireForces.md) · [`TireInput`](TireInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L307`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/tires.ts#L307)

<!-- END GENERATED -->
