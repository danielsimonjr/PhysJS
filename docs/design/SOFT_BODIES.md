# Deformable bodies in a rigid world

Use `addSoftBody` to create a lattice of particles and `stepSoftBodies` to solve its springs and volume constraints together with world contacts and joints. For objects small enough to pass through the gaps, enable [surface contacts](#surface-contacts). Each free particle is an ordinary dynamic body with rotation locked. Its handle works with `applyForce`, `setPosition`, `setLinearVelocity`, collision queries and rigid-body joints.

```ts
import {
  addSoftBody,
  createWorld,
  setSoftTarget,
  softRope,
  softState,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, -10] });
const rope = addSoftBody(world, {
  ...softRope([0, 1], [2, 1], 5),
  pinned: [0],
  particleMass: 1,
  particleRadius: 0.06,
  material: { edgeHertz: 30, bendHertz: 10 },
});
setSoftTarget(rope, 0, [0, 1.01]);
for (let i = 0; i < 60; i++) stepSoftBodies(world, [rope], 1 / 120);
console.log(softState(rope).positions[4]);
```

**Advance the entire world once per time step.** Include all its soft bodies in the same call to `stepSoftBodies(world, bodies, dt, { iterations, hooks })`. Calling `step` as well advances time again and bypasses the elastic constraints and self-contact exclusions. Supply the usual rigid contact hooks through `hooks`. The returned report counts the mobile elastic rows, sweeps, maximum tensile strain and tears. The ordinary profiling hook counts the rigid contact and joint rows.

For a reusable AssemblyScript integrator, call `createWasmSoftStepper({ simd: 'auto' })` once and use the returned function in place of `stepSoftBodies`. The regular and SIMD kernels advance eligible semi-implicit Euler velocities and positions. Elastic constraints, contact, topology and the other integrators run in TypeScript. A rigid island with no particles keeps its own iteration budget. All lattices and the rigid constraints touching their particles share the largest extra PGS iteration request among those bodies.

Run `bun run build` and `bun examples/soft-body.ts` for a complete 3D scene. A rope holds a 1 kg payload above a net. At 0.5 s a triangle cuts the rope. The net catches the payload and the hook measures the total normal impulse transmitted by the net.

## Geometry and material

| Generator | Mesh and indexing |
| --- | --- |
| `softRope(start, end, n)` | 2D or 3D strand with `n` particles including endpoints. Structural links join neighbors and bending links span two intervals. |
| `softCloth(origin, du, dv, nu, nv)` | 3D sheet with warp, weft, both shear diagonals, bending links and alternating surface triangles. Index `i * nv + j` starts at `origin + i * du + j * dv`. |
| `softClothAnisotropic(origin, du, dv, nu, nv, warp, weft, shear)` | Same 3D cloth grid, with independent coefficients along `du`, along `dv` and across both diagonals. Each direction takes `{ hertz, dampingRatio }`. Bending links still follow the material. |
| `softClothTube(origin, axis, radiusStart, radiusEnd, numAround, numAlong)` | Open 3D tube with linearly varying radius and a closed seam. The last ring is centered on `origin + axis`. Index `i * numAround + j` runs around ring `i`. Three- and four-particle rings coalesce coincident bending links. |
| `softSphere(center, radius, subdivisions)` | Closed icosphere with global pressure and shared midpoints. Each level quadruples the triangle count, starting at 20 faces. |
| `softTriMesh(vertices, triangles)` | 3D triangle surface with one structural spring per unique edge and one bending hinge per shared edge. Rejects duplicate or degenerate faces and edges with more than two incident faces. |
| `softGrid(center, halfExtents, counts)` | Filled 2D rectangle or 3D box. The last axis varies fastest. Alternating diagonals give two triangles per rectangle or five conforming tetrahedra per box. |
| `softDisk(center, radius, n)` | 2D regular polygon with springs around the rim and a global area constraint. The reference area is the polygon area. |

The sphere and triangular surface use half the mean edge length for particle radius. The tube uses half the smaller of axial spacing and arc length on the tighter ring. To change the collision radius, spread the generated mesh into `addSoftBody` and set `particleRadius` after it.

Set `shapeMatching: { hertz: 10, dampingRatio: 1 }` on a soft body to resist changes of shape relative to a translated and rotated copy of its rest mesh. The `softTriMesh` generator supplies these coefficients. Other generators leave matching off. Use `shapeMatching: false` to disable it or call `setSoftShapeMatching` during a simulation. [Local matching](SOFT_CLUSTERS.md#shape-matching) also works on overlapping selections.

Hinges use `bendHertz` and `dampingRatio`. Each entry `[a,b,c,d]` in `dihedrals` constrains the unsigned angle between rays to C and D projected perpendicular to edge AB. The rest angle comes from the undeformed mesh. At a flat fold, a collapsed face or a collapsed edge the solver skips the singular gradient for that step. Tearing an edge on either face disables the hinge. The scenario checkpoint rebuilds surviving hinges from rest geometry and cuts.

Custom meshes accept `positions`, pairs in `edges` and `bendEdges`, and optionally `cells` (2D triangles or 3D tetrahedra). The solver normalizes cell orientation, infers the boundary, adds missing structural edges and deduplicates shared edges. For an unfilled surface use consistently oriented segments or triangles in `surface` instead of cells. Closed surfaces can preserve volume by setting `volumeFactor` to 1 or target another multiple of their initial volume. Zero disables this global constraint. In 2D “volume” always means area.

- Choose one mass convention. `mass` distributes the specified total uniformly, `particleMass` sets each particle individually to the same value, and `masses` supplies a positive value for every particle. The default is 1 kg per particle. Pins retain their authored mass in the reported total and center, but have zero inverse mass during the solve.
- `particleRadius` defaults to half the smallest generator spacing, or zero on a custom mesh. A positive value adds a circle or sphere at every particle. Set `collider` for friction, restitution, sensor, groups or reporting thresholds. Different soft bodies can collide. With `selfContacts: true`, particles in one body can also collide unless a live structural or bending spring joins them.
- `material` defaults to 30 Hz for `edgeHertz`, 10 Hz for `bendHertz`, 30 Hz for `volumeHertz` and 1 for `dampingRatio`. Zero frequency disables that family. Use `setSoftMaterial` for patches and `setSoftEdgeHertz(body, index, hz)` for an individual override, such as a warp yarn. Passing `null` clears the override. `tensionOnly` clamps compressive spring impulses to zero.
- `volumeHertz` controls both local simplex preservation and any global pressure constraint. Inflation can oppose local volume and edge constraints. For a freely inflating 3D bladder use a closed triangle surface with no cells. `setSoftVolumeFactor` changes its target during motion.
- `softState` copies positions, velocities, mass, center, absolute enclosed measure and indices of inverted or collapsed cells. Open surfaces report zero volume. The ordinary world snapshot covers particle motion and joint records. Use [named JSON or YAML scenarios](SCENARIOS.md#named-deformable-bodies) and `snapshotScenario` to preserve topology, plastic history and attachments alongside the world.

## Sleeping as a group

Set `canSleep: true` on a free lattice to put the mobile particles to sleep together. The reference threshold is a speed strictly below 0.1 m/s for half a second. The timer uses single precision. Starting from rest gives 15 steps at 30 Hz, 30 at 60 Hz and 61 at 120 Hz. Use `isSoftBodySleeping(body)` to check the mobile particles and `wakeSoftBody(body)` to reactivate them. A load on one particle wakes the group by its next solve. A moving rigid collider that wakes one sleeping particle wakes the others before effective masses are calculated.

Leave the setting out to retain the usual per-step activation. Use `canSleep: false` to keep the lattice awake even for a long timestep. Moving pin targets, attachments, explicit surface detection, cluster joints, proxy handles and pending fracture requests keep their participants awake. Sleep timers and wake state use the world fields and survive scenario checkpoints.

The [sleep checks](../../functions/tests/soft-sleep.test.ts) use 168 independent Rapier JS 0.21.0 configurations, varying which particles move and whether sleep is allowed. Both backends reproduce transition times, rest speeds and the first rest position within 5 µm. After an explicit wake, the native free particles can shift back toward the original centroid by as much as 50 mm. PhysJS keeps their rest positions continuous. Incoming contact and checkpoint tests exercise PhysJS separately.

## Applying particle loads

For a total impulse in N s, use `applySoftBodyImpulse(body, impulse)`. Each mobile particle receives a fraction proportional to its mass. For example, a total of 8 N s on mobile masses of 1 and 3 kg gives each a speed change of 2 m/s. With `applySoftVelocityChange(body, delta)`, the argument is already in m/s. Pins receive neither load.

- `applySoftParticleImpulse(body, index, impulse)` affects one mobile particle.
- `applySoftImpulseAtPoint(body, impulse, point, radius)` applies the given impulse per particle, multiplied by 1 − distance / radius inside a positive radius. A nonpositive radius gives full weight everywhere.
- `applySoftRadialImpulse(body, center, magnitude, radius)` uses the same weighting and a unit direction from the center to the particle. A negative magnitude pulls inward. A particle exactly at the center is skipped.
- `addSoftBodyForce(body, force)` sums a persistent total force in N distributed by mobile mass. Pass `'per-particle'` as the third argument to add the entire force to each mobile particle. Use `addSoftParticleForce(body, index, force)` to select one particle.
- `resetSoftForces(body)` clears persistent forces on the free particles, including persistent forces assigned directly through their rigid handles. It leaves one-step accumulators and persistent torques alone. Existing particle handles carry these loads through scenario checkpoints. New particles created by a tear start with no persistent load.

The [independent load tests](../../functions/tests/soft-particle-loads.test.ts) compare 160 Rapier JS 0.21.0 configurations in both dimensions. The native whole-body impulse produced the same change of velocity on each mobile particle. Its whole-body force added the specified force to each one. Use `applySoftVelocityChange` and the per-particle force mode to reproduce those observations. The tests also cover point impulses, radial impulses, pins and force reset. They use independent particles with no elastic links.

## Pausing one body

Use `enabled: false` in a soft body descriptor to begin paused, including in JSON or YAML. Change the whole lattice with `setSoftBodyEnabled(body, false)` and query it with `isSoftBodyEnabled(body)`. Keep passing the lattice to the soft stepper so that other bodies retain their report indices. A mixture of enabled and disabled particles is rejected. The setter checks for missing handles first and can restore a consistent state after direct particle edits.

A paused body keeps its stored velocities. Its particles and deformable surfaces do not participate in contact, internal constraints, plastic flow or automatic stress damage. Ordinary proxy handles stay enabled with zero velocity during a coupled step. Soft cluster joints with a paused end skip their solve. Explicit requests such as `setPendingSoftTears` still run. New particles inherit the state of the torn material. Use `setSoftBodyEnabled(body, true)` to resume an individual fragment after separation.

The [pause tests](../../functions/tests/soft-activation.test.ts) compare 352 states from 32 Rapier JS 0.21.0 trajectories on each backend. Both dimensions include gravity, velocity edits, a pending tear, optional cluster handles and restart during the pause. The native motion cases use free strands. Contact with an external rigid proxy during the pause needs separate measurements.

## Surface contacts

Set `surfaceContacts: true` in the step options to solve rigid contact anywhere along a segment or across a triangle. This works with both `stepSoftBodies` and the function returned by `createWasmSoftStepper`. Use `surfaceContacts: { skins: [skin] }` to replace one lattice boundary with a [bound mesh](SOFT_SKINS.md#collision-with-rigid-bodies). Use [collision clusters](SOFT_CLUSTERS.md) for multiple collision meshes on selected particle groups. The default remains particle-only collision. To use the boundary alone, set `particleRadius: 0` when building the lattice. With a positive particle radius both collision geometries are active.

```ts
const report = stepSoftBodies(world, [rope], 1 / 120, {
  surfaceContacts: { radius: 0.01, friction: 0.4, sweep: true },
});
for (const hit of report.surfaceContacts ?? []) {
  console.log(hit.rigidBody, hit.point, hit.normalImpulse, hit.weights);
}
```

Run `bun run build` and `bun examples/soft-surface.ts` to send a small sphere through the gap between three fixed particles. The triangle catches the sphere. After a cut the sphere passes through.

- The contact geometry follows the current `body.surface`, including newly exposed cell facets. On lattices authored with edges alone, such as 3D ropes, it follows the active structural edges. Bending links never catch an object. Faces and strands are two-sided. Collapsed elements are skipped. A tear during a step takes effect on the next step.
- `radius` sets the soft stand-off in metres on either side, default zero. The rigid collider's `contactSkin` adds to this clearance. The soft-side `friction` and `restitution` default to the interpolated particle collider values, or the authored collider material when there are no particle colliders. The fallback values are 0.5 and 0. The rigid collider's combination rules and tangential surface velocity apply. At zero particle radius, the authored groups and sensor flag also apply to the boundary. The step options can override groups and material values.
- `collisionGroups` and `solverGroups` override the corresponding particle masks. All nodes of a face must pass both group tests. A disabled or sensor collider on either side, or an excluding joint from a node to the target, suppresses the pair. The boundary ignores particles belonging to any lattice passed in this step. Enable [deformable pairs](#deformable-pairs-and-self-contact) separately for contact between boundaries.
- New contact rows use the same evolving velocities as the elastic constraints, rigid contacts and joints. They wake the rigid participant before the usual wake propagation. Friction uses a Coulomb disk. Normal recovery follows the world's penetration slop, Baumgarte coefficient and restitution threshold. Surface rows use no persistent impulse cache, dominance overrides, compliant contact, alternative friction laws or rolling resistance.
- With surface contact enabled, `report.surfaceContacts` includes each tested contact row, even those with zero impulse. `body` indexes the input array and `face` indexes the pre-tear surface or, on edge-only lattices, `body.edges`. The record includes the rigid body and collider handles, point on the lattice, normal toward the rigid shape, depth including both stand-offs, predicted time fraction, and impulse on the rigid body in N s. Multiply by the negative of each barycentric weight to get the corresponding reaction at that particle or pin. Divide by the step duration for mean force.
- These transient constraints do not create world colliders. Ordinary contact hooks, events, profiles and world queries retain their rigid and particle semantics. Use [deformable skins](SOFT_SKINS.md) for explicit surface queries. Pass the same step options again after restoring a scenario checkpoint.

### Deformable pairs and self contact

Set `surfaceContacts.deformable` to `true` to solve pairs of deforming boundaries. Pass [embedded skins](SOFT_SKINS.md#collision-with-rigid-bodies) for either or both sides through `surfaceContacts.skins`. To let distant parts of one body collide, also set its `selfContacts` flag. For example, use the following step with two lattices created with `particleRadius: 0`.

```ts
const report = stepSoftBodies(world, [cloth, rope], dt, {
  iterations: 20,
  surfaceContacts: { deformable: true, radius: 0.005, friction: 0.4 },
});
for (const hit of report.deformableContacts ?? []) {
  console.log(hit.a.body, hit.a.face, hit.b.body, hit.b.face, hit.normalImpulse);
}
```

Here the target separation is 10 mm. Each side contributes one `radius`. A positive particle radius adds separate particle contacts and can change the effective thickness. Each material point interpolates its host friction and restitution, unless the step overrides them. The pair uses geometric mean friction and maximum restitution. The same group, sensor, enabled and joint checks as for rigid contact apply across all host particle pairs. For self contact, any shared host or live structural or bending link between the two support sets excludes the entire pair. This conservative filter can suppress close folds within the same cell or its immediate neighbors. Adjacent pieces can collide after their connecting springs break.

The solver builds a tree of swept segment and triangle bounds, then checks vertices against the opposite element in both directions and edge pairs in 3D. Each feature search follows the independent free motion of its vertices. The largest closing displacement along the current separating direction bounds each advance. Coincident witnesses with matching particle supports are merged across mesh seams. The [swept motion limits](#swept-motion-and-limits) also apply here. Use a positive radius for resting contact and start with separated surfaces. At zero separation the side can be ambiguous, especially for coincident sheets. The default feature tests can miss existing intersections. For closed convex surfaces enable [recovery](#recovery-from-initial-intersections).

Each entry in `deformableContacts` gives two locations, `a` and `b`, on the moving segments or triangles before adding the stand-off. Each location reports `body`, `face`, `point`, `nodes`, `weights` and, for an embedded element, `skin` and `barycentric`. Equal body indices indicate self contact. The normal points from A to B. `fraction` and `depth` follow the rigid report convention. Multiply `impulse` by each B weight for the nodal impulse and by the negative of each A weight for the reaction. For a pin, this share is a support reaction.

Both sides contribute `Σ wᵢ² / mᵢ` to the inverse effective mass. Contributions from common hosts within each skin location are combined before squaring the weights. The solver applies the rows alongside springs, rigid contacts and joints. Equal and opposite impulses preserve linear momentum on free lattices. Frictionless initial contact also preserves angular momentum because the normal joins the two points. Tangential impulses across a finite stand-off and impulses evaluated at a predicted future position can introduce a couple.

### Recovery from initial intersections

Enable `surfaceContacts.recovery` when closed meshes may start inside one another or [rigid solids](#recovery-against-rigid-solids). It implies `deformable: true`. Pass `true` for the settings below, or supply any subset. The default without this option is ordinary feature contact. The recovery pass has no persistent state. Supply the same options after checkpoint restoration.

```ts
const report = stepSoftBodies(world, [left, right], dt, {
  surfaceContacts: {
    recovery: { pace: 0.5, correction: 0.2, selfStandDown: true, rigid: true },
  },
});
for (const hit of report.recovery?.overlaps ?? []) {
  console.log(hit.a.body, hit.b.body, hit.point, hit.measure, hit.normalImpulse);
}
```

The pass separates connected components of each live lattice, skin or cluster mesh. It accepts convex closed loops in 2D and convex closed triangle meshes in 3D. Orient the faces consistently in either direction. Each boundary vertex in 2D or edge in 3D must have two incident faces. After a cut the pass tests the surviving components again. `report.recovery.shells` counts eligible geometries. `skipped` counts open, degenerate, concave or inconsistently wound components and those supported on inverted cells. The host filters described above apply to the entire pair of components. A single excluded particle pair vetoes the overlap constraint. Two disconnected components of one body can recover from each other when self contact is enabled and no live spring joins their supports.

The solver clips both boundaries against the opposite half-spaces and integrates their patches to obtain intersection area or volume `measure` and its centroid `point`. Coplanar outward patches count half on each boundary. The integral of the first surface's outward normal over its clipped patches gives the translation derivative `g` of the overlap. The direction for B is `g / |g|` and the linearized `depth` is `measure / |g|`. At vanishing derivative, including full containment, the nearest exit along a supporting face normal supplies both direction and distance. Geometry uses the current surfaces before integration, excluding any contact radius.

Each overlapping pair receives one unilateral normal row with `targetSpeed = min(pace, correction * depth / dt)`. Choose a positive pace in m/s and a correction fraction in (0, 1]. During overlap the row replaces ordinary deformable feature contacts for that pair, including friction and restitution. Those contacts return when the overlap clears. Particle colliders and unrelated contacts remain active. The row can add kinetic energy to bodies initially at rest. It never brakes existing separating motion. A lower pace reduces the speed added in a single step. Pins, constraints and multiple contacts can prevent separation.

The solver distributes equal and opposite impulses at the centroid over each side's supporting particles. For unit impulse `n`, host mass center `c`, offsets `rᵢ`, total mass `M` and inertia `I`, the impulse share is `mᵢ (n / M + ω × rᵢ)` with `I ω = (point − c) × n`. This preserves linear and angular momentum of a free pair. A singular support or two immobile sides yield zero impulse. Each report side lists `nodes` and corresponding signed `impulses` including pin reactions, plus optional skin or cluster identifiers. The `component` number applies only to this step. `softClusterReaction` includes these impulses.

With `selfStandDown` enabled, the solver also suspends ordinary self-contact rows between properly crossed facets or involving inverted cells so elastic forces can act. `selfCrossings` and `invertedPairs` count those suspended facet pairs. `invertedCells` counts active cells with nonpositive signed measure on bodies with live surfaces. This cannot guarantee untangling of a single folded mesh, a knotted strand or an inverted element. Open and concave surfaces still use ordinary feature contact. Multi-patch pressure and remeshing are outside this model. The optional convexity check scales with the product of vertex and facet counts. Clipping compares faces across each candidate pair, so prefer modest collision meshes.

### Recovery against rigid solids

With recovery enabled, `rigid` defaults to `true`. Supported rigid solids include circles, rectangles and convex polygons in 2D, spheres, boxes, cones, cylinders and convex polyhedra in 3D, plus capsules and half-spaces in both dimensions. Set `recovery: { rigid: false }` to keep ordinary rigid feature contacts alongside soft-to-soft recovery. Rounded boxes and other shapes with a border radius, triangle surfaces and voxel blocks keep their ordinary contacts. This preserves voxel seam filtering. A compound body is tested per collider so overlapping pieces can generate multiple rows.

```ts
const report = stepSoftBodies(world, [soft], dt, {
  surfaceContacts: { recovery: true },
});
for (const hit of report.recovery?.rigidOverlaps ?? []) {
  console.log(hit.rigidBody, hit.collider, hit.impulse, hit.angularImpulse);
}
```

A rigid overlap uses the soft component as side A and the rigid body as side B. The solver shares the soft rows' centroid and impulse distribution. On B, `impulse` acts at `point` and `angularImpulse` is its moment about the body's initial center of mass. These are the contact reactions including any portion carried by an immovable support. The effective mass includes the rigid body's rotational response with its world orientation and locked axes. A freely moving pair conserves both linear and angular momentum. A fixed collider takes no velocity change. Kinematic point velocities include the angular part. A recovering dynamic body wakes even when the rigid volume is wholly inside the soft mesh.

The same sensor, enabled, group and joint filters apply as for rigid feature contact. The overlap row requires every supporting particle to pass. If that test fails, locally eligible faces still use ordinary contact. For dynamic pairs, the largest `dominanceGroup` among mobile supporting particles sets the priority of the whole shell. Give them a common group to avoid treating lower-priority members as dominant. Only the lower-priority side responds when priorities differ. Each dominant dynamic body contributes its live velocity for `dominanceMotion: 'moving'` or zero velocity for `'stationary'`. Pins keep their prescribed motion. These rules apply to the rigid overlap row. Ordinary soft feature contacts retain their existing behavior.

Half-spaces use the deepest submerged vertex for `depth` and the centroid of the clipped portion for the reaction point. For a circle or sphere, the solver integrates clipped segments or triangles and the signed angular extent of the curved boundary. A single cutting plane uses a circular segment or spherical cap formula to avoid cancellation at shallow penetration. A multi-plane cut with an invalid numerical centroid falls back to ordinary contact. Geometry uses the physical radius of a ball, excluding the extra contact skin.

For `capsule2d`, `capsule`, `cylinder` and `cone`, use a positive `radius` and `halfHeight`. The local axis is Y. The two centers of a capsule's round ends are at ±`halfHeight`, also the positions of a cylinder's caps. A cone extends from −0.5 to +1.5 times `halfHeight`, with its mass center at the origin. For example, replace the rigid collider's shape in [the recovery example](../../examples/soft-recovery.ts) with the following.

```ts
const shape = {
  type: dims === 2 ? 'capsule2d' : 'capsule',
  radius: 0.5,
  halfHeight: 0.25,
} as const;
```

The solver intersects the moving shell with transverse intervals or disks in the collider frame. At each height, it integrates the clipped lines and circular arcs analytically. The axial derivative uses the exposed arc length times the change in radius, plus the clipped areas of planar ends. The solver divides the height range at vertices, crossings and tangencies. It integrates each interval by adaptive 7/15-point Gauss–Kronrod quadrature, using latitude on round caps. A local error estimate compares both rules for measure, first moments and all three translation derivatives. If the estimate still exceeds the threshold after ten bisections or the centroid lies outside either solid, ordinary feature contact remains active. Very thin intersections can still be lost near the geometric tolerance. Every section visits the shell faces, so detailed collision skins can be expensive.

### Swept motion and limits

The step builds a temporary tree of rigid swept bounds. It checks the independent velocity of each vertex after loads and target updates and the translation and rotation of the rigid shape. A pair initially inside the world's contact margin gets a row at fraction zero. For other pairs, conservative advancement searches for the first predicted crossing. Half-spaces test each vertex separately. Set `sweep: false` to check only the initial contact margin.

The solver limits closing speed to use the available clearance over the step. It does not split the step at impact. For example, a 1 kg ball with radius 0.25 m moving from 2 m above a fixed sheet at −120 m/s reaches contact at fraction 0.4375 of a 1/30 s step. Its predicted impulse is 67.5 N s, leaving it at height 0.25 m with speed −52.5 m/s along the upward normal. Contact at the start of the next step can stop or rebound the ball. Use smaller steps for accurate impact timing. A grazing pass, a collapsing facet, substantial rotation, or an abrupt change of velocity during constraint solving can still cause a missed contact. The search is bounded to 128 advances.

### Checking two-way transfer

At a contact with weights `wᵢ`, velocity is the weighted sum of vertex velocities. The lattice contributes `Σ wᵢ² / mᵢ` to inverse effective mass, counting a pin as zero. At the midpoint of a segment with two free 1 kg particles, this is 0.5/kg. A 1 kg ball approaching normally at 3 m/s and zero restitution transfers `3 / (1 + 0.5) = 2` N s. All three bodies then move together at 1 m/s. At the centroid of a triangle with three 1 kg particles, an approach speed of 4 m/s transfers 3 N s. In both cases the loss in kinetic energy is `½ μ v² (1 − e²)` for reduced mass `μ`, approach speed `v` and restitution `e`. Run `cd functions && bun test tests/soft-surface.test.ts` for these analytical comparisons at restitution 0, 0.5 and 1, plus offset, moving, rotating and cutting cases.

## Editing and fracture

Use zero-based particle and edge indices. `setSoftPinned` switches between free and position-controlled motion, and `setSoftTarget` moves a pin over the next step. `attachSoftParticle(body, index, rigidHandle)` joins a free particle to its current world point on a rigid body. The joint transmits both force and the resulting moment. Call `detachSoftParticle` before pinning. `removeSoftBody` removes all its particles and their colliders and joints.

- Set spring properties on a custom mesh with `edgeOverrides: [{ edge: 1, hertz: 16, dampingRatio: 0.5, tearResistance: 2 }]`. Indices refer to the final edge array, including automatically generated springs. Use `setSoftEdgeProperties(body, index, patch)` to change one or more properties at runtime. Passing `null` clears all three overrides. Each positive `tearResistance` scales both breaking thresholds. The default is 1.
- A positive `tearStrain` breaks a structural link when its extension divided by its current rest length exceeds the threshold. `tearForce` compares tensile impulse divided by step duration with a force in newtons. The step reports body indices in input order and the edge and cell indices removed in that body.
- The dimensionless `edge.stress` is the larger tensile strain or force divided by its respective threshold and by the resistance. Disabled thresholds contribute zero. A positive `tearSmoothing` time in seconds filters this ratio with weight `1 − exp(−dt / tearSmoothing)` on the new sample. A filtered value above 1 breaks the edge. The default `tearSampling: 'end'` uses the final strain and current impulse. With `tearSampling: 'rapier'`, use the initial length relative to the authored length and the greater of the previous retained and current applied tensile impulses divided by the step duration. Snapshots retain the overrides, filtered stress and previous impulse.
- Enable permanent deformation with both `plasticYield` (relative strain) and `plasticCreep` (per second). With the default `plasticModel: 'exponential'`, each step relaxes excess extension or compression by a fraction `1 − exp(−plasticCreep * dt)`, capped by `plasticMax` times the original length. `resetSoftPlasticity` restores original lengths. Broken links stay broken.
- Set `plasticFlow` to `'tension'`, `'compression'` or `'both'`. Slack springs never yield in compression. With `plasticModel: 'rapier'`, take the length at the start of the step and divide by `1 + plasticYield` in tension or `1 − plasticYield` in compression. Relax the rest length toward that target by `min(1, dt * plasticCreep)`, subject to the same relative cap. `softEdgePlasticStrain(body, i)` measures the signed permanent change relative to the original length.
- `edge.impulse` measures the momentum transferred during the solve. In Rapier plastic mode, `edge.retainedImpulse` scales that value by the fraction of extension remaining after yielding. Both use N s. Checkpoints retain both impulses even if the two differ. The next step uses the retained value for the optional Rapier force history.
- `tearSoftEdges(body, indices)` removes selected springs. `cutSoftBody(body, blade)` cuts spring interiors crossed by a world-space segment in 2D or triangle in 3D. Coplanar links and links only touching the blade at a particle remain intact. Incident cells and facets disappear and the remaining cell boundary is rebuilt. A surface that opens loses its global pressure. Bending links across splits or without a surviving local support path are removed.
- `softPieces` returns connected components of structural links as lists of the original particle indices. Particle handles and masses survive cutting. Render active links and `body.surface` again when `topologyVersion` changes.

## Solver and limits

For each scalar constraint with signed error `C`, gradient `J`, effective mass `m = 1 / (J M⁻¹ Jᵀ)`, angular frequency `ω = 2π f` and damping ratio `ζ`, the spring and dashpot constants are `m ω²` and `2 m ζ ω`. Linearizing the end-of-step error as `C + h Jv` gives the implicit accumulated impulse update

```text
θ = h ω
g = θ (θ + 2 ζ)
λnew = g / (1 + g) · [λ + m (−C / (h (1 + 2 ζ / θ)) − Jv)]
Δv = M⁻¹ Jᵀ (λnew − λ)
```

Edge error is rest length minus current length, so positive `edge.impulse` means tension. Signed simplex and boundary gradients are evaluated at the current geometry. A greedy edge coloring groups disjoint springs for deterministic projected Gauss–Seidel sweeps. Each sweep alternates the elastic rows with rigid joints and contacts sharing the same staged velocities. The default sweep count follows the world solver. Use smaller time steps for rapid impacts or large strains, and increase sweeps for tightly coupled lattices.

Particle-only collision can miss small objects between samples. Optional surface contacts cover those gaps for rigid and deformable targets. Intersection-volume recovery requires convex deformable components. The lattice solver supports second-neighbor bending chords and 3D dihedral angles. A triangle mesh uses a [shape target](SOFT_CLUSTERS.md#shape-matching) by default. Its surface elements do not model continuum elasticity. [Deformable skins](SOFT_SKINS.md) support rendering, rigid and deformable collision, explicit surface queries and transferring loads to the lattice. Inversion reporting does not guarantee recovery. Cuts delete elements without inserting intersection particles or remeshing. Each lattice uses one body slot per particle, keeps its particles awake and runs on the serial CPU path.

## Reproducing the Rapier 0.21.0 measurements

The reference runs used the 2D and 3D Rapier JavaScript 0.21.0 distributions outside the workspace. No reference engine is needed by the package or tests. Run `cd functions && bun test tests/soft-body.test.ts` after building to repeat the PhysJS comparisons against the captured numbers.

For the free lattices use `World` with gravity −10 m/s² in Y, `timestep = 1 / 120`, and set `integrationParameters.numSolverIterations` and `numInternalPgsIterations` to 1. On the native `SoftBodyDesc`, use `setParticleMass(1)`, `setCanSleep(false)`, `setAdditionalPgsIterations(0)` and `setNoSurfaceCollider()`. Use one PhysJS sweep and `particleRadius: 0`. All omitted Z coordinates are zero.

1. Hang a two-particle rope from (0, 1) to (0, 0). Pin 0 and set softness to 5 Hz, damping ratio 1. The equilibrium extension is `10 / (2π · 5)² = 0.0101321183642 m`. For the moving pin case disable gravity and set the first kinematic target to (0, 1.01).
2. Swing a five-particle rope from (0, 1) to (2, 1) with particle 0 pinned. Use default stiffness here and below.
3. Hang a 3×3 cloth from (0, 0, 0) with increments (0.5, 0, 0) and (0, 0, 0.5). Pin indices 0 and 6.
4. Center a unit square or cube at the origin with two particles along each axis. Pin the upper row [1, 3] for the native `grid` or upper face [2, 3, 6, 7] for the native `cuboid`.

| Quantity | Frame | Rapier | PhysJS | Absolute difference |
| --- | ---: | ---: | ---: | ---: |
| Hanging tip Y, m | 1 | −0.0004361711035 | −0.0004361710966 | 6.87e−12 |
| Hanging tip Y, m | 120 | −0.01013213396 | −0.01013211836 | 1.56e−8 |
| Moving pin, free tip Y, m | 10 | 0.01105056610 | 0.01105057857 | 1.25e−8 |
| Swing tip XY, m | 60 | (1.39989924, −0.29141542) | (1.39989909, −0.29141552) | 1.81e−7 |
| Cloth tip XYZ, m | 60 | (1.00039792, −0.99438518, 0.14141627) | (1.00039796, −0.99438517, 0.14141632) | 7.09e−8 |
| Square area, m² | 60 | 1.00003612041 | 1.00003621329 | 9.29e−8 |
| Cube volume, m³ | 60 | 0.99983435869 | 0.99983435458 | 4.11e−9 |

Differences use unrounded scalar values or Euclidean tip distances. Both rope cases and the moving pin gave the same XY readings in 2D and 3D.

**Rigid impact.** Disable gravity. Create a 2 kg rigid ball at (−0.5, 0) moving at (3, 0) m/s and a unit-mass-per-particle rope from (0, 0) to (0, 1). Both collision radii are 0.25 m, friction and restitution zero. Set the native rigid collider density to zero and the PhysJS collider's `contributesMass` to false. Enable the native ball surface collider with `setParticleRadius(0.25)`, retain the default three extra PGS sweeps and run four PhysJS sweeps. The two engines in both dimensions gave exactly 2 m/s in X to the projectile and first particle at frame 1, as conservation of momentum predicts. Their X positions differed. Rapier gave −0.4832831621 m and 0.0165663511 m. PhysJS gave −0.4833333333 m and 0.0166666667 m, absolute errors of 0.0502 and 0.1003 mm.

**Attachment.** With gravity and particle contacts off, attach the second particle of a horizontal two-particle 5 Hz rope from (0, 0) to (1, 0) to a 2 kg body at (1, 0) moving at 3 m/s. The native step gave 1.876028776 m/s to both attached bodies. PhysJS alternates elasticity then rigid joints, giving 2 m/s after one sweep and 1.876028793 m/s after two. After those two sweeps the shared X coordinate was 1.015633573 m. Native particle and rigid X were 1.013567328 and 1.016666651 m. This case illustrates the effect of differing constraint and position update order.

### Tubes, triangle surfaces and bending

The [fold tests](../../functions/tests/soft-fold.test.ts) compare the ordered connectivity of three sphere levels, six tube frames (including a negative Z axis) and three indexed triangle meshes against Rapier 3D 0.21.0. All edge, boundary, hinge and bending flags matched exactly in these cases. The largest coordinate, radius and rest-angle differences were 0.333 µm, 0.466 µm and 1.84 µrad. The tube captures use at least five particles per ring. Smaller rings in PhysJS omit duplicate links.

A second probe isolates one hinge with unequal particle masses, no gravity or contacts and a single sweep per step. The [recording](../../functions/tests/fixtures/rapier-bending.json) includes both fold directions, 2–20 Hz springs and damping ratios from 0 to 1.2. Across 48 six-step trajectories the largest component differences were 0.276 µm and 7.59 µm/s in TypeScript and both WASM integration modes. These measurements cover isolated bending. They do not establish equality of full cloth trajectories, contact, or the defaults for shape matching.

### Shape matching

The [reference cases](../../functions/tests/soft-matching.test.ts) use 60 Rapier 0.21.0 bodies per dimension with four or six particles, equal or unequal masses, zero or one fixed particle, and one, two or four internal sweeps. The [recording](../../functions/tests/fixtures/rapier-matching.json) stores the initial conditions and all six steps. Gravity, contacts and linear drag are disabled. In each PhysJS mode the largest component errors were 0.717 µm and 18.1 µm/s in 2D, and 79.3 µm and 1.60 mm/s in 3D.

For free bodies the tests separately check linear and angular momentum about the origin. The largest 3D component changes across the two quantities were below 7 × 10⁻¹⁵ in PhysJS and 0.00681 in the native traces, in kg m/s or kg m²/s as appropriate. PhysJS projects out numerical rigid drift. The measurements isolate a single selection. They do not establish agreement for overlapping selections or for shape matching combined with edges and bending.

### Directional cloth and tear loads

The [yarn tests](../../functions/tests/soft-yarns.test.ts) replay 18 pinned cloths from Rapier 3D 0.21.0, with skew increment vectors and different spring coefficients on all three directions. Each cloth runs for 12 steps with one sweep per step. At steps 1, 2, 6 and 12 the largest coordinate, velocity and impulse differences were 0.312 µm, 14.1 µm/s and 5.93 µN s. A further 72 single-spring cases in Rapier 2D and 3D exercise alternating tension and compression, three smoothing times and four strengths. Across 720 steps in each PhysJS integration mode, the normalized stress difference stayed below 2.06 × 10⁻⁷ with Rapier sampling. These tests measure loads before failure. PhysJS still tears by deleting links and incident faces and keeps the surviving pieces in one soft body.

### Permanent spring deformation

The [loading cycles](../../functions/tests/soft-plastic.test.ts) use Rapier 2D and 3D 0.21.0. They drive unequal masses through twelve tension and compression reversals with either a free pair or a pin. All 108 cycles run in each PhysJS integration mode. The maximum differences in rest length and permanent strain were 0.195 µm and 1.07 × 10⁻⁷. The recorded impulse differed from the applied impulse inferred from particle speed by up to 24.44 N s. PhysJS reproduced the two readings separately within 4.60 µN s (retained) and 5.59 µN s (applied). The tests also check resetting and resuming the spring state. They cover link plasticity only.

### Parallel deformable faces

Run `bun examples/soft-deformable.ts` for the 3D scene and `cd functions && bun test tests/soft-deformable.test.ts` for both dimensions, conservation checks, cuts, deforming skins and fast crossings. The example uses the default springs. The comparison test disables edge elasticity to isolate contact.

Use these lower faces with zero gravity and 1 kg per vertex. Make the upper face by scaling X and Z by ¼, setting Y to 0.5 m and reversing the winding. Give every upper vertex a Y velocity of −2 m/s and leave the lower face at rest.

- In 2D use points (−2, 0), (2, 0) and segment [1, 0].
- In 3D use points (−2, 0, −1), (0, 0, 2), (2, 0, −1) and triangle [0, 1, 2].

For the separate bodies use one face each. For self contact put both faces into one descriptor with upper indices offset by the lower vertex count, then enable self contact. In Rapier JS 0.21.0 set `World.numSolverIterations = 1`, `timestep = 1 / 240`, and use `SoftBodyDesc.setSurface` with the flattened indices, `setParticleMass(1)`, `setParticleRadius(0.05)`, `setLinearDamping(0)`, `setCanSleep(false)` and a frictionless, inelastic `setSurfaceCollider(ColliderDesc.ball(0.1))` template. Keep other solver settings at their defaults. In PhysJS use 20 sweeps, zero particle radius and `surfaceContacts: { deformable: true, radius: 0.05, friction: 0 }`. Both surfaces then have the same 0.1 m total clearance. The table gives mean Y coordinates in metres and Y velocities in m/s after 120 steps.

| Engine and setup | Lower Y | Lower Y velocity | Upper Y | Upper Y velocity |
| --- | ---: | ---: | ---: | ---: |
| Rapier 2D, separate | −0.30002446 | −1.00008184 | −0.19997529 | −0.99991816 |
| Rapier 2D, self | −0.30002443 | −1.00008178 | −0.19997528 | −0.99991816 |
| Rapier 3D, separate | −0.30001356 | −1.00004542 | −0.19998618 | −0.99995432 |
| Rapier 3D, self | −0.30001365 | −1.00004510 | −0.19998618 | −0.99995432 |
| PhysJS, all four | −0.30000000 | −1.00000000 | −0.20000000 | −1.00000000 |

The expected perfectly inelastic velocity is −1 m/s from equal masses. PhysJS transfers 2 N s in 2D and 3 N s in 3D. The largest differences from the native captures are below 25 µm in position and 0.000082 m/s in velocity. With the lower face pinned, both engines ended within 2 nm of 0.1 m for the upper face and at rest. With self contact disabled in the single-body case the upper face passed through to −0.5 m. At zero native particle radius the parallel faces also passed through in these Rapier probes. At zero stand-off PhysJS brought both free faces to −0.25 m at −1 m/s by step 120 in both dimensions.

### Embedded skin pairs

A second capture used the same separate-body protocol with default elasticity and one simplex per body. For the lower cell, move the lower face's particles to Y = −1 m and add an apex on the Y axis at 2 m in 2D or 3 m in 3D. List the cell indices in particle order. Copy the same cell upward by 0.5 m for the second body. Bind the two faces from the previous comparison with X and Z additionally multiplied by ¼ on both faces. Keep the specified Y coordinates and winding. In Rapier use `setCells`, `setSkin` and `setSkinCollision(true)`. In PhysJS supply the two results of `bindSoftSkin` in `surfaceContacts.skins`. Only the skins collide, even though the cells overlap. In the pinned runs fix every lower particle.

| Case | Upper cell mean Y at step 120, Rapier (m) | PhysJS (m) | Upper mean Y velocity, Rapier (m/s) | PhysJS (m/s) |
| --- | ---: | ---: | ---: | ---: |
| 2D, free | −0.19882580 | −0.19909883 | −0.99608618 | −0.99699611 |
| 2D, pinned lower cell | 0.10234803 | 0.10180233 | 0.00782586 | 0.00600777 |
| 3D, free | −0.19917718 | −0.19903151 | −0.99726455 | −0.99677169 |
| 3D, pinned lower cell | 0.10187468 | 0.10193699 | 0.00624084 | 0.00645662 |

These runs include elastic deformation and finite solver iteration effects. The largest upper-cell mean differences were 0.546 mm and 0.00182 m/s. The [analytical skin tests](../../functions/tests/soft-deformable.test.ts) isolate the impulse calculation with unequal particle masses and no elastic constraints.

### Initially overlapping boxes

Run `bun run build` and `bun examples/soft-recovery.ts`. The two boxes have X half-length 0.5 m. Fix the first at the origin with transverse half-extents 0.5 m. Start the second at X = 0.8 m with transverse half-extents 0.3 m. Use the example's exact vertex and triangle order, stationary 1 kg particles, zero gravity, zero particle radius, no damping, no friction or restitution, one solver iteration and a 1/120 s step. The initial intrusion is 0.2 m, so the exact area is 0.12 m² in 2D and the exact volume is 0.072 m³ in 3D. PhysJS reports both within 10⁻¹², with centroid X = 0.4 m.

The independent Rapier JS 0.21.0 runs used the 2D and 3D compatibility packages. Construct each `SoftBodyDesc` from the flattened vertices with `setSurface` on the flattened faces, `setParticleMass(1)`, `setParticleRadius(0)`, `setCanSleep(false)`, `setLinearDamping(0)`, `setPinnedParticles` and `setSurfaceCollider(ColliderDesc.ball(0.1).setFriction(0).setRestitution(0))`. Read `world.integrationParameters.softBodiesRecovery`, set `overlapConstraints` and assign the settings back. Use the default `recoveryPace` of 0.5. PhysJS uses the same surface geometry, disables edge springs and switches `surfaceContacts.recovery` while keeping `deformable: true`. The table gives the moving box's particle means.

| Dimension and overlap response | Rapier X speed at step 1 (m/s) | PhysJS (m/s) | Rapier X at step 60 (m) | PhysJS (m) |
| --- | ---: | ---: | ---: | ---: |
| 2D, off | 0 | 0 | 0.79999998 | 0.8 |
| 2D, on | 1.97434130 | 0.5 | 1.80501020 | 1.05 |
| 3D, off | 0 | 0 | 0.79999998 | 0.8 |
| 3D, on | 1.60015072 | 0.5 | 1.61191922 | 1.05 |

Both engines separated these boxes with recovery enabled. Rapier produced different velocities at different corners. Setting its pace to 0.1 gave the same first-step means in this probe. The default PhysJS response limits the centroid correction directly and gives uniform translation in this centered case. Widening the moving box to transverse half-extents 0.5 m produced coincident side faces. Rapier then reported zero first-step X speed in both dimensions. PhysJS still measured an overlap of 0.2 m² or 0.2 m³ and applied 0.5 m/s. The [recovery tests](../../functions/tests/soft-recovery.test.ts) also cover oblique clipping, containment, pin reactions and momentum balance.

#### Per-vertex correction for overlapping soft bodies

Set `surfaceContacts.recovery.pairResponse` to `'rapier-normal'` for impulses along the mean patch normal or `'rapier-gradient'` for impulses along the individual vertex gradients. Both modes interpolate signed vertex distances along each segment or triangle to estimate its buried fraction. The constraint uses those fractions to distribute boundary forces to the vertices and, for a skin, to their host particles. The reported intersection measure, depth and centroid still come from exact convex clipping.

The correction uses a 120 Hz spring with damping ratio 10. Set `maxPatchSpeed` to override the largest bias-induced particle speed, in m/s. Its default depends on the [contact policy](#pressure-limits-and-local-contact-directions). Existing relative motion also contributes to the impulse. A patch can load just one side and change total momentum. A pair with no interior vertices can stay overlapped. Use the default `'balanced'` response for equal and opposite reactions. Recovery still requires closed convex surfaces.

The [patch tests](../../functions/tests/soft-patch.test.ts) compare all particle velocities on both sides with [192 first steps](../../functions/tests/fixtures/rapier-soft-patch.json) from Rapier JS 0.21.0. Use the setup above with a single internal iteration, zero extra particle iterations, `overlapPatchConstraints = 1`, `overlapConstraintPace = 1` and both values of `overlapNormalPush`. Vary the separation (0.8, 0.96 and 0.995 m), smaller half-width (0.175 and 0.3 m), which side is narrower, left-side pinning, dimension and recovery pace (0.1 and 0.5). Peak component differences are below 0.000002 m/s. This comparison covers the first response from rest. It does not establish agreement after the surfaces deform.

### Initially overlapping rigid and soft solids

The same [example](../../examples/soft-recovery.ts) replaces the first pinned shell by a rigid square or cube. Keep the other box and step settings above. In Rapier JS 0.21.0 use `RigidBodyDesc.fixed()`, `dynamic()` or `kinematicVelocityBased()` with X velocity 0.25 m/s on the kinematic body. Use `ColliderDesc.cuboid` with half-extents 0.5 m, zero friction and restitution, and `setMass` of 4 kg in 2D or 8 kg in 3D. Enable `overlapConstraints` and `overlapRigid`. The table gives first-step X velocities in m/s. Soft velocities are arithmetic means across particles.

| Rigid body | Rapier rigid | PhysJS rigid | Rapier soft | PhysJS soft |
| --- | ---: | ---: | ---: | ---: |
| 2D, fixed | 0 | 0 | 1.97434095 | 0.5 |
| 2D, dynamic | −1.90879130 | −0.25 | 1.90879127 | 0.25 |
| 2D, kinematic | 0.25 | 0.25 | 1.57461962 | 0.75 |
| 3D, fixed | 0 | 0 | 0.93527361 | 0.5 |
| 3D, dynamic | −1.60015070 | −0.25 | 1.60015085 | 0.25 |
| 3D, kinematic | 0.25 | 0.25 | 0.58015463 | 0.75 |

Both engines produced equal and opposite velocities within 0.000001 m/s in the equal-mass free cases. PhysJS targets 0.5 m/s of relative speed with one normal row. Rapier applies different per-particle velocities. With `overlapRigid` disabled its fixed boxes still displaced the soft particles, which ended step 1 with zero mean X velocity. Replacing the box collider with `ColliderDesc.ball(0.5)` on the fixed rigid body gave mean X speeds below 0.000001 m/s in both dimensions with either setting. PhysJS produced 0.5 m/s with recovery enabled for those balls.

For an independent geometry check, intersect a ball of radius 0.5 m at the origin with a box bounded below by (0.15, 0.1, 0.12) m and above by (1, 1, 1) m. Drop Z in 2D. At each X, integrate from Y = 0.1 to the circular boundary. In 3D use the interval from Z = 0.12 to `sqrt(0.25 − X² − Y²)`, discarding intervals with negative length. Integrate each coordinate as well and divide its first moment by the measure. Independent adaptive quadrature with SciPy 1.17.0 yielded 0.08782560151768 m² and 0.01460891900439 m³. PhysJS matched the measures within 10⁻¹² and the centroid coordinates within 10⁻⁹ m. The [tests](../../functions/tests/soft-recovery.test.ts) also verify the translation derivative by central differences, 1 µm caps, full immersion in a half-space, rigid angular velocity, axis locks and dominance.

#### Local pressure on a closed soft pair

Use a separate pressure constraint on each occupied part of the contact. This lets a corner release while an adjacent region is still compressed.

```ts
const result = stepSoftBodies(world, [a, b], 1 / 120, {
  iterations: 1,
  surfaceContacts: {
    recovery: {
      pairResponse: 'rapier-normal',
      overlapMultiVolume: true,
      overlapSplit: 3,
    },
  },
});
const rows = result.recovery!.overlaps.map((pair) => pair.pressureCells ?? 1);
```

Both Rapier pair responses support this option. The default keeps one pressure row. The grid uses the whole patch normal to form one tangent axis in 2D or an orthonormal pair in 3D. Each tangent axis has `overlapSplit` bins, from 1 through 65535, default 3. Store only occupied bins. Constrain cells with participating vertices from both shells, assigning isolated samples to the closest such cell by grid distance. If fewer than two cells qualify, use one constraint for the entire patch. Each local row uses its own pressure direction and velocity limit. Multiple rows can act on a single particle through a bound skin. The limit applies to each row separately.

One report per pair preserves the original intersection area or volume. It sums the signed impulses for each supporting node, including pinned nodes. The target speed is the largest local bias speed. The balanced response and rigid supports use their original single pressure row.

The [pressure grid tests](../../functions/tests/soft-pressure-grid.test.ts) measure [1,008 first steps](../../functions/tests/fixtures/rapier-pressure-grid.csv) from Rapier JS 0.21.0. Both steppers match all 216 planar controls and 774 of 792 spatial controls within 0.000002 m/s per component. The 18 remaining differences occur on the pinned, laterally displaced 3D cases and stay below 0.0000061 m/s. This covers one through five bins and the unsplit control. Large grids, repeated contact and folded surfaces need separate measurements.

#### Measuring pressure on contact skins

Set `surfaceContacts.recovery.overlapSkinVolume` to include the contact skin of each soft body in a Rapier pair response. The two closed shells must already intersect. The reported area or volume still measures the geometric intersection. Ordinary feature contacts keep their own stand-off.

The pressure calculation uses the surface stand-off or the collision mesh radius when supplied. Otherwise it reads the particle radius from the first supporting particle, assuming a uniform mesh radius. A separate particle collider’s `contactSkin` does not contribute to this estimate.

- `overlapKeptDepth` is the fraction of the summed radii left at rest. Zero corrects the full skin depth. One leaves only geometric penetration in the correction.
- `overlapPredictionDistance` extends the part of each edge or triangle that contributes to the pressure gradient. It adds no penetration to the bias. The default is 0.02 m.

The [skin tests](../../functions/tests/soft-pressure-skin.test.ts) compare [1,248 trials](../../functions/tests/fixtures/rapier-pressure-skin.csv) with Rapier JS 0.21.0. Of these, 672 vary contact skins, retained depth, particle radius and local contact policy. The other 576 vary the prediction band and length unit with both normal and gradient response. To compare a reference length unit of two, multiply the normalized prediction distance and the 3 m/s correction limit by two. All velocity components agree within 0.000002 m/s on both steppers. The trials use uniformly thick, axis-aligned shells with no external loads.

#### Patch reaction on a rigid support

Use `surfaceContacts.recovery.rigidResponse` to select `'rapier-normal'` or `'rapier-gradient'` independently from `pairResponse`. The default is `'balanced'`. The two patch modes use signed distances to a ball, a half-space, a convex polytope, a capsule, a cylinder or a cone. The patch applies the opposing resultant **and** the moment of the particle impulses about the rigid center of mass. The `rigidOverlaps` report covers that correction alone. Add the impulses in `surfaceContacts` when measuring the total reaction.

After the pressure update, contact rows limit approach without a second correction for buried depth. In 2D the response uses supporting edge directions and the two ends of a segment across a disk tangent. An unbounded 3D plane uses the patch alone. This reproduces a measured difference on a support moving at 0.8 m/s. For a 3 mm overlap the narrow box's leading corners reach 0.8 m/s against a finite solid but only 0.051 to 0.103 m/s against the plane.

The [rigid patch tests](../../functions/tests/soft-rigid-patch.test.ts) replay [768 single steps](../../functions/tests/fixtures/rapier-rigid-patch.csv) on each backend. They check all components of rigid velocity and spin, all soft velocities, the total linear reaction and free-body angular momentum. Use the preceding per-vertex controls with `overlapRigid` enabled. Replace the first shell by a fixed, moving or dynamic box or ball, or a fixed or moving half-space. Rigid mass equals the sum of the particle masses. The time step is 1/120 s. Test at 0.25 and 0.8 m/s on moving bodies.

| Geometry | Samples within 0.000002 m/s and rad/s of Rapier JS 0.21.0 | Largest absolute component difference |
| --- | ---: | ---: |
| 2D, all shapes | 384 of 384 | 0.00000125 |
| 3D half-space | 96 of 96 | 0.00000046 |
| 3D box | 129 of 144 | 1.936 |
| 3D ball | 139 of 144 | 0.251 |

On a direct 3D mesh a sphere can touch several facets at one edge. Reject internal features when a smaller sphere projects into the adjacent triangle. For a common dominant particle keep the deepest sphere contact of each kind (vertex or face). Within each pair sweep deeper contacts first. These changes reduce the sphere cases outside tolerance from 23 to five. Embedded skins still use the full set of contacts.

The 20 remaining differences occur on spatial side contacts and curved support features. Changing the number or order of those contacts can alter the torque even at fixed overlap volume. These measurements do not establish long-run stability or matching friction on rolling supports.

The [rotated-surface controls](../../functions/tests/fixtures/rapier-sphere-sites.csv) add 192 three-dimensional trials. Rotate the soft box around X by 0.17 rad and use sphere radii 0.24, 0.35, 0.5 and 0.8 m. All 128 fixed and dynamic cases and 58 of the 64 moving support cases match within the same tolerance. The six remaining differences are below 0.22 m/s with a prescribed velocity of 0.7 m/s.

A sphere with its center strictly inside a closed convex shell receives the pressure impulse alone. Local contact constraints on opposing faces would introduce spurious particle velocities. The rule applies to the two rigid patch responses and leaves the balanced response unchanged. It uses the center of the collider, including its local offset.

The [sphere center tests](../../functions/tests/soft-sphere-center.test.ts) rotate the shell by 0.19 rad and compare [1,296 trials](../../functions/tests/fixtures/rapier-sphere-centers.csv) with Rapier JS 3D 0.21.0. They include all three patch policies, both pressure directions and stationary, prescribed or dynamic supports. For enclosed centers 808 of 810 trials agree within 0.000002 m/s and rad/s, and all 810 within 0.0000021. For exterior centers 336 of 486 meet the tighter tolerance. The largest exterior difference is 1.512 m/s with the gradient response. For moving dynamic supports each test checks the sum of rigid and particle momenta about the world origin.

#### Pressure limits and local contact directions

Use `surfaceContacts.recovery.patchConstraints` with either Rapier response. It selects a speed limit for both kinds of pressure patch. On rigid supports it also controls the local velocity constraints. Two overlapping deformable shells use one pressure row with no extra local rows. The balanced responses keep their existing correction.

| Setting | Opposing local contact on a rigid support | Default limit in m/s |
| --- | --- | --- |
| `'keep'` | Keep the collision normal | `pace * overlapConstraintPace` |
| `'stand-down'` (PhysJS default) | Omit the contact | 3 |
| `'along-normal'` | Keep the material point and redirect the reaction along the pressure normal | 3 |

`overlapConstraintPace` is a nonnegative multiplier, default 1. Set `maxPatchSpeed` for an absolute override in all three settings. Zero removes the bias. Neither limit clamps incoming velocity or the separate local reactions. Planar contacts transverse to the escape direction remain suppressed. The spatial direction comes from the pressure gradient, falling back to the integrated overlap normal when the gradient vanishes.

The [policy tests](../../functions/tests/soft-patch-policy.test.ts) compare both steppers against 576 [Rapier JS 0.21.0 deformable pairs](../../functions/tests/fixtures/rapier-policy-pairs.csv) and 576 [rigid support cases](../../functions/tests/fixtures/rapier-policy-pace.csv). The pairs vary the pressure law, pinned side, step settings, width and penetration. On the rigid test use 1/120 s, one internal sweep, a stationary or mobile unit box and a deformable box with half-width 0.195 m offset by 0.055 m in Y. Vary the recovery speed from 0.125 to 1.25 m/s and the multiplier from 0 to 2. The contact policy changes the default limit even when no local row is active.

All deformable pairs, all 288 planar supports and 212 of 288 spatial supports agree on the first step within 0.000002 m/s and rad/s. All 76 spatial differences occur on the deeper overlap, with maximum component error below 0.792. Side contact ordering, direction and the set of retained points still differ. A separate cap contact on a cylinder verifies that redirecting a row leaves its nodes, weights and world contact point unchanged.

#### Patch reaction on an axial support

For a capsule measure distance from the central segment. For a cylinder or cone use the nearer of the side and the cap in an axial section, including the rim and tip. The local origin of a PhysJS cone lies a quarter of its height above the base. By default a spatial contact opposing the total pressure direction stands down so that a cap impulse cannot cancel the overlap correction. A perpendicular contact can still carry load. Balanced recovery continues to use integrated volumes.

The [axial trials](../../functions/tests/fixtures/rapier-axial-patch.csv) use radius 0.5 m, half-height 0.33 m and fixed, dynamic or moving supports at 120 Hz. Set the PhysJS cone offset to (0, −0.165, 0) m to align its base with the native cone. Each particle has mass 1 kg. Set the rigid mass to the total particle mass and each principal inertia to that mass times 1/6 m². The [tests](../../functions/tests/soft-rigid-patch.test.ts) check all particle velocities and rigid velocities and spins on both backends. The component tolerance is 0.000002 m/s or rad/s.

| Support | Within tolerance of Rapier JS 0.21.0 | Peak absolute difference below |
| --- | ---: | ---: |
| Planar capsule | 72 of 72 | 0.000001 |
| Spatial capsule | 64 of 72 | 0.250001 |
| Cylinder | 52 of 72 | 0.364 |
| Cone | 46 of 72 | 2.11 |

The remaining capsule discrepancies occur on prescribed motion. Near a cone base, local contact points and their weights can change the impulse appreciably even when the pressure result agrees. For example, at X = 0.53 m with the narrow box lowered by 0.16 m the fixed cone gives a peak component difference above 2 m/s. The tests check both linear and angular momentum for the free configurations. The separated cone cases check zero contacts and unchanged motion.

### Capsule, cylinder and cone measurements

The [axial recovery tests](../../functions/tests/soft-axial-recovery.test.ts) reuse the moving box from the rigid probe, with `softGrid` counts of 2 on every axis, zero particle radius and zero edge and volume frequencies. Use a radius of 0.5 m and half-height of 0.25 m for each rigid shape. The independent Rapier JS 0.21.0 probes used the same soft descriptor and rigid masses as the box captures. Replace the cuboid by `ColliderDesc.capsule(0.25, 0.5)`, `cylinder(0.25, 0.5)` or `cone(0.25, 0.5)`. Place Rapier's cone at Y = 0.125 m to put its mass center at the origin. Use its measured principal moments [0.375, 0.6, 0.375] kg m² in PhysJS. For the symmetric cuts the first impulse passes through the center, so inertia does not affect those results.

| Shape | First-step mean soft X velocity with fixed rigid body, Rapier (m/s) | PhysJS (m/s) | Same quantity with free rigid body, Rapier (m/s) | PhysJS (m/s) |
| --- | ---: | ---: | ---: | ---: |
| 2D capsule | 1.96682143 | 0.5 | 1.87143996 | 0.25 |
| 3D capsule | 0.00000003 | 0.5 | −0.00000010 | 0.25 |
| Cylinder | 0.00000005 | 0.5 | 0.00004549 | 0.25 |
| Cone | 0.00000005 | 0.49324626 | 0.00000002 | 0.23662947 |

In Rapier, disabling `overlapRigid` reduced the fixed 2D capsule's first-step mean soft velocity to zero. In the 3D runs with stationary starting poses, toggling the flag changed those mean velocities by less than 0.000001 m/s. Position corrections still occurred. PhysJS applies a velocity correction on all four shapes. The off-center cone reaction also generates angular momentum about each body's center.

For an independent check of clipped geometry, intersect the same shapes with a box from (0.15, 0.1, 0.12) m to (1, 1, 1) m. Drop Z in 2D. SciPy 1.17.0 integrated columns parallel to Y, clipping the column bounds against the analytical shape at each X and Z. The reference measures were 0.1749902390443024 m² for the 2D capsule, 0.03470669641498341 m³ for the 3D capsule, 0.01216069815384055 m³ for the cylinder and 0.00017933991410529 m³ for the cone. PhysJS agreed within 10⁻¹² on the measures and 10⁻⁹ m on centroid coordinates. Tests compare the translation derivatives to central differences at ±1 µm, check rotated and scaled solids and verify an oblique 0.1 mm cap containing no shell vertex.

### Splitting a rope

Call `splitSoftRope(strand, edge, { minPiece: 3 })` between steps to separate an open strand at a free interior particle. The third argument is optional. The minimum counts surviving structural links on each side. PhysJS tries the first endpoint, then the second, and returns null without changing the strand if both ends are pinned, attached or too close to a tip. A branched, cyclic or cellular mesh requires a different cut. Use `tearSoftEdges` to remove springs outright.

A split preserves both structural links at the seam. It appends a particle at the same position with the same velocity. The two particles share the original mass in proportion to the adjoining segment lengths at rest. Uniform ropes divide it equally. Checkpoints written before length weighting keep their original equal shares. The duplicate receives the requested edge and its side's bending links. Bends spanning the two sides deactivate. The result identifies the source and copy, the original endpoints, removed bend indices, topology version and both pieces, largest first. For example, splitting edge 3 on a seven-node rope gives `[[0,1,2,3],[4,5,6,7]]`. Particle 7 shares particle 3's rest position. `softPieces` returns all components after repeated operations.

The pieces stay in one soft body and share its material and self-contact policy. Each piece gets an independent shape fit. Explicit clusters and skin bindings keep their original indices. The two ends share the pending force in proportion to their masses. Joints stay on the original handles. Checkpoints restore copies, pins, cuts and original handles for JSON and YAML scenarios. Overload still deletes edges unless the step requests [material-preserving strand tears](#queued-and-automatic-tears).

Across [704 Rapier 2D and 3D trials](../../functions/tests/soft-rope-split.test.ts) with pinned particles, unequal masses and minimum sizes from one to four, 372 splits succeeded. Connectivity, piece maps, mass, position and velocity matched at the split. With one world iteration and Rapier's three extra rope iterations, peak errors after 1/120 s were 0.239 µm and 0.633 µm/s on TypeScript, scalar WASM and SIMD WASM. The comparison disables contacts. The native engine gives each piece its own soft body handle.

### Implicit simplex elasticity

Set `elasticity: { youngModulus: 1200, poissonRatio: 0.25 }` on a body with triangles in 2D or tetrahedra in 3D. Each cell measures linear strain in its current polar frame. A planar element assumes plane strain and unit thickness. Particle masses remain explicit. `softCellResponse(body, index)` reports dimensionless strain, stress in Pa, nodal elastic forces in N and energy in J. The strain and stress components use world axes in the rotated reference configuration.

At each step PhysJS assembles a symmetric system on the free coordinates. For time step h, mass M, stiffness K, elastic force f and optional stiffness-proportional damping coefficient β in seconds, solve

```text
(M + h(h + β)K) Δv = h f − h(h + β)K v
```

The right side includes moving pins. The rotation stays fixed for all sweeps in one step. Other coupled constraints can change the velocity presented to the elastic solve. Each sweep replaces its previous increment. Bending, whole-body volume targets, shape matching, particle contacts and attachments remain available. The implicit law replaces structural springs and local volume rows. Tearing removes incident cells. Spring plasticity changes spring lengths only. `setSoftElasticity(body, false)` restores the spring solver. Settings round-trip in JSON, YAML and scenario checkpoints.

MathTS factors systems with at most `maxDenseDofs` free coordinates by Cholesky. Larger systems use diagonally preconditioned conjugate gradients. Defaults are 600 coordinates, 20 iterations and a relative residual of 10⁻⁵. Set `maxDenseDofs: 0` to force iteration. Read the step report's `elastic` entries for method, last iteration count, measured residual, convergence and pre-step energy. A finite iteration-limited result is applied and reported as unconverged.

[180 Rapier 0.21.0 controls](../../functions/tests/soft-elastic.test.ts) cover one and two cells, unequal masses, compression, rotation, shear, free motion, pins, three time steps and both linear solvers. Across 12 steps peak differences were 0.254 µm and 8.36 µm/s in 2D, and 54.43 µm and 0.363 mm/s in 3D. The largest spatial discrepancy arose on the rotated and stretched two-cell mesh. Analytical tests check rigid translation, force and moment balance, rotating energy gradients, moving boundaries and repeated sweeps. The native comparison disables damping and contact. This is a small-strain law with large rotations. It uses the identity frame if the polar rotation is indeterminate.

### Stable neo-Hookean cells

Set `elasticity.model` to `'neo-hookean'` for finite strains. The default remains `'corotational'`. The stable law is polynomial in the deformation gradient F and its signed determinant J. The rest measure multiplies the following energy density, where d is the spatial dimension and λ and μ are the Lamé constants.

```text
W = μ (F:F − d) / 2 − μ (J − 1) + (λ + μ) (J − 1)² / 2
P = μ F + ((λ + μ) (J − 1) − μ) cof F
```

The force stays finite at zero volume. An inverted element can recover. The model does not guarantee orientation preservation. The implicit solve uses a projected tangent. Each principal stretch mode retains at least its stiffness at rest, as does symmetric shear. Spin modes carry no tangent stiffness. This projection changes the step matrix while retaining the energy gradient for the force.

For either model, `softCellResponse` returns the first Piola stress P. For the stable law its `stress` field gives the Kirchhoff stress P Fᵀ and `strain` gives (F Fᵀ − I) / 2. All are expressed in world coordinates. The [tests](../../functions/tests/soft-elastic.test.ts) check energy gradients through inversion, a sheared tetrahedron and 252 independent Rapier 0.21.0 runs with both MathTS solvers. Native damping, gravity and contacts are disabled.

| Initial deformation | Peak 2D position difference | Peak 3D position difference |
| --- | --- | --- |
| Axial extension, shear and free motion | 0.179 µm | 6.66 µm |
| Rotation and extension | 2.06 µm | 53.7 µm |
| Axial stretch 0.25 | 0.206 µm | 21.5 µm |
| Axial stretch −0.25 | 0.948 µm | 422 µm |

The largest observed velocity discrepancy was 4.65 mm/s on the inverted two-tetrahedron control. These measurements cover twelve steps at 60, 120 and 240 Hz. No cell plasticity or material failure law is implied.

### Damping in implicit cells

Choose one stiffness damping convention. Use `stiffnessDamping` to supply β in seconds directly, or `elasticDampingRatio` to estimate β separately in each element. The estimate uses twice the requested ratio divided by the mean angular frequency of the mobile normal and shear strain modes. Pinning and particle masses change that estimate. Both settings default to zero.

For additional damping set `deformationDamping` to a decay rate in reciprocal seconds. The solver projects each connected component onto its allowed rigid velocities and scales the remaining velocity by exp(−rate × dt). A free component retains translation and spin. A stationary pivot admits rotation about the pivot. Two distinct stationary pins in 3D admit spin about their line. The projection uses the mass inner product. Repeated solver sweeps replace the last impulse so the decay applies once per step.

The [reference tests](../../functions/tests/soft-damping.test.ts) compare both laws across 540 Rapier 0.21.0 runs with damping ratios up to 0.5 and deformation rates up to 50 per second. Peak position differences were 6.71 µm in 2D and 53.91 µm in 3D over twelve steps. Peak velocity differences were 0.147 and 0.357 mm/s respectively. These tests isolate damping without gravity or contact. The WASM steppers share the TypeScript element solve.

### Permanent cell deformation

Set `plasticYield`, `plasticCreep` and `plasticMax` in `elasticity` to let each triangle or tetrahedron change its relaxed shape. The same names on the edge material control edge lengths independently. Yield and creep default to zero. Either zero disables further flow. The cap defaults to one.

```ts
setSoftElasticity(body, {
  model: 'neo-hookean',
  youngModulus: 1200,
  poissonRatio: 0.25,
  plasticYield: 0.03,
  plasticCreep: 30,
  plasticMax: 0.15,
})
const relaxed = softCellPlasticDeformation(body, 0)
```

The returned matrix is a copy of the plastic deformation gradient Fp. It maps the authored cell into its relaxed frame. The elastic gradient Fe satisfies F = Fe Fp. The forces and first Piola stress use this relaxed reference. Calling `resetSoftPlasticity(body)` restores the initial rest frames and spring lengths while keeping current particle positions and velocities.

At the start of a step the solver removes rotation from Fe and measures stretch relative to identity. A uniform dilation alone produces no flow. If the Frobenius norm s of the deviatoric stretch exceeds the yield threshold, the fraction of full stretch applied to Fp is min(1, dt × creep × (1 − yield / s)). The update preserves volume by normalizing the determinant to one. If the norm of Fp − I exceeds the cap, the solver scales that difference and normalizes again. The final correction can change this norm slightly. Singular and inverted cells keep their previous history. Iterating the implicit solve applies the update once. Checkpoints retain individual cell frames, including when only part of a mesh yields.

[Tests](../../functions/tests/soft-cell-flow.test.ts) compare 540 Rapier 0.21.0 FEM runs over twelve steps. They cover both elastic laws, two dimensions, three timesteps, one or two cells, three plastic materials and five load cases. Peak position differences were 13.0 µm in 2D and 55.2 µm in 3D. Peak velocity differences were 0.690 and 0.363 mm/s. Another 48 sparse axial cycles cover reversal, unloading and reset. Peak velocity difference was 4.42 µm/s. These measurements exclude collisions, damping, tearing and the constraint-based cell solver.

### Regional materials and cell stress

Use `setSoftClusterMaterial` for a live selection or the `material` property of a named scenario cluster. Each change applies to elements whose nodes all belong to that selection. Later edits replace only the supplied values. The edits survive cluster removal. Checkpoints store the resulting per-element values and the stress filter state.

```ts
const patch = addSoftCluster(body, [0, 1, 2])
setSoftClusterMaterial(patch, {
  stiffnessScale: 0.5,
  tearResistance: 1.25,
  edgeSoftness: { hertz: 12, dampingRatio: 0.3 },
})
```

- `stiffnessScale` multiplies Young's modulus in each implicit cell. Zero removes the cell's elastic contribution while retaining mass and connectivity. Spring frequencies are separate.
- `tearResistance` scales the threshold for each included edge and cell. A shared edge can receive a new threshold even when neither adjacent cell lies fully inside the selection.
- `edgeSoftness` assigns frequency and damping to included springs. Passing false restores the body defaults. These properties are used when the corresponding spring is active in the solve.

For an active implicit cell, `body.cells[i].stress` measures the largest tensile principal stretch above one, divided by the material's `tearStrain` and the cell resistance. It uses the initial elastic gradient and the same exponential smoothing time as the spring diagnostics. It is dimensionless. Use `softCellResponse` for a stress tensor. Force-only thresholds give zero cell load in these FEM controls. A value of one marks the tensile threshold. Existing automatic edge tears can still remove incident cells.

The [regional tests](../../functions/tests/soft-regions.test.ts) reproduce all material assignments in 192 Rapier 0.21.0 FEM runs. They include overlapping selections, shared edges, removed selections, both elastic laws and rates of 60, 120 and 240 Hz. Over eight steps, peak coordinate differences stayed below 3.44 µm in 2D and 2.84 µm in 3D. Peak normalized stress differences stayed below 3.13 × 10⁻⁷ and 2.30 × 10⁻⁶ respectively. The reference meshes stay connected.

### Separating solid cells with a blade

Call `splitSoftCells(body, blade)` between steps with a segment in 2D or a triangle in 3D, in current world coordinates. A cut follows existing cell boundaries. The operation preserves the triangles or tetrahedra and their permanent strain. For example, a vertical blade between the centroids of two unit-square triangles splits the common diagonal.

```ts
import { addSoftBody, createWorld, splitSoftCells } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const sheet = addSoftBody(world, {
  positions: [[0, 0], [1, 0], [0, 1], [1, 1]],
  cells: [[0, 1, 2], [1, 3, 2]],
  particleRadius: 0,
});
const split = splitSoftCells(sheet, [[0.5, -1], [0.5, 2]]);
console.log(split?.copies, split?.pieces);
```

For each connected piece the blade must cross every segment joining the centres of incident cells on opposite sides. A short blade can miss one of these links, leaving the piece intact. A pinned or attached seam particle prevents the operation. A miss returns `null`. Use intact simplex meshes with no bending links, independent structural links or prior material deletions. Subsequent full splits and then edge deletion are supported.

Each duplicated node starts with the position and velocity of its source. The rest area or volume of incident cells on each side determines the shares of the original mass and pending force. Each new boundary spring starts with its original material and rest length. Old particle handles remain valid. Use the returned `copies` and `springs` pairs to update application bindings. Rebuild separate skins and cluster selections as needed. Shape matching and enclosed-volume constraints now act per piece. One soft body still owns all components and their shared material settings. Checkpoints retain the sequence of cell selections and new handles.

The [Rapier 0.21.0 controls](../../functions/tests/soft-cell-split.test.ts) include 624 trials across both dimensions, two blade directions, two deformations, optional explicit springs, three minimum-piece settings and 13 blade offsets. All 276 splits and 348 misses agreed. The minimum-piece setting did not change these native blade decisions. The tests match the masses and velocities of corresponding material vertices independently of local numbering. Native Rapier returns multiple soft bodies. The measurements cover two-cell meshes and do not validate partial cracks, remeshing or automatic fracture during contact.

### Independent pieces after a cut

Call `separateSoftPieces(sheet)` between steps to give each disconnected component an independent material and lifetime. Continue the blade example above with this code.

```ts
import { separateSoftPieces, stepSoftBodies } from '@danielsimonjr/physjs';

const pieces = separateSoftPieces(sheet);
if (pieces.length) {
  const bodies = pieces.map(piece => piece.body);
  stepSoftBodies(sheet.world, bodies, 1 / 120);
  console.log(pieces[1]?.particleIndices);
}
```

A connected body returns an empty array. Otherwise the first entry retains the original object. Entries follow descending total mass, breaking ties by the lowest previous particle index. Particle, edge and cell index arrays map local indices back to the corresponding entries before separation. The operation keeps the same world handles and attached joints, drops inactive constraints and restarts topology versioning for each piece. Rebind any external skin or cluster that used the old indices. Keep all live bodies in subsequent steps. Removing a piece with `removeSoftBody` retires only its particles.

For a loaded scenario call `separateScenarioSoftBody(scene, 'panel', ['fragment'])` **instead** of `separateSoftPieces`. Supply one unique new soft body name per additional piece. Named skins and clusters prevent the transfer. Save the result with `snapshotScenario` to retain the new bindings and the history needed to reconstruct the topology. The original JSON or YAML describes the initial scene.

In [24 Rapier trials](../../functions/tests/soft-pieces.test.ts), both implementations retained the same root for every triangle and tetrahedron pair. After changing just one particle's velocity on frame three, the maximum position and velocity differences through frame eight were 0.743 µm and 12.1 µm/s across the sampled frames. The tests disable contact and exercise two step sizes. Different meshes and tie cases can yield other piece orderings.

### Tensile fracture in solid meshes

Use `fractureSoftCell(body, seedIndex, { minPiece: 2 })` between steps to request a break at a stretched triangle or tetrahedron. To propagate breaks from the filtered cell stress automatically during a step, supply `cellFracture` to either soft stepper.

```ts
import { setSoftMaterial, stepSoftBodies } from '@danielsimonjr/physjs';

setSoftMaterial(panel, { tearStrain: 0.1, tearSmoothing: 0.001 });
const report = stepSoftBodies(panel.world, [panel], 0.001, {
  cellFracture: { minPiece: 2 },
});
for (const seam of report.fractures ?? []) {
  console.log(seam.body, seam.seed, seam.copies);
}
```

Supply the option on each step. Each implicit body needs an intact simplex mesh without additional structural or bending links. The solver uses cell stress in place of edge deletion for these bodies. Spring-only bodies keep their previous failure rule. A force threshold alone does not trigger an implicit cell break. To load a band of cells selectively, adjust [the local tear resistance](#regional-materials-and-cell-stress). If several cells exceed a normalized stress of one, the solver tries them in descending order of load. A strip can separate on both sides in one step. Each operation recomputes connectivity and preserves cells, mass, momentum and plastic history. `report.tears` still reports destructive edge tears.

The search uses the largest right singular vector of the seed's deformation gradient relative to its original rest geometry. It rejects compression and tied stretches. It tries seed vertices in order of distance from the plane through the seed centroid perpendicular to that direction. At each free vertex it groups adjacent cells by side and shared facets. To qualify, each group must reach at least `minPiece` cells without crossing a facet containing the chosen vertex. Defaults are three triangles or six tetrahedra. Pinned or attached particles stay shared. The result has the same copy maps as a blade cut. Use [independent pieces](#independent-pieces-after-a-cut) to establish separate ownership.

[Rapier 0.21.0 controls](../../functions/tests/soft-fracture.test.ts) cover elongated triangular and tetrahedral strips. Across 960 individual requests, the two engines agreed on all 332 breaks, their cell groups and the 628 intact cases. Checking local connectivity at the candidate vertex corrected 12 additional splits previously produced under 3D shear. For 120 automatic steps, both steppers matched all 56 fracture events and 64 intact strips, including the cases with three resulting pieces. These measurements cover cell membership, with no rigid contact. The mesh can now remain connected along an open crack. New faces always follow existing element boundaries.

### Partial cracks

A successful `fractureSoftCell` call can leave the mesh in one piece. For example, a short crack inside a sheet can end at a vertex shared by both sides. Use `event.copies` to update indices even when `event.pieces.length === 1`. Keep stepping the same body until disconnection. The same rule applies to automatic fracture.

For each vertex on the opened faces, PhysJS connects incident elements across the remaining intact facets. Elements still connected around a tip keep sharing a particle. Each disconnected sector needs its own particle. One original vertex can therefore appear more than once in the copy list. Each copy receives the original velocity and a share of mass and pending force proportional to the rest measure in its sector. Every distinct image of a structural edge keeps its spring settings. The cell objects and their plastic history survive.

The [local topology controls](../../functions/tests/soft-partial.test.ts) use individual tear requests on two square triangulations and a block of 48 tetrahedra. Across 300 planar and 288 spatial trials the material vertices and their sector memberships matched Rapier 0.21.0. The largest difference in particle mass was below 1.2 × 10⁻⁷ kg. All the samples remained connected. A separate test transfers a force to three sectors, saves the crack and resumes on the other backend. These checks exclude self-contact and repeated crack propagation under impact.

### Queued and automatic tears

Use `setPendingSoftTears` when a tool or controller marks elements before advancing the rest of the world. Choose structural edge indices on an open strand or cell indices on a simplex mesh. A request replaces the preceding one. The solver sorts the indices and ignores duplicates. Call `getPendingSoftTears` to inspect a copy or pass `null` to cancel. The queue survives a checkpoint and is consumed at the next accepted step even when the minimum size prevents separation.

```ts
import { setPendingSoftTears, stepSoftBodies } from '@danielsimonjr/physjs';

setPendingSoftTears(rope, { edges: [9, 1, 9], minPiece: 1, maxTearsPerStep: 2 });
setPendingSoftTears(sheet, { cells: [4, 3], minPiece: 1 });
const result = stepSoftBodies(world, [rope, sheet], 1 / 120);
for (const { edge, source, copy } of result.ropeSplits ?? []) {
  console.log(edge, source, copy);
}
```

The same `pendingTears` object can appear on a soft body in a JSON or YAML scenario. An accepted split appends particles, so the original request indices remain usable for interpreting the report. Each strand report gives the structural edge index and its endpoints immediately before that split. Use the copy map to trace a vertex back through earlier splits. The cell report identifies each successful seed. For simultaneous marks, the last opening also reports any shared vertices released when the neighboring sectors separate. Consume or cancel pending tears before assigning independent owners.

Supply `ropeFracture: { minPiece: 3, maxTearsPerStep: 2 }` on every step to use the same material-preserving response for a strand with `tearStrain` or `tearForce`. Select `tearSampling: 'rapier'` to sample extension before integration. Overloaded links compete for available slots by decreasing filtered stress, breaking ties by index. All links above twice their limit pass through. The selected edges open in ascending index order. The default budget admits all marked edges. With neither this option nor a pending edge request, the existing destructive spring rule still applies. A strand must have no branches or cycles. Mesh requests use the existing minimum cell counts and cannot specify an edge budget.

[Strand controls](../../functions/tests/soft-pending.test.ts) compare all 432 requested cases and 216 automatic cases to Rapier 0.21.0 in 2D and 3D. Both steppers matched the original torn endpoints, copy maps and component membership, with 304 and 192 split events respectively. [Mesh controls](../../functions/tests/soft-fracture.test.ts) compare all 80 one-step cell requests including 52 separations. Deferring the release of vertices shared between sectors until all requested cells have opened removed six extra seams. These tests measure topology after one step. Subsequent collisions between pieces have separate coverage.

### Automatic ownership in scenarios

Use `stepScenarioSoftBodies` to step all named lattices together, solve their cluster joints and give disconnected material an independent lifetime after strand or cell fracture. Supply the same options as `stepSoftBodies`. The optional `advance` selects a reusable soft stepper. When driving the same world with other systems, count this as the rigid step too.

```ts
import {
  createWasmSoftStepper, scenarioSoftOrigin, scenarioSoftPieces,
  setPendingSoftTears, stepScenarioSoftBodies,
} from '@danielsimonjr/physjs';

const advance = createWasmSoftStepper();
setPendingSoftTears(scene.softBodies.get('line')!, { edges: [3], minPiece: 1 });
const report = stepScenarioSoftBodies(scene, 1 / 120, { advance });
for (const child of scenarioSoftPieces(scene, 'line')) {
  console.log(child, scenarioSoftOrigin(scene, child));
}
```

`bodyNames` maps indices in the step report to the names at entry. Each entry of `divisions` contains a parent and the pieces it produced. The piece with the greatest original segment length, triangle area or tetrahedral volume keeps the original name. The lowest original particle index breaks ties. Disconnected regions outside the fracture stay with the parent. The remaining names have the form `line#1`, `line#2` and so on, skipping names already in use. The names, local index maps in the report and the original particle handles allow loads to follow the detached material. Checkpoints preserve the immediate parent and the order of the children across repeated splits. Existing calls to `separateScenarioSoftBody` keep their explicit names and descending mass order.

The wrapper promotes material-preserving tears. Destructive spring removal and cuts performed between steps still need explicit separation. By default, bodies with named skins or clusters keep the previous indexing and a shared owner. See [cluster transfer](#transferring-named-clusters) for an optional mode. Such bodies appear in `retained`. Avoid reusing external particle indices or unnamed bindings across a division.

[Rapier 0.21.0 ownership tests](../../functions/tests/soft-owners.test.ts) use 576 strands in two and three dimensions. Both steppers matched the owner and particle order of all 1,512 pieces. Ordering by mass would select a different owner in 140 cases. Unequal incident lengths also change the mass split at a torn vertex. The largest mass difference after length weighting was 2.73 × 10⁻⁷ kg. Separate tests exercise untouched regions, an attached cluster, repeated transfers and a binary restart after a child separates.

### Transferring named clusters

Pass `splitClusters: true` to `stepScenarioSoftBodies` to move named particle selections with disconnected fragments. All copies inherit the source particle's membership, including overlapping selections. The solver separates the connected regions of each selection reached by the tear and then partitions any remaining selection that spans multiple bodies. The heaviest part keeps the cluster name. The original body can keep a different part because its name follows rest measure.

```ts
const result = stepScenarioSoftBodies(scene, 1 / 120, { splitClusters: true });
for (const { source, id, owner, particles } of result.clusterPieces) {
  const cluster = scene.softClusters.get(id)!;
  console.log(source, id, owner, particles, cluster.mass);
}
```

Reacquire the selection by name after a transfer. The original frozen cluster object is retired, even if its name stays in use. A new selection inherits the live shape-matching coefficients. Its center and mass are evaluated on its own material. Checkpoints reconstruct the transfers in sequence. Extra runtime mesh slots or an unsupported joint keep the body on the shared path, listed in `retained`. For a body that also carries a standalone skin, enable [skin transfer](#standalone-skins-after-a-tear) as well. When the option is absent, all bodies with named clusters use that path.

The [cluster ownership tests](../../functions/tests/soft-cluster-owners.test.ts) exercise 288 Rapier 0.21.0 strand fractures in both dimensions. They include overlapping selections, disconnected tips, pins, four mass distributions and multiple simultaneous marks. Across 4,288 resulting selections the two steppers matched every owner and local particle set. The retained selection moved to a child in 644 cases. The comparison follows identities through the native proxy report. PhysJS uses scenario names and allocates no independent rigid proxy for a selection.


#### Standalone skins after a tear

Set `splitSkins: true` in `stepScenarioSoftBodies` to move named skins with their material. Use `splitClusters` too when a lattice carries both kinds of binding. The first surviving region keeps the name. Other regions get suffixes like `#1`, skipping names already in use. Resolve each new `id` in `scene.softSkins` after the step. The `skinPieces` report also identifies the source name, current body and collision flag. A skin that loses every element is removed. Refined boundaries are rebuilt on each fragment, including exposed faces.

At most one standalone skin per body may set `collision: true` in a JSON or YAML scene. Pass `surfaceContacts: true` to use those selections for contact. An explicit `surfaceContacts.skins` list takes precedence. Use `scenarioCollisionSkins(scene)` to read the live selection after fracture or checkpoint restore. Without an active skin a piece uses its ordinary boundary.

The [standalone skin controls](../../functions/tests/soft-skin-transfer.test.ts) compare 64 Rapier 0.21.0 fractures in 2D and 3D. Each pair of cells shares a side. Vary the marked cell, vertex order, element assignment and collision flag. Both steppers matched the geometry of the 96 surviving skins and the 40 active assignments. When only a secondary fragment keeps an element, Rapier drops the skin's collision flag. The transfer preserves that behavior. These checks cover explicit meshes on two cells. They do not measure the contact impulses of an entire tearing lattice.

#### Collision meshes after a tear

A named cluster carries its collision meshes when `splitClusters` is enabled. Reacquire the live mesh with `getScenarioSoftClusterMesh(scene, childId, meshId)`. Build the next step's `surfaceContacts.clusters` array from the new selections. The contact report for the cutting step still indexes the previous array.

For a direct or nearest binding, the element follows the segment or simplex face that still connects its corners. The solver appends a copied vertex when one corner now has two owners. It drops elements that still span selections. Embedded corners keep their cell coordinates. An embedded element that crosses a seam follows the selection with the most corners, breaking a tie in element order. Its remote corners use signed coordinates in the closest surviving simplex of that selection. Extrapolation preserves the rest offset but may amplify motion outside a badly deformed cell.

The retained selection keeps mesh slots in declaration order. If a mesh loses every element, its slot becomes empty. A child only gets slots for meshes with surviving elements. It inherits the original material, filtering and stand-off. A child whose source mesh lost all retained elements starts with collision disabled. An explicitly removed mesh stays removed across further splits and checkpoints.

For an explicit cell request the principal direction need not be tensile. If several principal stretches agree within a relative tolerance of 10⁻⁸ (absolute below unit stretch), the solver projects the last material axis onto the maximal subspace and tries earlier axes as needed. An undeformed triangle uses Y and a tetrahedron uses Z. Automatic tensile cracks still require a unique stretching direction.

[Rapier 0.21.0 mesh controls](../../functions/tests/soft-mesh-transfer.test.ts) cover 48 strand, 12 triangle and 12 tetrahedron trials. Both steppers matched the piece maps, connectivity and collision flags of 300 explicit meshes. Referenced vertex coordinates agreed within 1 µm before and after checkpoint restore. These tests cover the topology immediately after division. PhysJS clears unused vertices in rendering buffers. Comparisons under sustained contact and large strain are still needed.

#### Joint anchors after a tear

With `splitClusters: true`, rope, distance, spring, spherical and free planar revolute joints can follow a fragment. Reacquire a transferred joint by its original name in `scene.softClusterJoints`. The old joint is retired. Cached impulses are cleared because the mass distribution and constraint Jacobian have changed. Fixed, driven, limited, continuous-angle, hinge and prismatic joints retain the shared owner with this setting. A removed binding or a fragment without a unique fitted rotation also prevents division.

The endpoint follows the fragment closest to the anchor in the undeformed material. The distance uses whole edges, triangles or tetrahedra in the selection, falling back to particles if no complete element remains. A tie goes to the lowest original particle index. The solver transforms the live world anchor into the new fragment frame. Checkpoints store this local offset at division and verify the destination against the recorded split, even after subsequent movement.

[Rapier 0.21.0 joint controls](../../functions/tests/soft-anchor-transfer.test.ts) place nine slack rope joints on each specimen. Both steppers matched all 432 planar and 108 spatial endpoint assignments, including 184 and 48 changes of selection. The largest planar local difference was 0.77 µm. The spatial specimens are two tetrahedra sharing a face under 10%, 25% and 50% extension. Their world anchors agree within 31 nm. Local offsets differ by up to 0.135 m because the best-fitting frame of each tetrahedron tilts while the measured Rapier proxy keeps its original rotation. These comparisons measure attachment at the tear. Sustained loading and driven joints require separate controls.

#### Transferring joint orientations and controls

Set `splitClusters: 'joint-frames'` to include fixed, prismatic and driven angular connections. This mode also transfers the same particle and mesh selections as `true`. Use `frame: 'cell'` on the selection when the separated pieces are individual simplices.

The local orientation of an attachment is multiplied by the relative rotation from its original material frame into the fragment's frame. This keeps its world orientation at the instant of separation. Prismatic travel follows the rebased A axis. For hinges the two axes are expressed in `frameA` and `frameB`. A planar revolute frame is a one-element array of radians, and a spatial frame is a scalar-first quaternion. Both default to the identity.

The solver keeps edited motors, released controls, limits and continuous angular winding. It clears the cached impulses because the new particles have a different effective mass. A checkpoint records each basis change at the split, so a later replay does not have to infer the original frame from a moved fragment.

[Rapier joint frame measurements](../../functions/tests/soft-joint-frames.test.ts) use a pair of tetrahedra, three extension ratios, two lateral offsets and both joint ends. TypeScript and WASM matched all 648 destinations, including 288 switches of the retained selection. The largest local offset discrepancy was 17.1 µm. The largest difference in a rotated unit vector was below 0.00034 in both local and world coordinates. These controls check attachments at the instant of fracture. They do not establish long-term reaction force agreement.

#### Element rotation for joint anchors

Use `frame: 'cell'` on a named cluster or pass `'cell'` as the third argument to `addSoftCluster` to follow the rotation of one triangle in 2D or one tetrahedron in 3D. If the selected particles do not exactly cover an active cell, the solver uses the usual mass-weighted fit. A cluster can begin with several cells and start using element frames when a tear splits it into single cells. The setting follows all copies, including through a checkpoint.

The center follows the mass distribution. The axes come from the polar rotation of the element deformation gradient. Angular velocity and impulse distribution use the derivative and its transpose, so a joint does the same work on the particle lattice as on the frame. The setting affects joint anchors and frame queries. Shape matching still uses the mass-weighted fit.

On the same 108 spatial endpoints, selecting the cell frame reduced the peak local anchor difference from 0.135 m to 1.57 µm. The peak world difference remained below 31 nm. The [frame tests](../../functions/tests/soft-cell-frame.test.ts) also check angular velocity by perturbing the particle positions, verify power balance with nonuniform mass and test JSON, YAML and binary restarts. The default is `'fit'`.

### Extra velocity iterations

Pass `additionalPgsIterations` to `addSoftBody` or to a scenario soft body to request extra velocity sweeps. The largest request in an active island wins, including requests on particles and dynamic rigid bodies. An island can include several lattices connected by contacts, cluster proxies or joints. A static floor or prescribed support alone does not connect two lattices. Each lattice currently belongs to a single island even after a tear. The step report's `iterations` is the maximum count across soft islands including the base count. A separate rigid island uses its ordinary world settings.

```ts
const line = addSoftBody(world, {
  ...softRope([0, 0], [3, 0], 8),
  pinned: [0],
  additionalPgsIterations: 2,
});
setSoftBodyAdditionalPgsIterations(line, 4);
stepSoftBodies(world, [line], 1 / 120, { iterations: 1 }); // Three sweeps
stepSoftBodies(world, [line], 1 / 120, { iterations: 1 }); // Five sweeps
```

The setter stages an edit until the next active step finishes. Use `'immediate'` as its third argument to replace the current count and clear a pending edit. Scenario snapshots preserve both counts. Disabled or sleeping lattices keep the pending value until they participate again.

The [Rapier 0.21.0 controls](../../functions/tests/soft-iterations.test.ts) use one outer step at 120 Hz, one or two internal passes and zero, one, three or eight extra sweeps. A four- or eight-particle rope with unequal masses is pinned at one end. A second disconnected rope requests eight extra sweeps in half of the 64 trials. The native velocity traces stayed identical between each pair. All 48 isolated edits in a separate timing check first differed from the fixed-count control on the second step after the edit, including wake and immediate disable/enable cycles. Across three measured steps the maximum absolute component errors were below 0.000004, 0.0000071 and 0.000011 m/s. The shared support checks compare PhysJS solutions under different budgets. These measurements exclude friction, contacts and repeated outer steps within one frame.

### Surface membership and tear damage

Use `isSoftParticleOnSurface(body, index)` for membership in an explicit boundary facet. A filled grid has interior particles. A planar rope has boundary segments, while a spatial rope with no triangles has no surface particles. A particle collider alone does not create a boundary facet.

`isSoftParticleDamaged(body, index)` records an accepted tear at a structural edge or at the initiating simplex. New copies of a marked particle inherit its damage. An explicit blade marks its seam. Fracture may also copy particles to keep the mesh connected. Those extra copies only inherit the existing state of their source. Requests alone do not mark particles. The history survives separation into independent bodies, a plasticity reset and scenario checkpoints. Older snapshots may lack the initiating cell and cannot recover that information.

The [Rapier 0.21.0 trials](../../functions/tests/soft-particle-flags.test.ts) cover 64 two- and three-dimensional requests on ropes, two-cell solids and filled grids. Each run records membership before and after a tear, including 44 independently owned fragments. Both steppers matched the surface and damage masks before and after another step. The native trials cover isolated requests. Blade cuts and direct removal of structural springs follow the PhysJS rules above.

### Switching global volume correction

The global spring acts on area in 2D and volume in 3D. Use `volumePreservation` to store a target while the spring is off. A factor of zero then requests zero volume. If you omit the switch, the existing convention still applies and a factor of zero turns the spring off. For a closed body, switching on an unconfigured target starts at one. A tear that opens the surface deactivates the spring.

```ts
const pad = addSoftBody(world, {
  ...softGrid([0, 0], [1, 0.75], [3, 3]),
  volumePreservation: false,
  volumeFactor: 1.25,
  maxVolumeCorrectionSpeed: 3,
  elementOrder: 'colored',
});
setSoftVolumePreservation(pad, true);
stepSoftBodies(world, [pad], 1 / 120);
setSoftVolumePreservation(pad, false);
setSoftVolumeFactor(pad, 1.125); // Changes the stored target only
```

`maxVolumeCorrectionSpeed` bounds the speed in m/s that the position error alone would give the most affected free particle in one update. Incoming velocity, damping, contacts and the other springs still contribute. The default leaves the correction uncapped. `elementOrder: 'colored'` schedules structural and bending edges, cells and folds together, greedily assigning a group that touches no already assigned particle in that group. Elements beyond 128 groups run serially. The default groups edges first, then runs folds and cells in their stored order. Both settings cache the groups until the topology changes.

The [pressure tests](../../functions/tests/soft-pressure.test.ts) use 128 Rapier 0.21.0 trials and compare the initial state plus four updates in each. Use one outer step at 120 Hz, one or four internal iterations, unit masses and 12 Hz springs with damping ratio 0.25. Half the trials pin one corner. The [measurements](../../functions/tests/fixtures/rapier-pressure.csv) include 4, 9, 8 and 27 particles. With the 3 m/s cap and shared ordering, both steppers agree within 0.00001 m/s in component speed and 0.000003 in area or volume. These tests cover closed simplex meshes with local volume springs. FEM response and near-inverted cells need separate calibration.

#### Rigid contact skins and surface pressure

For either Rapier `rigidResponse`, `overlapSkinVolume` includes the rigid collider’s `contactSkin` and the deformable surface radius in the pressure estimate. Unlike two closed deformable shells, a rigid support can generate a pressure row in a gap. At least one shell vertex must be inside the combined layer after subtracting the kept fraction. For example, with a 25 mm surface radius, a 15 mm rigid skin and `overlapKeptDepth: 0.5`, a 5 mm plane gap leaves 15 mm of depth for pressure. The prediction distance changes the sampling area alone.

In a gap the reported geometric `depth` and `measure` remain zero. The reported point averages the vertices weighted by their positive skin depth. For a closed shell using a Rapier rigid response, local contacts in the skin alone still resist approach. They add no second positional correction, even if the overlap skin is disabled. The default balanced law keeps its existing local contact behavior. Specify `surfaceContacts.radius` with `particleRadius: 0` for a surface-only comparison. Nonzero particle radii also create colliders, which can apply separate rigid contact impulses.

The [rigid skin tests](../../functions/tests/soft-rigid-skin.test.ts) reproduce [864 initial steps](../../functions/tests/fixtures/rapier-rigid-skin.csv) from Rapier JS 0.21.0 against planes, boxes and balls. Both steppers agree within 0.000002 m/s and rad/s on all components. The cases use one pressure sweep at 120 Hz, centered contacts and fixed or dynamic supports. Dynamic planes translate without rotation. Off-center moments, prolonged sliding and deeply folded shells require further controls.

#### Disconnected regions and overlap switches

Set `overlapConstraints: false` under `surfaceContacts.recovery` to keep local contacts and self-crossing filters without applying pressure to closed shells. This also disables pressure against rigid colliders. The shell count still describes the initial geometry.

For a soft body with `selfContacts`, two distinct closed regions can generate a pressure row when they have no shared or adjacent particles. This includes pieces separated by a tear. Set `overlapSelfRegions: false` to disable these rows independently of pressure between separate bodies. Both switches default to true in PhysJS for compatibility. Rapier JS 0.21.0 defaults to false for self regions.

In either Rapier pair mode, an intruding vertex marks itself and the vertices of its nearest face on the other region. The pressure footprint extends halfway along edges from marked to unmarked vertices. Only positive depths contribute to the bias. This gives a broad supporting reaction even when the receiving face has no vertex inside the intruder. The default balanced law keeps its centroid and momentum constraints.

Both steppers reproduce the [512 first-step controls](../../functions/tests/fixtures/rapier-self-regions.csv) within 0.000002 m/s. They vary the two switches, separate bodies versus components, normal versus gradient pressure, width, gap and pins. The [additional scan](../../functions/tests/soft-self-regions.test.ts) varies width and intrusion across 320 cases. All 160 planar and 155 of 160 spatial trials meet the same tolerance. Five deep 3D intrusions of the narrowest shape differ by up to 0.094 m/s. The opposing triangles selected in these cases need further study. These controls use disconnected convex regions. Recovery of a single folded nonconvex surface is separate work.
