[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaGeometry

# HexaGeometry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/hexahedron.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/hexahedron.ts#L37)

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
- Source [`functions/src/continuum/hexahedron.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/hexahedron.ts#L37)

<!-- END GENERATED -->
