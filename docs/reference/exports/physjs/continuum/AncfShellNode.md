[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellNode

# AncfShellNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-shell.ts#L80)

**Usage**

```ts
interface AncfShellNode
```

Position followed by three dimensionless material derivatives, all in world axes.

## Import

```ts
import type { AncfShellNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-gradientx"></a>
- `readonly gradientX: readonly number[]` — *Unverified: no doc comment*
<a id="member-gradienty"></a>
- `readonly gradientY: readonly number[]` — *Unverified: no doc comment*
<a id="member-gradientz"></a>
- `readonly gradientZ: readonly number[]` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Twelve entries, ordered position, gradientX, gradientY, gradientZ.
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Translational force (N) and conjugate gradient forces (N m).
<a id="member-mass"></a>
- `readonly mass?: number` — *Unverified: no doc comment*

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-shell.ts#L80)

<!-- END GENERATED -->
