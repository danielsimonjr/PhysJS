[PhysJS Reference](../../index.md) / [Continuum](index.md) / FluidCouplingReport

# FluidCouplingReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/fluid-boundary.ts#L62)

**Usage**

```ts
interface FluidCouplingReport
```

Pressure and velocity here refer to extrapolated marker values before integration.

## Import

```ts
import type { FluidCouplingReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FluidCouplingReport
```

## Public Members

<a id="member-loads"></a>
- `readonly loads: readonly FluidBoundaryLoad[]` — *Unverified: no doc comment*
<a id="member-pressure"></a>
- `readonly pressure: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`createFluidCoupling`](createFluidCoupling.md) · [`FluidBoundary`](FluidBoundary.md) · [`FluidBoundaryLoad`](FluidBoundaryLoad.md) · [`FluidCoupling`](FluidCoupling.md) · [`stepCoupledFluid`](stepCoupledFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-boundary.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/fluid-boundary.ts#L62)

<!-- END GENERATED -->
