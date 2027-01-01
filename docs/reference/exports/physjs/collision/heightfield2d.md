[PhysJS Reference](../../index.md) / [Collision](index.md) / heightfield2d

# heightfield2d

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:219`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/terrain.ts#L219)

**Usage**

```ts
heightfield2d(heights, options)
```

Construct 2D terrain segments from a 1D height sample array along +x. `NaN` heights and `holes[i] === true` omit the affected segment(s). When `oneSided: true`, segments are wound right-to-left so their solid front faces +Y, and intact interior vertices receive ghost neighbours (broken cleanly at holes).

## Import

```ts
import { heightfield2d } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function heightfield2d(heights: NumericInput, options?: Heightfield2dOptions): ColliderDescriptor[]
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`Heightfield2dOptions`](Heightfield2dOptions.md) · [`HeightfieldOptions`](HeightfieldOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L219`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/terrain.ts#L219)

<!-- END GENERATED -->
