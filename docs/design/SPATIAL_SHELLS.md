# Finite-rotation director shells

Use `spatial-shell` for an isotropic or laminated plate that can rotate through large angles and deform in its own plane. Each four-node panel carries a rotating material frame at its corners. The membrane strain, curvature and transverse shear depend on the current geometry. Pressure follows the current normal and changes with the exposed area.

Run `bun run build` and `bun examples/spatial-shell.ts` to load a two-ply strip, solve for the deflection under 10 Pa and then remove the pressure. The loaded tip rises about 0.310 m. At equilibrium the pressure contributes approximately (−0.620, 0, 1.875) N. The negative X force develops as the panel bends.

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

- List four coplanar corners per element in perimeter order. The first edge defines material X. Crossing that edge with the direction to the fourth node defines positive Z. Supply either `young`, `poisson`, `thickness`, `density` or `layers` in bottom-to-top order. Each layer has the same orthotropic material fields and in-plane angle convention as the linear MITC4 shell.
- The [spatial beam](SPATIAL_BEAMS.md) and shell share the quaternion equilibrium and time integration code. Use three initial coordinates per node. Six `fixed` flags select global translations then spatial rotations. Rotational supports can be free, fixed or hinged about one world axis. The six `prescribed` values set restrained displacements and a rotation vector for fully restrained rotations.
- `load` contains world force and moment components per node. `localTorque` supplies an additional moment that rotates with the node. Optional `gravity` contributes lumped weight at construction. Each element's optional `pressure` initializes the corresponding entry in the mutable `s.pressure` array.
- `s.rest` and `s.displacement` hold XYZ triples. The `s.rotation` quaternions have the scalar component first and act on reference directors. `spatialShellRotation(s, i)` gives the principal rotation vector of node `i`. The velocity, reaction, load and mass arrays have six components per node.
- The solver ramps prescribed targets across all equal increments. Statics also ramps forces, torques and pressures from their last accepted values. Dynamics holds the requested loads constant over equal backward Euler substeps. The Newton controls, stopping criterion and reaction convention match the spatial beam. After a failed solve the accepted load history, motion, time and reactions remain unchanged. Inputs can be edited for a retry.

## Delamination

Use the optional [cohesive interfaces](COHESIVE_SHELLS.md) to transfer loads between independently meshed stacks. The four quadrature points on each paired face carry irreversible damage. They can lose tensile and shear strength and still resist compression. Layers within one element remain perfectly bonded.

## Reading results

`spatialShellResponse(s, displacement, rotation, r, t)` defaults to the current state and panel centers. Natural coordinates `r, t` range from −1 to 1. The call evaluates global stored energy, kinetic energy, cumulative cohesive dissipation, internal actions and the algorithmic tangent at the supplied configuration. Kinetic energy uses the model's current velocities. Each entry of `elements` reports the following material-axis quantities at the requested point.

| Field | Components and units |
| --- | --- |
| `strain` | Midsurface Green strain XX, YY, engineering XY |
| `curvature` | Change in the first thickness derivative of strain, in 1/m |
| `transverseStrain` | Tied XZ and YZ engineering shears |
| `membrane`, `moment`, `shear` | Force in N/m, bending moment in N m/m and transverse force in N/m |
| `layers` | Top and bottom ply strains and material stresses in Pa, including effective transverse shear |

These stresses are work-conjugate to the material strain measure. The section law is linear elastic. `spatialShellPressure(s)` returns the equivalent nodal forces for the requested pressure in the current pose. The returned `internal` and `tangent` include any cohesive interfaces and exclude external loads. The equilibrium solver includes pressure and its derivative.

## Formulation

Let X and Y be orthonormal axes of the flat reference midsurface. In a panel, interpolate the current nodal positions to obtain x and interpolate the rotated unit normals to obtain the director d. The interpolated director is bilinear and is left unnormalized. Use subscripts X and Y for reference derivatives. The shell retains terms through first order in the thickness coordinate z of the Green strain of `x + z d`.

```text
εXX = (x_X · x_X − 1) / 2          κXX = x_X · d_X
εYY = (x_Y · x_Y − 1) / 2          κYY = x_Y · d_Y
γXY = x_X · x_Y                    κXY = x_X · d_Y + x_Y · d_X
ε(z) = ε + z κ
```

MITC4 samples the covariant transverse shear `x_r · d` at the midpoints of the two edges parallel to r, and `x_t · d` at the other two edge midpoints. Each pair is interpolated across the opposing coordinate and transformed into material components. A weak drilling penalty uses the skew part of the deformation resolved in the interpolated in-plane nodal directors. It vanishes under superposed rigid motion.

Two-by-two Gauss integration evaluates membrane, coupling, bending, shear and drilling energy. The laminate A, B, D and corrected transverse shear matrices are integrated through the actual ply stack. The tangent combines the material term with stress times the analytical strain Hessians. Spatial director derivatives use `δd = δθ × d`. The physical moment derivative includes the rotation-chart correction used by the spatial beam. At rest the panel tangent reduces to the full linear MITC4 stiffness, including unsymmetric laminates.

Pressure contributes `p (x_X × x_Y)` per unit reference area. The solver differentiates the current area vector with respect to the nodal positions. It evaluates pressure work along each trial using Simpson integration, which is exact for the quadratic area vector along a straight positional increment.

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

## Scope

This formulation uses initially flat convex quadrilaterals and a small-material-strain elastic section law. Refine until local shape changes and relative director rotations are modest. A collapsed or reversed corner or excessive drilling rotation raises a deformation error. The check does not detect global self-intersection. Thickness stretch, plasticity, automatic contact and remeshing are outside this model.

The dynamics use diagonal masses from the section mass per area and isotropic rotary inertia from its second mass moment. The approximation omits translation–rotation coupling from an off-center density distribution, anisotropic gyroscopic effects and consistent mass. Gravity acts at the midsurface. Damping is mass proportional. The dense solver supports 4 to 256 nodes with prescribed increments and no adaptive or arc-length continuation.
