# Finite-rotation Reissner shells

Use `formulation: 'reissner'` on a flat [spatial shell](SPATIAL_SHELLS.md) element to represent the three translations and three independent material rotations of a six-field shell. This is useful for end couples, twisting laminates and loading paths with large changes of orientation. The existing `director` formulation remains the default. Both dense and sparse meshes use the same kinematics for static, implicit transient and adaptive analysis.

## End moment and springback

Run `bun run build` then [`bun examples/reissner.ts`](../../examples/reissner.ts). The three panels use the same geometry, clamp and two-ply material as the [plastic strip](SHELL_PLASTICITY.md). Apply a world-Y moment of 0.3 N m to each tip node. All rotations away from the clamp are free. The total applied moment reaches 0.6 N m in eight increments and returns to zero in eight more.

| Upper layer | Loaded tip Z, mm | Released tip Z, mm | Irreversible work, J |
| --- | ---: | ---: | ---: |
| Elastic | −105.253 | ≈0 | 0 |
| Hill plasticity | −130.529 | −25.867 | 0.0382017 |

The summed clamp reaction about Y is −0.6 N m at peak load. The plastic strip retains a tip rotation vector of approximately (0.00951, 0.08984, −0.00029) radians after release. The independent shear and curvature terms constrain local spin under this load. The weaker drilling penalty in the default director model reached the iteration limit on this specific example. Switching formulation changes the element law and is an explicit modeling choice.

For a version 1 JSON or YAML scenario choose `spatial-shell` or `sparse-spatial-shell` and set the formulation on each applicable element. This example uses one homogeneous elastic layer.

```yaml
- nodes: [0, 2, 3, 1]
  formulation: reissner
  torqueFactor: 0.1
  thickness: 0.1
  young: 60000
  poisson: 0
  density: 1
```

Use `load` for moments fixed in global axes and `localTorque` for moments following the node. The [public package test](../../tests/reissner.test.ts) builds a two-panel strip, serializes and reloads its scenario, then applies and removes a rotating torque.

## Formulation

Each reference panel has orthonormal directions X, Y, Z and a bilinear midsurface. Nodal quaternions rotate the reference axes in global coordinates. Align signs to one continuous short-arc representation within each element. At a station let q be the weighted sum of the four aligned nodal quaternions using the bilinear shape functions. The material frame R rotates the reference axes by q/‖q‖. It stays orthonormal at every station. For a reference derivative U along X or V along Y, the axial vector of RᵀR₍ᵢ₎ comes from

```text
kᵢ = 2 Im(conjugate(q) q₍ᵢ₎) / (q · q).
```

Resolve kᵢ in the reference basis. Resolve the current surface tangents in the rotated material frame and subtract their reference components to obtain eᵤ and eᵥ. The normal components use MITC4 transverse shear interpolation. A normal at each edge midpoint uses the same normalized rotation interpolation as the interior.

With axes 1, 2, 3 in that frame the default `sectionConvention: 'standard'` uses

```text
membrane strain      (eᵤ₁, eᵥ₂, eᵤ₂ + eᵥ₁)
bending curvature    (kᵤ₂, −kᵥ₁, kᵥ₂ − kᵤ₁)
skew shear at z       eᵤ₂ − eᵥ₁ − z (kᵤ₁ + kᵥ₂)
drilling curvature   (kᵤ₃, kᵥ₃)
```

The symmetric modes pass through the laminate law, including membrane–bending coupling and optional [ply plasticity](SHELL_PLASTICITY.md). The energy density of the skew mode is G₁₂ times its square divided by two. Integrate through the actual plies, retaining the first and second thickness moments. Each drilling curvature uses stiffness β ∫ z² G₁₂ dz per unit width. The positive dimensionless `torqueFactor` β defaults to 0.1. Transverse shear uses the 5/6 correction. Skew shear, transverse shear and drilling are elastic even when the symmetric modes yield.

The element integrates at the usual four Gauss points. Second derivatives of the normalized orientation, curvature and edge ties include the quaternion normalization term and the mixed translation–rotation terms. The solver uses the physical spatial moment tangent with the same left-increment convention as the spatial beam. The [regressions](../../functions/tests/shell-reissner.test.ts) differentiate the incremental energy and all 24 actions on a tilted, twisted element. They also change the observer and flip individual quaternion signs without changing the material response.

### Tapered panels and rotary inertia

Three optional Reissner element settings control spatial integration. The [shell tire](SHELL_TIRES.md) selects `shearInterpolation: 'material'` and `inertia: 'panel'`. Other shells retain the original defaults.

- `shearInterpolation: 'covariant'` ties the two natural-coordinate transverse shear components at the edge midpoints, interpolates and then transforms to local section axes. With `'material'`, the element first computes the local X shear on the two constant-s edges and the local Y shear on the constant-r edges. It interpolates these physical components linearly along s and r. The two choices agree on a rectangle with edges parallel to the local axes. On a trapezoid the Jacobian varies across the element and the choice affects the response.
- `inertia: 'point'` distributes mass and through-thickness rotary inertia with the shape functions, retaining a scalar rotary inertia for each node. With `'panel'`, each corner receives the mass at its nearest point of the 2 × 2 Gauss rule, `m = densityPerArea * det(J)`. Every panel contributes its full integrated mass. The different distribution changes the nodal inertia and gravity loads.
- `pressureDistribution: 'consistent'` integrates pressure with the shape functions on the deformed panel. With `'equal'` every corner receives one quarter of the current resultant. Both use 2 × 2 Gauss integration and differentiate the pressure in the Newton solve. Equal sharing can alter the pressure moment on a tapered panel.

Panel inertia approximates a rotating volume at each corner. Let a and b be twice the center tangents along r and s, and c the thickness times the panel normal. A uniform cell with half of each span contributes `m/48` times the sum of `(v·v)I − v vᵀ` for v in {a, b, c}. Laminates use the equivalent thickness from the density-weighted second moment. This is a lumped model. Its finite masses centered on corner nodes approximate the first and second moments of a continuous panel.

The angular entries of `mass` store the diagonal of the assembled reference inertia. When any element requests panel inertia, `rotaryProducts` stores three additional entries per node in xy, yz, zx order. For a node whose material rotation is R and reference inertia J, angular momentum is `R J Rᵀ ω` and rotational kinetic energy is half its dot product with ω. The implicit step balances the change of this momentum in world coordinates. Its tangent includes the derivative of the rotated tensor and the rotation logarithm. It uses a residual-based line search for the resulting gyroscopic terms. Static solves ignore inertia.

[Panel tests](../../functions/tests/reissner-panel.test.ts) check the mass, transverse strains of a tapered panel, angular impulse, kinetic energy and dense/sparse agreement. The [tire tests](../../functions/tests/shell-tire-chrono.test.ts) compare both stepping paths with native Chrono measurements on three meshes.

### Adaptive rotation with panel inertia

When a free corner has panel inertia, the second stage of `stepAdaptive` with `method: 'sdirk2'` extrapolates **world angular momentum**. Let γ = 1 − 1/√2. If L₀ and L₁ are the incoming and first-stage momenta, the next base momentum is L₀ + (1 − γ)(L₁ − L₀)/γ. After advancing to the new base orientation R, the solver recovers angular velocity from R J Rᵀ ω = L by a three-component Cholesky solve in material axes. This accounts for changes in the angular velocity of an unforced asymmetric inertia. A fixed-axis hinge has a constant inertia about its free axis and keeps its scalar rate update.

[Adaptive tests](../../functions/tests/adaptive-panel.test.ts) isolate gyroscopic precession with negligible elastic stiffness. Use a unit square, thickness 0.04 m, density 500 kg/m³, Young's modulus 10⁻¹⁰ Pa, Poisson ratio 0.25, and restrain all motion except the three rotations at one corner. Its equivalent mass is 5 kg. With the panel in xy its principal inertias are A = 5(1 + 0.04²)/48 about x and y and C = 10/48 about z. Start with angular velocity (4,−3,6) rad/s and apply no torque. The exact orientation is a world rotation at angular rate (4,−3,6C/A) rad/s followed in the product by a material rotation about z at 6(1 − C/A) rad/s. The tests also rotate this setup about an oblique axis to exercise all three inertia products.

Use `maxStep` to divide a 64 ms interval into equal outer steps. Loose error tolerances keep the count fixed for this convergence measurement. Each accepted interval uses two half steps. Maximum angular velocity component errors against the closed form were 0.004013, 0.001008, 0.0002522 and 0.0000631 rad/s at 1, 2, 4 and 8 intervals. With one interval, extrapolating angular velocity directly previously caused angular momentum drift of 0.01483 kg m²/s. Momentum extrapolation reduced it to 5.1 × 10⁻¹³ kg m²/s.

An independent [PyChrono 10.0.0 capture](../../functions/tests/fixtures/chrono-panel-top.csv) uses a ChBody with the same inertia, gyroscopic torque enabled, zero gravity, sparse QR and Euler implicit linearized. At 64 ms, its maximum angular velocity component errors were 0.01127, 0.002818, 0.0007045 and 0.0001762 rad/s for steps of 1, 0.25, 0.0625 and 0.015625 ms. This control isolates the rotation of one equivalent cell. It does not assess interpolation of a deforming panel or claim conservation of total orbital momentum. Shells with plasticity, cohesive damage or swept contact continue to use backward Euler.

### Reading results

`spatialShellResponse` and `sparseSpatialShellResponse` preserve the usual symmetric `strain`, `curvature`, `membrane`, `moment` and ply arrays. The optional `elements[i].reissner` of type `ReissnerResponse` contains the full paired triples in the local frame. Plastic Gauss stations also expose this field.

| Fields | Meaning |
| --- | --- |
| `strainU`, `strainV` | Components of eᵤ and eᵥ |
| `curvatureU`, `curvatureV` | Components of kᵤ and kᵥ in m⁻¹ |
| `forceU`, `forceV` | Force resultants conjugate to the strain vectors in N/m |
| `momentU`, `momentV` | Moment resultants conjugate to the curvature vectors in N m/m |

For instance, the second component of `forceU` includes symmetric and skew shear. The first component of `forceV` includes their difference. The additional drilling couples appear in the third components of the moment vectors.

### Chrono orthotropic convention

For an elastic stack specified by `layers`, the option `sectionConvention: 'chrono-orthotropic'` matches the component conventions measured from `ChElasticityReissnerOrthotropic` in Chrono 10.0.0. The native orthotropic and centered homogeneous isotropic laws differ even for equal moduli. The compatibility setting uses (kᵤ₂, kᵥ₁, kᵥ₂ + kᵤ₁) as bending components and kᵤ₁ − kᵥ₂ for the derivative of skew shear. Transverse and drilling stiffnesses use twice the 13 and 23 shear moduli with the opposite transverse rotation angle, weighted by the transverse correction and β respectively. The moment and force components follow by work conjugacy. Keep the standard convention for ordinary symmetric bending or plasticity.

The [three native section samples](../../functions/tests/fixtures/chrono-reissner-section.csv) compare all twelve material inputs and twelve stress resultants. Use a centered unit square, position derivatives (1.03, 0.05, −0.09) and (−0.03, 0.975, 0.07), and curvatures U = (0.4, 0.6, 0.2) and V = (0.35, −0.25, 0.05). Normalize the corner quaternions (1, (X U + Y V)/2). Compute the center shear by averaging rotated edge-normal projections. Call `ComputeStress` on a 0.1 m isotropic layer with E = 60000 Pa, ν = 0.25, shear factor 5/6 and β = 0.1 or 0.37. The third row sums the two orthotropic layers described below. The tests bound the norm of the resultant differences by 2 × 10⁻¹⁰ in SI components.

## Project Chrono 10.0.0 whole-panel comparisons

The following are measurements from a separate PyChrono 10.0.0 installation. Use `ChSystemSMC`, one thread, zero gravity, `ChSolverSparseQR`, automatic mesh gravity disabled, `ChNodeFEAxyzrot` nodes initially aligned with global axes and `ChElementShellReissner4`. Place one element across the 0.2 m width and n along X. Start each element at the lower X and Y corner and proceed along +X, then +Y. Clamp both root nodes and divide each applied load equally between the tip nodes. Measure the positive-Y tip displacement and principal rotation vector.

### Static cycle

The [64 native states](../../functions/tests/fixtures/chrono-shell-bending.csv) use length 1 m, thickness 0.1 m, E = 60000 Pa, ν = 0, density 1 kg/m³, shear factor 5/6 and β = 0.1. Use `ChMaterialShellReissnerIsothropic` and `ChStaticNonLinearAnalysis` with 150 iterations and residual tolerance 10⁻¹⁰. Follow each cycle on the same model. Apply total local Y torque 0 → 2 → 0 → −1 → 0 N m in 0.5 N m increments. Then apply global Z force 1 → 2 → 1 → 0 N. PhysJS uses one sparse solve per load state. Values below are maximum Euclidean differences over each part of the cycle.

| Panels | Torque path position, mm | Torque path rotation, rad | Force path position, mm | Force path rotation, rad |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 7.5813 | 0.01629 | 0.22747 | 7.66 × 10⁻⁴ |
| 4 | 0.12306 | 2.95 × 10⁻⁴ | 0.01427 | 1.77 × 10⁻⁵ |
| 8 | 0.00731 | 1.72 × 10⁻⁵ | 0.000838 | 1.04 × 10⁻⁶ |
| 16 | 0.000430 | 1.02 × 10⁻⁶ | 0.0000534 | 6.33 × 10⁻⁸ |

Here EI = 1 N m². The analytical constant-curvature solution for 2 N m gives a 2 rad tip rotation and displacement (sin(2)/2 − 1, 0, (cos(2) − 1)/2) m. The 16-panel PhysJS rotation is 2.000001018 rad. The same test checks reaction balance and return to the original pose at zero load. Agreement with another discretization alone does not measure error relative to the continuum.

A preliminary native path that reduced 2 N m directly to 0.7 N m produced spurious displacements above 10⁶ m for 4 and 8 panels despite the native success flag. The table uses the uniform increments above. The capture checks displacement magnitude as well as solver status.

### Elastic laminate

The [24 laminate states](../../functions/tests/fixtures/chrono-reissner-layers.csv) use length 0.6 m and two 0.05 m plies, both with density 1 kg/m³, ν₁₂ = 0.2, shear factor 5/6 and β = 0.1. Use `ChMaterialShellReissnerOrthotropic` for both. The lower layer has E₁ = E₂ = 60000 Pa and all shear moduli 25000 Pa at zero angle. The upper has E₁ = 62000 Pa, E₂ = 45000 Pa, G₁₂ = G₁₃ = 22000 Pa and G₂₃ = 18000 Pa at 0.3 rad. Apply total local Y torque from zero to 0.6 N m and back in 0.15 N m increments.

| Panels | Peak position difference, standard (mm) | Peak position difference, chrono-orthotropic (mm) | Peak rotation difference, chrono-orthotropic (rad) |
| ---: | ---: | ---: | ---: |
| 3 | 1.0915 | 0.002924 | 1.319 × 10⁻⁵ |
| 6 | 1.1159 | 0.002849 | 1.211 × 10⁻⁵ |
| 12 | 1.1232 | 0.002825 | 1.188 × 10⁻⁵ |

At 3 panels the upper-tip Z displacement in Chrono is −106.2134 mm. PhysJS gives −106.2106 mm with the compatibility convention. Refining only the span leaves a small difference. The two codes use different orientation interpolation and assumed strain fields. This test uses elastic plies and a rotating torque. The plastic example above uses a fixed world moment.

### Transient torque pulse

Start a fresh isotropic strip at rest. Apply 1 N m local Y torque for six 1 ms steps and zero for six more. Use `ChTimestepperEulerImplicit` with 60 iterations, absolute tolerance 10⁻¹² and relative tolerance 10⁻¹⁰. PhysJS uses backward Euler at the same step size. The tests compare [every frame](../../functions/tests/fixtures/chrono-reissner-motion.csv).

| Panels | Maximum position difference, mm | Maximum rotation difference, rad | Z at 12 ms, Chrono (mm) | Z at 12 ms, PhysJS (mm) |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 1.8134 | 0.02236 | −26.0714 | −27.4523 |
| 4 | 0.5231 | 0.00609 | −40.6633 | −40.8139 |
| 8 | 0.2961 | 0.00305 | −42.2074 | −42.2074 |

## Scope

Reissner elements currently require a flat initial panel without custom reference directors. Adjacent flat panels may form a folded surface. Use the director model for initially warped elements. The interpolation requires a common short-arc quaternion representation with positive pairwise dot products after sign alignment. Refine the mesh and reduce rotation increments near a relative half turn. The geometric checks at the four corners still apply. This model supports large rigid rotations and assumes small local material strains. The default retains the [spatial shell's diagonal mass and rotary inertia](SPATIAL_SHELLS.md#scope). Finite panel inertia remains a nodal approximation without a consistent inter-node mass matrix. The transient errors above can be appreciably larger than static differences. The orthotropic comparison does not validate plastic bending against a native plastic shell. See the [independent plastic material measurements](SHELL_PLASTICITY.md#project-chrono-1000-measurements).
