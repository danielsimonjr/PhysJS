[PhysJS Reference](../../index.md) / [Continuum](index.md) / restoreAncfShellCoupling

# restoreAncfShellCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:359`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell-coupling.ts#L359)

**Usage**

```ts
restoreAncfShellCoupling(world, shell, bytes)
```

Restore a trusted local snapshot into a compatible World and ANCF shell. Return the restored bindings, preserving offsets exactly across restarts.

## Import

```ts
import { restoreAncfShellCoupling } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function restoreAncfShellCoupling(world: World, shell: Model, bytes: Uint8Array | ArrayBuffer): AncfShellCoupling
```

## See Also

[`AncfShellBinding`](AncfShellBinding.md) · [`AncfShellCoupling`](AncfShellCoupling.md) · [`AncfShellCouplingOptions`](AncfShellCouplingOptions.md) · [`AncfShellCouplingReport`](AncfShellCouplingReport.md) · [`createAncfShellCoupling`](createAncfShellCoupling.md) · [`snapshotAncfShellCoupling`](snapshotAncfShellCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L359`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell-coupling.ts#L359)

<!-- END GENERATED -->
