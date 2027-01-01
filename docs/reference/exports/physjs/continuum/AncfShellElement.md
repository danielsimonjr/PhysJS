[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellElement

# AncfShellElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-shell.ts#L119)

**Usage**

```ts
interface AncfShellElement
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellElement
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Counter-clockwise corners A–D, followed for 3833 by AB, BC, CD and DA edge nodes.
<a id="member-lengthx"></a>
- `readonly lengthX: number` — Nominal material dimensions in metres.
<a id="member-lengthy"></a>
- `readonly lengthY: number` — *Unverified: no doc comment*
<a id="member-layers"></a>
- `readonly layers: readonly AncfShellLayer[]` — From negative to positive material Z.
<a id="member-midsurfaceoffset"></a>
- `readonly midsurfaceOffset?: number` — Signed shift of the complete laminate from the nodal surface, in metres.
<a id="member-formulation"></a>
- `readonly formulation?: "chrono-10" | "section"` — Local section axes and physical ply positions (default), or Chrono 10 replay.
<a id="member-integration"></a>
- `readonly integration?: "full" | "standard"` — Standard and full stations per ply are 2³ and 3³ for 3423, 4×4×2 and 7×7×3 for 3443, 3×3×2 and 5×5×5 for 3833.
<a id="member-followerpressure"></a>
- `readonly followerPressure?: number` — Uniform follower pressure in Pa at the stack center.
<a id="member-pressurearea"></a>
- `readonly pressureArea?: "reference" | "current"` — *Unverified: no doc comment*
<a id="member-pressurenormal"></a>
- `readonly pressureNormal?: "geometric" | "director"` — *Unverified: no doc comment*
<a id="member-pressureorder"></a>
- `readonly pressureOrder?: 1 | 2 | 3 | 4 | 5 | 7` — *Unverified: no doc comment*

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-shell.ts#L119)

<!-- END GENERATED -->
