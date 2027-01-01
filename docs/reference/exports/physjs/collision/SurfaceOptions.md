[PhysJS Reference](../../index.md) / [Collision](index.md) / SurfaceOptions

# SurfaceOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/terrain.ts#L24)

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
  | 'userData'
>;
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`heightfield2d`](heightfield2d.md) · [`Heightfield2dOptions`](Heightfield2dOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/terrain.ts#L24)

<!-- END GENERATED -->
