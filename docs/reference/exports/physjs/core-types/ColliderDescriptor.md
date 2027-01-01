[PhysJS Reference](../../index.md) / [Core Types](index.md) / ColliderDescriptor

# ColliderDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:112`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L112)

**Usage**

```ts
interface ColliderDescriptor
```

What `addCollider` takes.

## Import

```ts
import type { ColliderDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ColliderDescriptor
```

## Public Members

<a id="member-fixinternaledges"></a>
- `readonly fixInternalEdges?: boolean` — Suppress internal contact normals between opted-in faceted or triangle parts of this body.
<a id="member-massmodel"></a>
- `readonly massModel?: "core" | "firstVertex" | "full"` — Rounded shapes include the border by default. A planar triangle may instead use the polar moment of the core about its first vertex.
<a id="member-massoverride"></a>
- `readonly massOverride?: number | ColliderMassProperties` — Hold a mass or a full set of inertial properties fixed across shape edits. Overrides the supplied density until setDensity restores uniform material.
<a id="member-surfacevelocity"></a>
- `readonly surfaceVelocity?: NumericInput` — Velocity of the surface in collider-local coordinates, m/s. Only tangential motion drives contact.
<a id="member-ghostbefore"></a>
- `readonly ghostBefore?: NumericInput` — Neighboring vertices in segment-local coordinates for one-sided endpoint filtering.
<a id="member-ghostafter"></a>
- `readonly ghostAfter?: NumericInput` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset?: NumericInput` — Displacement in body coordinates in metres.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Local orientation, [w,x,y,z] in 3D or [angle] in 2D.
<a id="member-shape"></a>
- `readonly shape: ShapeDescriptor` — Collision shape, centred on its local origin.
<a id="member-density"></a>
- `readonly density: number` — Mass per unit volume, kg/m^3, > 0.
<a id="member-friction"></a>
- `readonly friction?: number` — Coulomb friction coefficient, >= 0. Defaults to `MATERIAL_FIELDS.friction`.
<a id="member-restitution"></a>
- `readonly restitution?: number` — Restitution from 0 to 1. Defaults to `MATERIAL_FIELDS.restitution`.
<a id="member-userdata"></a>
- `readonly userData?: unknown` — Optional application metadata associated with this collider.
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

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md) · [`ColliderRecord`](ColliderRecord.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L112`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L112)

<!-- END GENERATED -->
