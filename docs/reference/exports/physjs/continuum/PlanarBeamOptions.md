[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlanarBeamOptions

# PlanarBeamOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/planar-beam.ts#L44)

**Usage**

```ts
interface PlanarBeamOptions
```

Geometry, loads and controls for a planar beam.

## Import

```ts
import type { PlanarBeamOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanarBeamOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly PlanarBeamNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly PlanarBeamElement[]` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — Global acceleration in m/s². Defaults to zero.
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping in 1/s.

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeam`](PlanarBeam.md) · [`PlanarBeamElement`](PlanarBeamElement.md) · [`PlanarBeamNode`](PlanarBeamNode.md) · [`planarBeamResponse`](planarBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/planar-beam.ts#L44)

<!-- END GENERATED -->
