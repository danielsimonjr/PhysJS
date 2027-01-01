[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfRobot

# UrdfRobot

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf.ts#L89)

**Usage**

```ts
interface UrdfRobot
```

Robot assembled from a URDF description.

## Import

```ts
import type { UrdfRobot } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UrdfRobot
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-root"></a>
- `readonly root: string` — *Unverified: no doc comment*
<a id="member-linkframes"></a>
- `readonly linkFrames: ReadonlyMap<string, UrdfPose>` — Link frame expressed in the body's principal frame.
<a id="member-linkowners"></a>
- `readonly linkOwners: ReadonlyMap<string, string>` — Authored link to the scenario instance carrying its geometry and inertia.
<a id="member-chronomotors"></a>
- `readonly chronoMotors: ReadonlySet<string>` — Motor names using Chrono 10 axes and stops.
<a id="member-mimics"></a>
- `readonly mimics?: ReadonlyMap<string, ResolvedMimic>` — Present for models with mimic constraints, keyed by follower joint name.
<a id="member-transmissions"></a>
- `readonly transmissions: ReadonlyMap<string, UrdfTransmission>` — ROS SimpleTransmission bindings keyed by actuator name.
<a id="member-coupledtransmissions"></a>
- `readonly coupledTransmissions?: ReadonlyMap<string, UrdfCoupledTransmission>` — Two-input mappings keyed by transmission name, when present.
<a id="member-ratings"></a>
- `readonly ratings: ReadonlyMap<string, { effort?: number; velocity?: number; }>` — Actuator ratings, available to controllers. Joint stops are applied separately.
<a id="member-reduced"></a>
- `readonly reduced?: LoadedReduced` — *Unverified: no doc comment*
<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-bodies"></a>
- `readonly bodies: ReadonlyMap<string, BodyHandle>` — *Unverified: no doc comment*
<a id="member-chains"></a>
- `readonly chains: ReadonlyMap<string, ReadonlyMap<string, ChainHandle>>` — Instance ID to local chain ID to live handle. Only populated groups appear.
<a id="member-voxelgrids"></a>
- `readonly voxelGrids: ReadonlyMap<string, ReadonlyMap<string, VoxelGridHandle>>` — *Unverified: no doc comment*
<a id="member-joints"></a>
- `readonly joints: ReadonlyMap<string, JointHandle>` — *Unverified: no doc comment*
<a id="member-controllers"></a>
- `readonly controllers: ReadonlyMap<string, LoadedController>` — *Unverified: no doc comment*
<a id="member-hydraulics"></a>
- `readonly hydraulics: ReadonlyMap<string, LoadedHydraulic>` — *Unverified: no doc comment*
<a id="member-hydraulicrail"></a>
- `readonly hydraulicRail?: { readonly options: HydraulicRail["options"]; state: HydraulicRailState; }` — *Unverified: no doc comment*
<a id="member-shelltires"></a>
- `readonly shellTires: ReadonlyMap<string, ShellTire>` — Call applyShellTire for each tire before advancing the world.
<a id="member-softbodies"></a>
- `readonly softBodies: ReadonlyMap<string, SoftBody>` — Advance these together with stepSoftBodies on the same world.
<a id="member-softskins"></a>
- `readonly softSkins: ReadonlyMap<string, SoftSkin>` — *Unverified: no doc comment*
<a id="member-softclusters"></a>
- `readonly softClusters: ReadonlyMap<string, SoftCluster>` — *Unverified: no doc comment*
<a id="member-softclusterjoints"></a>
- `readonly softClusterJoints: ReadonlyMap<string, SoftClusterJoint>` — Includes removed joints. Filter by isSoftClusterJointLive before stepping.
<a id="member-soils"></a>
- `readonly soils: ReadonlyMap<string, LoadedSoil>` — *Unverified: no doc comment*
<a id="member-fluid"></a>
- `readonly fluid?: FluidCoupling` — Use stepCoupledFluid instead of a separate rigid step while coupled.
<a id="member-scenario"></a>
- `readonly scenario: Scenario` — *Unverified: no doc comment*

## See Also

[`importUrdf`](importUrdf.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md) · [`UrdfContactMaterial`](UrdfContactMaterial.md) · [`urdfLinkPose`](urdfLinkPose.md) · [`UrdfNode`](UrdfNode.md) · [`UrdfOptions`](UrdfOptions.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf.ts#L89)

<!-- END GENERATED -->
