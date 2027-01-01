[PhysJS Reference](../../index.md) / [Continuum](index.md) / hexaFaceForces

# hexaFaceForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/hexahedron.ts:402`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/hexahedron.ts#L402)

**Usage**

```ts
hexaFaceForces(s, index, face, traction)
```

Integrate a pressure (positive inward) or global traction vector over a reference face with 3×3 Gauss points (5×5 for quadratic bricks). Faces 0–5 correspond to −r,+r, −s,+s,−t,+t. The result uses local connectivity order, xyz triples, including the nine generalized loads when curvature is enabled.

## Import

```ts
import { hexaFaceForces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function hexaFaceForces(s: Mesh, index: number, face: number, traction: number | Vec | ((position: Vec) => number | Vec)): Float64Array<ArrayBufferLike>
```

## See Also

[`hexaCurvature`](hexaCurvature.md) · [`HexaGeometry`](HexaGeometry.md) · [`hexaPoint`](hexaPoint.md) · [`hexaVolume`](hexaVolume.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/hexahedron.ts#L402`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/hexahedron.ts#L402)

<!-- END GENERATED -->
