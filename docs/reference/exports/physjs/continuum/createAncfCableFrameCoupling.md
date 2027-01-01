[PhysJS Reference](../../index.md) / [Continuum](index.md) / createAncfCableFrameCoupling

# createAncfCableFrameCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-coupling.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-coupling.ts#L83)

**Usage**

```ts
createAncfCableFrameCoupling(world, cable, frames, spheres?)
```

Bind cable nodes to original body frames and optionally drive contact probes in the same reaction iteration.

## Import

```ts
import { createAncfCableFrameCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createAncfCableFrameCoupling(world: World, cable: Model, frames: readonly AncfCableFrameBinding[], spheres?: readonly AncfCableBinding[]): AncfCableCoupling
```

## See Also

[`AncfCableBinding`](AncfCableBinding.md) · [`AncfCableCoupling`](AncfCableCoupling.md) · [`AncfCableCouplingOptions`](AncfCableCouplingOptions.md) · [`AncfCableCouplingReport`](AncfCableCouplingReport.md) · [`createAncfCableCoupling`](createAncfCableCoupling.md) · [`stepCoupledAncfCable`](stepCoupledAncfCable.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-coupling.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-coupling.ts#L83)

<!-- END GENERATED -->
