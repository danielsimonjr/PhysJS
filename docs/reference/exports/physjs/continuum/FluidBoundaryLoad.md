[PhysJS Reference](../../index.md) / [Continuum](index.md) / FluidBoundaryLoad

# FluidBoundaryLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:49`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/fluid-boundary.ts#L49)

**Usage**

```ts
interface FluidBoundaryLoad
```

Marker reactions on each rigid boundary at the start of a step.

## Import

```ts
import type { FluidBoundaryLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FluidBoundaryLoad
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: readonly number[]` — Total reaction in N, also reported on prescribed and fixed surfaces.
<a id="member-torque"></a>
- `readonly torque: readonly number[]` — Torque about the centre of mass in world axes, N m.
<a id="member-first"></a>
- `readonly first: number` — Index of the first marker in the report.
<a id="member-count"></a>
- `readonly count: number` — Zero when the body is disabled.

## See Also

[`createFluidCoupling`](createFluidCoupling.md) · [`FluidBoundary`](FluidBoundary.md) · [`FluidCoupling`](FluidCoupling.md) · [`FluidCouplingReport`](FluidCouplingReport.md) · [`stepCoupledFluid`](stepCoupledFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-boundary.ts#L49`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/fluid-boundary.ts#L49)

<!-- END GENERATED -->
