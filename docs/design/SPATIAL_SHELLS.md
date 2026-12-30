# Finite-rotation director shells

Use `spatial-shell` for an isotropic or laminated shell that can rotate through large angles and deform in its own plane. Each four-node panel carries a rotating material frame at its corners. The membrane strain, curvature and transverse shear depend on the current geometry. Pressure follows the current normal and changes with the exposed area.

Use [distributed surface loads](SPATIAL_SURFACE_LOADS.md) for hydrostatic head, corner pressures, tractions and distributed couples on the midsurface or at a rotating material depth.

Use a [point-to-triangle tie](FACE_TIES.md) to attach a payload at a signed offset and transfer its moment through three moving corners.

Use [rotation-free triangles](TRIANGLE_SHELLS.md) for thin sheets meshed with triangles, including initially folded and laminated panels.

Use [fully parameterized ANCF shells](ANCF_SHELLS.md) for deformable thickness, three-dimensional ply stresses and consistent gradient inertia.

Run `bun run build` and `bun examples/spatial-shell.ts` to load a two-ply strip, solve for the deflection under 10 Pa and then remove the pressure. The loaded tip rises about 0.310 m. At equilibrium the pressure contributes approximately (−0.620, 0, 1.875) N. The negative X force develops as the panel bends.

Use [`sparse-spatial-shell`](SPARSE_SPATIAL.md) for larger meshes. It retains curved panels, laminates, pressure and damageable interfaces. Both solvers support [plastic bending and stretching](SHELL_PLASTICITY.md) in homogeneous panels and individual plies.

Use the optional [six-field Reissner formulation](REISSNER_SHELLS.md) for flat panels with independent material rotations, including end moments and drilling couples. The following equations describe the default director formulation.

## Construction and use

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSpatialShell,
  spatialShellResponse,
  stepSpatialShell,
} from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/spatial-shell.yaml', 'utf8'), 'yaml');
if (s.type !== 'spatial-shell') throw new Error('Expected spatial-shell');
const report = solveSpatialShell(s, { steps: 4 });
const root = spatialShellResponse(s).elements[0]!;
console.log(report.residual, root.moment, root.layers.at(-1)!.top.stress);
s.pressure.fill(0);
stepSpatialShell(s, 0.01, { steps: 20 });
console.log(s.time, s.displacement.slice(-3));
```

`createSpatialShell(options)` accepts the same options as a version 1 JSON or YAML `spatial-shell` scenario. See [the example layup](../../examples/spatial-shell.yaml). Use SI units and radians.

- List four corners per element in perimeter order. For a flat panel, the first edge defines material X. Crossing that edge with the direction to the fourth node defines positive Z. For a [curved panel](#curved-reference-panels) these axes vary over the surface. Supply either `young`, `poisson`, `thickness`, `density` or `layers` in bottom-to-top order. Each layer has the same orthotropic material fields and in-plane angle convention as the linear MITC4 shell.
- The [spatial beam](SPATIAL_BEAMS.md) and shell share the quaternion equilibrium and time integration code. Use three initial coordinates per node. Six `fixed` flags select global translations then spatial rotations. Rotational supports can be free, fixed or hinged about one world axis. The six `prescribed` values set restrained displacements and a rotation vector for fully restrained rotations.
- `load` contains world force and moment components per node. `localTorque` supplies an additional moment that rotates with the node. Optional `gravity` contributes lumped weight at construction. Each element's optional `pressure` initializes the corresponding entry in the mutable `s.pressure` array.
- `s.rest` and `s.displacement` hold XYZ triples. The `s.rotation` quaternions have the scalar component first and act on reference directors. `spatialShellRotation(s, i)` gives the principal rotation vector of node `i`. The velocity, reaction, load and mass arrays have six components per node.
- The solver ramps prescribed targets across all equal increments. Statics also ramps forces, torques and pressures from their last accepted values. Dynamics holds the requested loads constant over equal backward Euler substeps. The Newton controls, stopping criterion and reaction convention match the spatial beam. After a failed solve the accepted load history, motion, time and reactions remain unchanged. Inputs can be edited for a retry.

## Curved reference panels

A noncoplanar element represents the bilinear surface through its four initial nodes. Supply the perimeter order so its projection onto the central tangent plane is convex. The cross product of the two natural tangents defines the positive normal at each station. Local X is the projection of the first edge onto the tangent plane there. Local Y completes the right-handed frame. A ply angle is relative to this local X.

The default reference director is the normal at each corner. To give a smooth shell a shared initial normal across neighboring elements, supply `directors` on each element. List four nonzero global XYZ vectors in corner order, with positive projection on the local normals. The loader normalizes these directions. Provide the same direction for a shared corner when continuity is intended. Different directions across a fold remain possible. Runtime quaternions rotate these initial frames, so the identity describes the stress-free configuration even with nonuniform reference normals.

For example, a cylindrical strip with centerline `(sin θ, 0, cos θ − 1)` has radial director `(sin θ, 0, cos θ)`. Put a node at each edge of the strip at every sampled angle. A sector's four nodes are coplanar. Specify radial directors to retain its initial change of normal instead of giving each sector a constant director. The midsurface remains a chord approximation between sections.

Run `bun examples/curved-shell.ts` after building for a [warped panel under pressure](../../examples/curved-shell.yaml). Its four corners interpolate the saddle `z = 0.25 x y` on [−1, 1]². This example spells out the four corner directors to show the format. Omitting them gives the same result for this surface. The unloaded internal force vanishes. At 0.1 Pa the positive-X, positive-Y corner rises 0.038534 m. Removing the pressure and taking ten 1 ms steps gives a rise of 0.038481 m. Use a finer mesh for quantitative analysis.

## Delamination

Use the optional [cohesive interfaces](COHESIVE_SHELLS.md) to transfer loads between independently meshed stacks. The four quadrature points on each paired face carry irreversible damage. They can lose tensile and shear strength and still resist compression. Layers within one element remain perfectly bonded.

Use [rigid sphere contact](SHELL_SPHERES.md) for indenters and coupled World bodies, with closest-point sweeps over each entire panel.

Add [two-sided shell contact](SHELL_CONTACT.md) for interactions between nonincident panels. This option handles recontact on either face after complete delamination and optional [friction and damping](SHELL_FRICTION.md). For dry friction at individually released stations use [interface sliding](SHELL_SLIDING.md).

## Reading results

`spatialShellResponse(s, displacement, rotation, r, t)` defaults to the current state and panel centers. Natural coordinates `r, t` range from −1 to 1. Meshes with plastic plies support the center and the four Gauss stations. The call evaluates global stored energy, kinetic energy, cumulative plastic, cohesive and sliding dissipation, internal actions and the algorithmic tangent at the supplied configuration. Kinetic energy uses the model's current velocities. Each entry of `elements` reports the following material-axis quantities at the requested point.

| Field | Components and units |
| --- | --- |
| `strain` | Midsurface Green strain XX, YY, engineering XY |
| `curvature` | Change in the first thickness derivative of strain, in 1/m |
| `transverseStrain` | Tied XZ and YZ engineering shears |
| `membrane`, `moment`, `shear` | Force in N/m, bending moment in N m/m and transverse force in N/m |
| `layers` | Top and bottom ply strains and material stresses in Pa, including effective transverse shear |

These stresses are work-conjugate to the material strain measure. The default section law is linear elastic. A [plastic section](SHELL_PLASTICITY.md) adds depth-resolved strains, stresses, hardening energy and dissipation. `spatialShellPressure(s)` returns the equivalent nodal forces for the requested pressure in the current pose. The returned `internal` and `tangent` include any cohesive interfaces and exclude external loads. The equilibrium solver includes pressure and its derivative.

## Formulation

For a flat panel with normal directors, let X and Y be orthonormal axes of the reference midsurface. In a panel, interpolate the current nodal positions to obtain x and interpolate the rotated unit normals to obtain the director d. The interpolated director is bilinear and is left unnormalized. Use subscripts X and Y for reference derivatives. The shell retains terms through first order in the thickness coordinate z of the Green strain of `x + z d`.

```text
εXX = (x_X · x_X − 1) / 2          κXX = x_X · d_X
εYY = (x_Y · x_Y − 1) / 2          κYY = x_Y · d_Y
γXY = x_X · x_Y                    κXY = x_X · d_Y + x_Y · d_X
ε(z) = ε + z κ
```

MITC4 samples the covariant transverse shear `x_r · d` at the midpoints of the two edges parallel to r, and `x_t · d` at the other two edge midpoints. Each pair is interpolated across the opposing coordinate and transformed into material components. A weak drilling penalty uses the skew part of the deformation resolved in the interpolated in-plane nodal directors. It vanishes under superposed rigid motion.

Two-by-two Gauss integration evaluates membrane, coupling, bending, shear and drilling energy. The laminate A, B, D and corrected transverse shear matrices are integrated through the actual ply stack. The tangent combines the material term with stress times the analytical strain Hessians. Spatial director derivatives use `δd = δθ × d`. The physical moment derivative includes the rotation-chart correction used by the spatial beam. At rest the flat panel tangent with normal directors reduces to the full linear MITC4 stiffness, including unsymmetric laminates.

Pressure contributes `p (x_X × x_Y)` per unit reference area. The solver differentiates the current area vector with respect to the nodal positions. It evaluates pressure work along each trial using Simpson integration, which is exact for the quadratic area vector along a straight positional increment.

### Initial metric and director corrections

At a curved station let A and B be the orthonormal reference tangent vectors and N their normal. The X and Y derivatives below are along A and B. The bilinear initial director D can be oblique to the local tangent plane and can have length below one between corners. The initial and current thickness lines are `X₀ + z D` and `x + z d`. Subtract the initial metric, director derivatives, tied shear and drilling terms before evaluating the constitutive law. In particular, a nonzero initial curvature produces no bending stress.

Let E be the midsurface Green strain tensor in the A, B, N frame. Use indices i, j in {X, Y}. Tᵢ denotes A or B. First compute the in-plane components. Tie the two covariant shear changes at edge midpoints and interpolate them as for a flat panel. Call their tangent components Gᵢ. Convert to physical engineering shear and correct the first thickness derivative for the changing basis.

```text
2 Eᵢⱼ = xᵢ · xⱼ − Tᵢ · Tⱼ
Gᵢ = tied change in xᵢ · d relative to Tᵢ · D
2 EᵢN = (Gᵢ − 2 EᵢX (D · A) − 2 EᵢY (D · B)) / (D · N)
Kᵢⱼ = (xᵢ · dⱼ + xⱼ · dᵢ − Tᵢ · Dⱼ − Tⱼ · Dᵢ) / 2
       − (E Tᵢ) · Dⱼ − (E Tⱼ) · Dᵢ
```

Here xᵢ, dᵢ and Dᵢ denote derivatives. The reported curvature contains KXX, KYY and twice KXY. For a unit-radius cylinder expanded radially by λ, the local circumferential stretch at depth z is `(λ + z) / (1 + z)` at the center of a sector. The curvature change there is `λ (1 − λ)`. Keeping only the director difference would miss the initial-radius term. The linear combinations above also act on the strain gradients and Hessians.

Mass, pressure and elastic energy use the local bilinear surface Jacobian. The section law still integrates through nominal thickness per unit midsurface area. It omits higher-order changes in the volume measure through the thickness. A cohesive law instead uses the Jacobian of the actual shared offset face.

## Analytical checks

Run `cd functions && bun test tests/spatial-shell.test.ts` after building. The tests include a skew layered panel, finite differences of all 24 physical actions, rigid transformation of a strained shell, ply stress jumps, pressure equilibrium and rollback.

For a 1 m long, 0.2 m wide, 0.1 m thick strip with E = 60,000 Pa and Poisson ratio zero, the axial and flexural rigidities are 1200 N and 1 N m². A uniform axial stretch λ under total force F satisfies `600 λ (λ² − 1) = F`. A single panel with density 1 kg/m³ and fixed root has 0.01 kg lumped at the moving end. The transient test adds `0.01 (v_next − v_previous) / h` to the elastic force at every backward Euler step.

Under an end couple, a circular polygon with n panels has panel length h = 1/n in the reference configuration and equal end rotation increments φ. The tied shear vanishes and the discrete curvature is `λ q` with `q = 2 sin(φ/2) / h`. Differentiating the membrane and bending energies gives `λ² = 1 − 2 q² / 1200` at zero applied axial force and `M = λ² sin(φ) / h` in the units of this strip. The tests check both equations independently of another engine.

## Project Chrono 10.0.0 comparison

These measurements used an isolated PyChrono installation. PhysJS and the tests do not load Chrono. Use the strip above with a single panel across the width and 2, 4, 8 or 16 along the span. Center it at Y = 0, root at X = 0, free end at X = 1. With identity initial rotations, fix both root nodes and split each tip force or torque equally across the two tip nodes.

Use `ChSystemSMC` with one thread, zero gravity, `ChSolverSparseQR` and a mesh with automatic gravity disabled. Create `ChNodeFEAxyzrot` nodes and `ChElementShellReissner4` elements in counterclockwise perimeter order starting at the lower-X, lower-Y corner. Add one 0.1 m layer at zero angle using `ChMaterialShellReissnerIsothropic(1, 60000, 0, 5/6, 0.1)`. In the static cases use `ChStaticNonLinearAnalysis` with a 150-iteration limit and 1e−10 residual tolerance. Use four load increments in PhysJS. Apply forces in global coordinates and torques in node coordinates.

The table gives the Euclidean tip displacement difference on the positive-Y edge. Each column represents a separate loading case.

| Panels | 12 N along X | 1 N m about local Y | 1 N along Z | 2 N along Z |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 0.146 mm | 27.830 mm | 5.162 mm | 21.244 mm |
| 4 | 0.146 mm | 7.374 mm | 1.642 mm | 6.334 mm |
| 8 | 0.146 mm | 2.729 mm | 0.620 mm | 2.259 mm |
| 16 | 0.146 mm | 1.602 mm | 0.363 mm | 1.245 mm |

At 16 panels the 1 N transverse force gave tip Z = 0.303289454 m in Chrono and 0.303414905 m in PhysJS. The end couple gave Y rotation 0.999999999 rad and 1.002332188 rad respectively. The difference under axial tension remains across mesh refinements. Chrono's extension was 0.010000000 m and the Green strain equilibrium above gives 0.009853873 m.

For transient measurements start from rest with 1 or 4 panels, apply a constant force immediately, and run ten 1 ms steps. Use `ChTimestepperEulerImplicit` with 60 iterations, absolute tolerance 1e−12 and relative tolerance 1e−10. The following displacements are in the force direction at 10 ms.

| Panels | Load | Chrono, m | PhysJS, m |
| ---: | --- | ---: | ---: |
| 1 | 12 N along X | 0.015568764 | 0.015163634 |
| 4 | 12 N along X | 0.013631895 | 0.013240895 |
| 1 | 1 N along Z | 0.005065596 | 0.005453903 |
| 4 | 1 N along Z | 0.016261703 | 0.016421102 |

### Curved reference comparisons

Run `cd functions && bun test tests/curved-shell.test.ts`. The following independent PyChrono 10.0.0 runs used the same Reissner4 solver settings as the flat strip. Both solvers started with zero displacement under zero load. Values in the tables are Euclidean tip displacement differences in millimetres unless a column states otherwise.

For the cylindrical strip, use the original width, thickness and material. Sample θ from 0 to 1 rad in equal increments at `(sin θ, ±0.1, cos θ − 1)` metres. In Chrono initialize each node by a Y rotation θ. In PhysJS give every corresponding corner the radial reference director. Clamp θ = 0. Load the two nodes at θ = 1 equally with either a total local Y moment of 0.3 N m or a total world Z force of 0.3 N. Use four PhysJS increments. Compare the positive-Y tip.

| Sectors | Moment case, mm | Force case, mm | Additional Y rotation under moment, Chrono (rad) | PhysJS (rad) |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 14.912 | 4.069 | 0.296885 | 0.327972 |
| 4 | 3.491 | 1.142 | 0.299219 | 0.306521 |
| 8 | 0.865 | 0.397 | 0.299805 | 0.301654 |
| 16 | 0.258 | 0.220 | 0.299951 | 0.300464 |

For the saddle, mesh `z = 0.25 x y` on [−1, 1]² in metres. Clamp the entire x = −1 edge. Distribute 0.1 N in +Z along x = 1, with half weights at its ends. Use E = 60,000 Pa, Poisson ratio 0.2, thickness 0.1 m and density 1 kg/m³. Order each panel from the minimum-X, minimum-Y corner, then move along +X and +Y. The reference normal is proportional to `(−0.25 y, −0.25 x, 1)`. In Chrono use the shortest rotation from +Z to that direction at each node. In PhysJS the local bilinear normals reproduce these directions automatically. Use two PhysJS increments. Compare the x = y = 1 corner.

| Panels | Chrono Z displacement (m) | PhysJS Z displacement (m) | Translation difference (mm) |
| ---: | ---: | ---: | ---: |
| 1 × 1 | 0.00584243 | 0.01928398 | 14.390 |
| 2 × 2 | 0.01940827 | 0.02342249 | 4.244 |
| 4 × 4 | 0.02429495 | 0.02463864 | 0.366 |
| 8 × 8 | 0.02490908 | 0.02496281 | 0.058 |

These are comparisons of two discretizations. The coarse-mesh saddle deflections differ substantially. The reported errors shrink over these refinements. They do not bound errors on other meshes or with different material, thickness or loading.

## Scope

This formulation uses bilinear quadrilaterals and small material strains. It cannot represent exact circular geometry on a single element. Use thickness small compared with the local curvature radius. At corners, the center and integration or query stations, the initial volume Jacobian must remain positive through the thickness. These checks sample the surface and cannot guarantee global injectivity. Refine until local shape changes and relative director rotations are modest. A collapsed or reversed corner or excessive drilling rotation raises a deformation error. The geometric check alone does not detect global self-intersection. Optional self-contact samples pairs of thickened panels and can miss intersections between stations. Thickness stretch and remeshing are outside this model.

The dynamics use diagonal masses from the section mass per area and isotropic rotary inertia from its second mass moment. The approximation omits translation–rotation coupling from an off-center density distribution, anisotropic gyroscopic effects and consistent mass. Gravity acts at the midsurface. Damping is mass proportional. The dense solver supports 4 to 256 nodes. Both solvers support [adaptive dynamics](ADAPTIVE_SPATIAL.md) and prescribed increments. Arc-length continuation is unavailable.
