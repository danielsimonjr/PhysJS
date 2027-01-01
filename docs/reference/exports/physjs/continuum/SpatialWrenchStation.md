[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialWrenchStation

# SpatialWrenchStation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-wrench.ts:79`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/beam-wrench.ts#L79)

**Usage**

```ts
interface SpatialWrenchStation
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SpatialWrenchStation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialWrenchStation
```

## Public Members

<a id="member-element"></a>
- `readonly element: number` — Expanded element and its local coordinate.
<a id="member-t"></a>
- `readonly t: number` — *Unverified: no doc comment*
<a id="member-parameter"></a>
- `readonly parameter: number` — Normalized coordinate on the full member.
<a id="member-weight"></a>
- `readonly weight: number` — One for a point, integration length in m for a distributed load.
<a id="member-position"></a>
- `readonly position: V` — *Unverified: no doc comment*
<a id="member-axes"></a>
- `readonly axes: V[]` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: V` — Integrated world action about the offset point.
<a id="member-couple"></a>
- `readonly couple: V` — *Unverified: no doc comment*

## See Also

[`setSpatialBeamWrench`](setSpatialBeamWrench.md) · [`spatialBeamWrench`](spatialBeamWrench.md) · [`SpatialBeamWrench`](SpatialBeamWrench-type-2.md) · [`SpatialWrenchResult`](SpatialWrenchResult.md) · [`SpatialWrenchState`](SpatialWrenchState.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-wrench.ts#L79`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/beam-wrench.ts#L79)

<!-- END GENERATED -->
