[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioChain

# ScenarioChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:105`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/scenario.ts#L105)

**Usage**

```ts
interface ScenarioChain
```

One named, one-sided planar chain in the asset's local coordinates.

## Import

```ts
import type { ScenarioChain } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioChain
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-vertices"></a>
- `readonly vertices: readonly NumericInput[]` — *Unverified: no doc comment*
<a id="member-closed"></a>
- `readonly closed?: boolean` — *Unverified: no doc comment*
<a id="member-cornerpolicy"></a>
- `readonly cornerPolicy?: ChainCornerPolicy` — Use independent Box2D-style segment contacts or unique radial ownership.
<a id="member-ghostbefore"></a>
- `readonly ghostBefore?: NumericInput` — Optional body-space neighbours for the first and last open endpoints.
<a id="member-ghostafter"></a>
- `readonly ghostAfter?: NumericInput` — *Unverified: no doc comment*
<a id="member-materials"></a>
- `readonly materials?: readonly Partial<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution", number>>[]` — One shared patch or one patch per segment, applied over the surface defaults.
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
<a id="member-fixinternaledges"></a>
- `readonly fixInternalEdges?: boolean` — Suppress internal contact normals between opted-in, faceted parts of this body.
<a id="member-massmodel"></a>
- `readonly massModel?: "full" | "core" | "firstVertex"` — Rounded shapes include the border by default. A planar triangle may instead use the polar moment of the core about its first vertex.
<a id="member-massoverride"></a>
- `readonly massOverride?: number | ColliderMassProperties` — Hold a mass or a full set of inertial properties fixed across shape edits. Overrides the supplied density until setDensity restores uniform material.
<a id="member-surfacevelocity"></a>
- `readonly surfaceVelocity?: NumericInput` — Velocity of the surface in collider-local coordinates, m/s. Only tangential motion drives contact.
<a id="member-combine"></a>
- `readonly combine?: Partial<Readonly<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution", "geometricMean" | "average" | "min" | "multiply" | "max">>>` — Optional combination rule per coefficient.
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

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L105`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/scenario.ts#L105)

<!-- END GENERATED -->
