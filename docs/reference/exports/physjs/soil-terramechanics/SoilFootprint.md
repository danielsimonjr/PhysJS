[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilFootprint

# SoilFootprint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:109`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L109)

**Usage**

```ts
interface SoilFootprint
```

Bottom surface in body coordinates. Velocity adds local tread motion to rigid motion.

## Import

```ts
import type { SoilFootprint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilFootprint
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-shear"></a>
- `readonly shear?: SoilContactShear` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — *Unverified: no doc comment*
<a id="member-yaw"></a>
- `readonly yaw?: number` — Rotation around +Y in radians, positive toward +X from +Z.
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L109`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L109)

<!-- END GENERATED -->
