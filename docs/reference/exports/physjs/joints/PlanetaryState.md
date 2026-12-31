[PhysJS Reference](../../index.md) / [Joints](index.md) / PlanetaryState

# PlanetaryState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/planetary.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/planetary.ts#L51)

**Usage**

```ts
interface PlanetaryState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { PlanetaryState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanetaryState
```

## Public Members

<a id="member-ratios"></a>
- `readonly ratios: number[]` — *Unverified: no doc comment*
<a id="member-phase"></a>
- `readonly phase: number` — Assembly phase, current phase error and speed error in the authored equation.
<a id="member-error"></a>
- `readonly error: number` — *Unverified: no doc comment*
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-positions"></a>
- `readonly positions: number[]` — *Unverified: no doc comment*
<a id="member-speeds"></a>
- `readonly speeds: number[]` — *Unverified: no doc comment*
<a id="member-impulses"></a>
- `readonly impulses: number[]` — Signed port angular impulses (N m s) and torques (N m), including any grounded port.
<a id="member-torques"></a>
- `readonly torques: number[]` — *Unverified: no doc comment*
<a id="member-bearings"></a>
- `readonly bearings?: { readonly impulses: number[]; readonly torques: number[]; readonly power: number; }` — Bearing-only part of total port reactions and instantaneous loss in W.
<a id="member-mesh"></a>
- `readonly mesh?: PlanetaryMeshState` — *Unverified: no doc comment*

## See Also

[`addPlanetary`](addPlanetary.md) · [`getPlanetaryState`](getPlanetaryState.md) · [`PlanetaryDescriptor`](PlanetaryDescriptor.md) · [`PlanetaryMesh`](PlanetaryMesh.md) · [`PlanetaryMeshState`](PlanetaryMeshState.md) · [`removePlanetary`](removePlanetary.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/planetary.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/planetary.ts#L51)

<!-- END GENERATED -->
