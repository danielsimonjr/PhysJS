[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamDamping

# SpatialBeamDamping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-damping.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/beam-damping.ts#L54)

**Usage**

```ts
interface SpatialBeamDamping
```

The instantaneous damping operator in world coordinates, including constrained controls. The mass-proportional term is separate.

## Import

```ts
import type { SpatialBeamDamping } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamDamping<T>
```

## Public Members

<a id="member-internal"></a>
- `readonly internal: Float64Array<ArrayBufferLike>` — Internal resistance. The physical force on the beam is its negative.
<a id="member-velocitytangent"></a>
- `readonly velocityTangent: T` — Derivative of internal resistance at fixed pose.
<a id="member-configurationtangent"></a>
- `readonly configurationTangent: T` — Derivative at fixed world rate, using left rotation increments.
<a id="member-power"></a>
- `readonly power: number` — Signed mechanical power lost, W. Can be negative with the velocity-gradient rule or native bushing force arms.
<a id="member-stations"></a>
- `readonly stations: BeamDampingStation[]` — *Unverified: no doc comment*

## See Also

[`BeamDampingStation`](BeamDampingStation.md) · [`cosseratDampingResponse`](cosseratDampingResponse.md) · [`CosseratDampingResponse`](CosseratDampingResponse-interface-2.md) · [`spatialBeamDamping`](spatialBeamDamping.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-damping.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/beam-damping.ts#L54)

<!-- END GENERATED -->
