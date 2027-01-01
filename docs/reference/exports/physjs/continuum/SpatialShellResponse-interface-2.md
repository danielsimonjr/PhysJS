[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellResponse

# SpatialShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:220`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L220)

**Usage**

```ts
interface SpatialShellResponse
```

Computed response of a spatial shell.

## Import

```ts
import type { SpatialShellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialShellResponse
```

## Public Members

<a id="member-elastic"></a>
- `elastic: number` — *Unverified: no doc comment*
<a id="member-kinetic"></a>
- `kinetic: number` — *Unverified: no doc comment*
<a id="member-hardening"></a>
- `hardening: number` — Stored energy of isotropic hardening in J, separate from elastic energy.
<a id="member-plasticdissipation"></a>
- `plasticDissipation: number` — Irreversible plastic work in J, included in dissipated.
<a id="member-plastichistory"></a>
- `plasticHistory: Float64Array<ArrayBufferLike>` — Trial plastic strains and multipliers without committing them to the shell.
<a id="member-dissipated"></a>
- `dissipated: number` — Cumulative material and contact dissipation in J including this trial.
<a id="member-interfaces"></a>
- `interfaces: CohesiveResponse[]` — *Unverified: no doc comment*
<a id="member-selfcontact"></a>
- `selfContact?: ShellContactResponse` — *Unverified: no doc comment*
<a id="member-spherecontact"></a>
- `sphereContact?: ShellSphereResponse` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — Internal forces and moments in global components, before external loads.
<a id="member-tangent"></a>
- `tangent: number[][]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `elements: SpatialShellElementResponse[]` — Local section resultants, curvature and ply stresses at the requested natural coordinates.

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L220`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-shell.ts#L220)

<!-- END GENERATED -->
