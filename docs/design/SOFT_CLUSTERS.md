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

Clusters support [joint anchors](#joints-on-selected-particles) without an extra rigid body. Shape targets follow connected pieces after a cut. Splitting into separate soft bodies remains manual. Use `mesh.skin` for [ray, projection and rendering operations](SOFT_SKINS.md). Ordinary world queries see the particle colliders and any colliders attached to a proxy. Use [named soft-body clusters](SCENARIOS.md#named-soft-body-clusters) for JSON and YAML definitions and checkpoint replay. Recreate any separate runtime-only groups with the restored body.

## Attaching rigid colliders

Use a proxy to mount an ordinary world collider or joint on a cluster. Attach the handle once. Include its soft body in every soft step. A rigid world step alone cannot transfer the load. For a mesh that must change shape with its particles, use a cluster mesh instead.

```ts
const handle = addSoftClusterProxy(patch);
addCollider(world, handle, {
  shape: { type: 'sphere', radius: 0.06 },
  offset: [0, 0.04, 0],
  density: 1,
  contributesMass: false,
});
stepSoftBodies(world, [body], dt);
```

The world stores an enabled velocity-driven kinematic handle. During the coupled solve it responds with the mobile particles' mass and inertia. Each sweep transfers changes in rigid velocity to the particles, then gathers their motion again. The fitted frame follows the selection at the end of the step. A fully pinned group drives the handle without receiving velocity changes. Avoid overlapping collision layers and subdivide large rotations. Overlapping selections exchange impulses iteratively and may need more solver iterations. Contacts between a proxy and particles in its own lattice are filtered.

Use the cluster load functions below to push on the selection. Call `syncSoftClusterProxy(patch)` after editing particle positions or velocities if you need an immediate world query. Use `getSoftClusterProxy(patch)` to retrieve the body handle. Keep it enabled and free of axis locks. `removeSoftClusterProxy(patch)` detaches the proxy. An automatically created handle, its colliders and joints are deleted on detachment or removal of the group. Detach before manually renumbering the lattice with `separateSoftPieces`.

In JSON and YAML, set a soft cluster's `proxy` to the name of a separate `kinematic-velocity` instance with authored colliders. Each such instance can serve one cluster. Scenario checkpoints preserve this binding. A borrowed body survives detachment. Runtime-only proxies have no scenario identifier and cannot be checkpointed.

### Fracture with a rigid proxy

With `stepScenarioSoftBodies` and `splitClusters: true`, the original cluster handle follows the selection with the greatest particle mass. All its ordinary colliders stay on that handle. Their local placements change so that their world poses do not jump when the origin moves. A newly separated selection receives an empty handle. Use `getSoftClusterProxy` on the new selection before attaching colliders. These handles and attachments survive checkpoints. When ordinary rigid joints, chains or packed voxel colliders block the transfer, the lattice stays together and its name appears in `retained`. Use named soft cluster joints for automatic endpoint reassignment.

The [strand controls](../../functions/tests/soft-proxy-transfer.test.ts) compare 48 Rapier JS rope splits with 108 resulting clusters and 384 sensor poses. In ten trials, the original cluster moved to a different body fragment. These checks cover stationary straight strands in both dimensions. They leave fracture during impact and simultaneous transfer of arbitrary rigid joints open.

### Impact checks

The 96 Rapier JS 0.21.0 soft-cluster controls in `soft-cluster-proxy.test.ts` cover one impact step with centered and offset colliders in both dimensions, including immovable obstacles. Both steppers stay within 0.116 mm in collider position and 0.038 mm/s in particle speed. The controls measure impulse transfer. They do not validate finite deformations or repeated impacts.

## Applying loads to a selection

Use `softClusterMotion(cluster)` to inspect the current mass, center, linear velocity, angular velocity, world inertia and its inverse on the moving axes. This calculation excludes pinned particles. A fully pinned selection returns `null`. The original `softClusterState` includes pins. The fitted material orientation in `softClusterFrame` serves a different purpose and can rotate at another rate under shear.

```ts
const group = addSoftCluster(beam, [0, 1, 2, 3])
applySoftClusterImpulse(group, [1, -0.4, 0.2], [0.2, 0.5, 0.4])
applySoftClusterTorque(group, [-0.8, 0.3, 0.7])
stepSoftBodies(world, [beam], 1 / 120)
```

- `applySoftClusterImpulse` and `applySoftClusterForce` take a world vector and an optional application point in metres. The default point is the mobile center. Use N s for impulses and N for forces.
- `applySoftClusterAngularImpulse` and `applySoftClusterTorque` apply a couple in N m s or N m. A planar couple has one Z component. Point masses have no independent spin. A single moving point cannot carry a couple, and a line cannot carry a couple about itself.
- Impulses act immediately. Forces and torques add to ordinary particle accumulators for the next step. Reapply them for sustained loading. An earlier force and a later shift of the selection can change the resultant moment.

With particle arms **r** measured from the mobile center, the orbital inertia is Σ m (|**r**|² I − **r r**ᵀ). The change in particle velocity under impulse **J** and moment **L** is **J** / M + (I⁺ **L**) × **r**. This preserves linear momentum and the supported angular impulse while leaving internal deformation velocities unchanged. The inverse excludes moments below 10⁻¹² of the tensor scale.

The [load tests](../../functions/tests/soft-cluster-load.test.ts) compare [128 Rapier 0.21.0 proxy cases](../../functions/tests/fixtures/rapier-proxy-loads.json) on each backend. Signed axis points with one extra unselected particle vary dimension, aspect ratio, orientation, mass, pin state and load. Compare two 1/120 s steps without gravity or structural links. Maximum component differences were 3.28 × 10⁻⁸ m/s in particle velocity, 7.42 × 10⁻⁸ m in center position, 2.19 × 10⁻⁸ m/s in center speed and 8.16 × 10⁻⁸ rad/s in spin. The cases isolate applied loads on initially rigid arrangements. They do not measure contact forces on attached colliders.

## Shape matching

Whole-body and local shape matching run in the same velocity sweeps as contacts and joints. The following example stiffens a patch while leaving the rest of the sheet flexible.

```ts
const corner = addSoftCluster(sheet, [0, 1, 5, 6]);
setSoftClusterShapeMatching(corner, { hertz: 24, dampingRatio: 0.7 });
stepSoftBodies(sheet.world, [sheet], 1 / 120);
setSoftClusterShapeMatching(corner, false);
```

A matching selection needs no collision mesh or surface settings. Use `getSoftClusterShapeMatching` to inspect its spring, or `setSoftShapeMatching` to control the whole lattice. Both `softBodies` and `softClusters` accept `shapeMatching` in JSON and YAML. Checkpoints preserve runtime edits. Whole-body matching runs first, then active clusters in creation order. Removing a cluster removes its shape target.

For each selection PhysJS computes the mass-weighted proper rotation from rest to current offsets. A collinear rest shape has a direction but no observable twist. If the direction is undefined or the fit collapses, the constraint is skipped. Pin positions contribute to the fit. Only free particles contribute to the mean velocity and angular momentum used to remove rigid motion. The remaining deformation velocities and rotated rest offsets drive an implicit spring with the [same frequency and damping convention as the edges](SOFT_BODIES.md#solver-and-limits). Each participating selection counts as one block in the step report. After a structural cut, matching runs independently on the surviving connected pieces. A selection with fewer than two particles, no free particles or zero frequency adds no block.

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

Use `removeSoftClusterJoint` to retire a joint and `isSoftClusterJointLive` to test it. Removing a cluster or endpoint invalidates affected joints. Do not pass retired or duplicate joints. Cluster joints have no separate body handle or automatic collision exclusion. Use particle and mesh groups for collision filtering. Membership stays fixed through tears.

### Motors and limits

Set `motor` and `limits` independently on a 2D `revolute`, 3D `hinge` or `prismatic` joint in either dimension. The motor takes the same `JointAxisMotor` settings as a generic rigid joint. Supply a finite `maxEffort` in newtons for a slider or newton-metres for a hinge. Zero disables the motor. Stop reactions can exceed this cap.

```ts
const slide = addSoftClusterJoint(platform, carriage, {
  type: 'prismatic',
  axis: [1, 0, 0],
  limits: [-0.5, 0.5],
  motor: { speed: 2, maxEffort: 30 },
});
const report = stepSoftBodies(world, [lattice], dt, { clusterJoints: [slide] });
const axis = report.clusterJoints![0]!.axis!;
console.log(axis.position, axis.speed, axis.motorEffort, axis.limitEffort);
setSoftClusterJointMotor(slide, { target: 0, stiffness: 100, damping: 15, maxEffort: 30 });
setSoftClusterJointLimits(slide, [-0.2, 0.2]);
```

- A slider measures the anchor separation along A's current axis. An angular joint measures B's signed twist relative to A in radians. For unequal local hinge axes the zero-angle pose aligns B's axis with A's by the shortest rotation. By default angular targets and limits must lie strictly inside (−π, π). A position drive takes the shortest angular path unless stops are installed or continuous tracking is enabled.
- `speed` alone commands a capped velocity. Add positive `damping` to approach the speed implicitly. Supply `target` with positive `stiffness` for a position drive. With step h, stiffness k, damping c and nonzero gain g = c + hk, the solver targets `speed + (k/g) (target − position)` with inverse mass increment `1/(hg)`. The default `model: 'force'` uses physical gains. For `model: 'acceleration'` the gains scale with the effective mass after eliminating the locked directions.
- `limits: [lower, upper]` activates both stops. Equal bounds lock the coordinate. The solver predicts crossings within a linearized step and uses `correction` to recover an existing violation. The motor and stop act together. At a blocked stop the motor can still draw its full effort, balanced by the opposing stop. The motor cap applies to the total impulse across all iterations.
- `axis` gives the initial signed `position`, the pre-solve `initialSpeed` and final `speed` computed with that step's velocity Jacobian. It reports the signed `motorImpulse` and `limitImpulse` on B and their per-step averages `motorEffort` and `limitEffort`. The two side reports include the combined wrench, including any reaction from the locked directions. An immovable coordinate reports zero actuator effort.
- A controlled joint requires well-defined rotation at both selections. When the two world hinge axes are opposite, the twist is undefined. The solver omits the axis report and drive until the swing correction restores alignment. Substep large rotations.
- `getSoftClusterJointControl(joint)` returns the immutable current settings. The original `joint.options` stays unchanged. Omit the second argument to either setter to disengage the corresponding control.

### Tracking turns

Set `continuousAngle: true` on a 2D `revolute` or 3D `hinge` at creation. This keeps the same zero-angle pose as the ordinary hinge. Tracking starts on the principal branch and continues through full turns even when both the drive and the limits are off. Motor targets and stop coordinates are absolute radians. After two full revolutions a target of zero commands two turns back.

```ts
const shaft = addSoftClusterJoint(mount, rotor, {
  type: 'hinge',
  axis: [0, 0, 1],
  continuousAngle: true,
  warmStart: true,
  limits: [-4 * Math.PI, 4 * Math.PI + 0.25],
  motor: { speed: 12, damping: 1e6, maxEffort: 1e6 },
});
const report = stepSoftBodies(world, [base], 1 / 120, { clusterJoints: [shaft] });
const before = report.clusterJoints![0]!.axis?.position;
const after = getSoftClusterJointState(shaft).angle;
```

The solver picks the equivalent twist closest to its previous sample. Use steps small enough for relative twist to change by **less than π** between samples. A skipped step, teleport or very fast motion can hide complete turns. The positional part of a continuous servo and the recovery from an existing stop violation are each capped at π/2 radians per step. A velocity command or an external impulse can still exceed that speed. If the world hinge axes are nearly opposite (`1 + dot(a, b) < 1e-10`), the solver holds the last valid angle, skips the motor and stops, and omits the axis report for that step. Tracking resumes on the nearest branch. Starting at the singularity uses zero as the initial reference.

### Joint warm starts

Set `warmStart: true` on any cluster joint to reuse the previous step's impulses. This defaults to false. The world option `solver.warmStart: false` overrides the joint. All cluster joints measure their initial speeds before any cluster warm start. A requested joint reports `warmStarted: true` if a nonzero estimate was applied. The reported total impulses include that estimate once.

The solver scales the previous impulse by the ratio of new to old step duration. It projects the world-space force and torque impulses onto the current locked directions and removes reactions along directions with zero effective response. The free-axis estimate uses the current motor cap and permits an uncapped stop reaction only for a stop still engaged. A slack rope ignores its previous tension. The solver then corrects the accumulated impulses in each sweep. Reuse can accelerate coupled, slowly changing loads, but a large change in loading or pose can make a previous estimate inaccurate. Increase the iteration count for rapidly changing conditions.

Changing either control or skipping a world step clears the reusable impulses and leaves the angle reference intact. `getSoftClusterJointState(joint)` returns an independent copy of the optional `angle` and `cache`. The cache records the world step number, timestep, linear and angular impulses on B at the common point, and the signed combined motor and stop impulse. To clear the cache after a teleport, call `restoreSoftClusterJointState(joint, { angle })` with the desired winding reference on a continuous joint or pass `{}` on other joints.

[Scenario checkpoints](SCENARIOS.md#named-cluster-joints) preserve both settings, live controls, angle history and cached impulses. Plain JSON and YAML serialization writes the initial document. A world-only snapshot omits external cluster state. For manual replay restore the same world step, soft bodies, joint bindings and motor and limit settings before passing the saved state to `restoreSoftClusterJointState`. Use the [two-turn YAML scenario](../../examples/cluster-turns.yaml) with `node examples/cluster-turns.mjs` after building. It replays the second turn and stop through WASM before reversing the motor.

### Coupled load check

The [warm-start tests](../../functions/tests/soft-cluster-warm.test.ts) join a 1 kg free particle to a pinned particle, then attach a 1 kg payload to the free particle. Use centered spherical joints, zero positional correction, gravity −10 m/s², a 10 ms step and one sweep in that order. The exact constrained velocity is zero. Without reuse the first constraint stops the particle and the second averages its speed with the payload. Thus `v[n] = (v[n−1] − 0.1) / 2`. The table gives measured payload Y velocities in m/s in both dimensions.

| Step | Cold start | Warm start |
| ---: | ---: | ---: |
| 1 | −0.05 | −0.05 |
| 2 | −0.075 | −0.05 |
| 4 | −0.09375 | 0 |
| 5 | −0.096875 | 0.0125 |
| 8 | −0.099609375 | 0 |

The sign change at step 5 illustrates overshoot. After a converged step, halving the timestep gives support and payload impulses of 0.1 and 0.05 N s in one warm sweep within 10⁻¹² N s.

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

### Powered hinges and sliders

Run `cd functions && bun test tests/soft-cluster-drive.test.ts`. The independent Rapier JS 0.21.0 probes use the same free selection, gravity and timestep as the payload test. Give the payload mass 2 kg and principal moments 2 kg m², use coincident zero anchors and start at rest. Couple the proxy to the payload by an X prismatic joint or a revolute joint about Z. Select `MotorModel.ForceBased` or `AccelerationBased` with `configureMotorModel`. Set `setMotorMaxForce(10000)` unless indicated.

| First-step payload X speed in m/s or Z spin in rad/s | 2D slider and both hinges, force / acceleration | 3D slider, force / acceleration |
| --- | ---: | ---: |
| `configureMotorVelocity(3, 120)` | 0.857143 / 1 | 0.9 / 1.125 |
| `configureMotorVelocity(3, 12)` | 0.139535 / 0.181818 | 0.140625 / 0.204545 |
| `configureMotorVelocity(3, 120)`, cap 12 | 0.05 / 0.05 | 0.05 / 0.05 |
| `configureMotor(0.4, 0, 1200, 30)` | 1.6 / 2 | 1.636364 / 2.25 |
| `configureMotor(0.4, 3, 1200, 30)` | 2 / 2.5 | 2.045455 / 2.8125 |

All 40 PhysJS first-step payload speeds are within 0.000001 of the corresponding native measurements. For `setLimits(0, 0)` with no motor and initial payload speed 3, both simulations give 1 for the two hinges and 2D slider and 0.75 for the 3D slider.

The policies differ near a stop. With bounds [−0.1, 0.1], initial coordinate 0.09 and speed 3, all four native joints retained payload speed 3 for the first step. PhysJS caps the predicted relative speed at 1.2, giving payload speed 1.8 for the hinges and 2D slider or 1.65 for the 3D slider. At exactly 0.1 the native 3D hinge also retained speed 3, while PhysJS stopped relative motion. These probes compare first-step velocities only. They do not establish equal long-term trajectories or native reaction loads.

### Multiple revolutions against a pinned cluster

The [native traces](../../functions/tests/fixtures/cluster-turns.json) use the unit-axis selection from the payload test with all selected particles pinned using `setClusterPinned`. Use the 2 kg payload, a revolute joint about Z, force-based gains and a 10⁶ N m cap. Run 180 steps at 120 Hz with one solver iteration. Accumulate the payload's signed rotation increments, reducing each increment to the principal branch. In 3D the rotation about Z is `2 * atan2(q.z, q.w)`. Native measurements come from Rapier JS 0.21.0 in each dimension.

| Command | Rapier 2D final angle (rad) | Rapier 3D final angle (rad) | PhysJS 2D and 3D (rad) |
| --- | ---: | ---: | ---: |
| Velocity 12 rad/s, damping 10⁶ | 17.939114 | 17.983771 | 17.999976 |
| Same with limits [−4π, 4π + 0.25] | 17.939114 | 17.983771 | 12.816371 |
| Target 4π + 0.25, stiffness 100, damping 20, zero speed | 41.980144 | 43.253469 | 12.806346 |

Both Rapier builds accepted the large limits and passed the upper bound. The native position drives also continued past the target. PhysJS reaches the specified stop on step 129. For the unconstrained velocity drive, the sampled angles differ from Rapier by at most 0.061 rad in 2D and 0.017 rad in 3D. The [trajectory tests](../../functions/tests/soft-cluster-winding.test.ts) independently solve the scalar backward Euler equation `v' = (I v + h k (target − q) + h c speed) / (I + h c + h² k)` with inertia I = 2 kg m², timestep h, stiffness k and damping c. For the stop, also cap the speed at `(upper − q) / h`. The measured PhysJS angles agree with `q' = q + h v'` within 10⁻¹⁰ rad over all 180 steps. These comparisons cover the specified pinned, aligned system.
