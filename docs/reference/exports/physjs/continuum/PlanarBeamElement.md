[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlanarBeamElement

# PlanarBeamElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/planar-beam.ts#L32)

**Usage**

```ts
interface PlanarBeamElement
```

Connection and section data for a planar member.

## Import

```ts
import type { PlanarBeamElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanarBeamElement
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-area"></a>
- `readonly area: number` — *Unverified: no doc comment*
<a id="member-iz"></a>
- `readonly iz: number` — Second moment of area about z in m⁴.
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-shearrigidity"></a>
- `readonly shearRigidity?: number` — Effective transverse shear rigidity κGA in N. Omit for Euler–Bernoulli.

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeam`](PlanarBeam.md) · [`PlanarBeamNode`](PlanarBeamNode.md) · [`PlanarBeamOptions`](PlanarBeamOptions.md) · [`planarBeamResponse`](planarBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/planar-beam.ts#L32)

<!-- END GENERATED -->
