[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShell3833Node

# AncfShell3833Node

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-shell.ts#L94)

**Usage**

```ts
interface AncfShell3833Node
```

Position, thickness gradient and second thickness derivative in world axes.

## Import

```ts
import type { AncfShell3833Node } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShell3833Node
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-gradientz"></a>
- `readonly gradientZ: readonly number[]` — *Unverified: no doc comment*
<a id="member-curvaturez"></a>
- `readonly curvatureZ: readonly number[]` — Second derivative with respect to thickness in inverse metres.
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Nine entries ordered position, gradientZ, curvatureZ.
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Translational force (N), gradient force (N m) and curvature force (N m²).
<a id="member-mass"></a>
- `readonly mass?: number` — *Unverified: no doc comment*

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Options`](AncfShell3833Options.md) · [`ancfShellContactResponse`](ancfShellContactResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-shell.ts#L94)

<!-- END GENERATED -->
