[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfShellContactResponse

# ancfShellContactResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:674`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L674)

**Usage**

```ts
ancfShellContactResponse(s, u?, dt?, velocity?)
```

Combined shell and probe contact load. Passing a time step enables friction and damping and differentiates with dv = du/dt.

## Import

```ts
import { ancfShellContactResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfShellContactResponse(s: AncfShell, u?: Float64Array<ArrayBufferLike>, dt?: number, velocity?: Float64Array<ArrayBufferLike>): { points: AncfShellContactPoint[]; load: Float64Array<ArrayBufferLike>; pressureEnergy: number; dampingPower: number; frictionPower: number; tangent: number[][]; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L674`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L674)

<!-- END GENERATED -->
