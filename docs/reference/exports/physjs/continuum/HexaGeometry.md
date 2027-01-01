[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaGeometry

# HexaGeometry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/hexahedron.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/hexahedron.ts#L46)

**Usage**

```ts
interface HexaGeometry
```

Reference geometry and integration rule of a hexahedron.

## Import

```ts
import type { HexaGeometry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HexaGeometry
```

## Public Members

<a id="member-points"></a>
- `readonly points: Matrix` — Reference vertex positions relative to the first corner.
<a id="member-order"></a>
- `readonly order?: 2` — Order 2 indicates twelve physical edge nodes in addition to the corners.
<a id="member-dimensions"></a>
- `readonly dimensions?: Vec` — Reference axis lengths for local second derivatives of position, in metres.
<a id="member-reducedvolume"></a>
- `readonly reducedVolume?: number` — Reduced-rule integral of det J. The physical volume is always integrated exactly.
<a id="member-coefficients"></a>
- `readonly coefficients: Vec` — Bernstein coefficients of the reference determinant.
<a id="member-integration"></a>
- `readonly integration: readonly { coordinates: Vec; volume: number; gradients: Matrix; }[]` — *Unverified: no doc comment*

## See Also

[`hexaCurvature`](hexaCurvature.md) · [`hexaFaceForces`](hexaFaceForces.md) · [`hexaPoint`](hexaPoint.md) · [`hexaVolume`](hexaVolume.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/hexahedron.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/hexahedron.ts#L46)

<!-- END GENERATED -->
