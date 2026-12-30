# Rotation-free triangular shells

Use `triangle-shell` or `sparse-triangle-shell` for a thin, possibly creased sheet meshed with consistently oriented triangles. Each vertex carries its three Cartesian translations. Two faces meeting at an edge exchange bending moments through forces at their vertices. The mesh can start curved or folded without developing stress. See [director shells](SPATIAL_SHELLS.md) for independent rotations, transverse shear, plasticity and delamination.

Run `bun run build` and `bun examples/triangle-shell.ts` for a one metre cantilever with a clamped end panel. Two 0.01 N forces raise the final corner by 0.069555 m. Removing both forces and integrating for 0.05 s gives a height of 0.069419 m.

## Model a fold

This example fixes one face and moves the free vertex of its neighbour. The support motion preserves both face metrics, isolating the bending response.

```ts
import {
  createSparseTriangleShell,
  solveSparseTriangleShell,
  sparseTriangleShellResponse,
} from '@danielsimonjr/physjs';

const fixed = [true, true, true];
const sheet = { young: 2.1e6, poisson: 0.26, thickness: 0.012, density: 1200 };
const shell = createSparseTriangleShell({
  nodes: [
    { position: [0, 0, 0], fixed },
    { position: [0.8, 0, 0], fixed },
    { position: [0.17, 0.43, 0], fixed },
    { position: [0.22, -0.29, 0], fixed },
  ],
  elements: [
    { nodes: [0, 1, 2], ...sheet },
    { nodes: [1, 0, 3], ...sheet },
  ],
});
const angle = 1.2;
shell.prescribed.set([0, 0.29 * (1 - Math.cos(angle)), 0.29 * Math.sin(angle)], 9);
solveSparseTriangleShell(shell);
const result = sparseTriangleShellResponse(shell);
console.log(result.elements[0]!.curvature, result.elastic, shell.reaction.slice(9));
```

The shared edge is 0.8 m long. Let its length be `L`, the two reference heights `a` and `b`, and the change in angle `θ`. With isotropic flexural rigidity `D = E t³ / (12 (1 − ν²))`, both faces have curvature magnitude `2 θ / (a + b)`. The integrated bending moment is `2 D L θ / (a + b)` and the energy is half this moment times `θ`. For the data above the yy curvature is −3.333333 per metre. The test also checks the reaction direction as the angle passes through the atan2 branch cut from a folded reference.

## Geometry, material and loads

- Supply ordered `nodes` and `elements` in SI units. A face lists three indices counterclockwise as viewed from the positive layer side. The first edge defines local X. The third corner lies on the positive Y side. Adjacent faces must traverse their common edge in opposite directions.
- Construction finds the opposite vertices by shared index pairs. It rejects repeated faces, edges with three or more faces, incompatible winding and degenerate triangles. In the resulting `elements`, the first three `nodes` are the face vertices. Remaining indices are unique opposite vertices, up to three. Entry `neighbours[i]` is the adjacent face opposite corner `i`, or −1 for a free edge. Coincident vertices with different indices are unconnected.
- A face uses `young`, `poisson`, `thickness` and `density` or a `layers` array ordered from negative to positive Z. Each ply specifies `young1`, `young2`, `poisson12`, `shear12`, `thickness`, `density` and optional fibre `angle` in radians from X toward Y. Specify the fibre direction in **each face's own axes**. Use `bottom` for the signed Z coordinate of the first ply's bottom surface relative to the mesh. The default is minus half the total thickness.
- A node accepts `fixed` flags, target displacements `prescribed` on fixed axes, additional point `mass` and a three-component `load` in N. Use a boundary slope or fix a strip of faces to restrain the tangent plane at an end. Fixing only the edge vertices permits rotation about it. An isolated face with free slopes supports membrane force only.
- Face `pressure` is a dead traction along the reference normal in Pa. The assembled `load` includes these contributions and any `gravity` at construction. Editing that buffer subsequently changes the dead load. Loads and reactions use world coordinates with consecutive XYZ entries per vertex.
- The default `massModel: 'lumped'` allocates one third of the face mass to each of the three primary vertices. `'consistent'` uses the linear triangle mass with diagonal and off-diagonal entries of 1/6 and 1/12 of the face mass per coordinate. Both integrate areal density and omit rotary inertia, including on offset sections. Optional `damping` specifies mass-proportional damping in inverse seconds.

## Pressure, line traction and clamped edges

Run `bun examples/triangle-pressure.ts` after building the package. The example clamps one edge of a four-panel cantilever and applies 1 Pa to each deformed face. The pressure raises the last corner by 0.408567 m and the clamp supplies a moment of −0.112657 N·m. Rotating the clamp by 0.1 rad and adding a varying edge traction raises that corner to 0.535928 m. The example then removes the loads during an implicit transient. These values describe this coarse mesh.

```ts
import { createSparseTriangleShell, solveSparseTriangleShell, sparseTriangleShellLoadResponse,
  sparseTriangleShellResponse } from '@danielsimonjr/physjs';

const model = createSparseTriangleShell({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [0.8, 0, 0], fixed: [true, true, true] },
    { position: [0.17, 0.43, 0] },
  ],
  elements: [{
    nodes: [0, 1, 2], young: 2.1e6, poisson: 0.26,
    thickness: 0.012, density: 1200, followerPressure: 1,
  }],
  slopes: [{ nodes: [0, 1], angle: 0.1 }],
  edgeLoads: [{
    nodes: [1, 2], frame: 'edge', length: 'current',
    traction: [0, 0, 0.03], endTraction: [0, 0, 0.06],
  }],
});
solveSparseTriangleShell(model, { steps: 4 });
const loads = sparseTriangleShellLoadResponse(model);
const result = sparseTriangleShellResponse(model);
console.log(loads.force, result.slopeReactions);
```

### Follower and line loads

- A face's `followerPressure` in Pa acts along the **current** positive normal. With the default `pressureArea: 'current'`, each corner receives `p ((x₁ − x₀) × (x₂ − x₀)) / 6`. Choose `'reference'` for the original face area times the current unit normal. This matches the area convention of Chrono 10's BST loader.
- Each `edgeLoads` entry targets an ordered pair of boundary vertices. Supply `traction` in N/m and optionally `endTraction`. For a linear variation from a to b over length L, the nodal forces are `L (2a + b) / 6` and `L (a + 2b) / 6`. This integrates the resultant and its first moment. The optional multiplier `scale` defaults to one.
- The default frame and length are `'world'` and `'reference'`. Set `length: 'current'` to integrate over the deformed edge. With `frame: 'edge'` the traction components follow the current directed unit tangent t, the in-plane direction n × t and the current unit face normal n. Reversing the order of the two nodes reverses the first two axes. Both pressure types and multiple edge tractions can be superposed.
- Change `model.followerPressure` in face order and `model.edgeScale` in edge-load order. `triangleShellLoadResponse(model, u)` and `sparseTriangleShellLoadResponse(model, u)` return these **additional** forces and their analytic position derivative at displacement u, or the current displacement when u is omitted. Add `force` to `model.load` for the full applied force. The Newton tangent is the resisting-force tangent **minus** the load derivative. With active follower loads the tangent can be nonsymmetric, so modal analysis is disabled.
- Static solves ramp load targets from accepted values over `steps`. Dynamic solves apply the requested loads throughout the interval. Both ramp prescribed slope angles and fixed translations. Adaptive solves use the same linear slope path at every stage. On failure, the previous accepted targets and state remain available for retry. Both scenario formats accept these options.
- For variational shells the line search can accept an update based on the change in internal and inertial energy less the applied work. It integrates follower work along the individual trial segment by Simpson's rule. This is exact for current-area pressure, since the oriented area vector is quadratic on that path. For normalized normals and moving edge frames it is a quadrature approximation used only in the line search. The solver still requires convergence of the force residual. A general open pressure patch has no path-independent pressure energy.

### Clamped or driven tangent planes

A `slopes` entry fixes the boundary tangent plane to its initial orientation, optionally rotated through `angle` radians about the given directed edge by the right-hand rule. Both endpoints must be stationary in all three axes. The edge must have exactly one adjacent face. Each edge allows one slope. Set `model.slopeAngle` in input order to drive it. The element uses a reflected neighbour across the target plane. This imposes the boundary tangent without forcing the neighbouring face to remain flat or fixing a second strip of vertices.

If the face rotates by θ and the prescribed angle is α, reflection gives a fold of `2 (θ − α)` across equal heights. Use the principal angular mismatch, with the sign set by the edge order. Reactions at the endpoints follow the **current** perpendicular projection of the opposite vertex. The solver differentiates both this projection and the angle. The shell response exposes `slopeRotations` (the first face's measured rotation) and `slopeReactions` (the energy derivative with respect to α, in N·m). In a global torque balance, include the latter along the directed support axis as well as the moments of the nodal reactions.

This boundary model requires `formulation: 'variational'`. It assumes a straight, stationary support edge. The slope represents the boundary tangent between a face and its reflection. The constant slope of the adjacent flat triangle generally differs from that target. As with interior folds, avoid the angular discontinuity at a mismatch of ±π.

## Solvers and measurements

| Task | Dense | Sparse |
| --- | --- | --- |
| Construct | `createTriangleShell` | `createSparseTriangleShell` |
| Evaluate at current or supplied displacement | `triangleShellResponse` | `sparseTriangleShellResponse` |
| Static equilibrium | `solveTriangleShell` | `solveSparseTriangleShell` |
| Implicit Euler | `stepTriangleShell` | `stepSparseTriangleShell` |
| Undamped modes | `triangleShellModes` | `sparseTriangleShellModes` |

Pass a model and optional Newton options for statics. The `steps` option ramps total loads from the previous accepted load and fixed displacements from the current state. For dynamics, pass a duration in seconds before the options. Fixed-step dynamics apply the target load throughout the interval. Both paths commit displacement, velocity and reactions only after the last increment succeeds. The sparse solver assembles and factors the reduced Newton system with sparse LU. Dense models accept at most 512 vertices.

Use `stepAdaptive(shell, duration, options)` for step doubling with SDIRK2 or backward Euler. Use `serializeContinuum` and `loadContinuum` with `'json'` or `'yaml'` and a version 1 descriptor such as `{ version: 1, type: 'sparse-triangle-shell', options: { nodes, elements } }`. These describe the initial model. Keep the assembled model alive to continue from its current solution.

Responses expose `internal` resisting forces, their `tangent` with respect to displacement and the integrated `elastic` energy. Per face they report the current world `normal`, three signed edge `angles` (zero on a boundary), Green `strain`, `curvature`, `membrane` (N/m), `moment` (N) and `layers` with material strain and stress on both ply faces. Component order is xx, yy, xy with engineering shear and twist. The laminate terms integrate the transformed plane-stress stiffness times 1, z and z² exactly through each ply. Non-centred and unsymmetric sections couple stretching and bending. The layer strain at z is the in-plane strain plus z times curvature.

## Fold conventions

The default `formulation: 'variational'` differentiates the current geometry and the integrated section energy. Let x and y denote the two deformed surface tangents per unit reference length. The constant membrane strains are `[(x·x − 1)/2, (y·y − 1)/2, x·y]`. For an oriented edge with unit tangent t, current face normal m and adjacent normal n, the signed fold angle is `atan2((m × t)·n, m·n)`.

For each interior edge let `a` be the reference height on this face, `b` the neighbour's and `(gx, gy)` the local gradient of the shape function opposite that edge. Its curvature contribution is

```text
2 a² Δφ / (a + b) × [−gx², −gy², −2 gx gy].
```

Here Δφ is the principal change from the initial angle. This convention puts a positive-z layer into compression on the inside of a positive cylindrical fold. The contribution transforms as a symmetric tensor under rotation of the reference axes. Virtual work uses the true angle derivative, including the current heights and edge projections on both sides. Differentiating it yields the geometric contribution to the symmetric tangent. The force field preserves total force and torque. Undamped modal analysis uses this symmetric formulation about a stable equilibrium.

The opt-in `formulation: 'chrono-10'` reproduces Project Chrono 10.0.0's [ChElementShellBST](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementShellBST.cpp) convention. It takes the raw difference of signed angles and uses `[gx², gy², −2 gx gy]`. In the bending virtual work it fixes the two edge projections at their reference values and uses this face's reference height on both sides, retaining the current normals. PhysJS analytically differentiates this force, including the exact angle derivative in the material part. The resulting tangent can be nonsymmetric. The reported section energy is diagnostic, the force may exert a net moment and modal analysis is disabled.

Avoid collapsed triangles, rotations that cross the selected fold discontinuity and thicknesses or strains outside thin elastic shell theory. The variational discontinuity occurs at a change of ±π. The Chrono convention has it at an absolute fold of ±π. Neither model tracks turn count. There is no self-contact, topological tearing, transverse shear or independent drilling rotation in this element.

## Verification

The analytical cylinder control wraps a 1 m by 0.23 m strip onto a polygon of radius R, preserving every edge length. For n panels of length `l = 1/n` and fold `θ = 2 asin(l / (2 R))`, each interior panel boundary carries a curvature of magnitude `θ/l`. The two unpaired end half-panels have no exterior neighbour. The discrete energy equals `D × 0.23 × (n − 1) × θ² / (2 l)` within 3e−16 J in the tested meshes. Comparing to a smooth cylinder on that same active span isolates the curvature error. The missing boundary contribution gives a separate first-order error if the full strip length is used.

| R (m) | 2 panels | 4 panels | 8 panels | 16 panels | 32 panels |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.42 | 14.73% | 3.10% | 0.747% | 0.185% | 0.0462% |
| 0.85 | 3.02% | 0.729% | 0.181% | 0.0451% | 0.0113% |

For a single free z coordinate on the lower vertex of the fold above, changing its height by z at fixed horizontal position also stretches the membrane. The load required is `L E t (z/b)³ / (4 (1 − ν²)) + 2 L D atan(z/b) b / ((a + b) (b² + z²))`. Tests check a reversal from 20 mm to −12 mm and back to zero, the small-amplitude frequency with both mass matrices, the implicit and adaptive motion and failure rollback.

## Project Chrono 10.0.0 comparison

An external C++ client used `ChElementShellBST`, `ChNodeFEAxyz` and the isotropic and orthotropic `ChMaterialShellKirchhoff` elastic laws. Each native element was given its three corners followed by the opposite vertices of its neighbours or null on free edges. PhysJS reconstructed those neighbours from the corner indices. Both used lumped mass.

The client measured a four-face patch (flat, folded and rigidly inclined from its folded shape) and two eight-face strips (straight and bowed). It ran three materials on each shape. The isotropic sheet used the properties in the example above. The other two sections shared these plies in bottom-to-top order, starting at z = −9 mm and −4 mm respectively.

| t (mm) | E1 (MPa) | E2 (MPa) | ν12 | G12 (MPa) | Angle (rad) | Density (kg/m³) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6 | 4.6 | 1.4 | 0.21 | 0.85 | −0.41 | 1450 |
| 12 | 2.5 | 1.8 | 0.27 | 0.98 | 0.83 | 950 |

The six configurations were rest, rigid motion, affine deformation, nonuniform loading, rigid motion of the loaded state and combined bend and twist. The 684 vertex rows include the undeformed position, displacement, resisting force (opposite to Chrono's `ComputeInternalForces`), stiffness action and mass action. For the last two quantities the direction was `d[i] = cos(0.193 (i + 1))` for zero-based global coordinate i. The 504 face rows include the three vertex indices, strains, curvatures, membrane and moment resultants and angles.

For the 1,152 motion rows the two 1 m × 0.23 m strips had five rows of vertex pairs at x = 0.25 i m, z = 0 or 0.018 i² m. Fix the first two rows and disable gravity. At the tip apply (0.5, −0.3, 3) and (0.5, −0.3, 4) N for steps 1–9, remove them for 10–14, reverse for 15–23 and remove for 24–32. Use implicit Euler with a 5 ms step and sparse LU. Chrono allowed 45 iterations with relative and absolute tolerances of 1e−10 and 1e−11. The last corner of the bowed, offset laminate moved 23.35385 mm along Z at step 32.

The committed `chrono-bst-*.csv` fixtures contain the folded patch with the centred laminate and the bowed strip with the offset laminate. Run `cd functions` and `bun test tests/triangle-shell.test.ts tests/triangle-shell-chrono.test.ts` for the analytical checks and the dense and sparse replay of the measured subset.

Peak absolute component differences from the external runs were as follows. The two conventions use different definitions of curvature and bending work. The comparison measures the effect on this set of geometries and loads.

| Quantity | `chrono-10` | `variational` |
| --- | ---: | ---: |
| Green strain | 7.86e−16 | 7.86e−16 |
| Curvature (1/m) | 3.06e−15 | 2.797 |
| Membrane resultant (N/m) | 3.78e−11 | 615.93 |
| Moment resultant (N) | 1.57e−13 | 6.226 |
| Nodal resistance (N) | 1.03e−11 | 78.972 |
| Mass action (kg) | 1.34e−15 | 1.34e−15 |
| Stiffness action against centred native difference (N/m) | 7.06e−6 | 3431.43 |
| Displacement (m) | 7.11e−12 | 0.002159 |
| Velocity (m/s) | 9.93e−11 | 0.04196 |

The native `ComputeKRMmatricesGlobal` uses a one-sided step of 1e−10 m. Its stiffness action differed by up to 0.06917 N/m from the analytical `chrono-10` tangent. Independently centring the native force difference at ±1e−6 m reduced that discrepancy to 7.06e−6 N/m on actions as large as 92,343 N/m. Both analytical tangents agreed with a centred derivative of their own resisting forces within 6.77e−6 N/m.

The peak total internal moment component about the origin was 3.987 N·m in the external client and in `chrono-10`, versus 5.69e−13 N·m in the default formulation. Along the same test direction, internal work per unit displacement differed from the centred derivative of the section energy by up to 5.408 N and 4.84e−7 N respectively. These checks motivate the variational default when conservation matters.

## Native pressure and boundary controls

A second external client used the same five shapes and six poses. The 684 force rows used `ChLoaderPressure` with −50 Pa, which loads the positive normal under Chrono's sign convention. One case used that native reference-area pressure directly. A second multiplied it by the ratio of current to reference area at each evaluation to check the PhysJS current-area option. A third used `ChLoaderForceOnSurface` at two Gauss points along an exterior edge for a linearly varying traction, from (5, −6, 15) to (−2, 10, 25) N/m. The maximum absolute force component difference was 1.78e−15 N. A centred directional difference of these loads at ±1e−6 m agreed with the analytic derivative within 1.54e−9 N/m.

### Loads near fixed vertices

The default `loadAssembly: 'consistent'` applies each corner's force to its own vertex, including the force contributing to a support reaction. In Chrono 10, [ChLoad::LoadIntLoadResidual_F](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/physics/ChLoad.cpp) advances its local force index only when a vertex is active. The BST stencil lists the three corners followed by opposite vertices across shared edges. At a restrained boundary, an opposite vertex can therefore receive a corner load. This occurs after the loader calculates its original three force blocks.

Use `loadAssembly: 'chrono-10'` only to reproduce that indexing. It requires whole-node restraints and applies to the additional pressure and edge loads. It assigns successive force blocks to successive free vertices in the complete stencil. Fixed-node entries are omitted, so support reactions under those distributed loads can be incomplete. For native replay also set `formulation: 'chrono-10'`, `pressureArea: 'reference'` on each loaded face and use lumped mass. The three choices are independent.

A transient control applied 65 Pa to the strips described above, loaded the free end edge alone, then tested the two loads together in a separate run. Each run used 24 steps at 5 ms with the isotropic sheet or the offset laminate. Steps 1–7 applied the loads, 8–10 released them, 11–17 reversed them and 18–24 released them again. From the 1,728 measured vertex rows, the free-node forces implied by native resistance and backward-differenced velocity agreed with active-only indexing within 1.95e−9 N. Direct corner indexing differed by up to 0.622917 N, exactly one third of the pressure force on a flat triangle of area 0.02875 m² at 65 Pa.

| PhysJS choices compared with the native trajectories | Peak displacement difference (m) | Peak velocity difference (m/s) |
| --- | ---: | ---: |
| All three Chrono choices | 1.60e−12 | 3.61e−11 |
| Direct corner assembly with native area and resistance | 0.002822 | 0.05381 |
| Direct corner assembly with current area and native resistance | 0.002821 | 0.05380 |
| All PhysJS defaults | 0.002821 | 0.05380 |

The middle rows omit the edge-only case, whose two free endpoints receive the same forces in both assemblies. The largest differences here come from the load indexing near the clamp.

### Reflected slope and analytical checks

For 18 independent controls the external client used two native triangles, each 0.43 m high, sharing a 0.8 m edge. Rotate the first face by θ and the second by 2α − θ to enforce reflection about the prescribed tangent at α. The single supported PhysJS face matched the upper vertex's resistance within 1.30e−12 N and the support moment within 4.45e−16 N·m. Curvature and moment magnitudes also agreed after accounting for the sign convention. This measures symmetric bending at constant height. It does not assume a native BST slope constraint.

The projected height also supplies a one-coordinate analytical check. Call the height h and let the opposite node move vertically by z with fixed in-plane position. The rotation is `θ = atan(z/h)`, the resisting torque is `2 D L (θ − α) / h`, and its vertical force contribution is that torque times `h / (h² + z²)`. Add the membrane force `L E t (z/h)³ / (4 (1 − ν²))`. Current-area pressure contributes `p L h / 6` vertically to the free vertex even as the face tilts. Tests check this equilibrium, reverse the directed support axis, differentiate every reaction, verify a pressure-volume gradient on a closed tetrahedron and check the adaptive response to a ramped support rotation.

Run `bun test tests/triangle-boundary.test.ts tests/triangle-load-chrono.test.ts` from `functions` to replay the analytical checks and the `chrono-surface-*.csv` subset. The fixtures contain the folded force patch, the combined loading of the bowed offset laminate, and all 18 reflected slope states.
