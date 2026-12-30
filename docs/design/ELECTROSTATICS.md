# Dielectric electrostatics and floating conductors

A four-node tetrahedral mesh solves for electric potential in linear dielectrics. Use it to find field strength, electrode charge, capacitance, stored energy and the load associated with changing the geometry.

After building PhysJS, run `bun examples/electrostatic.ts`. [The example](../../examples/electrostatic.ts) reads [a two-layer capacitor](../../examples/electrostatic.yaml) with a floating metal foil between the layers. A 120 V drive gives a neutral foil potential of 80 V. Charging the foil by 1 nC changes its potential and the force on the right plate. The ideal small-signal capacitance remains 35.416751 pF.

## Set up a field

```ts
import {
  createSparseElectrostatic,
  solveSparseElectrostatic,
  electrostaticResponse,
} from '@danielsimonjr/physjs';

const field = createSparseElectrostatic({
  nodes: [
    { position: [0, 0, 0] },
    { position: [1, 0, 0] },
    { position: [0, 1, 0] },
    { position: [0, 0, 1] },
  ],
  elements: [{ nodes: [0, 1, 2, 3], relativePermittivity: 6 }],
  electrodes: [
    { nodes: [0, 2, 3], potential: 0 },
    { nodes: [1], charge: 1e-12 },
  ],
});

const report = solveSparseElectrostatic(field);
console.log(report.electrodes[1], electrostaticResponse(field, 0).field);
field.floatingCharge[1] = 0;
solveSparseElectrostatic(field);
```

The single charged point reaches about 0.11294 V. The grounded face supplies −1 pC. To prescribe a point voltage, use a one-node electrode with `potential`. For a dense Cholesky solution, use `createElectrostatic` and `solveElectrostatic`. Both models support version 1 JSON and YAML scenarios via `loadContinuum` and `serializeContinuum`, with `type` set to `electrostatic` or `sparse-electrostatic`.

| Input | Meaning |
| --- | --- |
| Node `position`, `charge` | Position in m and optional externally applied charge in C. |
| Element `nodes` | Four distinct vertices. Either winding is valid. |
| Element `permittivity` or `relativePermittivity` | Specify one. Absolute units are F/m. Relative values multiply `vacuumPermittivity`. Both accept a positive scalar or a symmetric positive definite 3×3 tensor in fixed world axes. |
| Element `chargeDensity` | Optional free volume charge in C/m³. |
| Surface `nodes`, `chargeDensity` | One exterior triangle and a surface charge in C/m². Positive values direct displacement into the dielectric. All other exterior faces are insulating. |
| Electrode `nodes` | A nonempty set of vertices at one potential. Groups must be disjoint. |
| Electrode `potential` or `charge` | Specify either a driven voltage in V or a floating electrode's net charge in C. For an isolated neutral conductor, set `charge: 0`. |

A conductor can electrically connect separate mesh regions. After joining all conductors, every component needs a prescribed voltage. Interior electrode vertices are permitted. Rebuild the system when moving vertices, changing material, rewiring conductors or switching a drive between voltage and charge control.

To change an excitation, edit the corresponding `drivenPotential` or `floatingCharge` entry by electrode index. Leave the other entry zero. The `nodeCharge`, `volumeChargeDensity` and `surfaceChargeDensity` arrays control external sources, in declaration order. Each solve uses the current arrays once. A failed solve leaves the accepted solution and reactions intact.

## Fields, charge conservation and capacitance

The equation is `div(D) = ρ`, where `E = −grad(φ)` and `D = ε E`. Each element contributes `V grad(Ni) · ε grad(Nj)` to the nodal operator. The solver sums shape gradients for vertices belonging to the same conductor. One unknown potential and one total-charge equation represent each floating conductor. Individual points on a conductor can carry different charges, even if its total charge is zero. Volume and surface sources distribute equally among their supporting nodes. The assembled external vector is available through `appliedElectrostaticCharge(field)`.

- `potential` holds accepted absolute voltages. `relativePotential` retains differences to one driven reference in each connected component. Field calculations use those differences so a large common voltage cannot round away small charge-induced changes.
- `electrostaticResponse(field, element)` returns constant `field` in V/m, `displacement` in C/m², `energyDensity` in J/m³ and `energy` in J. Energy density is `E · D / 2`.
- `reaction` contains the charge at each conductor vertex after subtracting external sources. Non-electrode entries are zero. The report sums these values by electrode and returns the total field `energy`, `appliedCharge` and `balance`. Balance is external charge plus all conductor charges, in C. The `residual` is the free charge equation 2-norm, including the floating-charge constraints.
- `electrodeCapacitance(field, options?)` returns the indices of driven electrodes and their Maxwell matrix in F. Entry `Cij` is the derivative of electrode i's charge with respect to voltage j. Each column uses one unit excitation with zero incremental external and floating charge. This calculation preserves the accepted field. The matrix is symmetric up to numerical error, with zero row sums on this closed insulated domain. Select a voltage reference before inverting a reduced matrix.

Dense assembly supports 1,536 potential groups. The sparse path assembles directly into CSR. Both divide the operator and charge equations by the vacuum permittivity for numerical scaling. The exposed group `operator` is in m. Sparse solves use Jacobi-preconditioned conjugate gradients by default. Pass `{ relativeTolerance, absoluteTolerance, preconditioner, maxIterations }` as the optional second argument. The default relative tolerance is 1e−10. Absolute tolerance defaults to zero so even femtocoulomb loads can be resolved. The optional absolute tolerance and `linear` report's residual, right hand side norm and tolerance are in C.

## Geometry loads

`electrostaticForces(field)` returns packed xyz loads in N after the field solve. A vertex receives `V [(E · D / 2) grad(Ni) − E (D · grad(Ni))]` per incident element. This is the derivative of field coenergy under a mesh displacement at prescribed potential. With isolated prescribed charges and a grounded reference it equals the negative derivative of stored energy. The expression holds the assembled external nodal charges and world-axis material tensors fixed.

Sum the loads on an electrode to estimate the force associated with translating that electrode's vertices. Changing area or volume while keeping a source density fixed can introduce additional source work. Resolve the surrounding dielectric and fringing fields when the exterior contribution is important. Interior nodal values are mesh forces, and material interfaces can carry a load. The API returns the vector to the caller and leaves mechanical state unchanged.

This model covers linear, static electrostatics on fixed tetrahedra. It omits dielectric breakdown, nonlinear polarization, conductivity, time-dependent electromagnetic waves, circuit evolution, mechanical feedback and an infinite exterior domain. The example's insulated sides implement the parallel-plate idealization.

## Native reference

An independent Project Chrono 10.0.0 C++ client used `ChContinuumElectrostatics`, `ChNodeFEAxyzP`, `ChElementTetraCorot_4_P`, sparse LU and `DoStaticLinear`. Each driven electrode fixed its vertices at one voltage. The client read the electric field from the negative of `GetPgradient`, multiplied by the dielectric tensor for displacement and integrated `E · D / 2` for energy. Electrode charge is the negative of the assembled native internal force vector minus external nodal charge, summed over the electrode vertices.

The comparison covered 22 independent static solves, 249 node records and 244 element records. The four configurations were a layered capacitor, a charged skew mesh with a tensor dielectric, a three-plate stack and a three-terminal anisotropic block. The [regression fixtures](../../functions/tests/electrostatic-chrono.test.ts) include all 22 system records and selected node and element records.

MathTS supplies the default `electricConstant` of 8.8541878188 × 10⁻¹² F/m. Chrono 10.0.0 uses 8.854187817 × 10⁻¹² F/m for relative permittivity. To repeat its conversion exactly, pass `vacuumPermittivity: 8.854187817e-12`. Absolute tensor and scalar inputs keep their SI values. With the MathTS default, mixing absolute and relative materials produced peak differences of 3.62 × 10⁻⁸ V and 4.52 × 10⁻⁵ V/m across the same controls.

| Peak absolute difference with Chrono's vacuum value | Dense | Sparse default | Sparse relative tolerance 1e−13 |
| --- | ---: | ---: | ---: |
| Nodal potential, V | 2.28 × 10⁻¹³ | 4.64 × 10⁻¹⁰ | 2.28 × 10⁻¹³ |
| Field component, V/m | 2.62 × 10⁻¹⁰ | 1.64 × 10⁻⁶ | 4.44 × 10⁻¹⁰ |
| Electrode charge, C | 3.31 × 10⁻²⁴ | 9.42 × 10⁻²¹ | 4.97 × 10⁻²⁴ |
| Field energy, J | 8.48 × 10⁻²² | 8.48 × 10⁻²² | 8.48 × 10⁻²² |
| Maxwell matrix entry, F | 6.47 × 10⁻²⁶ | 6.84 × 10⁻²³ | 7.76 × 10⁻²⁶ |

For the two three-terminal geometries, native unit drives supplied independent capacitance columns. At voltages of −4, 47.5 and 120 V, the comparison then replaced each prescribed potential in turn with the corresponding measured total charge. PhysJS recovered the six voltages within 1.57 × 10⁻¹³ V using the native constant.

The 80 × 30 mm capacitor used two layers 0.8 and 1.2 mm thick. Permittivity was relative 2 in the left layer and absolute 6 times Chrono's vacuum value in the right. At 120 V a central difference of two native energies for right-plate offsets of ±10 nm predicted −70.833502533 μN. The PhysJS nodal force sum gave −70.833502536 μN, a relative difference of 4.57 × 10⁻¹¹. These floating-electrode and load checks use native voltage solutions as inverse and finite-difference controls. Chrono did not solve the floating constraint or directly report the mechanical force in these experiments.
