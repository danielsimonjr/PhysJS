# Ten-node tetrahedra

Set `order: 2` on a tetrahedron to represent bending and curved boundaries. The same ten shape functions interpolate reference position and displacement. The element works in version 1 `structure`, `sparse-structure`, `solid` and `sparse-solid` scenarios, including static equilibrium, dynamics and modal analysis. The [plastic models](QUADRATIC_PLASTICITY.md) also accept ten-node elements for static and dynamic loading. Dense and sparse nonlinear solids also support [adaptive integration](CONTINUUM.md#adaptive-implicit-dynamics). The default four-node tetrahedron remains available with `order: 1` or by omitting `order`.

Run `bun run build` and `bun examples/quadratic-tetra.ts`. The [example](../../examples/quadratic-tetra.ts) solves two problems.

- The [linear YAML model](../../examples/quadratic-tetra.yaml) fixes the four corners and loads two edge nodes. The displacement at AB is (0.392728, −1.171085, 0.038357) mm using the [Chrono 10 convention](#chrono-10-convention).
- The [hyperelastic JSON model](../../examples/curved-tetra.json) places the BC node at (0.7, 0.5, 0) m, applies 240 Pa of inward dead pressure on all four faces and solves with four load increments. The principal stretches are equal at 0.9901088895. The volume decreases from 0.2 to 0.1941238406 m³.

## Connectivity and geometry

```ts
const cell = {
  type: 'tetra',
  order: 2,
  // A  B  C  D  AB BC CA AD BD CD
  nodes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  density: 3, // kg/m³
  young: 12000, // Pa
  poisson: 0.25,
} as const;
```

Use four corner nodes A, B, C, D followed by six edge nodes AB, BC, CA, AD, BD, CD. Each edge node lies at the parametric midpoint. Placing it at the arithmetic mean of its endpoints makes that edge straight. Moving it away from the segment gives a parabolic edge. Moving it along the segment also changes the local interpolation. Distinct elements sharing a corner pair must use the same edge node. Mixing four- and ten-node tetrahedra on a common edge requires a transition constraint that this solver does not supply. Either orientation of a valid cell is accepted.

At coordinates (r, s, t), let L = (1 − r − s − t, r, s, t). Corner i has shape Lᵢ(2Lᵢ − 1) and edge ij has shape 4LᵢLⱼ. The reference map is X = Σ Nₐ Xₐ. The solver pulls each shape gradient back through the local reference Jacobian. The default 14-point positive rule integrates degree-five polynomials, including the cubic reference volume determinant. Stiffness for a curved map generally has a rational integrand. Check mesh convergence for strongly curved cells. By default the mass model distributes density times volume equally among the ten nodes. This preserves total mass but approximates rotational inertia and the center of mass. [Consistent mass](CONSISTENT_MASS.md) integrates the degree-seven inertia terms analytically.

The determinant of a quadratic tetrahedron's Jacobian is a cubic over the parent tetrahedron. The solver bounds the entire polynomial by its Bernstein coefficients and subdivides intervals of uncertain sign. This rejects folds between integration points. Reference maps must have a consistent nonzero orientation. The nonlinear solid solve also checks that the current to reference determinant ratio stays above 10⁻¹². The check conservatively rejects unresolved maps after 16 levels or 256 subdivisions. It does not detect overlap of distinct elements. Failed nonlinear increments leave the original state intact.

## Sampling and face loads

Pass an element index and the three barycentric coordinates of B, C and D. Each coordinate must be nonnegative and the sum at most one. At the center all three are 0.25.

- `tetraPoint(model, index, [r, s, t])` returns reference position `rest`, current `position`, `displacement`, `velocity`, interpolation `weights` and reference `gradients`. The arrays follow element connectivity.
- `tetraVolume(model, index, displacement?)` integrates the current volume in m³ or evaluates a trial displacement. Each of the twenty cubic Bernstein basis functions integrates to 1/120, so their determinant coefficients give the volume directly.
- `tetraStressAt(structure, index, coordinates)` returns small strain, Cauchy stress and von Mises stress. `elementStress` samples the parametric center.
- `solidStressAt(solid, index, coordinates, displacement?)` returns the local deformation gradient, volume ratio, first Piola stress and Cauchy stress. The optional trial displacement defaults to the current displacement. The element results from `solidResponse` and `sparseSolidResponse` sample the center. Multiply a center Jacobian by the reference volume only for uniform volume change.
- `tetraFaceForces(model, index, opposite, load)` integrates a dead load on the reference face opposite local corner 0, 1, 2 or 3. Positive pressure points inward. A three-component vector specifies world traction per reference area in Pa. A callback can supply either quantity as a function of reference position. The result contains local xyz nodal forces in N and leaves the model unchanged.

For example, distribute a bending traction on a face whose normal points along x. The callback returns the traction in world coordinates.

```ts
const e = mesh.elements[0]!;
const f = tetraFaceForces(mesh, 0, 0, (x) => [-120 * (x[1]! - 0.5), 0, 0]);
for (const [a, id] of e.nodes.entries())
  for (let j = 0; j < 3; j++) mesh.load[3 * id + j]! += f[3 * a + j]!;
```

Face integration uses a positive seven-point degree-five triangle rule. It integrates constant pressure times the oriented area vector and quadratic shape functions exactly. A general traction magnitude on a curved face can require refinement. A dead pressure retains its original force vectors as the surface deforms. Follower loads and contact are outside this model.

## Analytical verification

The [bending test](../../functions/tests/quadratic-bending.test.ts) splits each cell of a regular 1 m cube into six tetrahedra. Clamp x = 0 and apply the traction above on x = 1. With E = 12000 Pa, ν = 0 and κ = 0.01 m⁻¹, the exact displacement is (−κ x (y − 0.5), κ x² / 2, 0) in SI units. It has a linear axial stress, zero shear, 10 N m bending moment and 0.05 J stored energy. Both interpolation orders use the same boundary integration and a relative PCG tolerance of 10⁻¹⁰.

| Cells per edge | Tetrahedra | Linear maximum error (m) | Quadratic maximum error (m) | Quadratic free axes | Reduced nonzeros |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 6 | 0.004122 | 4.32 × 10⁻¹⁴ | 54 | 1,298 |
| 2 | 48 | 0.002689 | 9.52 × 10⁻¹⁴ | 300 | 12,116 |
| 4 | 384 | 0.001244 | 1.37 × 10⁻¹³ | 1,944 | 101,564 |

Errors are maxima over nodal displacement components in one Bun run. The coarsest quadratic mesh already represents this exact field. The largest mesh has 729 nodes. Quadrature contributions are summed in each 30 × 30 element tangent before assembly into the global sparse matrix.

The [element tests](../../functions/tests/quadratic-tetra.test.ts) check nonuniform energy, force and all 900 tangent entries for the neo-Hookean and Saint Venant–Kirchhoff laws, rigid rotation, adaptive accelerated translation, reversed orientation and pressure work. They also verify two independent solutions.

- With only the x axis of AB free on a straight unit-axis tetrahedron, each squared gradient component of N_AB integrates to 16 V / 10. The axial stiffness is 16 V (λ + 4μ) / 10 = 6400 N/m for the sample material. The lumped mass is 0.05 kg. Dense and sparse linear and hyperelastic modes agree with √128000 / (2π) Hz. Halving the implicit midpoint step doubles the sample count from 8 to 16 to 32 over 5 ms. Both error ratios exceed 3.94, and the initial 0.0032 J is conserved.
- The curved example has X = (r (1 + 0.8 s), s, t) m. Integrating 1 + 0.8 s gives 0.2 m³. For equal stretch a the compressible neo-Hookean law gives P = μ(a − 1/a) + 3λ log(a)/a on each axis. Solving P = −240 Pa predicts the measured stretch. A separate test compares every nodal pressure force to the negative derivative of pressure times volume.

## Chrono 10 convention

The optional `quadraticConvention: 'chrono-10'` under **linear structure options** reproduces the reference stiffness and lumped mass conventions of [ChElementTetraCorot_10 in Chrono 10.0.0](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementTetraCorot_10.cpp). The default is `'isoparametric'`. Use the default to model the actual curvature. The neo-Hookean, Saint Venant–Kirchhoff and pointwise corotational laws always use the physical isoparametric map.

In the native Jacobian the integer expression `1 / 4` vanishes. Relative to the isoparametric derivative this adds the straight corner map. The native gradient is scaled by two and the determinant weight by 1/8. Algebraically this gives the stiffness map obtained by halving every edge node's offset from the arithmetic midpoint. The four integration points permute (0.5854102, 0.1381966, 0.1381966, 0.1381966) with equal weights. The default lumped inertia uses the four-corner volume. Selecting `massModel: 'consistent'` retains the supplied physical geometry for inertia. In a curved cell, a displacement affine in physical space can therefore appear nonuniform to this stiffness law.

The option changes initial stiffness, linear stress recovery and lumped nodal mass, including lumped self-weight. `tetraPoint`, face loading and `element.volume` always use the supplied reference geometry. `element.quadratic.massVolume` reports the volume used for inertia. PhysJS linear structures use a fixed reference frame. For an evolving rotation in a `solid` or `sparse-solid`, select [`material: 'corotational'` and `corotation: 'chrono-10'`](COROTATIONAL_SOLIDS.md#matching-the-chrono-10-corner-frame).

### Independent measurements

An isolated Linux C++ capture used Chrono 10.0.0 with one thread, zero gravity, zero damping and the material above. Run `cd functions && bun test tests/quadratic-tetra-chrono.test.ts` to [replay the measured states](../../functions/tests/quadratic-tetra-chrono.test.ts) with both dense and sparse assembly.

1. The [force fixture](../../functions/tests/fixtures/chrono-quadratic-tetra.csv) provides all reference coordinates X, displacement components u and resisting forces R in node order. For each geometry, initialize a fresh ten-node element. For each of eight paths set the node positions to X + u, call `Update` and negate `ComputeInternalForces`. The first three paths apply symmetric affine displacement gradients. Five others displace only edge nodes. The corner rotation remains the identity.
2. For the [motion fixture](../../functions/tests/fixtures/chrono-quadratic-motion.csv), fix the corners and leave all six edge nodes free. Apply (1, −2, 0.3) N at AB and (0, 0.8, −0.7) N at CD. Use the sparse LU solver. Row 0 of each geometry is a separate `DoStaticLinear` solution. Start again at rest and take 100 steps with `EULER_IMPLICIT_LINEARIZED` at 0.2 ms. Record all 18 free displacements after steps 1, 5, 10, 20, 50 and 100. PhysJS uses backward Euler with sparse tolerances 10⁻¹⁵ absolute and 10⁻¹² relative.

The table gives the largest absolute component differences across both PhysJS paths, rounded up. The two curved cases deliberately separate the effect of moving a single edge node along the segment from changing all six edge positions.

| Geometry | Default force (N) | Default static (m) | Default transient (m) | Chrono convention force (N) | Chrono convention static (m) | Chrono convention transient (m) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Unit axes | 1.395 × 10⁻⁷ | 2.370 × 10⁻¹¹ | 1.970 × 10⁻¹¹ | 7.848 × 10⁻¹¹ | 5.760 × 10⁻¹⁷ | 2.299 × 10⁻¹⁶ |
| Oblique, straight edges | 1.471 × 10⁻⁷ | 2.460 × 10⁻¹¹ | 1.689 × 10⁻¹¹ | 1.082 × 10⁻¹⁰ | 1.033 × 10⁻¹⁶ | 3.436 × 10⁻¹⁵ |
| Shifted AB | 0.969337 | 0.000081995 | 0.000102102 | 8.325 × 10⁻¹¹ | 5.043 × 10⁻¹⁷ | 2.880 × 10⁻¹⁶ |
| Six displaced edges | 1.610803 | 0.000134623 | 0.000435142 | 9.638 × 10⁻¹¹ | 7.327 × 10⁻¹⁷ | 3.431 × 10⁻¹⁶ |

The last geometry has a physical volume of 0.26159947 m³ and a four-corner volume of 1/6 m³. Its nodal mass is 0.07847984 kg by default and 0.05 kg with the Chrono convention. The measurements cover 960 force components and 504 displacement components in the fixed corner frame. They do not establish agreement for arbitrary large rotations, free corners or nonlinear contact.
