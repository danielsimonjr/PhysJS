[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfShellContactResponse

# sparseAncfShellContactResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:684`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell.ts#L684)

**Usage**

```ts
sparseAncfShellContactResponse(s, u, dt, velocity)
```

Combined shell and probe contact load and its sparse derivative.

## Import

```ts
import { sparseAncfShellContactResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function sparseAncfShellContactResponse(s: SparseAncfShell, u?: Float64Array<ArrayBufferLike>, dt?: number, velocity?: Float64Array<ArrayBufferLike>): { tangent: CsrMatrix; points: AncfShellContactPoint[]; load: Float64Array<ArrayBufferLike>; pressureEnergy: number; dampingPower: number; frictionPower: number; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L684`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-shell.ts#L684)

<!-- END GENERATED -->
