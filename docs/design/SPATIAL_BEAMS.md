# Spatial corotational beams

Use `spatial-beam` for three-dimensional frames that undergo large rigid rotations while each member bends, stretches and twists. The default member is elastic. Use a [Cosserat member](COSSERAT_BEAMS.md) for finite relative rotations, independent yield thresholds, combined hardening and load reversals. For curved members or smooth higher-order interpolation, use a [B-spline control net](BEAM_SPLINES.md) inside a Cosserat member. Multiple members can share one joint orientation, including at corners. Run `bun run build` and `bun examples/spatial-beam.ts` for a cantilever under combined force and rotating torque. The example also releases the loads and integrates the return motion.

Use [beam wrenches](BEAM_WRENCHES.md) for a moving thrust point, an eccentric force or distributed loads with section rotation inside Newton iterations.

Use a [point-to-triangle tie](FACE_TIES.md) to attach a payload at a signed offset and transfer its moment through three moving corners.

Set [`shearRigidity`](TIMOSHENKO.md) on a member to include transverse shear and anisotropic rotary inertia. Supply [endSection and offset centers](TAPERED_BEAMS.md) for a variable or eccentric section. Use `spatialBeamSection` for local section fields.

See [nodal inertia tensors and angular updates](BEAM_ROTORS.md) for rotating payloads. Use [offset bushings](BEAM_BUSHINGS.md) for compliant joints and viscous supports. Use [`sparse-spatial-beam`](SPARSE_SPATIAL.md) for sparse LU, larger meshes and per-correction residual reports.

## Inputs and state

The version 1 JSON/YAML schema uses the same member fields and reference axes as the small-displacement `frame` model. See [the example YAML](../../examples/spatial-beam.yaml). Both loaders validate the reference geometry and section data with the same code.

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSpatialBeam,
  spatialBeamResponse,
  spatialBeamRotation,
} from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/spatial-beam.yaml', 'utf8'), 'yaml');
if (s.type !== 'spatial-beam') throw new TypeError('Expected a spatial beam');
const report = solveSpatialBeam(s, { steps: 4 });
console.log(report.residual, s.displacement.slice(-3), spatialBeamRotation(s, 4));
console.log(spatialBeamResponse(s).elements[0].endActions);
```

For direct construction pass the `options` object to `createSpatialBeam`.

- Each node has an initial XYZ `position` in metres. Its six `fixed` flags restrain translations followed by spatial rotations about X, Y and Z. Translations can be restrained separately. Rotations can be free, fully fixed or a hinge with one free world axis. A node with two free rotational axes and one fixed spatial axis would require a nonholonomic constraint and is rejected.
- `prescribed` supplies three displacement components and three rotation-vector components. Use only restrained coordinates and prescribe rotation only on a fully rotationally fixed node. The target rotation is the exponential of the world rotation vector, in radians.
- `load` stores world forces in N followed by world moments in N m. `localTorque` adds a moment in the rotating node axes, initially aligned with the world. This frame is shared across all incident elements. A user-supplied `gravity` adds lumped nodal weight to `load` at construction for centered models. With [offset mass centers](BEAM_MASS.md), gravity acts separately through the rotating mass centers and `load` contains applied nodal loads. Gravity defaults to zero.
- A member joins a pair of node IDs. Its reference X axis points from the first node to the second. The projection of `up` perpendicular to X defines Y, and Z completes the right-handed basis. Use `young` and `shear` in Pa, `density` in kg/m³, `area` in m² and `iy`, `iz`, `torsion` in m⁴. Use principal section axes or supply [rotations and signed products](BEAM_AXES.md). The torsion constant can differ from the polar area moment.
- `rest` and `displacement` use three Cartesian values per node. `rotation` stores one unit quaternion per node, scalar first, relative to the reference geometry. `spatialBeamRotation(s, i)` yields its principal rotation vector. Sum member twists for a straight shaft spanning multiple turns. An endpoint quaternion alone cannot count full turns.
- `velocity`, `reaction`, `mass`, `load` and `prescribed` use six slots per node in world axes. `localTorque` uses three. `spatialBeamResponse(s)` returns elastic and kinetic energies, the internal action vector, its tangent and member results. Each member reports its axes, length, strain, axial force, end rotations in the current member frame, twist, torsion moment and world end actions. For the default member the end actions are the elastic energy gradient in force/moment order at A followed by the same order at B. Use [spatialBeamCheckpoint and restoreSpatialBeam](COSSERAT_BEAMS.md#restart-and-transfer) to transfer either model between dense and sparse solvers.

## Solves and failure handling

`solveSpatialBeam(s, options)` ramps world loads, follower torques and prescribed targets from their last accepted values. A static solve sets velocities to zero. `stepSpatialBeam(s, dt, options)` advances by `dt` seconds with backward Euler, holding the requested loads constant and moving targets across equal substeps. The `steps` option sets the number of increments or substeps and defaults to one. The default Newton controls are 30 corrections, absolute tolerance 1e−9 and relative tolerance 1e−9. The stopping test compares the Euclidean free residual norm to the absolute tolerance plus the relative tolerance times its initial norm for the increment. Forces and moments enter in their supplied SI units. Use consistently scaled models.

A successful solve reports iterations, backtracks and final free residual. Reactions are the residual on constrained coordinates, including inertia and damping for dynamics. If a solve throws, the pose, velocity, time, reaction and accepted load history remain unchanged. Requested input arrays remain available to edit or retry. Reduce the increment or refine the mesh when a chord collapses, a local rotation becomes excessive or the Newton search stalls.

## Default element and tangent

The chord fixes the current X direction. The remaining axes minimize the sum of squared deviations from the transverse directors of both rotated end sections. With unit chord direction x and rotated directors yₐ, yᵦ, zₐ, zᵦ, form

```text
z = normalize(x × (yₐ + yᵦ − x × (zₐ + zᵦ)))
y = z × x
```

Let a and b be the rotation vectors of the two end sections relative to this frame. For original length L, current length l and torsion constant J, the Euler–Bernoulli member energy is

```text
2 U = EA/L (l − L)² + GJ/L (bₓ − aₓ)²
    + Σₖ E Iₖ/L ((bₖ − aₖ)² + 3 (bₖ + aₖ)²)    for k = Y, Z
```

Forward differentiation of the scalar energy propagates the value, 12 first derivatives and 78 distinct second derivatives through the moving axes and rotation logarithms. The tangent includes the geometric terms. An iteration applies translations additively and updates each orientation by left multiplication with the exponential of a world rotation increment. A zero-increment Taylor expansion is used only to evaluate the exact first and second director derivatives. Actual pose updates use the full quaternion exponential.

The pullback Hessian gives the derivative of the gradient in a fixed rotation chart. To differentiate the physical spatial moment at the next pose, subtract half its skew matrix in each rotational diagonal block. The residual derivative also includes the skew matrix of any rotated follower torque. Consequently the spatial Newton matrix need not be symmetric. The dense solver uses MathTS LU, and backtracks until the residual decreases sufficiently or the energy change less external work passes a descent test. The projection of a rotating torque on the current trial axis is constant along that geodesic, so its work over the trial is the dot product with the spatial rotation increment.

## Independent checks

Run `cd functions && bun test tests/spatial-beam.test.ts`. The tests check the complete rest tangent against the linear frame, finite differences of every internal action and tangent entry on an oblique deformed member, force and moment balance, and energy invariance when a rigid motion is superposed on a loaded member. An eight-member initially straight beam under moment `2π EI/L` closes into a regular polygon and unloads. A skew shaft checks `ΔL = FL/(EA)` and `θ = TL/(GJ)`. For a single torsional oscillator the tests also compare each backward Euler step with the scalar recurrence.

### Project Chrono 10.0.0

The following static measurements used a separate PyChrono 10.0.0 installation. No Chrono runtime is required by PhysJS or the tests. For reproduction, create a 1 m cantilever along X with 4, 8 or 16 equal `ChElementBeamEuler` elements, identity `ChNodeFEAxyzrot` orientations, a fully fixed root and a free tip. Enable corotation and geometric stiffness. Disable automatic gravity and Rayleigh damping. Use `ChBeamSectionEulerSimple` with E = 1000 Pa, G = 400 Pa, area = 1 m², density = 1 kg/m³, Iyy = 0.002 m⁴, Izz = 0.001 m⁴ and J = 0.003 m⁴. These are numerical section parameters chosen for simple rigidity values.

Use `ChSystemSMC`, one thread, `ChSolverSparseQR` and `ChStaticNonLinearAnalysis` with at most 100 iterations and residual tolerance 1e−10. Set tip force with `SetForce` in world axes and torque with `SetTorque` in node axes. In PhysJS use `load` for the force and `localTorque` for that torque. Take four load increments. Compare the tip displacement and principal rotation vector using Euclidean differences.

| Tip load | Members | Displacement difference, m | Rotation-vector difference, rad |
| --- | ---: | ---: | ---: |
| 1.8 N m local X torque | 16 | 0 | 5.55e−15 |
| 1.5 N m local Z moment | 16 | 3.00e−13 | 3.89e−13 |
| −2 N along Y | 16 | 3.99e−4 | 6.06e−4 |
| (0, −1, 0.75) N | 16 | 1.43e−4 | 2.46e−4 |
| (0, −1, 0.75) N and 0.3 N m local X | 4 | 1.14e−3 | 2.60e−3 |
| Same combined load | 8 | 3.63e−4 | 7.47e−4 |
| Same combined load | 16 | 1.76e−4 | 3.04e−4 |

At 16 members the combined-load tip displacement was (−0.05742813, −0.27999952, 0.12368953) m in Chrono and (−0.05749106, −0.28016007, 0.12372385) m in PhysJS. The combined-load difference decreased under refinement. The planar −2 N displacement difference remained near 0.4 mm throughout this sweep. The two corotational formulations give distinct predictions under general loads. These comparisons cover the static cases only.

## Scope

The default member assumes small local strain, linear elastic axial and torsional response and either Euler–Bernoulli or Timoshenko bending. It omits warping, yielding and contact. The separate [linear warping frame](WARPING_FRAMES.md) supports bimoments and restrained torsion. Keep each local section rotation below 90° and resolve large relative twists with several members. A half-turn of pure twist in one member makes the mean frame ambiguous. Use prescribed rotation changes below π per increment. Dynamic angular increments use the principal logarithm, so fast spin requires small time steps.

For Euler–Bernoulli members the transient mass is diagonal. Each such member contributes half its mass and half `density × L × (iy + iz)` as an isotropic lumped rotary inertia. Optional node `mass` and scalar `inertia` add to these values. A [shear-flexible member](TIMOSHENKO.md) contributes a rotating inertia tensor. A [mass center or inertia override](BEAM_MASS.md), section angle or product of inertia enables Rayleigh rotary inertia in a prismatic shear-rigid beam. All spatial members use lumped nodal masses. Damping is mass-proportional in 1/s. The dense solver accepts at most 256 nodes. Both solvers support [adaptive dynamics](ADAPTIVE_SPATIAL.md) and fixed increments. They omit arc-length continuation through limit points.
