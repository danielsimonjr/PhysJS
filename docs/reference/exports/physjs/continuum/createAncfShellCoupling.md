[PhysJS Reference](../../index.md) / [Continuum](index.md) / createAncfShellCoupling

# createAncfShellCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell-coupling.ts#L91)

**Usage**

```ts
createAncfShellCoupling(world, shell, bindings)
```

Bind each listed massless probe by its current center. Several probes may share one body. The rigid world supplies their mass and inertia.

## Import

```ts
import { createAncfShellCoupling } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createAncfShellCoupling(world: World, shell: Model, bindings: readonly AncfShellBinding[]): AncfShellCoupling
```

## See Also

[`AncfShellBinding`](AncfShellBinding.md) · [`AncfShellCoupling`](AncfShellCoupling.md) · [`AncfShellCouplingOptions`](AncfShellCouplingOptions.md) · [`AncfShellCouplingReport`](AncfShellCouplingReport.md) · [`restoreAncfShellCoupling`](restoreAncfShellCoupling.md) · [`snapshotAncfShellCoupling`](snapshotAncfShellCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell-coupling.ts#L91)

<!-- END GENERATED -->
