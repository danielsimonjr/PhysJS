[PhysJS Reference](../../index.md) / [Collision](index.md) / SurfaceOptions

# SurfaceOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/terrain.ts#L21)

**Usage**

```ts
type SurfaceOptions
```

Shared settings for collision surfaces.

## Import

```ts
import type { SurfaceOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SurfaceOptions = Omit<
  ColliderDescriptor,
  | 'shape'
  | 'offset'
  | 'rotation'
  | 'density'
  | 'contributesMass'
  | 'ghostBefore'
  | 'ghostAfter'
  | 'oneSided'
  | 'cornerPolicy'
>;
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`HeightfieldOptions`](HeightfieldOptions.md) · [`setTerrainGeometry`](setTerrainGeometry.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/terrain.ts#L21)

<!-- END GENERATED -->
