[PhysJS Reference](../../index.md) / [Joints](index.md) / PlanetaryDescriptor

# PlanetaryDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/planetary.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/planetary.ts#L34)

**Usage**

```ts
interface PlanetaryDescriptor
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { PlanetaryDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanetaryDescriptor<Port = string>
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-ports"></a>
- `readonly ports: readonly (Port | { readonly fixed: true; })[]` — Carrier, first wheel and second wheel. Ground at most one port with { fixed:true }.
<a id="member-ratios"></a>
- `readonly ratios?: NumericInput` — Balanced coefficients of the velocity equation. Defaults to [-2,1,1].
<a id="member-ordinaryratio"></a>
- `readonly ordinaryRatio?: number` — Alternative second/first wheel speed ratio with stationary carrier.
<a id="member-avoidphasedrift"></a>
- `readonly avoidPhaseDrift?: boolean` — Preserve the phase at assembly as well as the speed relation. Default true.
<a id="member-bearingdamping"></a>
- `readonly bearingDamping?: NumericInput` — Two viscous bearing coefficients in N m s/rad, one per wheel relative to the carrier. Drag acts even during free tooth travel.
<a id="member-mesh"></a>
- `readonly mesh?: PlanetaryMesh` — Optional clearance and tooth compliance. Requires assembly phase tracking.

## See Also

[`addPlanetary`](addPlanetary.md) · [`getPlanetaryState`](getPlanetaryState.md) · [`PlanetaryMesh`](PlanetaryMesh.md) · [`PlanetaryMeshState`](PlanetaryMeshState.md) · [`PlanetaryState`](PlanetaryState.md) · [`removePlanetary`](removePlanetary.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/planetary.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/planetary.ts#L34)

<!-- END GENERATED -->
