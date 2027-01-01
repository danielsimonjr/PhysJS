[PhysJS Reference](../../index.md) / [Continuum](index.md) / Peridynamics

# Peridynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/peridynamics.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/peridynamics.ts#L45)

**Usage**

```ts
interface Peridynamics
```

State of the peridynamic bond network.

## Import

```ts
import type { Peridynamics } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Peridynamics
```

## Public Members

<a id="member-type"></a>
- `readonly type: "peridynamics"` — *Unverified: no doc comment*
<a id="member-horizon"></a>
- `readonly horizon: number` — *Unverified: no doc comment*
<a id="member-micromodulus"></a>
- `readonly micromodulus: number` — *Unverified: no doc comment*
<a id="member-criticalstretch"></a>
- `readonly criticalStretch: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed: Uint8Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-volume"></a>
- `readonly volume: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-bonds"></a>
- `readonly bonds: readonly PeridynamicBond[]` — *Unverified: no doc comment*
<a id="member-broken"></a>
- `readonly broken: Uint8Array<ArrayBufferLike>` — One flag per bond, retained even after the nodes separate beyond the horizon.
<a id="member-damage"></a>
- `readonly damage: Float64Array<ArrayBufferLike>` — Fraction of each node's original family volume lost through bond failure.
<a id="member-fracturework"></a>
- `fractureWork: number` — Total strain energy released by broken bonds, excluding initial cracks.
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createPeridynamics`](createPeridynamics.md) · [`PeridynamicBond`](PeridynamicBond.md) · [`PeridynamicNode`](PeridynamicNode.md) · [`peridynamicResponse`](peridynamicResponse.md) · [`PeridynamicsOptions`](PeridynamicsOptions.md) · [`peridynamicTimeStep`](peridynamicTimeStep.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/peridynamics.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/peridynamics.ts#L45)

<!-- END GENERATED -->
