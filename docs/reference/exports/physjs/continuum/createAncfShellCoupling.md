[PhysJS Reference](../../index.md) / [Continuum](index.md) / createAncfShellCoupling

# createAncfShellCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-shell-coupling.ts#L91)

**Usage**

```ts
createAncfShellCoupling(world, shell, bindings)
```

Bind each listed massless probe by its current center. Several probes may share one body. The rigid world supplies their mass and inertia.

## Import

```ts
import { createAncfShellCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createAncfShellCoupling(world: World, shell: Model, bindings: readonly AncfShellBinding[]): AncfShellCoupling
```

## See Also

[`AncfShellBinding`](AncfShellBinding.md) · [`AncfShellCoupling`](AncfShellCoupling.md) · [`AncfShellCouplingOptions`](AncfShellCouplingOptions.md) · [`AncfShellCouplingReport`](AncfShellCouplingReport.md) · [`restoreAncfShellCoupling`](restoreAncfShellCoupling.md) · [`snapshotAncfShellCoupling`](snapshotAncfShellCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-shell-coupling.ts#L91)

<!-- END GENERATED -->
