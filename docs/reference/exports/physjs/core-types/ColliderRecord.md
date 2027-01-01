[PhysJS Reference](../../index.md) / [Core Types](index.md) / ColliderRecord

# ColliderRecord

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:234`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/types/collider.ts#L234)

**Usage**

```ts
interface ColliderRecord
```

A stored collider and its mass properties from MathTS `massProperties`.

## Import

```ts
import type { ColliderRecord } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ColliderRecord
```

## Public Members

<a id="member-trackpocket"></a>
- `readonly trackPocket?: { readonly teeth: number; readonly phase: number; readonly orbit: number; readonly radius: number; }` — Circular-pocket rim of a routed single-pin drive. Lengths in metres.
<a id="member-trackshoe"></a>
- `readonly trackShoe?: { readonly sprocket: BodyHandle; readonly roller: boolean; }` — A roller proxy engages its own sprocket. Other shoe surfaces bypass that pair.
<a id="member-authoredpose"></a>
- `readonly authoredPose?: { readonly position: readonly number[]; readonly rotation: readonly number[]; }` — Original placement, retained across automatic changes of principal axes.
<a id="member-fixinternaledges"></a>
- `readonly fixInternalEdges?: boolean` — Treat adjacent compatible parts on this body as a union during contact.
<a id="member-massmodel"></a>
- `readonly massModel?: "core" | "firstVertex"` — Omitted for the default full-volume model.
<a id="member-massoverride"></a>
- `readonly massOverride?: number | ColliderMassProperties` — Fixed mass or inertia in collider-local coordinates.
<a id="member-centroidoffset"></a>
- `readonly centroidOffset?: readonly [number, number, number]` — Shift from the geometry origin to the mass centroid, in body axes (m).
<a id="member-voxel"></a>
- `readonly voxel?: VoxelBlock` — Present only on a packed solid owned by a sparse grid.
<a id="member-parentchain"></a>
- `readonly parentChain?: ChainHandle` — Present only on segments whose topology belongs to an attached chain.
<a id="member-parentheightfield"></a>
- `readonly parentHeightfield?: HeightfieldHandle` — Present only on colliders owned by a live editable heightfield.
<a id="member-surfacevelocity"></a>
- `readonly surfaceVelocity?: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-previousturn"></a>
- `readonly previousTurn?: number` — Signed changes in edge direction at the start and end of a one-sided chain segment.
<a id="member-nextturn"></a>
- `readonly nextTurn?: number` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: BodyHandle` — Body the collider is attached to.
<a id="member-shape"></a>
- `readonly shape: ShapeDescriptor` — Validated copy of the shape.
<a id="member-density"></a>
- `readonly density: number` — Density, kg/m^3.
<a id="member-mass"></a>
- `readonly mass: number` — Mass, kg.
<a id="member-offset"></a>
- `readonly offset?: readonly [number, number, number]` — Body-relative displacement as a 3-vector, metres.
<a id="member-rotation"></a>
- `readonly rotation?: readonly [number, number, number, number]` — Body-relative unit quaternion in wxyz order.
<a id="member-crossinertia"></a>
- `readonly crossInertia?: readonly [number, number, number]` — Upper off-diagonal entries xy, xz and yz of the inertia tensor about the body origin.
<a id="member-inertia"></a>
- `readonly inertia: readonly [number, number, number]` — Diagonal entries of inertia about the body origin, kg m^2.
<a id="member-friction"></a>
- `readonly friction: number` — Friction coefficient.
<a id="member-restitution"></a>
- `readonly restitution: number` — Restitution.
<a id="member-combine"></a>
- `readonly combine?: Partial<Readonly<Record<"adhesion" | "friction" | "poissonRatio" | "restitution" | "rollingFriction" | "rollingResistance" | "spinningFriction" | "youngModulus", "average" | "geometricMean" | "max" | "min" | "multiply">>>` — Optional combination rule per coefficient.
<a id="member-onesided"></a>
- `readonly oneSided?: boolean` — For segment2d (front faces right of v0->v1) and triangle (front faces (v1-v0)x(v2-v0)).
<a id="member-cornerpolicy"></a>
- `readonly cornerPolicy?: ChainCornerPolicy` — Discrete one-sided chain contacts. 'box2d' allows both segments to report a corner.
<a id="member-rollingresistance"></a>
- `readonly rollingResistance?: number` — Dimensionless rolling resistance using the larger contact radius. Includes twist in 3D.
<a id="member-rollingfriction"></a>
- `readonly rollingFriction?: number` — Maximum rolling angular impulse per unit normal impulse, metres.
<a id="member-spinningfriction"></a>
- `readonly spinningFriction?: number` — Maximum twisting angular impulse per unit normal impulse, metres.
<a id="member-youngmodulus"></a>
- `readonly youngModulus?: number` — Young's modulus (Pa) for per-collider Chrono Smooth Contact (SMC). Infinity or omitted is rigid.
<a id="member-poissonratio"></a>
- `readonly poissonRatio?: number` — Poisson's ratio in [0, 0.5) for SMC contact compliance. Defaults to 0.3 when SMC is active.
<a id="member-adhesion"></a>
- `readonly adhesion?: number` — Adhesive load (N for 'constant' model) or work of adhesion (J/m^2 for 'dmt' model), >= 0.
<a id="member-usermaterialid"></a>
- `readonly userMaterialId?: number` — Optional application-defined non-negative integer material ID for custom contact mixing callbacks. Defaults to 0.
<a id="member-contactskin"></a>
- `readonly contactSkin?: number` — Outward distance in metres added to physical contacts only. Defaults to zero.
<a id="member-sensor"></a>
- `readonly sensor?: boolean` — Request sensor events instead of force-producing contacts. Defaults to false.
<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Include in queries, contacts and overlap events. Defaults to true.
<a id="member-activecollisiontypes"></a>
- `readonly activeCollisionTypes?: number` — Bitwise OR of ActiveCollisionTypes. If either collider sets this field, the pair is detected when either mask accepts the two attached body types. The implicit peer mask in this mode is ActiveCollisionTypes.DEFAULT.
<a id="member-activeevents"></a>
- `readonly activeEvents?: number` — Bitwise OR of ActiveEvents. If either side sets this field, collision transitions require a subscription. Hit-speed reporting is independent.
<a id="member-activehooks"></a>
- `readonly activeHooks?: number` — Bitwise OR of ActiveHooks. Defaults to no pair filter callbacks.
<a id="member-collisiongroups"></a>
- `readonly collisionGroups?: InteractionGroups` — Detection stage. Defaults to all bits set.
<a id="member-solvergroups"></a>
- `readonly solverGroups?: InteractionGroups` — Impulse stage. Defaults to all bits set.
<a id="member-contributesmass"></a>
- `readonly contributesMass?: boolean` — Include mass and inertia even while disabled. Defaults to true.
<a id="member-contactforcethreshold"></a>
- `readonly contactForceThreshold?: number` — Force threshold (N). Defaults to zero with CONTACT_FORCE_EVENTS. Otherwise omit to opt out.
<a id="member-hitspeedthreshold"></a>
- `readonly hitSpeedThreshold?: number` — Report impacts faster than this approach speed (m/s). Omit to opt out.

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L234`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/types/collider.ts#L234)

<!-- END GENERATED -->
