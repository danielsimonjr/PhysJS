[PhysJS Reference](../../index.md) / [Tensors](index.md) / UptRotationObservation

# UptRotationObservation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tensor.ts:70`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tensor.ts#L70)

**Usage**

```ts
interface UptRotationObservation
```

Rotation measurement for the Universal Physics Tensor representation.

## Import

```ts
import type { UptRotationObservation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UptRotationObservation
```

## Public Members

<a id="member-id"></a>
- `readonly id: "CE-angular-momentum" | "CE-moment-of-inertia" | "CE-rotational-kinetic-energy" | "CE-torque"` — *Unverified: no doc comment*
<a id="member-axis"></a>
- `readonly axis: number` — Principal axis for spin energy, world axis for the other rows. Planar rotation uses Z (2).
<a id="member-inputs"></a>
- `readonly inputs: { readonly dimension: number; readonly tensors: ReadonlyMap<string, number>; }` — *Unverified: no doc comment*
<a id="member-prefactor"></a>
- `readonly prefactor: number` — *Unverified: no doc comment*
<a id="member-target"></a>
- `readonly target: number` — *Unverified: no doc comment*

## See Also

[`physlibLean`](physlibLean.md) · [`uptMechanics`](uptMechanics.md) · [`UptObservation`](UptObservation.md) · [`uptRotation`](uptRotation.md)

## Reference

- [Public API index](../../../API.md)
- [Tensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tensor.ts#L70`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tensor.ts#L70)

<!-- END GENERATED -->
