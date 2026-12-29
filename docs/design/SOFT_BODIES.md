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
| `softGrid(center, halfExtents, counts)` | Filled 2D rectangle or 3D box. The last axis varies fastest. Alternating diagonals give two triangles per rectangle or five conforming tetrahedra per box. |
| `softDisk(center, radius, n)` | 2D regular polygon with springs around the rim and a global area constraint. The reference area is the polygon area. |

Custom meshes accept `positions`, pairs in `edges` and `bendEdges`, and optionally `cells` (2D triangles or 3D tetrahedra). The solver normalizes cell orientation, infers the boundary, adds missing structural edges and deduplicates shared edges. For an unfilled surface use consistently oriented segments or triangles in `surface` instead of cells. Closed surfaces can preserve volume by setting `volumeFactor` to 1 or target another multiple of their initial volume. Zero disables this global constraint. In 2D “volume” always means area.

- Choose one mass convention. `mass` distributes the specified total uniformly, `particleMass` sets each particle individually to the same value, and `masses` supplies a positive value for every particle. The default is 1 kg per particle. Pins retain their authored mass in the reported total and center, but have zero inverse mass during the solve.
- `particleRadius` defaults to half the smallest generator spacing, or zero on a custom mesh. A positive value adds a circle or sphere at every particle. Set `collider` for friction, restitution, sensor, groups or reporting thresholds. Different soft bodies can collide. With `selfContacts: true`, particles in one body can also collide unless a live structural or bending spring joins them.
- `material` defaults to 30 Hz for `edgeHertz`, 10 Hz for `bendHertz`, 30 Hz for `volumeHertz` and 1 for `dampingRatio`. Zero frequency disables that family. Use `setSoftMaterial` for patches and `setSoftEdgeHertz(body, index, hz)` for an individual override, such as a warp yarn. Passing `null` clears the override. `tensionOnly` clamps compressive spring impulses to zero.
- `volumeHertz` controls both local simplex preservation and any global pressure constraint. Inflation can oppose local volume and edge constraints. For a freely inflating 3D bladder use a closed triangle surface with no cells. `setSoftVolumeFactor` changes its target during motion.
- `softState` copies positions, velocities, mass, center, absolute enclosed measure and indices of inverted or collapsed cells. Open surfaces report zero volume. The ordinary world snapshot covers particle motion and joint records. Use [named JSON or YAML scenarios](SCENARIOS.md#named-deformable-bodies) and `snapshotScenario` to preserve topology, plastic history and attachments alongside the world.

## Surface contacts

Set `surfaceContacts: true` in the step options to solve rigid contact anywhere along a segment or across a triangle. This works with both `stepSoftBodies` and the function returned by `createWasmSoftStepper`. Use `surfaceContacts: { skins: [skin] }` to replace one lattice boundary with a [bound mesh](SOFT_SKINS.md#collision-with-rigid-bodies). The default remains particle-only collision. To use the boundary alone, set `particleRadius: 0` when building the lattice. With a positive particle radius both collision geometries are active.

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
- `collisionGroups` and `solverGroups` override the corresponding particle masks. All nodes of a face must pass both group tests. A disabled or sensor collider on either side, or an excluding joint from a node to the target, suppresses the pair. The boundary ignores particles belonging to any lattice passed in this step. Soft-to-soft and self contacts still require particle colliders.
- New contact rows use the same evolving velocities as the elastic constraints, rigid contacts and joints. They wake the rigid participant before the usual wake propagation. Friction uses a Coulomb disk. Normal recovery follows the world's penetration slop, Baumgarte coefficient and restitution threshold. Surface rows use no persistent impulse cache, dominance overrides, compliant contact, alternative friction laws or rolling resistance.
- With surface contact enabled, `report.surfaceContacts` includes each tested contact row, even those with zero impulse. `body` indexes the input array and `face` indexes the pre-tear surface or, on edge-only lattices, `body.edges`. The record includes the rigid body and collider handles, point on the lattice, normal toward the rigid shape, depth including both stand-offs, predicted time fraction, and impulse on the rigid body in N s. Multiply by the negative of each barycentric weight to get the corresponding reaction at that particle or pin. Divide by the step duration for mean force.
- These transient constraints do not create world colliders. Ordinary contact hooks, events, profiles and world queries retain their rigid and particle semantics. Use [deformable skins](SOFT_SKINS.md) for explicit surface queries. Pass the same step options again after restoring a scenario checkpoint.

### Swept motion and limits

The step builds a temporary tree of rigid swept bounds. It checks the independent velocity of each vertex after loads and target updates and the translation and rotation of the rigid shape. A pair initially inside the world's contact margin gets a row at fraction zero. For other pairs, conservative advancement searches for the first predicted crossing. Half-spaces test each vertex separately. Set `sweep: false` to check only the initial contact margin.

The solver limits closing speed to use the available clearance over the step. It does not split the step at impact. For example, a 1 kg ball with radius 0.25 m moving from 2 m above a fixed sheet at −120 m/s reaches contact at fraction 0.4375 of a 1/30 s step. Its predicted impulse is 67.5 N s, leaving it at height 0.25 m with speed −52.5 m/s along the upward normal. Contact at the start of the next step can stop or rebound the ball. Use smaller steps for accurate impact timing. A grazing pass, a collapsing facet, substantial rotation, or an abrupt change of velocity during constraint solving can still cause a missed contact. The search is bounded to 128 advances.

### Checking two-way transfer

At a contact with weights `wᵢ`, velocity is the weighted sum of vertex velocities. The lattice contributes `Σ wᵢ² / mᵢ` to inverse effective mass, counting a pin as zero. At the midpoint of a segment with two free 1 kg particles, this is 0.5/kg. A 1 kg ball approaching normally at 3 m/s and zero restitution transfers `3 / (1 + 0.5) = 2` N s. All three bodies then move together at 1 m/s. At the centroid of a triangle with three 1 kg particles, an approach speed of 4 m/s transfers 3 N s. In both cases the loss in kinetic energy is `½ μ v² (1 − e²)` for reduced mass `μ`, approach speed `v` and restitution `e`. Run `cd functions && bun test tests/soft-surface.test.ts` for these analytical comparisons at restitution 0, 0.5 and 1, plus offset, moving, rotating and cutting cases.

## Editing and fracture

Use zero-based particle and edge indices. `setSoftPinned` switches between free and position-controlled motion, and `setSoftTarget` moves a pin over the next step. `attachSoftParticle(body, index, rigidHandle)` joins a free particle to its current world point on a rigid body. The joint transmits both force and the resulting moment. Call `detachSoftParticle` before pinning. `removeSoftBody` removes all its particles and their colliders and joints.

- A positive `tearStrain` breaks a structural link when its extension divided by its current rest length exceeds the threshold. `tearForce` compares tensile impulse divided by step duration with a force in newtons. The step reports body indices in input order and the edge and cell indices removed in that body.
- Enable permanent deformation with both `plasticYield` (relative strain) and `plasticCreep` (per second). Each step relaxes excess extension or compression by a fraction `1 − exp(−plasticCreep * dt)`, capped by `plasticMax` times the original length. `resetSoftPlasticity` restores original lengths. Broken links stay broken.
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

Particle-only collision can miss small objects between samples. Optional surface contacts cover those gaps for rigid targets. Intersection-volume response and automatic untangling are unavailable. Second-neighbor chords approximate bending. This model has no dihedral, cluster or coupled finite-element solver. [Deformable skins](SOFT_SKINS.md) support rendering, rigid collision, explicit surface queries and transferring loads to the lattice. Inversion reporting does not guarantee recovery. Cuts delete elements without inserting intersection particles or remeshing. Each lattice uses one body slot per particle, keeps its particles awake and runs on the serial CPU path.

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
