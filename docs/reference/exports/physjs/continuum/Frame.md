[PhysJS Reference](../../index.md) / [Continuum](index.md) / Frame

# Frame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:121`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/frame.ts#L121)

**Usage**

```ts
interface Frame
```

Assembled frame system and its current state.

## Import

```ts
import type { Frame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Frame
```

## Public Members

<a id="member-type"></a>
- `readonly type: "frame"` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly BeamData[]` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: Matrix` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Matrix` — *Unverified: no doc comment*
<a id="member-dampingmatrix"></a>
- `readonly dampingMatrix?: Matrix` — Assembled directional section damping. Excludes mass-proportional damping.
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — Undeformed xyz positions, one triple per node.
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — Six components per node, translations followed by rotations.
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`fpmShapeFunctions`](fpmShapeFunctions.md) · [`FrameBeamElement`](FrameBeamElement.md) · [`frameEnergy`](frameEnergy.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L121`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/frame.ts#L121)

<!-- END GENERATED -->
