[PhysJS Reference](../../index.md) / [Continuum](index.md) / FrameNode

# FrameNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/frame.ts#L23)

**Usage**

```ts
interface FrameNode
```

Node of a structural frame.

## Import

```ts
import type { FrameNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FrameNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Restrain translations x, y, z followed by rotations about x, y, z.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — World force (N) followed by moment (N m).
<a id="member-mass"></a>
- `readonly mass?: number` — Optional point mass (kg) and principal moments about world axes (kg m²).
<a id="member-inertia"></a>
- `readonly inertia?: readonly number[]` — *Unverified: no doc comment*

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`fpmShapeFunctions`](fpmShapeFunctions.md) · [`Frame`](Frame.md) · [`FrameBeamElement`](FrameBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/frame.ts#L23)

<!-- END GENERATED -->
