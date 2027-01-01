[PhysJS Reference](../../index.md) / [Continuum](index.md) / Fluid

# Fluid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/fluid.ts#L30)

**Usage**

```ts
interface Fluid
```

Particle state for the fluid simulation.

## Import

```ts
import type { Fluid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fluid
```

## Public Members

<a id="member-type"></a>
- `readonly type: "fluid"` — *Unverified: no doc comment*
<a id="member-particlemass"></a>
- `readonly particleMass: number` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-restdensity"></a>
- `readonly restDensity: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-viscosity"></a>
- `readonly viscosity: number` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity: readonly number[]` — *Unverified: no doc comment*
<a id="member-bounds"></a>
- `readonly bounds?: Required<FluidBounds>` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: Float64Array<ArrayBufferLike>` — Flat xyz triples.
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-pressure"></a>
- `readonly pressure: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createFluid`](createFluid.md) · [`FluidBounds`](FluidBounds.md) · [`FluidOptions`](FluidOptions.md) · [`fluidTimeStep`](fluidTimeStep.md) · [`stepFluid`](stepFluid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/fluid.ts#L30)

<!-- END GENERATED -->
