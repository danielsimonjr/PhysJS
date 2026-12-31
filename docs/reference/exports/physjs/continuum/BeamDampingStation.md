[PhysJS Reference](../../index.md) / [Continuum](index.md) / BeamDampingStation

# BeamDampingStation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-damping.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/beam-damping.ts#L39)

**Usage**

```ts
interface BeamDampingStation
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { BeamDampingStation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BeamDampingStation
```

## Public Members

<a id="member-conjugaterate"></a>
- `readonly conjugateRate: number[]` — Rate dual to the assembled wrench. Differs from the constitutive rate for the optional nonobjective velocity-gradient rule.
<a id="member-mechanicalpower"></a>
- `readonly mechanicalPower: number` — Signed mechanical power lost per metre, W/m.
<a id="member-element"></a>
- `readonly element: number` — Compiled element index.
<a id="member-t"></a>
- `readonly t: number` — Span coordinate and integration weight in metres.
<a id="member-weight"></a>
- `readonly weight: number` — *Unverified: no doc comment*
<a id="member-rate"></a>
- `readonly rate: number[]` — Strain and curvature rates.
<a id="member-stress"></a>
- `readonly stress: number[]` — Viscous force and moment resultants in the section frame.
<a id="member-matrix"></a>
- `readonly matrix: number[][]` — Derivative of resultants with respect to the six rates.
<a id="member-power"></a>
- `readonly power: number` — Constitutive rate dotted with stress in W/m.

## See Also

[`cosseratDampingResponse`](cosseratDampingResponse.md) · [`CosseratDampingResponse`](CosseratDampingResponse-interface-2.md) · [`spatialBeamDamping`](spatialBeamDamping.md) · [`SpatialBeamDamping`](SpatialBeamDamping-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-damping.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/beam-damping.ts#L39)

<!-- END GENERATED -->
