[PhysJS Reference](../../index.md) / [Collision](index.md) / polyline3d

# polyline3d

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/terrain.ts#L164)

**Usage**

```ts
polyline3d(vertices, options?)
```

A 3-D polyline of zero-thickness `segment` colliders. Supply flat index pairs in `indices` or omit `indices` to connect consecutive vertices (optionally closed).

## Import

```ts
import { polyline3d } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function polyline3d(vertices: readonly NumericInput[], options?: SurfaceOptions & { readonly closed?: boolean; readonly indices?: NumericInput; }): ColliderDescriptor[]
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`heightfield2d`](heightfield2d.md) · [`Heightfield2dOptions`](Heightfield2dOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/terrain.ts#L164)

<!-- END GENERATED -->
