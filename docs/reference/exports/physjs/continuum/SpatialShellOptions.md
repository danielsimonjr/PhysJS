[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellOptions

# SpatialShellOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:150`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spatial-shell.ts#L150)

**Usage**

```ts
interface SpatialShellOptions
```

Mesh and load inputs for a spatial shell.

## Import

```ts
import type { SpatialShellOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialShellOptions
```

## Public Members

<a id="member-elements"></a>
- `readonly elements: readonly SpatialShellElement[]` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly SpatialNode[]` — *Unverified: no doc comment*
<a id="member-interfaces"></a>
- `readonly interfaces?: readonly CohesiveInterface[]` — Optional damageable connections between matching panel faces.
<a id="member-faceties"></a>
- `readonly faceTies?: readonly SpatialFaceTie[]` — Attach points at signed offsets from moving triangles.
<a id="member-surfaceloads"></a>
- `readonly surfaceLoads?: readonly SpatialShellSurfaceLoad[]` — Distributed pressures, tractions and moments at material sections.
<a id="member-selfcontact"></a>
- `readonly selfContact?: ShellSelfContact` — Automatic contact across nonincident thickened midsurfaces, frictionless by default.
<a id="member-spherecontact"></a>
- `readonly sphereContact?: ShellSphereContact` — Optional rigid spheres integrated with the panels.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L150`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spatial-shell.ts#L150)

<!-- END GENERATED -->
