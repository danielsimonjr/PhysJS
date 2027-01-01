[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableCoupling

# AncfCableCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-coupling.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-coupling.ts#L39)

**Usage**

```ts
interface AncfCableCoupling
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableCoupling
```

## Public Members

<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-cable"></a>
- `readonly cable: Model` — *Unverified: no doc comment*
<a id="member-frames"></a>
- `readonly frames?: readonly BoundCableFrame[]` — *Unverified: no doc comment*
<a id="member-bindings"></a>
- `readonly bindings: readonly (AncfCableBinding & { readonly offset: readonly number[]; })[]` — *Unverified: no doc comment*

## See Also

[`AncfCableBinding`](AncfCableBinding.md) · [`AncfCableCouplingOptions`](AncfCableCouplingOptions.md) · [`AncfCableCouplingReport`](AncfCableCouplingReport.md) · [`createAncfCableCoupling`](createAncfCableCoupling.md) · [`createAncfCableFrameCoupling`](createAncfCableFrameCoupling.md) · [`stepCoupledAncfCable`](stepCoupledAncfCable.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-coupling.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-coupling.ts#L39)

<!-- END GENERATED -->
