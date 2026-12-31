[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShell3423Node

# AncfShell3423Node

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:157`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-shell.ts#L157)

**Usage**

```ts
interface AncfShell3423Node
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShell3423Node } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShell3423Node
```

## Public Members

<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Six restraints in position then gradientZ order.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Translational forces (N) then conjugate director loads (N m).
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — *Unverified: no doc comment*
<a id="member-gradientz"></a>
- `readonly gradientZ: readonly number[]` — *Unverified: no doc comment*

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md) · [`ancfShellContactResponse`](ancfShellContactResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L157`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-shell.ts#L157)

<!-- END GENERATED -->
