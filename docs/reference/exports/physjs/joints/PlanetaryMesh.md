[PhysJS Reference](../../index.md) / [Joints](index.md) / PlanetaryMesh

# PlanetaryMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/planetary.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/planetary.ts#L10)

**Usage**

```ts
interface PlanetaryMesh
```

Tooth law referred to the second wheel (last port).

## Import

```ts
import type { PlanetaryMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanetaryMesh
```

## Public Members

<a id="member-stiffness"></a>
- `readonly stiffness?: number` — Torsional stiffness in N m/rad. Omit for hard flanks with clearance.
<a id="member-damping"></a>
- `readonly damping?: number` — Viscous damping in N m s/rad for compliant teeth. Default zero.
<a id="member-backlash"></a>
- `readonly backlash?: number` — Angular clearance on either side of the assembly phase, in radians.
<a id="member-pitchradius"></a>
- `readonly pitchRadius?: number` — Optional pitch radius in metres for tangential force readback.

## See Also

[`addPlanetary`](addPlanetary.md) · [`getPlanetaryState`](getPlanetaryState.md) · [`PlanetaryDescriptor`](PlanetaryDescriptor.md) · [`PlanetaryMeshState`](PlanetaryMeshState.md) · [`PlanetaryState`](PlanetaryState.md) · [`removePlanetary`](removePlanetary.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/planetary.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/planetary.ts#L10)

<!-- END GENERATED -->
