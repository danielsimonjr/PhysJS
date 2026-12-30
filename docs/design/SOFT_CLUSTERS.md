# Soft-body clusters, joints and collision meshes

A cluster selects particles in one [soft body](SOFT_BODIES.md). Attach one or more meshes to control where that part of the body contacts other objects. Two clusters may share particles. Each contact transfers its impulse directly through the selected particle weights, so overlapping groups add no mass or duplicate degrees of freedom.

Run `bun run build` and `bun examples/soft-cluster.ts` for a ball striking a mesh embedded in a tetrahedron. The tetrahedron receives a downward impulse of 4 N s. A fifth unselected particle remains at rest.

```ts
const patch = addSoftCluster(body, [0, 1, 2]);
const panel = addSoftClusterMesh(
  patch,
  { mode: 'direct', particles: [0, 1, 2], indices: [0, 1, 2] },
  { friction: 0.4, radius: 0.005 }
);
const report = stepSoftBodies(world, [body], dt, {
  surfaceContacts: { clusters: [patch], deformable: true },
});
const reaction = softClusterReaction(report, 0, [0, 0, 0]);
console.log(reaction.impulse, reaction.angularImpulse);
console.log(updateSoftSkin(panel.skin).positions);
```

## Binding and motion

`addSoftCluster(body, particles)` accepts a nonempty list of valid parent particle indices and keeps the first occurrence of each. Its `origin` is the rest center of mass, including pins. `softClusterState` returns current mass-weighted position and velocity, mass, and pinned particle indices. Momentum of overlapping groups should never be added to obtain whole-body momentum.

The second argument to `addSoftClusterMesh` uses the [skin connectivity format](SOFT_SKINS.md). Its `indices` are pairs of mesh vertex indices in 2D and triples in 3D. For clusters, **vertices are relative to the cluster's rest origin** with axes parallel to the rest world axes.

| Mode | Binding and support |
| --- | --- |
| `direct` | Supply one parent particle index per vertex in `particles`. All must belong to this cluster. |
| `nearest` | Match each vertex in `vertices` to the closest member within `tolerance` (default 1 µm). |
| `cells` (default) | Embed `vertices` in active simplices wholly within the selection. The selected cells must cover each mesh element. Float32 rounding is evaluated in the input frame. |

An exact direct or nearest boundary face disappears when the face is cut. The same modes can add a panel where no lattice face exists. Such panels depend on the existing structural edges between their corners. Cutting one removes the panel. A panel without supporting links retains its explicit particle binding until removed. Cell meshes follow the [host coverage rules](SOFT_SKINS.md). Mesh vertices contribute no new elasticity.

Pin or release the selected group with `setSoftClusterPinned(cluster, pinned)`. Detach any rigid attachments before pinning. For a pinned cluster, `setSoftClusterTarget(cluster, center, rotation)` sends each rest offset to its rotated position about the new center over the next step. Use `[angle]` in radians or `[w, x, y, z]` in 3D. The default rotation is identity. Each particle follows a straight chord between positions. Subdivide large rotations. Pinning changes the underlying particles for every group. When targets overlap, the last target assigned to a particle wins.

## Collision control and reports

- Pass `surfaceContacts.clusters` on each step, including when using `createWasmSoftStepper`. For each represented body the selected meshes replace the ordinary boundary even when all are disabled. Set `includeBoundary: true` to retain its lattice boundary. An explicit entry in `surfaceContacts.skins` already replaces that boundary and runs alongside selected clusters. Other soft bodies retain their ordinary surfaces. Particle colliders stay active. Use `particleRadius: 0` for mesh-only contact.
- A mesh's `radius` overrides its side of the step stand-off. Each of `friction`, `restitution`, `collisionGroups` and `solverGroups` overrides the corresponding particle setting unless the step provides an override. Disabled particles, sensors and joint exclusions still apply.
- `deformable: true` enables [two-way surface contact](SOFT_BODIES.md#deformable-pairs-and-self-contact). Mesh `selfContacts` defaults to the owning body's flag. Both sides within a body must permit self contact. The ordinary shared-host and neighbor exclusions apply. Avoid authoring coincident layers over the same contact area.
- A cluster location in `report.surfaceContacts` or on either side of `report.deformableContacts` supplies `cluster` (index into the step's cluster array), `mesh` (stable slot in that cluster), element `face`, `barycentric` coordinates, and merged parent `nodes` and `weights`. Read the resultant impulse in N s and angular impulse about a world point in N m s with `softClusterReaction(report, clusterIndex, point)`. The sum covers the selected mesh rows, including pin reactions. It excludes spring, particle-collider and joint loads. Predicted contacts use the predicted moment arms.
- `softClusterMeshes` lists meshes in slot order. Use `setSoftClusterMeshEnabled(mesh, enabled)` to switch one on or off. `removeSoftClusterMesh` leaves a null slot. `removeSoftCluster` unregisters the group and its meshes without altering particle motion, pins or attachments. Omit removed groups from future steps. `isSoftClusterLive` checks registration and particle survival.

Clusters support [joint anchors](#joints-on-selected-particles) without an extra rigid body. Shape matching and automatic splitting are unavailable. Use `mesh.skin` for [ray, projection and rendering operations](SOFT_SKINS.md). Ordinary world queries see the particle colliders. Use [named soft-body clusters](SCENARIOS.md#named-soft-body-clusters) for JSON and YAML definitions and checkpoint replay. Recreate any separate runtime-only groups with the restored body.

## Joints on selected particles

Use `addSoftClusterJoint(cluster, target, options)` to attach a selected group to an external rigid body handle or another cluster in the same world. Groups may overlap. Include both lattices when the second end is a cluster on a different soft body. Pass joints in `clusterJoints` on **each** step. They work with both steppers, independently of `surfaceContacts.clusters`. See [the offset pivot example](../../examples/soft-cluster-joint.ts) and [named cluster joints](SCENARIOS.md#named-cluster-joints) for JSON, YAML and checkpoint replay.

```ts
const pivot = addSoftClusterJoint(cluster, payload, {
  type: 'spherical',
  anchorA: [1, 0, 0],
});
const report = stepSoftBodies(world, [body], dt, { clusterJoints: [pivot] });
const joint = report.clusterJoints![0]!;
console.log('Mean payload force', joint.b.impulse.map((x) => x / dt));
console.log('Cluster angular impulse', joint.a.angularImpulse);
```

Both `anchorA` and `anchorB` default to zero. Give them in the local frames of their respective ends. Each cluster frame follows its mass center and the proper rotation that best fits the particle rest offsets to the current configuration, weighted by particle mass. Its rest orientation is the identity. A rigid endpoint uses its ordinary body frame. `softClusterFrame(cluster)` returns the position, linear velocity, rotation and angular velocity. Angular quantities are null when the fit cannot determine a unique rotation. Centered spherical, distance, rope and spring constraints still work in that case. For an offset anchor or orientation constraint use at least two distinct particles in 2D or three noncollinear particles in 3D. Check that the fit stays nonsingular. An invalid fit for a required rotation stops the step before forces or velocities change.

| Joint type | Parameters and behavior |
| --- | --- |
| `spherical`, also `revolute` in 2D | Hold the anchors together and allow free rotation. |
| `fixed` | Hold the anchors and align the two local frames. Optional `frameA` and `frameB` are local rotations in radians as [angle] or quaternions [w, x, y, z]. |
| `hinge` in 3D | Hold the anchors and align the local `axis` on A with `axisB` on B. B defaults to the same local axis. Allow spin about the hinge. |
| `prismatic` | Allow translation only along `axis` in A's local body frame. Lock orientation as for `fixed`. |
| `distance` | Hold `restLength` in metres. Zero closes the anchors in all translation directions. |
| `rope` | Limit extension to positive `maxLength`. Tension starts when the linearized step would exceed the limit. |
| `spring` | Implicit axial spring with `restLength`, positive `stiffness` in N/m and optional `damping` in N s/m. A zero rest length gives a Cartesian spring-damper. |

For hard joints, `correction` in [0, 1] sets the fraction of anchor or orientation error to correct per step. The default is 0.2. Springs use stiffness and damping instead. With spring constant k, damping c and step h, the scalar solve adds `1 / (h (c + h k))` to the inverse effective mass and targets `−k (length − restLength) / (c + h k)`. Subdivide large rotations or fast tangential rope motion because the solve linearizes the constraint about the current pose.

`report.clusterJoints` follows the submitted order. Each entry contains the initial anchor `distance`, constrained `angleError` in radians, and sides `a` and `b`. Each side gives its initial world `anchor`, mass `center`, signed `impulse` in N s and `angularImpulse` about that center in N m s. Cluster sides also include `particleImpulses` in selection order. They include the share carried by each pin. Sum the two shares of a shared particle. Joint impulses are separate from collision-only `softClusterReaction`.

The solver differentiates the mass-weighted rotation fit. For fitted rest offsets sᵢ and current offsets xᵢ, form `D = Σ mᵢ [(sᵢ · xᵢ) I − sᵢ xᵢᵀ]`. The angular velocity satisfies `D ω = Σ mᵢ sᵢ × vᵢ`. The transpose of this mapping sends an angular impulse T and linear impulse J to each particle as `mᵢ [J / M + (D⁻¹ T) × sᵢ]`. The solver combines shared-particle gradients before solving each joint's small effective mass matrix. Equal and opposite reactions act at a common point to conserve momentum for unconstrained endpoints. If neither cluster defines an orientation, only their centers participate and separated centers can introduce a couple. Pins, locked axes and fixed or driven bodies can carry external reactions.

Use `removeSoftClusterJoint` to retire a joint and `isSoftClusterJointLive` to test it. Removing a cluster or endpoint invalidates affected joints. Do not pass retired or duplicate joints. Cluster joints have no separate body handle, motor, angle limit, warm-start state or automatic collision exclusion. Use particle and mesh groups for collision filtering. Membership stays fixed through tears.

## Independent Rapier JS 0.21.0 checks

Run `cd functions && bun test tests/soft-cluster.test.ts` after building. Native runs used the 2D and 3D packages outside the workspace. For the native meshes use `World.addSoftBodyCluster`, the resulting `clusterProxy`, and `World.createDeformableCollider`. Set `PolylineFlags.DEFORMABLE` for 2D polylines or `TriMeshFlags.DEFORMABLE` for 3D triangles. Use `SoftMeshBinding.direct`, `directByPosition(0.0001)` or `skinned()`. A descriptor without the deformable flag returned null in both dimensions.

### Weighted origin and rigid target

Use particles (2, 3, 0), (4, 3, 0), (3, 3, 3), (4, 5, 0) with masses 1, 2, 3, 4 kg. Drop Z in 2D. Select the first two particles in 2D or the first three in 3D. The expected origins are (10/3, 3) and (19/6, 3, 1.5). Native direct binding accepted the corresponding IDs and rejected particle 3 outside the group. Nearest binding accepted local coordinates and rejected unshifted world coordinates. An overlapping selection [0, 1] was valid. Rapier dropped invalid indices from a mixed selection. PhysJS rejects the selection to prevent silent misbinding.

Pin the first cluster and target (5, 2, 1) with a 90° rotation about +Z. Disable gravity, sleeping and the default surface. Use one native solver iteration and one step of 1/120 s. All selected Float32 vertex coordinates agreed within 0.3 µm. The comparison uses particle coordinates. Native proxy orientation can differ from the prescribed rotation for a flat selection.

### Ball on a cluster

At 240 Hz disable gravity, linear damping, sleeping, friction, restitution, particle radius and the native default surface. Use one native solver iteration with other solver settings unchanged. Each particle has mass 1 kg. Include a free extra particle at (10, 10, 0) outside the selection.

For direct and nearest modes select the segment or triangle from the [parallel-face experiment](SOFT_BODIES.md#parallel-deformable-faces), keeping only its lower face. For cell mode use the lower simplex and smaller embedded face in the [skin-pair experiment](SOFT_BODIES.md#embedded-skin-pairs). Drop Z in 2D. Put a 1 kg rigid ball of radius 0.25 m at (0, 0.25, 0). Use zero native ball density and additional mass 1, or `contributesMass: false` in PhysJS. With `n` selected particles set the ball's initial Y velocity to `−(n + 1)` m/s.

| Case | Rapier ball Y velocity at step 1 (m/s) | PhysJS (m/s) | Rapier step 4 (m/s) |
| --- | ---: | ---: | ---: |
| 2D direct or nearest, free | −2.62120914 | −1 | −0.82778609 |
| 2D direct or nearest, pinned | −2.60624313 | 0 | 0.02186067 |
| 2D cells, free | −1.19254744 | −1 | −0.97227162 |
| 2D cells, pinned | −0.47384560 | 0 | 0.06654333 |
| 3D direct or nearest, free | −1 | −1 | −0.99999958 |
| 3D direct or nearest, pinned | 0 | 0 | 0.00000004 |
| 3D cells, free | −1 | −1 | −0.99999970 |
| 3D cells, pinned | 0 | 0 | 0.00000001 |

Equal host weights give inverse effective mass `1 + 1/n` for a free cluster and ball. PhysJS transfers `n` N s to the ball and all participants move together at −1 m/s. Pinning removes the lattice response and the ball stops. The 3D first-step ball heights differed by less than 0.283 mm. The native 2D runs transfer the impulse over several steps and exhibit more penetration and rebound. The first-step velocity difference reaches 2.6063 m/s on a pinned segment. PhysJS retains the analytical instantaneous impulse.

### Cluster joints to a rigid payload

Run `cd functions && bun test tests/soft-cluster-joint.test.ts`. The separate native probes used zero gravity, one solver iteration and a 1/120 s step. Place one 1 kg particle at each positive and negative unit axis, so there are four selected particles in 2D or six in 3D. Add one unselected particle at (10, 10, 0). Use a `SoftBodyDesc` with zero damping and particle radius, sleeping off and `setNoSurfaceCollider()`. Attach a free 1 kg rigid body without rotational inertia to the selected particles through `World.createImpulseJoint` on `body.clusterProxy(index)`. Set its initial Y velocity to −5 or −7 m/s respectively. The rigid local anchor is zero. The cluster anchor is at the center or 1 m along +X. Start the payload at that anchor for pivots and fixed joints or 1 m below it for a rope or spring.

| Free selection, first-step payload Y velocity (m/s) | Rapier 2D | PhysJS 2D | Rapier 3D | PhysJS 3D |
| --- | ---: | ---: | ---: | ---: |
| Centered pivot | −1 | −1 | −1 | −1 |
| Offset pivot or taut 1 m rope | −1.66666675 | −1.66666667 | −2.05882359 | −2.05882353 |
| Offset fixed or X slider | −1 | −1 | −1 | −1 |
| Centered spring | −4.58878517 | −4.58878505 | −6.42032623 | −6.42032622 |
| Offset spring | −4.59706974 | −4.59706960 | −6.43208361 | −6.43208344 |

The pivots use `JointData.revolute` in 2D and `spherical` in 3D. A native 3D revolute joint about Z produced the same first-step velocities as the spherical joint. Use `JointData.spring(1, 120, 10, anchorA, anchorB)` for the last two rows. The cluster inertia about Z is 4 kg m². The offset pivot gives inverse effective mass `1 + 1 / n + 1 / 4` for n selected particles. With all selected particles pinned, PhysJS stopped the payload in one step. The native offset pivot left Y velocities of −0.02057600 and −0.01540661 m/s in 2D and 3D. These captures measure first-step response. Longer trajectories can diverge as the selection deforms or rotates.
