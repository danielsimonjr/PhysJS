[PhysJS Reference](../../index.md) / [Tensors](index.md) / UptObservation

# UptObservation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tensor.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tensor.ts#L9)

**Usage**

```ts
interface UptObservation
```

SI bindings for UPT evaluateNumerical and the physical target including its prefactor.

## Import

```ts
import type { UptObservation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UptObservation
```

## Public Members

<a id="member-id"></a>
- `readonly id: "CE-momentum" | "CE-kinetic-energy"` — *Unverified: no doc comment*
<a id="member-axis"></a>
- `readonly axis: number` — Zero-based world axis for signed momentum, null for total translational energy.
<a id="member-inputs"></a>
- `readonly inputs: { readonly dimension: number; readonly tensors: ReadonlyMap<string, number>; }` — *Unverified: no doc comment*
<a id="member-prefactor"></a>
- `readonly prefactor: number` — *Unverified: no doc comment*
<a id="member-target"></a>
- `readonly target: number` — *Unverified: no doc comment*

## See Also

[`physlibLean`](physlibLean.md) · [`uptMechanics`](uptMechanics.md) · [`uptRotation`](uptRotation.md) · [`UptRotationObservation`](UptRotationObservation.md)

## Reference

- [Public API index](../../../API.md)
- [Tensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tensor.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tensor.ts#L9)

<!-- END GENERATED -->
