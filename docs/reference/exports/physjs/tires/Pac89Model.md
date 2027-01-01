[PhysJS Reference](../../index.md) / [Tires](index.md) / Pac89Model

# Pac89Model

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/pac89.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/pac89.ts#L8)

**Usage**

```ts
interface Pac89Model
```

PAC89 uses kN, percent longitudinal slip and degrees inside its coefficient tables. Public tire inputs and results remain SI.

## Import

```ts
import type { Pac89Model } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Pac89Model
```

## Public Members

<a id="member-model"></a>
- `readonly model: "pac89"` — *Unverified: no doc comment*
<a id="member-longitudinal"></a>
- `readonly longitudinal: readonly number[]` — B0 to B10 in order.
<a id="member-lateral"></a>
- `readonly lateral: readonly number[]` — A0 to A13 in order.
<a id="member-aligning"></a>
- `readonly aligning: readonly number[]` — C0 to C17 in order.
<a id="member-referencefriction"></a>
- `readonly referenceFriction: number` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — Tread width, m.
<a id="member-lateralstiffness"></a>
- `readonly lateralStiffness: number` — Carcass stiffness for lateral force offset, N/m.
<a id="member-radialstiffness"></a>
- `readonly radialStiffness: number` — *Unverified: no doc comment*
<a id="member-radialquadratic"></a>
- `readonly radialQuadratic?: number` — *Unverified: no doc comment*
<a id="member-bottoming"></a>
- `readonly bottoming?: { readonly radius: number; readonly stiffness: number; }` — *Unverified: no doc comment*
<a id="member-camberlimit"></a>
- `readonly camberLimit?: number` — Maximum absolute fitted camber in radians. Defaults to π/60.
<a id="member-rollingresistance"></a>
- `readonly rollingResistance?: number` — *Unverified: no doc comment*
<a id="member-bristlestiffness"></a>
- `readonly bristleStiffness?: number` — *Unverified: no doc comment*
<a id="member-bristledamping"></a>
- `readonly bristleDamping?: number` — *Unverified: no doc comment*

## See Also

[`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`estimateTMsimpleTire`](estimateTMsimpleTire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pac89.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/pac89.ts#L8)

<!-- END GENERATED -->
