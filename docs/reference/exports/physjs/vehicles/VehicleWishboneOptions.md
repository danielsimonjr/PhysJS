[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleWishboneOptions

# VehicleWishboneOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-wishbone.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-wishbone.ts#L41)

**Usage**

```ts
interface VehicleWishboneOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleWishboneOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleWishboneOptions
```

## Public Members

<a id="member-height"></a>
- `readonly height: number` — Centre distance between the two ball joints along local +Y in metres.
<a id="member-upper"></a>
- `readonly upper: VehicleArmOptions` — *Unverified: no doc comment*
<a id="member-lower"></a>
- `readonly lower: VehicleArmOptions` — *Unverified: no doc comment*
<a id="member-bushing"></a>
- `readonly bushing?: { readonly stiffness: readonly number[]; readonly damping: readonly number[]; readonly yieldForce?: readonly number[]; }` — Three diagonal inboard spring and damping coefficients along chassis XYZ.

## See Also

[`VehicleArm`](VehicleArm.md) · [`VehicleArmOptions`](VehicleArmOptions.md) · [`VehicleArmState`](VehicleArmState.md) · [`VehicleWishbone`](VehicleWishbone.md) · [`VehicleWishboneState`](VehicleWishboneState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-wishbone.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-wishbone.ts#L41)

<!-- END GENERATED -->
