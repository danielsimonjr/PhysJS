[PhysJS Reference](../../index.md) / [Collision](index.md) / TriangleMeshBinding

# TriangleMeshBinding

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:199`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/terrain.ts#L199)

**Usage**

```ts
interface TriangleMeshBinding
```

Fixed index triples and face handles of an attached triangle mesh.

## Import

```ts
import type { TriangleMeshBinding } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TriangleMeshBinding
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-handles"></a>
- `readonly handles: readonly ColliderHandle[]` — *Unverified: no doc comment*
<a id="member-indices"></a>
- `readonly indices: readonly number[]` — *Unverified: no doc comment*
<a id="member-vertexcount"></a>
- `readonly vertexCount: number` — *Unverified: no doc comment*

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`HeightfieldOptions`](HeightfieldOptions.md) · [`setTerrainGeometry`](setTerrainGeometry.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L199`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/terrain.ts#L199)

<!-- END GENERATED -->
