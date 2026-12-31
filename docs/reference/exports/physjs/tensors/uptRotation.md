[PhysJS Reference](../../index.md) / [Tensors](index.md) / uptRotation

# uptRotation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tensor.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/tensor.ts#L84)

**Usage**

```ts
uptRotation(world, body, origin)
```

Current spin and orbital observables about a fixed world origin, in SI units. The torque rows include the moment of one-step and persistent forces at the mass centre. Total torque also includes the torque accumulator. Gravity and solver impulses are excluded.

## Import

```ts
import { uptRotation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function uptRotation(world: World, body: BodyHandle, origin?: NumericInput): { rows: UptRotationObservation[]; spin: number[]; orbital: number[]; angularMomentum: number[]; rotationalEnergy: number; torque: number[]; }
```

## See Also

[`physlibLean`](physlibLean.md) · [`uptMechanics`](uptMechanics.md) · [`UptObservation`](UptObservation.md) · [`UptRotationObservation`](UptRotationObservation.md)

## Reference

- [Public API index](../../../API.md)
- [Tensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tensor.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/tensor.ts#L84)

<!-- END GENERATED -->
