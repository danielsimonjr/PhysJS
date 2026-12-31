[PhysJS Reference](../../index.md) / [Tires](index.md) / ChronoFialaModel

# ChronoFialaModel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/chrono-fiala.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/chrono-fiala.ts#L10)

**Usage**

```ts
interface ChronoFialaModel
```

Steady-state ChFialaTire convention. Keep separate from the regularized 'fiala' law, which has a grip disk and dimensionless rolling resistance.

## Import

```ts
import type { ChronoFialaModel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ChronoFialaModel
```

## Public Members

<a id="member-model"></a>
- `readonly model: "chronoFiala"` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — Unloaded tread width (m).
<a id="member-radialstiffness"></a>
- `readonly radialStiffness: number` — Radial stiffness (N/m) used in the absence of a table.
<a id="member-verticalcurve"></a>
- `readonly verticalCurve?: readonly Pair[]` — Deflection (m) and force (N) from zero. The last slope continues above the table.
<a id="member-rollinglever"></a>
- `readonly rollingLever: number` — Normal force times this length (m) sets the rolling torque magnitude.
<a id="member-longitudinalstiffness"></a>
- `readonly longitudinalStiffness: number` — Initial pure-slip slopes in N and N/rad.
<a id="member-lateralstiffness"></a>
- `readonly lateralStiffness: number` — *Unverified: no doc comment*
<a id="member-minfriction"></a>
- `readonly minFriction: number` — Sliding and peak coefficients at the calibration road friction.
<a id="member-maxfriction"></a>
- `readonly maxFriction: number` — *Unverified: no doc comment*
<a id="member-referencefriction"></a>
- `readonly referenceFriction: number` — *Unverified: no doc comment*

## See Also

[`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`loadFialaTireJson`](loadFialaTireJson.md) · [`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`estimateTMsimpleTire`](estimateTMsimpleTire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-fiala.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/chrono-fiala.ts#L10)

<!-- END GENERATED -->
