[PhysJS Reference](../../index.md) / [Tires](index.md) / evaluateTire

# evaluateTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:262`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/tires.ts#L262)

**Usage**

```ts
evaluateTire(tire, input)
```

Evaluate one prescribed wheel state, using an initially relaxed tread. Transient PAC02 requires stepPac02Tire with both histories and a timestep.

## Import

```ts
import { evaluateTire } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function evaluateTire(tire: TireModel, input: TireInput): TireForces
```

## See Also

[`stepPac02Tire`](stepPac02Tire.md) · [`stepPac89Tire`](stepPac89Tire.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`TireForces`](TireForces.md) · [`TireInput`](TireInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L262`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/tires.ts#L262)

<!-- END GENERATED -->
