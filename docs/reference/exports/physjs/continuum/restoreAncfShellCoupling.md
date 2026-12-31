[PhysJS Reference](../../index.md) / [Continuum](index.md) / restoreAncfShellCoupling

# restoreAncfShellCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-coupling.ts:359`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-coupling.ts#L359)

**Usage**

```ts
restoreAncfShellCoupling(world, shell, bytes)
```

Restore a trusted local snapshot into a compatible World and ANCF shell. Return the restored bindings, preserving offsets exactly across restarts.

## Import

```ts
import { restoreAncfShellCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function restoreAncfShellCoupling(world: World, shell: Model, bytes: Uint8Array | ArrayBuffer): AncfShellCoupling
```

## See Also

[`AncfShellBinding`](AncfShellBinding.md) · [`AncfShellCoupling`](AncfShellCoupling.md) · [`AncfShellCouplingOptions`](AncfShellCouplingOptions.md) · [`AncfShellCouplingReport`](AncfShellCouplingReport.md) · [`createAncfShellCoupling`](createAncfShellCoupling.md) · [`snapshotAncfShellCoupling`](snapshotAncfShellCoupling.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-coupling.ts#L359`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-coupling.ts#L359)

<!-- END GENERATED -->
