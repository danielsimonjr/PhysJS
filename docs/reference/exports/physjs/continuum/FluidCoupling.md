[PhysJS Reference](../../index.md) / [Continuum](index.md) / FluidCoupling

# FluidCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/fluid-boundary.ts#L37)

**Usage**

```ts
interface FluidCoupling
```

A coupled world and one fluid domain. Acceleration estimates persist across steps.

## Import

```ts
import type { FluidCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FluidCoupling
```

## Public Members

<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-fluid"></a>
- `readonly fluid: Fluid` — *Unverified: no doc comment*
<a id="member-boundaries"></a>
- `readonly boundaries: readonly { readonly body: BodyHandle; readonly points: readonly (readonly number[])[]; }[]` — *Unverified: no doc comment*
<a id="member-acceleration"></a>
- `readonly acceleration: Float64Array<ArrayBufferLike>` — Six components per binding, centre acceleration then angular acceleration.

## See Also

[`createFluidCoupling`](createFluidCoupling.md) · [`FluidBoundary`](FluidBoundary.md) · [`FluidBoundaryLoad`](FluidBoundaryLoad.md) · [`FluidCouplingReport`](FluidCouplingReport.md) · [`stepCoupledFluid`](stepCoupledFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-boundary.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/fluid-boundary.ts#L37)

<!-- END GENERATED -->
