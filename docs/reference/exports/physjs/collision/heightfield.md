[PhysJS Reference](../../index.md) / [Collision](index.md) / heightfield

# heightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:300`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/terrain.ts#L300)

**Usage**

```ts
heightfield(heights, options)
```

Triangulate a rectangular row-major grid. Columns run along +x, rows along +z. `NaN` samples and `holes[z][x] === true` omit the affected cell(s).

## Import

```ts
import { heightfield } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function heightfield(heights: readonly NumericInput[], options?: HeightfieldOptions): ColliderDescriptor[]
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield2d`](heightfield2d.md) · [`Heightfield2dOptions`](Heightfield2dOptions.md) · [`HeightfieldOptions`](HeightfieldOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L300`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/terrain.ts#L300)

<!-- END GENERATED -->
