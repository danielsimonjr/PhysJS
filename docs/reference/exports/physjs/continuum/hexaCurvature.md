[PhysJS Reference](../../index.md) / [Continuum](index.md) / hexaCurvature

# hexaCurvature

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/hexahedron.ts:353`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/hexahedron.ts#L353)

**Usage**

```ts
hexaCurvature(s, index)
```

Live views into the three curvature vectors, each containing the world xyz components of a local second derivative (1/m), its rate, and the conjugate applied and support loads (N m²). Use offset for prescribed displacements.

## Import

```ts
import { hexaCurvature } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function hexaCurvature(s: Mesh & Pick<Structure, 'load' | 'reaction'>, index: number): { offset: number; rr: { value: Float64Array<ArrayBufferLike>; rate: Float64Array<ArrayBufferLike>; load: Float64Array<ArrayBufferLike>; reaction: Float64Array<ArrayBufferLike>; }; ss: { value: Float64Array<ArrayBufferLike>; rate: Float64Array<ArrayBufferLike>; load: Float64Array<ArrayBufferLike>; reaction: Float64Array<ArrayBufferLike>; }; tt: { value: Float64Array<ArrayBufferLike>; rate: Float64Array<ArrayBufferLike>; load: Float64Array<ArrayBufferLike>; reaction: Float64Array<ArrayBufferLike>; }; }
```

## See Also

[`hexaFaceForces`](hexaFaceForces.md) · [`HexaGeometry`](HexaGeometry.md) · [`hexaPoint`](hexaPoint.md) · [`hexaVolume`](hexaVolume.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/hexahedron.ts#L353`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/hexahedron.ts#L353)

<!-- END GENERATED -->
