[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilContact

# SoilContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/soil.ts#L119)

**Usage**

```ts
interface SoilContact
```

Interaction between a collider and the soil.

## Import

```ts
import type { SoilContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilContact
```

## Public Members

<a id="member-force"></a>
- `force: number[]` — Resultant world force in N, including traction.
<a id="member-torque"></a>
- `torque: number[]` — Moment in N m about the body origin or prescribed footprint center.
<a id="member-point"></a>
- `point: number[]` — World pressure centroid, falling back to footprint center out of contact.
<a id="member-normal"></a>
- `normal: number[]` — Reaction direction of the vertical soil columns.
<a id="member-normalforce"></a>
- `normalForce: number` — *Unverified: no doc comment*
<a id="member-area"></a>
- `area: number` — Horizontal area in contact, m².
<a id="member-pressure"></a>
- `pressure: number` — Mean pressure in Pa and mean sinkage in m over contact.
<a id="member-sinkage"></a>
- `sinkage: number` — *Unverified: no doc comment*

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/soil.ts#L119)

<!-- END GENERATED -->
