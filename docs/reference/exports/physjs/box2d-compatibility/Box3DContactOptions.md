[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / Box3DContactOptions

# Box3DContactOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-patch.ts:1432`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-patch.ts#L1432)

**Usage**

```ts
interface Box3DContactOptions
```

Live Box3D rigid contact controls. A mesh is one group of triangle handles.

## Import

```ts
import type { Box3DContactOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Box3DContactOptions
```

## Public Members

<a id="member-substeps"></a>
- `readonly substeps?: number` — Internal solves per discrete contact update. Default one.
<a id="member-orderedjoints"></a>
- `readonly orderedJoints?: boolean` — Schedule whole joints and contacts in a persistent Box3D graph and sample compression loads for box3DJointEvents. Default false.
<a id="member-meshes"></a>
- `readonly meshes?: readonly (readonly ColliderHandle[])[]` — Each nonempty mesh belongs to one body. A triangle can only occur once.
<a id="member-movingsupports"></a>
- `readonly movingSupports?: boolean` — Use Box3D's moving-support compliance and allow rotating and multi-patch anchor reuse within the world contact recycling distance. Default false.
<a id="member-persistmovingpatches"></a>
- `readonly persistMovingPatches?: boolean` — Co-rotate cached mesh normals with rotating supports and recycle clusters independently. A triangle that leaves the admitted contacts, or that a filter or preSolve rejects, forces a fresh clip of its cluster. Requires `movingSupports: true`. Default false.
<a id="member-splitresponse"></a>
- `readonly splitResponse?: "cluster" | "material" | "merged"` — Control how multi-slope or multi-material mesh patches average contact materials: `'merged'` (default, Box3D 0.1.0 single average), `'cluster'` (independent per slope/normal), or `'material'` (independent per material/belt/userMaterialId zone).
<a id="member-recyclesolids"></a>
- `readonly recycleSolids?: boolean` — Use bounded two-body contact patches for pairs of hulls, spheres or capsules. Distance and per-body recycling controls still apply. Default false.
<a id="member-onesided"></a>
- `readonly oneSided?: boolean` — Cull contacts on the back of registered triangles in the solve only. Default false.
<a id="member-identifyedges"></a>
- `readonly identifyEdges?: boolean` — Resolve shared sphere features and near-flat lateral edge contacts. Default true.
<a id="member-frictioncallback"></a>
- `readonly frictionCallback?: Box3DMixCallback` — Custom friction mixing callback receiving both coefficients and `userMaterialId`s.
<a id="member-restitutioncallback"></a>
- `readonly restitutionCallback?: Box3DMixCallback` — Custom restitution mixing callback receiving both coefficients and `userMaterialId`s.
<a id="member-hertz"></a>
- `readonly hertz?: number` — Normal spring frequency in Hz. Default 30.
<a id="member-dampingratio"></a>
- `readonly dampingRatio?: number` — Normal damping ratio. Default 10.
<a id="member-maxspeed"></a>
- `readonly maxSpeed?: number` — Maximum overlap recovery speed in m/s. Default 3.
<a id="member-maxlinearspeed"></a>
- `readonly maxLinearSpeed?: number` — Optional linear speed cap applied after each substep, m/s.

## See Also

[`box3DContactHooks`](box3DContactHooks.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`applyWind`](applyWind.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md) · [`BoxBodyFrame`](BoxBodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-patch.ts#L1432`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-patch.ts#L1432)

<!-- END GENERATED -->
