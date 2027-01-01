[PhysJS Reference](../../index.md) / [Tires](index.md) / Pac02Model

# Pac02Model

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/pac02.ts:162`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/pac02.ts#L162)

**Usage**

```ts
interface Pac02Model
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Pac02Model } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Pac02Model
```

## Public Members

<a id="member-model"></a>
- `readonly model: "pac02"` — *Unverified: no doc comment*
<a id="member-usemode"></a>
- `readonly useMode?: 0 | 1 | 2 | 3 | 4` — 0 vertical, 1 longitudinal, 2 lateral, 3 both pure, 4 combined (default).
<a id="member-combination"></a>
- `readonly combination?: "ellipse" | "weighted"` — Combined-slip force reduction. Defaults to the friction ellipse.
<a id="member-relaxation"></a>
- `readonly relaxation?: "backwardEuler" | "exponential"` — Opt in to slip transport using PTX and PTY length fits. Defaults to steady-state.
<a id="member-measuredside"></a>
- `readonly measuredSide?: "left" | "right" | "symmetric"` — Opposite-side mounting reflects the asymmetric terms. Defaults to left.
<a id="member-width"></a>
- `readonly width: number` — Width in metres and unscaled reference load in N.
<a id="member-nominalload"></a>
- `readonly nominalLoad: number` — *Unverified: no doc comment*
<a id="member-referencefriction"></a>
- `readonly referenceFriction: number` — *Unverified: no doc comment*
<a id="member-radialstiffness"></a>
- `readonly radialStiffness: number` — *Unverified: no doc comment*
<a id="member-radialquadratic"></a>
- `readonly radialQuadratic?: number` — *Unverified: no doc comment*
<a id="member-bottoming"></a>
- `readonly bottoming?: { readonly radius: number; readonly stiffness: number; }` — *Unverified: no doc comment*
<a id="member-bottomingcurve"></a>
- `readonly bottomingCurve?: readonly (readonly [number, number])[]` — Additional vertical force versus deflection (m, N). Endpoints held.
<a id="member-pressureratio"></a>
- `readonly pressureRatio?: number` — Inflation pressure divided by nominal pressure. Defaults to one.
<a id="member-gravity"></a>
- `readonly gravity?: number` — Gravity magnitude in m/s² for the rolling speed scale. Defaults to 9.81.
<a id="member-camberlimit"></a>
- `readonly camberLimit?: number` — *Unverified: no doc comment*
<a id="member-bristlestiffness"></a>
- `readonly bristleStiffness?: number` — *Unverified: no doc comment*
<a id="member-bristledamping"></a>
- `readonly bristleDamping?: number` — *Unverified: no doc comment*
<a id="member-coefficients"></a>
- `readonly coefficients: Readonly<Partial<Fit>>` — Omitted scaling factors default to one. Other optional terms default to zero.

## See Also

[`Pac02Coefficient`](Pac02Coefficient.md) · [`pac02RelaxationLengths`](pac02RelaxationLengths.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pac02.ts#L162`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/pac02.ts#L162)

<!-- END GENERATED -->
