[PhysJS Reference](../../index.md) / [Continuum](index.md) / FrameInput

# FrameInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:103`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/frame.ts#L103)

**Usage**

```ts
interface FrameInput
```

Mixed conventional and fully populated sections, including directional damping.

## Import

```ts
import type { FrameInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FrameInput
```

## Public Members

<a id="member-elements"></a>
- `readonly elements: readonly (FpmFrameElement | FrameBeamElement)[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly FrameNode[]` — *Unverified: no doc comment*

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`fpmShapeFunctions`](fpmShapeFunctions.md) · [`Frame`](Frame.md) · [`FrameBeamElement`](FrameBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L103`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/frame.ts#L103)

<!-- END GENERATED -->
