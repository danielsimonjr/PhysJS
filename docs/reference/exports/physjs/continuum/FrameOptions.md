[PhysJS Reference](../../index.md) / [Continuum](index.md) / FrameOptions

# FrameOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/frame.ts#L94)

**Usage**

```ts
interface FrameOptions
```

Geometry, loads and constraints of a frame.

## Import

```ts
import type { FrameOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FrameOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly FrameNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly FrameBeamElement[]` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`fpmShapeFunctions`](fpmShapeFunctions.md) · [`Frame`](Frame.md) · [`FrameBeamElement`](FrameBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/frame.ts#L94)

<!-- END GENERATED -->
