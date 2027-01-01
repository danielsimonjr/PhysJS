[PhysJS Reference](../../index.md) / [Continuum](index.md) / FluidBoundary

# FluidBoundary

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-boundary.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/fluid-boundary.ts#L24)

**Usage**

```ts
interface FluidBoundary
```

Attach a no-slip boundary to a body's original frame, before automatic recentering.

## Import

```ts
import type { FluidBoundary } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FluidBoundary<Body = BodyHandle>
```

## Public Members

<a id="member-body"></a>
- `readonly body: Body` — *Unverified: no doc comment*
<a id="member-markers"></a>
- `readonly markers: FluidMarkerShape` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset?: readonly number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: readonly number[]` — Local unit quaternion in wxyz order.
<a id="member-acceleration"></a>
- `readonly acceleration?: readonly number[]` — First-step world-frame centre acceleration in m/s². Defaults to zero.
<a id="member-angularacceleration"></a>
- `readonly angularAcceleration?: readonly number[]` — First-step world-frame angular acceleration in rad/s².

## See Also

[`createFluidCoupling`](createFluidCoupling.md) · [`FluidBoundaryLoad`](FluidBoundaryLoad.md) · [`FluidCoupling`](FluidCoupling.md) · [`FluidCouplingReport`](FluidCouplingReport.md) · [`stepCoupledFluid`](stepCoupledFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-boundary.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/fluid-boundary.ts#L24)

<!-- END GENERATED -->
