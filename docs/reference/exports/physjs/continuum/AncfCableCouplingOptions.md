[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableCouplingOptions

# AncfCableCouplingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-coupling.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-coupling.ts#L45)

**Usage**

```ts
interface AncfCableCouplingOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableCouplingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableCouplingOptions
```

## Public Members

<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Rigid trial stepper. Defaults to step. Also accepts createWasmStepper().
<a id="member-iteration"></a>
- `readonly iteration?: "fixed-point" | "secant"` — Inverse-secant acceleration is the default for node links. Sphere-only contact retains the relaxed force iteration.
<a id="member-newton"></a>
- `readonly newton?: Omit<SparseSolidSolverOptions, "steps">` — Implicit cable solve settings. Sparse dynamics with probes use LU.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Force iteration controls. Defaults to 24 passes and relaxation 1.
<a id="member-relaxation"></a>
- `readonly relaxation?: number` — *Unverified: no doc comment*
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Relative tolerance and absolute floors in N and N m.
<a id="member-forcetolerance"></a>
- `readonly forceTolerance?: number` — *Unverified: no doc comment*
<a id="member-torquetolerance"></a>
- `readonly torqueTolerance?: number` — *Unverified: no doc comment*

## See Also

[`AncfCableBinding`](AncfCableBinding.md) · [`AncfCableCoupling`](AncfCableCoupling.md) · [`AncfCableCouplingReport`](AncfCableCouplingReport.md) · [`createAncfCableCoupling`](createAncfCableCoupling.md) · [`createAncfCableFrameCoupling`](createAncfCableFrameCoupling.md) · [`stepCoupledAncfCable`](stepCoupledAncfCable.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-coupling.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-coupling.ts#L45)

<!-- END GENERATED -->
