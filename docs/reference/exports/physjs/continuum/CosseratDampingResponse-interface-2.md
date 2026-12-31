[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratDampingResponse

# CosseratDampingResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-damping.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-damping.ts#L29)

**Usage**

```ts
interface CosseratDampingResponse
```

Local viscous response per reference length.

## Import

```ts
import type { CosseratDampingResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratDampingResponse
```

## Public Members

<a id="member-rate"></a>
- `readonly rate: number[]` — Strain and curvature rates.
<a id="member-stress"></a>
- `readonly stress: number[]` — Viscous force and moment resultants in the section frame.
<a id="member-matrix"></a>
- `readonly matrix: number[][]` — Derivative of resultants with respect to the six rates.
<a id="member-power"></a>
- `readonly power: number` — Constitutive rate dotted with stress in W/m.

## See Also

[`BeamDampingStation`](BeamDampingStation.md) · [`cosseratDampingResponse`](cosseratDampingResponse.md) · [`spatialBeamDamping`](spatialBeamDamping.md) · [`SpatialBeamDamping`](SpatialBeamDamping-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-damping.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-damping.ts#L29)

<!-- END GENERATED -->
