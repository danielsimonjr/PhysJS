[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialWrenchResult

# SpatialWrenchResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-wrench.ts:93`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/beam-wrench.ts#L93)

**Usage**

```ts
interface SpatialWrenchResult
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SpatialWrenchResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialWrenchResult
```

## Public Members

<a id="member-stations"></a>
- `readonly stations: SpatialWrenchStation[]` — *Unverified: no doc comment*
<a id="member-nodal"></a>
- `readonly nodal: Float64Array<ArrayBufferLike>` — Equivalent global load with six world components per model node.
<a id="member-projected"></a>
- `readonly projected: Float64Array<ArrayBufferLike>` — Before any native active-block mapping, in world axes per node.
<a id="member-force"></a>
- `readonly force: V` — Net force and moment of the nodal action about the world origin.
<a id="member-moment"></a>
- `readonly moment: V` — *Unverified: no doc comment*

## See Also

[`setSpatialBeamWrench`](setSpatialBeamWrench.md) · [`spatialBeamWrench`](spatialBeamWrench.md) · [`SpatialBeamWrench`](SpatialBeamWrench-type-2.md) · [`SpatialWrenchState`](SpatialWrenchState.md) · [`SpatialWrenchStation`](SpatialWrenchStation.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-wrench.ts#L93`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/beam-wrench.ts#L93)

<!-- END GENERATED -->
