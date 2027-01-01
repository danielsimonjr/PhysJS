[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparseAncfShell

# stepSparseAncfShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:734`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L734)

**Usage**

```ts
stepSparseAncfShell(s, dt, options?)
```

Implicit Euler with sparse LU.

## Import

```ts
import { stepSparseAncfShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparseAncfShell(s: SparseAncfShell, dt: number, options?: SparseSpatialSolverOptions): { linear: SpatialLinearReport[]; iterations: number; backtracks: number; residual: number; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L734`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L734)

<!-- END GENERATED -->
