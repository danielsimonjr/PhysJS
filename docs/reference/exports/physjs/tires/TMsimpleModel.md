[PhysJS Reference](../../index.md) / [Tires](index.md) / TMsimpleModel

# TMsimpleModel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tmeasy.ts:71`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/tmeasy.ts#L71)

**Usage**

```ts
interface TMsimpleModel
```

TMsimple derives the peak location from the initial slope and sliding limit.

## Import

```ts
import type { TMsimpleModel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TMsimpleModel
```

## Public Members

<a id="member-model"></a>
- `readonly model: "tmsimple"` — *Unverified: no doc comment*
<a id="member-longitudinal"></a>
- `readonly longitudinal: TMsimpleCurve` — *Unverified: no doc comment*
<a id="member-lateral"></a>
- `readonly lateral: TMsimpleCurve` — *Unverified: no doc comment*
<a id="member-nominalload"></a>
- `readonly nominalLoad: number` — Reference and maximum handling loads, N.
<a id="member-maxload"></a>
- `readonly maxLoad: number` — *Unverified: no doc comment*
<a id="member-referencefriction"></a>
- `readonly referenceFriction: number` — Road friction coefficient at which the force curves were measured.
<a id="member-radialstiffness"></a>
- `readonly radialStiffness: number` — Vertical rate in N/m for estimating contact length and rolling radius from load.
<a id="member-radialquadratic"></a>
- `readonly radialQuadratic?: number` — Optional quadratic vertical coefficient, N/m². Defaults to zero.
<a id="member-bottoming"></a>
- `readonly bottoming?: { readonly radius: number; readonly stiffness: number; }` — Extra vertical stiffness (N/m) when loaded radius falls below this radius (m).
<a id="member-width"></a>
- `readonly width?: number` — Tread width (m). Enables the camber-dependent overturning couple.
<a id="member-startup"></a>
- `readonly startup?: { readonly begin: number; readonly end: number; }` — Optional smooth launch of handling forces and contact moments, in seconds.
<a id="member-rollingresistance"></a>
- `readonly rollingResistance?: number` — *Unverified: no doc comment*
<a id="member-slipspeed"></a>
- `readonly slipSpeed?: number` — Addition to absolute circumferential speed in m/s. Defaults to 0.01.
<a id="member-bristlestiffness"></a>
- `readonly bristleStiffness?: number` — Tread stiffness in N/m and damping in N s/m.
<a id="member-bristledamping"></a>
- `readonly bristleDamping?: number` — *Unverified: no doc comment*

## See Also

[`pac02NormalForce`](pac02NormalForce.md) · [`pac89NormalForce`](pac89NormalForce.md) · [`TMeasyCurve`](TMeasyCurve.md) · [`TMeasyModel`](TMeasyModel.md) · [`tmeasyNormalForce`](tmeasyNormalForce.md) · [`TMsimpleCurve`](TMsimpleCurve.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmeasy.ts#L71`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/tmeasy.ts#L71)

<!-- END GENERATED -->
