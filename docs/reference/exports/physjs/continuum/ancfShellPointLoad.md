[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfShellPointLoad

# ancfShellPointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:586`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell.ts#L586)

**Usage**

```ts
ancfShellPointLoad(s, index, xi, eta, zeta, force)
```

Work-conjugate generalized load from a concentrated world force at a material point.

## Import

```ts
import { ancfShellPointLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ancfShellPointLoad(s: Model, index: number, xi: number, eta: number, zeta: number, force: readonly number[]): Float64Array<ArrayBufferLike>
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L586`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell.ts#L586)

<!-- END GENERATED -->
