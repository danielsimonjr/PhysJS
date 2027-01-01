[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftSurfaceContactOptions

# SoftSurfaceContactOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-surface.ts:169`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-surface.ts#L169)

**Usage**

```ts
interface SoftSurfaceContactOptions
```

Input controls for contact with a soft surface.

## Import

```ts
import type { SoftSurfaceContactOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftSurfaceContactOptions
```

## Public Members

<a id="member-recovery"></a>
- `readonly recovery?: boolean | SoftRecoveryOptions` — Activate automatic recovery of overlapping convex shells. Implies deformable.
<a id="member-deformable"></a>
- `readonly deformable?: boolean` — Also couple pairs of deformable faces. Within one lattice requires selfContacts.
<a id="member-skins"></a>
- `readonly skins?: readonly SoftSkin[]` — Substitute an embedded collision mesh for the owning body's boundary. At most one per body.
<a id="member-clusters"></a>
- `readonly clusters?: readonly SoftCluster[]` — Use the enabled collision meshes of these clusters on their respective bodies.
<a id="member-includeboundary"></a>
- `readonly includeBoundary?: boolean` — Keep each clustered body's lattice boundary alongside the cluster meshes. Default false.
<a id="member-radius"></a>
- `readonly radius?: number` — Stand-off on either side of the particle surface, in metres. Default 0.
<a id="member-sweep"></a>
- `readonly sweep?: boolean` — Search ahead along the free motion during this step. Default true.
<a id="member-friction"></a>
- `readonly friction?: number` — Override the material on each deformable side before combining the two materials.
<a id="member-restitution"></a>
- `readonly restitution?: number` — *Unverified: no doc comment*
<a id="member-collisiongroups"></a>
- `readonly collisionGroups?: InteractionGroups` — Override the corresponding particle masks for the boundary.
<a id="member-solvergroups"></a>
- `readonly solverGroups?: InteractionGroups` — *Unverified: no doc comment*

## See Also

[`SoftRecoveryOptions`](SoftRecoveryOptions.md) · [`SoftSurfaceContact`](SoftSurfaceContact.md) · [`SoftSurfaceLocation`](SoftSurfaceLocation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-surface.ts#L169`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-surface.ts#L169)

<!-- END GENERATED -->
