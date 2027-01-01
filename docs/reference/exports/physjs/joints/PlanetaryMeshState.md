[PhysJS Reference](../../index.md) / [Joints](index.md) / PlanetaryMeshState

# PlanetaryMeshState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/planetary.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/planetary.ts#L21)

**Usage**

```ts
interface PlanetaryMeshState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { PlanetaryMeshState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanetaryMeshState
```

## Public Members

<a id="member-displacement"></a>
- `readonly displacement: number` — Relative angle (rad) and speed (rad/s), referred to the last port.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-deflection"></a>
- `readonly deflection: number` — Signed compression beyond the clearance in radians.
<a id="member-elasticenergy"></a>
- `readonly elasticEnergy: number` — *Unverified: no doc comment*
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — Instantaneous constitutive dissipation in W, excluding impacts and integration losses.
<a id="member-tangentialforce"></a>
- `readonly tangentialForce?: number` — Signed force on the mating tooth in N, when pitchRadius is specified.

## See Also

[`addPlanetary`](addPlanetary.md) · [`getPlanetaryState`](getPlanetaryState.md) · [`PlanetaryDescriptor`](PlanetaryDescriptor.md) · [`PlanetaryMesh`](PlanetaryMesh.md) · [`PlanetaryState`](PlanetaryState.md) · [`removePlanetary`](removePlanetary.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/planetary.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/planetary.ts#L21)

<!-- END GENERATED -->
