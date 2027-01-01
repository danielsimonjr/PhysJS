[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfOptions

# UrdfOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/urdf.ts#L57)

**Usage**

```ts
interface UrdfOptions
```

Controls for loading a robot description.

## Import

```ts
import type { UrdfOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UrdfOptions
```

## Public Members

<a id="member-defaultcontactmaterial"></a>
- `readonly defaultContactMaterial?: Readonly<Partial<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution" | "youngModulus" | "poissonRatio" | "adhesion", number>>>` — Material for physical bodies with no explicit override.
<a id="member-bodycontactmaterials"></a>
- `readonly bodyContactMaterials?: ReadonlyMap<string, Readonly<Partial<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution" | "youngModulus" | "poissonRatio" | "adhesion", number>>>>` — Overrides keyed by physical link name. Welded shapes take their owner's material.
<a id="member-fixedbase"></a>
- `readonly fixedBase?: boolean` — Root is static by default. A floating base must supply an inertial element.
<a id="member-rootpose"></a>
- `readonly rootPose?: UrdfPose` — Initial pose of the authored root link in world axes, with a wxyz quaternion.
<a id="member-resolvemesh"></a>
- `readonly resolveMesh?: (filename: string, link: string) => UrdfMesh` — Resolve a mesh URI to in-memory geometry. PhysJS never fetches it.
<a id="member-meshplacement"></a>
- `readonly meshPlacement?: "chrono10" | "urdf"` — Apply URDF transforms (default) or the placement conventions of ChParserURDF 10.
<a id="member-planarmode"></a>
- `readonly planarMode?: "planar" | "pointPlane"` — Plane in the parent with normal spin only (default), or a free point on a child-mounted plane.
<a id="member-chronomotors"></a>
- `readonly chronoMotors?: readonly string[]` — Select the actuated axes and stop conventions of ChParserURDF 10 for these joints.
<a id="member-mimicbacklash"></a>
- `readonly mimicBacklash?: ReadonlyMap<string, number>` — Optional backlash half-width in follower units, keyed by mimic joint name.
<a id="member-gravity"></a>
- `readonly gravity?: NumericInput` — Gravity in the authored coordinate frame. Defaults to standard gravity along -Z.
<a id="member-cylindersides"></a>
- `readonly cylinderSides?: number` — Explicitly opt into polygonal cylinders with this many sides.

## See Also

[`importUrdf`](importUrdf.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md) · [`UrdfContactMaterial`](UrdfContactMaterial.md) · [`urdfLinkPose`](urdfLinkPose.md) · [`UrdfNode`](UrdfNode.md) · [`UrdfPose`](UrdfPose.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/urdf.ts#L57)

<!-- END GENERATED -->
