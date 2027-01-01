[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3IntermediateBinding

# Fmi3IntermediateBinding

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/intermediate.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/intermediate.ts#L21)

**Usage**

```ts
interface Fmi3IntermediateBinding
```

Binding contract. Keep the callback synchronous and propagate any error after leaving native code.

## Import

```ts
import type { Fmi3IntermediateBinding } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3IntermediateBinding
```

## Public Members

<a id="member-references"></a>
- `readonly references: ArrayLike<number>` — The value references supplied to fmi3InstantiateCoSimulation.
<a id="member-dostep"></a>
- `doStep(start: number, dt: number, noRestore: boolean, update: (point: Fmi3IntermediatePoint) => number | undefined): Fmi3Step` — *Unverified: no doc comment*

## See Also

[`Fmi3IntermediatePoint`](Fmi3IntermediatePoint.md) · [`fmi3IntermediateReferences`](fmi3IntermediateReferences.md) · [`Fmi3IntermediateResponse`](Fmi3IntermediateResponse.md) · [`Fmi3IntermediateSample`](Fmi3IntermediateSample.md) · [`Fmi3IntermediateUpdate`](Fmi3IntermediateUpdate.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/intermediate.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/intermediate.ts#L21)

<!-- END GENERATED -->
