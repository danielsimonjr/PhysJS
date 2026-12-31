[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftSkinBuffers

# SoftSkinBuffers

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-skin.ts#L11)

**Usage**

```ts
interface SoftSkinBuffers
```

Buffers for the deformed skin geometry.

## Import

```ts
import type { SoftSkinBuffers } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftSkinBuffers
```

## Public Members

<a id="member-topologyversion"></a>
- `readonly topologyVersion: number` — *Unverified: no doc comment*
<a id="member-positions"></a>
- `readonly positions: Float32Array<ArrayBufferLike>` — World-space vectors, tightly packed with one XY or XYZ tuple per vertex.
<a id="member-velocities"></a>
- `readonly velocities: Float32Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-normals"></a>
- `readonly normals: Float32Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-indices"></a>
- `readonly indices: Uint32Array<ArrayBufferLike>` — Only surviving primitives. elementIds maps draw order to original primitive IDs.
<a id="member-elementids"></a>
- `readonly elementIds: Uint32Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-activevertices"></a>
- `readonly activeVertices: Uint8Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-closed"></a>
- `readonly closed: boolean` — *Unverified: no doc comment*

## See Also

[`applySoftSkinForce`](applySoftSkinForce.md) · [`applySoftSkinImpulse`](applySoftSkinImpulse.md) · [`sampleSoftSkin`](sampleSoftSkin.md) · [`SoftSkinPoint`](SoftSkinPoint.md) · [`softSkinVertex`](softSkinVertex.md) · [`updateSoftSkin`](updateSoftSkin.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-skin.ts#L11)

<!-- END GENERATED -->
