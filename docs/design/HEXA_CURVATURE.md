# Hexahedral bricks with free curvature

Use `curvature: true` on a [hexahedron](HEXAHEDRA.md) to give the element nine internal coordinates for bending. The model follows the shape functions of Project Chrono's ChElementHexaANCF_3813_9. Each internal coordinate participates in equilibrium and dynamics with its own inertia, support reaction and virtual work. Corner connectivity still takes eight vertex indices.

Run `bun run build` followed by `bun examples/hexa-curvature.ts`. The [example](../../examples/hexa-curvature.ts) applies an end moment to a one-metre cantilever. One ordinary brick predicts 0.0980 mm of tip displacement. With curvature enabled the same mesh gives 5 mm at the tip and 1.25 mm at midspan, the analytical values.

## Inputs and state

All dense and sparse `structure`, `solid`, `plastic` and `finite-plastic` models accept the same option. Omit it or set it to `false` for ordinary trilinear behavior. In version 1 [JSON and YAML](CONTINUUM.md), add the field to individual elements. For example, use the following entry in the `elements` array of the [clamped cube](HEXAHEDRA.md#mesh-and-input) and select `material: stvk` without a `corotation` field to use Green–Lagrange strain.

```yaml
- type: hexa
  nodes: [0, 1, 2, 3, 4, 5, 6, 7]
  young: 2700
  poisson: 0.24
  density: 2.7
  curvature: true
```

To restrain or load selected internal components, replace `true` with a `HexaCurvature` object. Both arrays are optional. Each has nine entries grouped by derivative along the local r, s and t axes, with world x, y and z components in each group. The example below allows only the z component along r to move and gives it a generalized load of 0.1 N m².

```yaml
curvature:
  fixed: [true, true, false, true, true, true, true, true, true]
  load: [0, 0, 0.1, 0, 0, 0, 0, 0, 0]
```

Use `hexaCurvature(model, elementIndex)` to access live typed-array views. For each of `rr`, `ss` and `tt`, `value` contains the three second derivatives in m⁻¹ and `rate` contains their time derivatives in m⁻¹ s⁻¹. The corresponding `load` and `reaction` are in N m². For prescribed motion in a plasticity model, set fixed components in `model.prescribed` starting at the returned `offset`. Free components must have zero prescribed targets. Fixed corner constraints apply only to vertex positions. Constrain curvature separately if required.

```ts
const local = hexaCurvature(model, 0);
local.rr.load[2] = 0.1;
solveSparseSolid(model);
console.log(local.rr.value[2], local.tt.reaction[0]);
```

All vertex indices retain their original meaning. The model appends three vector slots per enabled element, in element order, to the displacement, velocity, load, reaction and reference buffers. Each enhanced element's assembled `nodes` lists eight corners followed by its three internal slots. The `curvatureOffset` field is the global scalar index of the first added component. The three extra reference vectors are zero. The dense limit of 512 vector slots includes these slots.

## Interpolation, loads and inertia

Let ξ denote a natural coordinate in [−1,1], L its corresponding reference edge length and c the world vector of second derivatives of position with respect to distance along this axis. Each axis contributes a term to the trilinear displacement

```text
u_extra = Σ B(ξ, L) c
B(ξ, L) = L² (ξ² − 1) / 8
∂B/∂ξ = L² ξ / 4
```

These shape functions vanish at all vertices. A rigid translation acts on positions only. A rigid rotation also rotates each curvature vector. For a check on angular equilibrium, sum both x × f at the corners and c × b on the three curvature slots, where b is the conjugate generalized force. The extra terms can carry torque.

- `hexaPoint` interpolates the complete field and returns eleven weights and gradients. Only the first eight weights are dimensionless and sum to one. The last three have units of m².
- `hexaFaceForces` integrates all eleven weights against a dead traction or pressure. Its 33 entries include the nine curvature loads. Scatter using the assembled connectivity as in [face loads](HEXAHEDRA.md#face-loads-and-fields).
- `hexaStressAt` and `solidStressAt` evaluate the local gradients. The curvature contribution to the gradient vanishes at the parametric center. Sample other points for bending stress. Plasticity retains eight independent integration histories and the additional zero-weight center diagnostic.
- `hexaVolume` integrates the signed determinant after checking local orientation. The deformed determinant can have degree three along each axis. A 4 × 4 × 4 sample grid gives its tensor Bernstein coefficients. Subdivision tests positivity between samples, with the same rejection bounds as the [ordinary element](HEXAHEDRA.md#geometry-checks-and-limits).

The full mass matrix couples translation to curvature and curvature to curvature. Enabling any curvature element selects `massModel: 'consistent'` for the entire mesh. Explicit lumping is rejected. The `mass` array tracks physical vertex mass, with zero entries for internal slots. For constant gravity the solver multiplies the mass matrix by the vector of vertex accelerations and zero curvature accelerations. This gives nonzero generalized gravity loads because the shape functions have nonzero mean.

For an affine brick of mass m, the diagonal inertia of curvature in direction i is m Lᵢ⁴/120. Coupling to each vertex is −m Lᵢ²/96 and coupling to another curvature component in direction j on the same Cartesian axis is m Lᵢ² Lⱼ²/144. The 3 × 3 × 3 mass rule integrates these products exactly. The eight force integration points follow the native rule. For a unit cube with only the axial rr component free and ν = 0 the linear angular frequency is √(10 E/ρ). The [tests](../../functions/tests/hexa-curvature.test.ts) check both dense and sparse eigenvalues. For the same restraint with Saint Venant–Kirchhoff elasticity, the quadrature gives a generalized resisting force E(k/12 + k³/288) at curvature k. Static and backward Euler tests check that relation with the coupled inertia.

## Pure bending and shear locking

Take a unit-length cantilever along X, width 0.2 m and depth h centered on z = 0. Use E = 2700 Pa and ν = 0. Clamp the four base corners and apply traction (−Eκz, 0, 0) at the free end with κ = 0.01 m⁻¹. The linear elastic solution is uₓ = −κxz and u_z = κx²/2. The shear strain vanishes as the two spatial derivatives cancel. The new rr coordinate represents the second derivative of u_z exactly.

For n equal ordinary bricks, the transverse displacement is linear inside each cell. Its slope equals the mean end rotation. The remaining shear contributes excess energy in the ratio 1/(2n²h²) to pure bending energy. The predicted deflection as a fraction of the exact value is therefore 1/(1 + 1/(2n²h²)). At h = 0.1 m the measured tip deflections were

| Bricks along X | Ordinary (mm) | With curvature (mm) |
| ---: | ---: | ---: |
| 1 | 0.098039 | 5.000000 |
| 2 | 0.370370 | 5.000000 |
| 4 | 1.212121 | 5.000000 |
| 8 | 2.807018 | 5.000000 |

Over 24 meshes with n = 1, 2, 4 or 8 and h = 1, 0.5, 0.2, 0.1, 0.05 or 0.02 m, the largest relative error with curvature was 1.54 × 10⁻⁹. This patch check covers a linear pure end moment with zero Poisson coupling. Other load cases require convergence checks.

## Measurements against Project Chrono 10.0.0

An external C++ client created eight ChNodeFEAxyz corners and one ChNodeFEAcurv per brick. It used ChElementHexaANCF_3813_9 with GreenLagrange strain, E = 2700 Pa, ν = 0.24, ρ = 2.7 kg/m³ and no damping. Cases were a unit cube, a 1.4 × 0.48 × 0.31 m brick and that same brick after applying the reference rotation vector (0.61, −0.27, 1.14) rad. Four imposed configurations per shape covered rest, rigid motion, nonuniform curvature and a rotated deformed state. The resistance compared here is the negative of ComputeInternalForces.

For dynamics clamp corners 0, 3, 4 and 7. Release the remaining vertices and all nine curvature coordinates. At corner i use force (0.24−0.09z, −0.11+0.12y, 0.27−0.035i) N with y,z the unit-cube indices before scaling or rotating. Use 9 positive steps, 5 unloaded, 9 reversed and 9 unloaded. Set gravity to zero. Each step uses 3 ms implicit Euler. Chrono used sparse LU, 45 iterations maximum, relative tolerance 10⁻¹¹ and absolute tolerance 10⁻¹³. PhysJS used sparse Saint Venant–Kirchhoff solids with both tolerances 10⁻¹¹.

| Peak absolute discrepancy | Vertices | Curvature coordinates |
| --- | ---: | ---: |
| Internal force, 12 configurations | 9.26 × 10⁻¹³ N | 8.75 × 10⁻¹⁴ N m² |
| Gravity loads for (0.21, −0.52, −0.73) m/s² | 2.50 × 10⁻¹⁶ N | 8.33 × 10⁻¹⁷ N m² |
| Motion, 384 vertex and 288 curvature vectors | 3.61 × 10⁻¹³ m | 1.43 × 10⁻¹² m⁻¹ |
| Rates at those same instants | 1.33 × 10⁻¹¹ m/s | 2.08 × 10⁻¹⁰ m⁻¹ s⁻¹ |

The ordinary brick with consistent mass differed from the native free-curvature trajectory by up to 6.372 mm and 0.285 m/s.

**Tangent distinction.** Apply the direction duᵢ = cos(0.193(i+1)) in the corresponding SI units, indexing from zero. On both axis-aligned reference cells, the difference between PhysJS K du and ComputeKRMmatricesGlobal applied to du was below 6 × 10⁻¹² in all components. On the rotated reference cell the discrepancy reached 64.37 N and 4.286 N m². Centered differences of native resistance with perturbations ±2 × 10⁻⁶ du reached the same discrepancy against the native matrix. Against PhysJS K du those differences were at most 4.24 × 10⁻⁷ N and 3.18 × 10⁻⁸ N m² across all shapes. PhysJS retains the analytic force derivative. Solver iteration counts can therefore differ.

**Plasticity control.** A second native client prescribed all 33 coordinates on a unit cube. The [Hencky Drucker–Prager experiment](HEXAHEDRA.md#project-chrono-1000) used the same 24 paths with additional nonzero curvature. For k = 0 and k = 1, prescribe the corner displacement at (x,y,z) as t times (0.94y−0.2x+k(0.25yz−0.12xyz), −0.5z+0.22kxz, −0.1z+0.08x−0.37kxy). Also set the three curvature vectors to t times (−0.11, 0.42, −0.67), (−0.30, 0.26, 0.38) and (0.51, −0.17, −0.41). Advance t through (0.02, 0.1, 0.2, 0.31, 0.24, 0.07, −0.08, −0.22, −0.12, 0), retaining the integration histories.

The peak difference over 7,920 force components was 8.90 × 10⁻¹³ N and 3.98 × 10⁻¹³ N m² with `forceVolume: 'current'`. This native weighting is nonconservative. The default reference-volume force convention differed by up to 12.76 N and 3.612 N m². The prescribed comparison leaves free plastic trajectories unverified against Chrono.

## Limits

Use affine reference parallelepipeds with zero initial curvature. The constructor checks corner consistency to 10⁻¹⁰ times the shortest edge. For general warped reference shapes use the ordinary brick. On affine cells, the extra gradients have zero mean, preserving constant stress patches. The modes are local to each element and can give different displacements in the interiors of neighboring faces. Shared corners remain continuous. Use care when sampling fields across element boundaries or imposing conditions over whole faces.

The enhancement addresses bending shear locking in the tested cases. It has no mixed pressure variable or general guarantee against volumetric locking near incompressibility. Finite-strain force integration uses eight stations and can underintegrate higher powers. The nonlinear and adaptive solvers use numerical norms containing both translations and curvature coordinates. Choose tolerances for both scales, especially for thin cells and stiff high-frequency internal modes. Native comparisons here exclude structural strain-rate damping, precurved reference shapes and contact.
