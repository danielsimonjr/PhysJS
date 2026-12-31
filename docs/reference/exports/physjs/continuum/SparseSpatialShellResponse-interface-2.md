[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSpatialShellResponse

# SparseSpatialShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:347`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-shell.ts#L347)

**Usage**

```ts
interface SparseSpatialShellResponse
```

Shell response with a sparse tangent matrix.

## Import

```ts
import type { SparseSpatialShellResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSpatialShellResponse
```

## Public Members

<a id="member-tangent"></a>
- `tangent: CsrMatrix` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `elements: SpatialShellElementResponse[]` — Local section resultants, curvature and ply stresses at the requested natural coordinates.
<a id="member-spherecontact"></a>
- `sphereContact?: ShellSphereResponse` — *Unverified: no doc comment*
<a id="member-internal"></a>
- `internal: Float64Array<ArrayBufferLike>` — Internal forces and moments in global components, before external loads.
<a id="member-elastic"></a>
- `elastic: number` — *Unverified: no doc comment*
<a id="member-selfcontact"></a>
- `selfContact?: ShellContactResponse` — *Unverified: no doc comment*
<a id="member-interfaces"></a>
- `interfaces: CohesiveResponse[]` — *Unverified: no doc comment*
<a id="member-plastichistory"></a>
- `plasticHistory: Float64Array<ArrayBufferLike>` — Trial plastic strains and multipliers without committing them to the shell.
<a id="member-kinetic"></a>
- `kinetic: number` — *Unverified: no doc comment*
<a id="member-hardening"></a>
- `hardening: number` — Stored energy of isotropic hardening in J, separate from elastic energy.
<a id="member-plasticdissipation"></a>
- `plasticDissipation: number` — Irreversible plastic work in J, included in dissipated.
<a id="member-dissipated"></a>
- `dissipated: number` — Cumulative material and contact dissipation in J including this trial.

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L347`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-shell.ts#L347)

<!-- END GENERATED -->
