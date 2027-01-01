[PhysJS Reference](../../index.md) / [Core Types](index.md) / WorldOptions

# WorldOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/world.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/types/world.ts#L18)

**Usage**

```ts
interface WorldOptions
```

What `createWorld` takes.

## Import

```ts
import type { WorldOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WorldOptions
```

## Public Members

<a id="member-dims"></a>
- `dims: 2 | 3` — World dimension: 3, or 2 for the plane z = 0 of the same engine (vectors are `[x, y]`).
<a id="member-gravity"></a>
- `gravity?: NumericInput` — Gravity, m/s^2 (`[gx, gy]` in 2-D). Defaults to MathTS standard gravity along -up.
<a id="member-integrator"></a>
- `integrator?: "semi-implicit-euler" | "angular-momentum" | "gyroscopic-euler"` — Integrator name. Defaults to `WORLD_DEFAULTS.integrator`.
<a id="member-solver"></a>
- `solver?: Partial<NonNullable<SolverDefaults & { readonly contactStiffness?: number; readonly contactDamping?: number; readonly recycleContacts?: boolean; readonly cacheContactSimplices?: boolean; readonly contactRecycleDistance?: number; readonly broadphase?: "sweep" | "tree"; readonly frictionModel?: "coulomb" | "compression" | "cone"; readonly contactForceModel?: "hertz" | "hooke" | "flores"; readonly tangentialDisplacementModel?: "none" | "oneStep" | "multiStep"; readonly adhesionModel?: "constant" | "dmt"; readonly characteristicImpactVelocity?: number; readonly characteristicRadius?: number; readonly maxLinearSpeed?: number; readonly hitSpeedThreshold?: number; readonly warmStart: boolean; readonly sleeping: boolean; }>>` — Overrides for this world's contact solver, joints and sleeping.
<a id="member-initialbodycapacity"></a>
- `initialBodyCapacity?: number` — Bodies the store holds before it first grows. A positive integer.

## See Also

[`World`](World.md) · [`Aabb`](Aabb.md) · [`BodyDescriptor`](BodyDescriptor.md) · [`BodyEvent`](BodyEvent.md) · [`BodyHandle`](BodyHandle.md) · [`BodySolverOptions`](BodySolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/world.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/types/world.ts#L18)

<!-- END GENERATED -->
