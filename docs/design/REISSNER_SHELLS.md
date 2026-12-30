# Finite-rotation Reissner shells

Use `formulation: 'reissner'` on a [spatial shell](SPATIAL_SHELLS.md) element to represent the three translations and three independent material rotations of a six-field shell. This is useful for end couples, twisting laminates and loading paths with large changes of orientation. The existing `director` formulation remains the default. Both dense and sparse meshes use the same kinematics for static, implicit transient and adaptive analysis.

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

Each reference panel has orthonormal directions X, Y, Z and a bilinear midsurface. Nodal quaternions rotate the reference axes in global coordinates. Align signs to one continuous short-arc representation within each element. With the default interpolation at a station let q be the weighted sum of the four aligned nodal quaternions using the bilinear shape functions. The material frame R rotates the reference axes by q/‖q‖. It stays orthonormal at every station. For a reference derivative U along X or V along Y, the axial vector of RᵀR₍ᵢ₎ comes from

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

Optional Reissner element settings control spatial integration. The [shell tire](SHELL_TIRES.md) selects `shearInterpolation: 'material'` and `inertia: 'panel'`. Other shells retain the original defaults.

- `shearInterpolation: 'covariant'` ties the two natural-coordinate transverse shear components at the edge midpoints, interpolates and then transforms to local section axes. With `'material'`, the element first computes the local X shear on the two constant-s edges and the local Y shear on the constant-r edges. It interpolates these physical components linearly along s and r. The two choices agree on a rectangle with edges parallel to the local axes. On a trapezoid the Jacobian varies across the element and the choice affects the response.
- `inertia: 'point'` distributes mass and through-thickness rotary inertia with the shape functions, retaining a scalar rotary inertia for each node. With `'panel'`, each corner receives the mass at its nearest point of the 2 × 2 Gauss rule, `m = densityPerArea * det(J)`. Every panel contributes its full integrated mass. The different distribution changes the nodal inertia and gravity loads.
- `pressureDistribution: 'consistent'` integrates pressure with the shape functions on the deformed panel. With `'equal'` every corner receives one quarter of the current resultant. Both use 2 × 2 Gauss integration and differentiate the pressure in the Newton solve. Equal sharing can alter the pressure moment on a tapered panel.

Panel inertia approximates a rotating volume at each corner. Let a and b be twice the center tangents along r and s, and c the thickness times the panel normal. A uniform cell with half of each span contributes `m/48` times the sum of `(v·v)I − v vᵀ` for v in {a, b, c}. Laminates use the equivalent thickness from the density-weighted second moment. This is a lumped model. Its finite masses centered on corner nodes approximate the first and second moments of a continuous panel.

The angular entries of `mass` store the diagonal of the assembled reference inertia. When any element requests panel inertia, `rotaryProducts` stores three additional entries per node in xy, yz, zx order. For a node whose material rotation is R and reference inertia J, angular momentum is `R J Rᵀ ω` and rotational kinetic energy is half its dot product with ω. The implicit step balances the change of this momentum in world coordinates. Its tangent includes the derivative of the rotated tensor and the rotation logarithm. It uses a residual-based line search for the resulting gyroscopic terms. Static solves ignore inertia.

[Panel tests](../../functions/tests/reissner-panel.test.ts) check the mass, transverse strains of a tapered panel, angular impulse, kinetic energy and dense/sparse agreement. The [tire tests](../../functions/tests/shell-tire-chrono.test.ts) compare both stepping paths with native Chrono measurements on three meshes.

### Distorted Reissner panels

The default `sectionAxes: 'edge'` aligns the material X direction with the first panel edge everywhere. Choose `sectionAxes: 'tangent'` when the material direction follows the first family of isoparametric lines. At each material station, X is the normalized first reference tangent, Z is the panel normal and Y = Z × X. The material shear rule also evaluates those directions at each shear tying point. Layer angles are relative to the chosen local X direction. Node order therefore matters on a skewed quadrilateral.

Set `inertia: 'panel-orthogonal'` independently to approximate each rotating cell by a rectangular box in the tangent frame at that corner's Gauss point. The span lengths are still twice the two midpoint tangent lengths. The directions are the local X and Y above. The normal span and mass stay unchanged. The original `'panel'` approximation retains the actual skew spans in the center frame. Both choices store complete symmetric reference inertia tensors and transport them with the nodal rotations.

These options are available for dense and sparse shells in version 1 JSON and YAML scenarios. The example below uses the directions, shear and inertia measured on the native Reissner4 element. Run `bun examples/reissner-axes.ts` after building to [compare both setups](../../examples/reissner-axes.ts) over a pressure cycle.

```yaml
elements:
  - nodes: [0, 1, 2, 3]
    formulation: reissner
    thickness: 0.05
    density: 40
    young: 60000
    poisson: 0.2
    sectionAxes: tangent
    shearInterpolation: material
    inertia: panel-orthogonal
```

Use `spatialShellReferenceFrame(shell, element, r, s)` to read the undeformed section axes `x`, `y`, `z`, area `jacobian` and four shape derivatives along each in-plane direction in `dx` and `dy`. Both coordinates lie in [−1, 1] and default to zero. The function returns copies and applies no layer angle. The inertia option alone does not change these material directions.

At a node with initial in-plane alignment Rᵢ and spatial rotation Qᵢ, the tangent rule interpolates the full orientation Qᵢ Rᵢ by normalized, sign-aligned quaternion blending. Let R be that interpolation and R₀ the same interpolation of the initial Rᵢ. The relative rotation is R R₀ᵀ. Its body curvature is R₀ times the difference of the two body curvatures, evaluated along the same local derivative. This removes the initial change in tangent direction even on a trapezoid. A common rigid rotation produces zero strain. Refine panels when the combined relative orientation of neighboring material frames approaches a half-turn.

#### Project Chrono 10.0.0 checks

One independent C++ client measured the [directions and gradients](../../functions/tests/fixtures/chrono-reissner-axes.csv), [nodal mass tensors](../../functions/tests/fixtures/chrono-reissner-cells.csv) and [tangent actions](../../functions/tests/fixtures/chrono-reissner-actions.csv) of seven ChElementShellReissner4 panels. Use the material above, shear factor 5/6 and drilling factor 0.1 with identity-oriented ChNodeFEAxyzrot nodes and no gravity. The geometries cover a 1 × 0.6 m rectangle, a skew trapezoid, a parallelogram, a taper with horizontal opposite edges, spatial rotations of the rectangle and trapezoid, and the same trapezoid with the four corners cyclically renumbered.

Compare the four Gauss and four edge stations on each panel. Both native natural coordinates and both local in-plane axes reverse sign relative to PhysJS. Accounting for those signs, maximum differences were 1.0e−15 in the axes, 1.78e−15 m⁻¹ in the physical shape gradients and 3.06e−16 m² in Gauss Jacobians. All 4,032 mass matrix entries from ComputeMmatrixGlobal were checked. Peak differences were 6.11e−16 kg in mass and 2.0e−17 kg m² in inertia.

The following are maxima over all reference panels. The original comparison uses `sectionAxes: edge` and `inertia: panel`. Both runs use material shear.

| Quantity | Original | Tangent axes and orthogonal cells |
| --- | ---: | ---: |
| Peak rotary inertia difference, kg m² | 9.00e−4 | 2.00e−17 |
| Translational stiffness difference, N/m | 25.594 | 4.10e−12 |
| Translation–rotation stiffness difference, N/rad | 17.696 | 0.0991 |
| Rotational stiffness difference, N m/rad | 5.499 | 0.1642 |

Native ComputeKRMmatricesGlobal and central differences of the native resisting force disagreed in the translation–rotation block by up to 0.04208 N/rad at 1e−6 rad perturbation. PhysJS differentiates its own strain energy, including spatial moment increments. [Tests](../../functions/tests/reissner-axes.test.ts) check every force derivative and the first variation of energy on a tilted orthotropic laminate. They also verify zero strain under rigid rotation, opposite quaternion signs and both scenario formats. With normalized rotation interpolation direct rotations and distortions still differ from Chrono. For corner j from zero to three apply rotation vector (0.13j, 0.17 − 0.09j, 0.09j) rad and translation (0.02j, −0.04j, ±0.09) m with positive Z at odd corners. Across the seven panels and their superposed rigid motions, the largest force and moment differences were 0.173 N and 0.447 N m. This comparison covers a prescribed pose outside the small-strain range of many real plates.

For a motion check, repeat the [native surface load experiment](SPATIAL_SURFACE_LOADS.md#project-chrono-1000-comparison) on the clamped trapezoid. Keep `convention: chrono-10` and four Gauss points per axis in both runs. Use 2 ms steps through 48 ms, with full pressure to 16 ms, release to 32 ms and reversal at half magnitude. The table shows peak absolute component differences at every step and node. The angular errors are shortest rotation angles. Both dense and sparse solvers agree to the precision shown for the new setup.

| Loading | Original position, m | New position, m | New velocity, m/s | New angle, rad | New spin, rad/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| 8 Pa | 1.2831e−5 | 8.619e−9 | 4.369e−7 | 4.392e−8 | 5.840e−6 |
| Hydrostatic | 2.4137e−6 | 1.997e−10 | 1.200e−8 | 1.661e−9 | 2.096e−7 |

The [pressure fixture](../../functions/tests/fixtures/chrono-reissner-pressure.csv) records the upper free corner of both trajectories. These are one-element, small-deformation measurements. The orthogonal cells remain a lumped approximation. They reproduce this native inertia choice and do not provide a consistent inter-node mass matrix.

### Logarithmic rotation fields

`rotationInterpolation` controls how a Reissner panel transports its material axes. It works with the dense and sparse solvers, load stepping, backward Euler and version 1 JSON and YAML. Keep the default `'normalized'` for existing models. Choose `'logarithmic'` for an objective interpolation of rotation vectors. Use `'chrono-10'` only when comparing a particular native calculation. [Run the example](../../examples/reissner-log.ts) with `bun examples/reissner-log.ts` to apply a bending and twisting pulse under all three rules.

For either logarithmic rule let Qᵢ denote the four rotated material frames, including the initial orientation at each corner. In a mean frame A, compute

```text
wᵢ = log(Aᵀ Qᵢ)
r  = Σ Nᵢ wᵢ
R  = A exp(r)
κᵤ = Jᵣ(r) Σ Nᵢ,ᵤ wᵢ
```

Here log and exp act on SO(3) and Jᵣ is its right Jacobian. Apply the same interpolation to the reference frames. If the initial field is R₀, the rotation of the station is R R₀ᵀ. Subtract the initial curvature before resolving it in the station basis. The four shear tying points use the same rotation field. The solver evaluates the derivatives analytically, with small-angle series for the right Jacobian.

- The physical logarithmic rule uses a normalized, sign-aligned quaternion average for A. Both variations include its motion. A common rigid rotation transports forces and moments together and leaves the stored energy unchanged.
- For `'chrono-10'` only, form the absolute material frames in native corner order, reversing both in-plane axes. Apply the inverse Rodrigues formulas to the arithmetic mean of the four rotation matrices and exponentiate the resulting vector. The mean matrix need not be orthogonal. The native virtual work holds A fixed, while an actual change of nodal pose moves A. PhysJS retains these two derivatives separately, including their mixed terms, to differentiate the measured force field. Newton iteration therefore uses a generally nonsymmetric tangent and a residual line search.

The native rule depends on the absolute orientation. It can produce nonzero loads during rigid motion and its reported strain energy need not differentiate to the internal force. On the seven panels above a rigid translation and rotation produced up to 9.394 × 10⁻⁵ N and 3.878 × 10⁻⁵ N m in Chrono. This convention can also switch branches near a half turn of the mean or a tie in its largest diagonal entry. Use the physical rules for conservation and keep relative rotations within a common short arc.

#### Finite-rotation measurements

Use the same seven Project Chrono 10.0.0 panels, with tangent axes, material shear and orthogonal panel inertia. The [pose fixture](../../functions/tests/fixtures/chrono-reissner-log.csv) contains the position, scalar-first quaternion and world resisting force and moment at each corner. The eight configurations comprise rest, rigid motion, the two distorted poses described above, a 0.001-scaled distortion and three independent rotation patterns. For the largest rotation-only case the vector in radians is (0.48j − 0.6, 0.56 − 0.19j, 0.3j − 0.5).

| Rule | Peak force difference over all 224 rows, N | Peak moment difference, N m |
| --- | ---: | ---: |
| Normalized | 5.879 | 13.22 |
| Logarithmic | 4.660 | 6.893 |
| Chrono 10 comparison | 2.69 × 10⁻¹² | 9.10 × 10⁻¹³ |

Additional external checks compared 224 Gauss states. The comparison rule differed by at most 1.56 × 10⁻¹⁵ in strain, 2.00 × 10⁻¹⁵ m⁻¹ in curvature, 5.58 × 10⁻¹² N/m in sectional force and 1.56 × 10⁻¹⁵ N in sectional moment per unit width. Centered differences of the native nodal actions at rest, under distortion and at the largest rotation-only case used perturbations of 10⁻⁶ m or rad. Across 12,096 entries the largest absolute tangent discrepancy was 8.56 × 10⁻⁷ in the corresponding SI units. This control differentiates the returned world loads directly. It makes no assumption that the built-in native stiffness equals that derivative.

For a separate transient check use the skew trapezoid and its cyclic renumbering. Clamp nodes 0 and 3. Apply world forces (−12,5,35) and (14,−5,15) N and node-local moments (2,−1,0.6) and (−0.7,−1.5,−0.8) N m at nodes 1 and 2. Use full magnitude through 24 ms, release through 40 ms and reverse at 40% through 64 ms. In Chrono use zero gravity, ChTimestepperEulerImplicit and sparse LU. The peak native node rotation exceeded 0.56 rad. The table gives maximum absolute component errors for the comparison rule at both free nodes across both meshes. Rotation uses the shortest relative angle.

| Step | Position, mm | Velocity, m/s | Rotation, rad | Spin, rad/s |
| --- | ---: | ---: | ---: | ---: |
| 2 ms | 0.303 | 0.01045 | 0.003702 | 0.3113 |
| 1 ms | 0.250 | 0.01162 | 0.003837 | 0.3865 |

Agreement on prescribed poses does not imply equality of the time integration schemes. In particular halving the step did not remove the spin difference. The [tests](../../functions/tests/reissner-log.test.ts) exercise the dense and sparse solvers on the [2 ms upper-corner records](../../functions/tests/fixtures/chrono-reissner-log-motion.csv), check angular and translational derivatives and verify rollback after a rejected step.

### Warped reference geometry

For a four-corner Reissner panel whose nodes do not lie in one plane, specify `sectionAxes: 'tangent'`. Use either physical rotation field for large rigid rotations. The [saddle example](../../examples/reissner-warp.ts) solves for two joined panels under follower pressure.

```ts
const shell = createSpatialShell({
  nodes: [[0,0,0], [1,0,0], [1,0.6,0.06], [0,0.6,0]].map(position => ({ position })),
  elements: [{
    nodes: [0,1,2,3], formulation: 'reissner', sectionAxes: 'tangent',
    rotationInterpolation: 'logarithmic', inertia: 'panel-orthogonal',
    density: 40, thickness: 0.05, young: 60000, poisson: 0.2,
  }],
})
const corner = spatialShellReferenceFrame(shell, 0, 1, 1)
```

At each corner, shear tying point and quadrature point, take the actual derivatives U and V of the bilinear reference patch. The local frame has X = U/‖U‖, Z = (U × V)/‖U × V‖ and Y = Z × X. The area factor is ‖U × V‖. The tangent components form a triangular 2 × 2 matrix that maps natural to physical derivatives. The director of each corner follows that corner's normal. Interpolate the initial material rotations as well as the current ones so the initial twist carries no stress. Transverse strain uses the normal at each edge midpoint. The orthogonal panel inertia uses the local normal of the Gauss point nearest each corner.

The [tests](../../functions/tests/reissner-warp.test.ts) include a saddle (a r, b s, c r s) with (a,b,c) = (0.7,0.4,0.16) m. Its area vector is (−b c s, −a c r, a b). Under uniform stretch λ and rotation Q its normal pressure p integrates to Q(0,0,4 a b p λ²). The two membrane extensions equal λ − 1, both curvature changes vanish and a pure rotation produces zero internal load to numerical precision. A second check differentiates the force field of a rotated orthotropic layup. These are analytical and finite-difference checks.

#### Warped Project Chrono 10.0.0 comparison

Use the seven geometries and eight [finite-rotation configurations](#finite-rotation-measurements) above, with noncoplanar corner coordinates in the [warp fixture](../../functions/tests/fixtures/chrono-reissner-warp.csv). For example the skew panel now has Z coordinates (0,−0.03,0.14,0.04) m before cyclic renumbering or tilting. Keep the centered homogeneous layer, tangent axes, material shear, orthogonal cells and `rotationInterpolation: 'chrono-10'`.

| Quantity | Sample count | Maximum absolute difference in SI units |
| --- | ---: | ---: |
| Reference axes, gradients and areas | 56 stations | 1.78 × 10⁻¹⁵ |
| Reference mass matrix | 4,032 entries | 6.11 × 10⁻¹⁶ |
| World resisting force and moment | 224 corners | 1.38 × 10⁻¹² N and 6.54 × 10⁻¹³ N m |
| Section strains, curvatures and resultants | 224 stations | 2.78 × 10⁻¹² |
| Action derivative against native force differences | 12,096 entries | 7.28 × 10⁻⁷ |

The native stiffness matrix differs from the force derivative by up to 3.045 in the corresponding SI units at rest. A superposed rigid motion produced loads up to 0.514 N and 0.236 N m in Chrono. Reserve its orientation convention for comparison work. With the loading, release and reversal history above and the default world momentum balance, the maximum discrepancies over the 384 warped trajectory rows were 0.183 mm, 0.0122 m/s, 0.00387 rad and 0.307 rad/s. The [2 ms records](../../functions/tests/fixtures/chrono-reissner-warp-motion.csv) exercise both scenario formats and solvers.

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

Reissner elements accept flat or bilinear warped reference surfaces. The projected panel must be convex. For warped elements use tangent section axes. Only the director model supports prescribed reference directors. Adjacent panels may form a folded surface. The interpolation requires a common short-arc quaternion representation with positive pairwise dot products after sign alignment. Refine the mesh and reduce rotation increments near a relative half turn. The geometric checks at the four corners still apply. This model supports large rigid rotations and assumes small local material strains. The default retains the [spatial shell's diagonal mass and rotary inertia](SPATIAL_SHELLS.md#scope). Finite panel inertia remains a nodal approximation without a consistent inter-node mass matrix. The transient errors above can be appreciably larger than static differences. The orthotropic comparison does not validate plastic bending against a native plastic shell. See the [independent plastic material measurements](SHELL_PLASTICITY.md#project-chrono-1000-measurements).
