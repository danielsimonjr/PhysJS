# Moving fluid boundaries

Use this solver for two-way pressure and viscous loads between a weakly compressible SPH fluid and rigid surfaces. It works with fixed, prescribed and dynamic bodies in a 3D world. The [paddle example](../../examples/fluid-paddle.yaml) starts with a rotating plate and six particles on one side of the axis. The off-centre load tips the plate.

```ts
import {
  createWasmStepper, createWebGPUCoupledFluidStepper, loadScenario,
  restoreScenario, snapshotScenario, stepCoupledFluid
} from '@danielsimonjr/physjs';

const scene = loadScenario(yaml, 'yaml');
if (!scene.fluid) throw Error('Expected an SPH medium');
const rigid = createWasmStepper();
const report = stepCoupledFluid(scene.fluid, 0.0001, rigid);
console.log(report.loads[0]?.torque);
const copy = restoreScenario(snapshotScenario(scene));

const advance = await createWebGPUCoupledFluidStepper(device);
if (copy.fluid) await advance(copy.fluid, 0.0001, rigid);
```

Here `yaml` is the file text and `device` is an application-owned WebGPU device. Omit the final argument of either stepper to use the TypeScript rigid solver. To build a coupling directly, call `createFluidCoupling(world, fluid, boundaries)` with a [fluid state](CONTINUUM.md), body handles and the marker descriptions below. The constructor updates pressure and density for the current marker positions. Each step advances both clocks by the supplied interval. Do not also call `stepFluid`, `coupleFluid` or `step` for the same interval. Use `fluidTimeStep` as an initial estimate and refine for rapid surface motion, stiff pressure response and small body masses.

## Marker geometry

Each boundary has a `body`, a `markers` object, and optional local `offset` in metres and `rotation` in wxyz quaternion order. In JSON and YAML, `body` names an instance. The transform uses its original frame, including after [automatic mass updates](COLLIDERS.md#automatic-mass-frames). Multiple patches on one body add their loads. The order of `report.loads` matches the boundary order. For a patch with index range `first` through `first + count - 1`, the force and velocity arrays contain xyz triples. Each pressure and density occupies one entry. Disabled bodies have zero count. A removed body requires rebinding.

`createFluidMarkers(markers)` returns local xyz points for inspection. Except for explicit points, each description includes a positive `spacing` and an optional positive integer `layers` with default 3. Start with spacing close to the fluid particle pitch and enough layers to cover the kernel support. Dimensions are full lengths.

| Type | Parameters | Geometry |
| --- | --- | --- |
| `points` | `points` | Custom xyz list, including independent measurements |
| `plate` | `size: [width, height]` | Centred XY plane facing +Z. Additional layers extend along −Z. |
| `box` | `size: [x, y, z]`, optional `exterior` | Layers inside the six faces or outside an enclosing tank |
| `cylinder` | `radius`, `height` | Cartesian disc slices on the Z axis, with closed caps |
| `sphere` | `radius`, optional `exterior` | Cartesian slices inside a sphere or outside a spherical cavity |

The generator adjusts spacing to fit each dimension. It rejects dimensions too small to give even one interval. Box intersections and the spherical equator are sampled once by default. `preserveDuplicates: true` reproduces repeated face and equator samples in the Chrono comparison. Every supplied sample contributes one particle mass to the density sum. Avoid overlapping patches unless that extra weight is intended. Markers do not create rigid colliders. Supply rigid geometry separately for contact with other rigid bodies.

## Force evaluation

1. Transform each marker to the current world pose. With arm **r** from the centre of mass, its velocity is **v** + **ω** × **r**. Its acceleration is **a** + **α** × **r** + **ω** × (**ω** × **r**). Initial `acceleration` and `angularAcceleration` default to zero. The next dynamic estimate uses the change of each velocity over the completed rigid step. Kinematic targets provide the prescribed step velocity. After the first step a prescribed surface uses zero centre and angular acceleration unless the caller updates the estimates.
2. Include markers in the Poly6 density sum of the fluid particles. At a marker, average nearby fluid velocities with Poly6 weights and reflect the average about the surface velocity. For pressure, average pⱼ + ρⱼ (**g** − **a**ₘ) · (**x**ₘ − **x**ⱼ) over those same fluid neighbours. Recover marker density as ρ₀ + pₘ/c². If this is nonpositive, the solver rejects the step. A marker with no fluid neighbour has zero pressure and exerts no force.
3. Compute the symmetric [SPH pressure and viscous forces](CONTINUUM.md) for fluid pairs and fluid–marker pairs. Markers never push directly on other markers. Sum reactions and moments about each centre of mass. A fixed or prescribed surface reports its reaction. A dynamic surface also receives it before the rigid solve. Linear momentum balances in an isolated pair. Viscous forces need not be central, so the marker lever arm can introduce an angular momentum residual.
4. Advance the fluid by semi-implicit Euler and the world by its selected integrator. Sample density and pressure again at the new poses. The report describes the loads during the step. The fluid fields describe the final state. Snapshots of a named scenario include particle arrays, the fluid clock and rigid acceleration history.

The [WebGPU implementation](WEBGPU_PARTICLES.md) computes the neighbour sums, boundary extrapolation, fluid updates and per-marker reaction forces on the device. The host reduces the forces and moments, calls the rigid stepper and submits the final density pass. This takes two queue submissions and readbacks per step. There is no automatic CPU fallback. State is staged in a private world until both passes succeed. Reacquire world field views after stepping, as for a snapshot restore. The fluid arrays keep their identity. Do not edit either input while the step is pending. The stepper rejects overlapping coupled steps on the same world or medium. External side effects of a custom rigid callback cannot be rolled back.

## Independent measurements

The [regression suite](../../functions/tests/fluid-boundary.test.ts) uses native marker samples and independently applied loads. A full Chrono GPU trajectory comparison remains open. The Chrono 10.0.0 FSI library required a compatible CUDA driver on the test machine.

- The [36 marker layouts](../../functions/tests/fixtures/chrono-bce-markers.csv) come from [ChFsiFluidSystemSPH](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_fsi/sph/ChFsiFluidSystemSPH.cpp). Set initial spacing to 0.1 m, use 1, 2 or 3 layers and choose width 0.4 or 0.46 m. Plate height and box Y length are 0.34 m. The box and cylinder Z length is 0.51 m. Sphere and cylinder radii are half the width. Use Cartesian sampling. The tests compare raw and unique counts and sums of squares and pairwise squared products. With repeated samples and `fusedSections: true` on spheres, all counts match. The moment errors stay below 10⁻⁷ in SI units.
- Seven sphere layouts in this native build omit the two poles. The optional fused calculation retains the low bits of z² in r² − z². At a pole, a tiny negative result omits that slice. The default includes the poles. On a coarse 0.23 m sphere, a particle at z = 0.28 m sees density 663.51 kg/m³ with the poles and 382.49 kg/m³ without. At a rest density of 400 kg/m³ the resulting Z reaction changes from −197.87 N to zero. This sensitivity is a reason to check coverage and refine the spacing.
- The extrapolation follows the [Adami boundary condition](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_fsi/sph/physics/SphForceWCSPH.cu#L735-L792). PhysJS uses its Poly6, Spiky and viscosity kernels. Chrono has other smoothing kernels, equations of state and integration schemes. This model has no implicit pressure solve, adaptive particle refinement, deformable boundary or automatic impermeability guarantee.
- For [12 rigid responses](../../functions/tests/fixtures/chrono-bce-pair.csv), an independent closed-form pressure and viscosity calculation gives the force on a single marker. Apply that force at the marker to a 10 kg Chrono body with isotropic inertia 0.3 kg m² for 0.1 ms with gravity off. Repeat with [Rapier 3D 0.21.0](../../functions/tests/fixtures/rapier-bce-pair.csv). The CSV files use metres, seconds, radians and newtons. PhysJS force, velocity, angular velocity and position components agree with the analytical load and Chrono response within 10⁻¹¹ in SI units. The largest differences from Rapier are below 1.1 × 10⁻⁸ m/s, 7.7 × 10⁻⁸ rad/s and 8.4 × 10⁻⁸ m. The reference engines receive prescribed forces in this test.
- Run [verifyWebGPUFluidPaddle](../../examples/webgpu-fluid-paddle.mjs) with the YAML text and a device. Across 32 steps of 0.1 ms with a checkpoint after step 16, SwiftShader 5.0.0 on software Vulkan differed from the binary64 CPU solve by less than 2.2 × 10⁻⁸ m in particle position, 6.3 × 10⁻⁸ m/s in velocity, 0.00021 kg/m³ in density, 0.0027 Pa in pressure, 0.000019 N in total force and 0.0000015 N m in torque. Floating-point summation order depends on the device. The [host tests](../../functions/tests/webgpu.test.ts) exercise stale state, concurrent steps and failed readback.
