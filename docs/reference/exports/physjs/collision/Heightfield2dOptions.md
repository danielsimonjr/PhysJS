[PhysJS Reference](../../index.md) / [Collision](index.md) / Heightfield2dOptions

# Heightfield2dOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/terrain.ts#L74)

**Usage**

```ts
interface Heightfield2dOptions
```

Settings for a 2D height field polyline along +x with heights along +y.

## Import

```ts
import type { Heightfield2dOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Heightfield2dOptions
```

## Public Members

<a id="member-origin"></a>
- `readonly origin?: NumericInput` — Local [x, y] of the first vertex. Defaults to `[0, 0]`.
<a id="member-spacing"></a>
- `readonly spacing?: number` — Horizontal spacing `dx` between adjacent samples, in metres (> 0). Defaults to `1`.
<a id="member-onesided"></a>
- `readonly oneSided?: boolean` — Keep only the upward (+Y) side of each segment with automatic ghost vertices across intact joints.
<a id="member-cornerpolicy"></a>
- `readonly cornerPolicy?: ChainCornerPolicy` — Discrete contact ownership at shared vertices when `oneSided` is true.
<a id="member-holes"></a>
- `readonly holes?: readonly boolean[]` — Optional (cols - 1) boolean mask; true omits that segment.
<a id="member-materials"></a>
- `readonly materials?: readonly Partial<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution" | "youngModulus" | "poissonRatio" | "adhesion", number>>[]` — Optional material palette applied over the shared surface defaults.
<a id="member-materialids"></a>
- `readonly materialIds?: NumericInput` — Optional (cols - 1) indices into `materials`.
<a id="member-friction"></a>
- `readonly friction?: number` — Coulomb friction coefficient, >= 0. Defaults to `MATERIAL_FIELDS.friction`.
<a id="member-rollingresistance"></a>
- `readonly rollingResistance?: number` — Dimensionless rolling resistance using the larger contact radius. Includes twist in 3D.
<a id="member-rollingfriction"></a>
- `readonly rollingFriction?: number` — Maximum rolling angular impulse per unit normal impulse, metres.
<a id="member-spinningfriction"></a>
- `readonly spinningFriction?: number` — Maximum twisting angular impulse per unit normal impulse, metres.
<a id="member-restitution"></a>
- `readonly restitution?: number` — Restitution from 0 to 1. Defaults to `MATERIAL_FIELDS.restitution`.
<a id="member-youngmodulus"></a>
- `readonly youngModulus?: number` — Young's modulus (Pa) for per-collider Chrono Smooth Contact (SMC). Infinity or omitted is rigid.
<a id="member-poissonratio"></a>
- `readonly poissonRatio?: number` — Poisson's ratio in [0, 0.5) for SMC contact compliance. Defaults to 0.3 when SMC is active.
<a id="member-adhesion"></a>
- `readonly adhesion?: number` — Adhesive load (N for 'constant' model) or work of adhesion (J/m^2 for 'dmt' model), >= 0.
<a id="member-fixinternaledges"></a>
- `readonly fixInternalEdges?: boolean` — Suppress internal contact normals between opted-in faceted or triangle parts of this body.
<a id="member-massmodel"></a>
- `readonly massModel?: "full" | "core" | "firstVertex"` — Rounded shapes include the border by default. A planar triangle may instead use the polar moment of the core about its first vertex.
<a id="member-massoverride"></a>
- `readonly massOverride?: number | ColliderMassProperties` — Hold a mass or a full set of inertial properties fixed across shape edits. Overrides the supplied density until setDensity restores uniform material.
<a id="member-surfacevelocity"></a>
- `readonly surfaceVelocity?: NumericInput` — Velocity of the surface in collider-local coordinates, m/s. Only tangential motion drives contact.
<a id="member-combine"></a>
- `readonly combine?: Partial<Readonly<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution" | "youngModulus" | "poissonRatio" | "adhesion", "geometricMean" | "average" | "min" | "multiply" | "max">>>` — Optional combination rule per coefficient.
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
<a id="member-contactforcethreshold"></a>
- `readonly contactForceThreshold?: number` — Force threshold (N). Defaults to zero with CONTACT_FORCE_EVENTS. Otherwise omit to opt out.
<a id="member-hitspeedthreshold"></a>
- `readonly hitSpeedThreshold?: number` — Report impacts faster than this approach speed (m/s). Omit to opt out.

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`heightfield2d`](heightfield2d.md) · [`HeightfieldOptions`](HeightfieldOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/terrain.ts#L74)

<!-- END GENERATED -->
