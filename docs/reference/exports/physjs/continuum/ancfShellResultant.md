[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfShellResultant

# ancfShellResultant

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:630`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell.ts#L630)

**Usage**

```ts
ancfShellResultant(s, load?, about?, u?)
```

Reduce a generalized load to a world force and moment about a point. Defaults to support reactions at the current pose about the world origin.

## Import

```ts
import { ancfShellResultant } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfShellResultant(s: Model, load?: Float64Array<ArrayBufferLike>, about?: readonly number[], u?: Float64Array<ArrayBufferLike>): { force: number[]; moment: number[]; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L630`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell.ts#L630)

<!-- END GENERATED -->
