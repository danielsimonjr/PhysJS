[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSpatialShell

# SparseSpatialShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:343`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-shell.ts#L343)

**Usage**

```ts
interface SparseSpatialShell
```

Spatial shell model with a sparse tangent matrix.

## Import

```ts
import type { SparseSpatialShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSpatialShell
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-spatial-shell"` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: Float64Array<ArrayBufferLike>` — World rotations relative to the reference geometry, scalar-first unit quaternions.
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Nodal masses and reference rotary diagonal components, six per node.
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — xyz triples in metres.
<a id="member-elements"></a>
- `readonly elements: readonly Panel[]` — *Unverified: no doc comment*
<a id="member-spherecontact"></a>
- `readonly sphereContact?: ShellSphereContact` — Optional rigid spheres integrated with the panels.
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-lastcontact"></a>
- `lastContact?: ShellContactResponse` — Last accepted contact forces, shear memory and losses for friction or damping.
<a id="member-selfcontact"></a>
- `readonly selfContact?: ShellSelfContact` — *Unverified: no doc comment*
<a id="member-facestate"></a>
- `readonly faceState?: SpatialFaceTies` — *Unverified: no doc comment*
<a id="member-surfacestate"></a>
- `readonly surfaceState?: SpatialSurfaceState` — *Unverified: no doc comment*
<a id="member-pressure"></a>
- `readonly pressure: Float64Array<ArrayBufferLike>` — Follower pressure in Pa, one value per element. Positive follows the current normal.
<a id="member-previouspressure"></a>
- `readonly previousPressure: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-interfaces"></a>
- `readonly interfaces: readonly CohesiveLaw[]` — *Unverified: no doc comment*
<a id="member-lastspherecontact"></a>
- `lastSphereContact?: ShellSphereResponse` — Accepted sphere contact forces and tangential history.
<a id="member-separationhistory"></a>
- `readonly separationHistory: Float64Array<ArrayBufferLike>` — Accepted peak effective separation in m, four Gauss points per interface.
<a id="member-slidinghistory"></a>
- `readonly slidingHistory: Float64Array<ArrayBufferLike>` — If finite sliding is enabled, xyz elastic slip in m and cumulative friction loss in J/m², four entries per cohesive Gauss point.
<a id="member-plastichistory"></a>
- `readonly plasticHistory: Float64Array<ArrayBufferLike>` — Accepted plastic strains 11, 22, engineering 12 and accumulated multiplier, packed by panel, plastic ply, station (four Gauss then center), then increasing depth.
<a id="member-rotaryproducts"></a>
- `readonly rotaryProducts?: Float64Array<ArrayBufferLike>` — Optional reference rotary off-diagonals xy, yz, zx per node.
<a id="member-eccentric"></a>
- `readonly eccentric?: { readonly firstMoments: Float64Array; readonly gravity: Float64Array; readonly previousGravity: Float64Array; }` — For beams with mass offsets, gravity is an independent world acceleration acting at the moving centroids. The load array holds nodal actions only.
<a id="member-localtorque"></a>
- `readonly localTorque: Float64Array<ArrayBufferLike>` — Three follower torque components per node.
<a id="member-previoustorque"></a>
- `readonly previousTorque: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previoustarget"></a>
- `readonly previousTarget: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`sparseSpatialShellResponse`](sparseSpatialShellResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L343`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-shell.ts#L343)

<!-- END GENERATED -->
