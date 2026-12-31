# Heat conduction and thermal expansion

Use tetrahedral (`tet4`, `tet10`), hexahedral (`hex8`, `hex20`), or 1D axial `truss` meshes to predict transient or equilibrium temperatures, heat transfer through a part, and the resulting small-strain thermoelastic distortion. Each node carries one scalar temperature. Positions are fixed in the reference configuration.

Run `bun examples/thermal.ts` after building PhysJS. [The example](../../examples/thermal.ts) reads [an aluminum tetrahedron](../../examples/thermal.yaml), adds internal heating, surface flux and convection, and computes its quasi-static expansion. After 60 one-second steps the mean temperature is 302.448475 K and the x tip has moved 21.731493 μm. At equilibrium these become 303.872686 K and 25.007178 μm. This one-element illustration has constant strain, so refine the mesh before using peak local stresses for design.

## Create and drive a field

```ts
import {
  createSparseThermal,
  stepSparseThermal,
  solveSparseThermal,
  thermalResponse,
} from '@danielsimonjr/physjs';

const field = createSparseThermal({
  nodes: [
    { position: [0, 0, 0], temperature: 312, fixed: true },
    { position: [1, 0, 0], temperature: 300 },
    { position: [0, 1, 0], temperature: 300, load: 2 },
    { position: [0, 0, 1], temperature: 300 },
  ],
  elements: [{ nodes: [0, 1, 2, 3], conductivity: 6, density: 3, specificHeat: 8 }],
});

const first = stepSparseThermal(field, 0.1);
console.log(first.balance, field.temperature[2], thermalResponse(field, 0).flux);
field.load[2] = 0;
field.prescribed[0] = 305;
solveSparseThermal(field);
```

The first step raises node 2 to 301.272727 K. After removing its heater and changing the thermostat, the steady solve brings all four nodes to 305 K, clears their rates and preserves the clock. Dense models use `createThermal`, `stepThermal` and `solveThermal`. The version 1 continuum scenario types are `thermal` and `sparse-thermal`. Both use the same options through `loadContinuum` and `serializeContinuum` in JSON and YAML. Scenarios describe initial data.

| Quantity | Definition |
| --- | --- |
| Node `position`, `temperature` | World coordinates in m and initial temperature in K or °C. Use one temperature scale throughout; two-way coupling requires `absoluteTemperature` in K. |
| Node `fixed`, `capacity`, `load` | Prescribe the initial temperature, add point capacity in J/K, inject power in W. Each is optional. |
| Element `type`, `order`, `area` | `'tetra'` (default, `order: 1` for 4-node `tet4` or `order: 2` for 10-node `tet10`), `'hexa'` (`order: 1` for 8-node `hex8` or `order: 2` for 20-node `hex20`), or `'truss'` (2-node axial bar with cross-sectional `area` in m²). |
| Element `conductivity` | Positive scalar or symmetric positive definite 3×3 tensor in world axes (scalar for `truss`), W/(m K). |
| Element `density`, `specificHeat`, `generation` | Positive density in kg/m³ and heat capacity in J/(kg K), optional heating in W/m³. |
| Boundary `nodes`, `area`, `flux` | Exterior face nodes (`tri3` on `tet4`, `tri6` on `tet10`, perimeter-ordered `quad4` on `hex8`, `quad8` on `hex20`, or 1-node `truss` end cap with `area`) and optional inward heat flux in W/m². |
| Boundary `convection`, `ambient` | Positive surface heat transfer coefficient in W/(m² K) and fluid temperature. Specify both together. |

A boundary may combine specified flux and convection. Omitted faces are insulated. Supply each exterior face at most once, in either winding. Negative loads, generation and prescribed flux remove heat. Geometry, conductivity, heat capacity, convection coefficients and the constrained node set stay constant. Change `field.load`, `generation`, `flux` and `ambient` before each solve in the corresponding node, element or boundary order. Change `prescribed` on fixed nodes to impose a new target. Leave free entries zero. Keep the prior accepted `temperature` intact for a transient solve so it can account for heating by moving temperature constraints.

The dense solver uses Cholesky with up to 1,536 nodes. The sparse path assembles directly into CSR and uses preconditioned conjugate gradients. Supply iterative controls to `solveSparseThermal(field, options)` or `stepSparseThermal(field, dt, method, options)`. Residual tolerances apply to the free equations in W. The `linear` report gives the iteration count, nonzeros and checked residual. Each connected component needs a fixed temperature or a convective face for steady conduction. Insulated components are valid in transient runs. Failed steps preserve time, temperatures, rates and reactions.

## Equations and diagnostics

In the equation `C dT/dt + K T = Q + R`, each 3D element integrates `∫ ∇Ni · D ∇Nj dV` into conductance (and `k A / L` for 1D `truss` bars). For linear-only meshes (`tet4`, `hex8`, `truss`), `capacityModel` defaults to `'lumped'` (diagonal shares summing to `ρ c V`); pass `'consistent'` for the full mass matrix `Cij = ∫ ρ c Ni Nj dV`. Whenever a mesh contains any order-2 element (`tet10` or `hex20`), `capacityModel` defaults to `'consistent'` for the whole mesh, and requesting `'lumped'` throws because quadratic shape functions have negative corner integrals and require the consistent capacity matrix for uniform heating and energy consistency. Extra point capacities always go on the diagonal. Convective boundaries integrate `∫ h Ni Nj dΓ` into conductance and `∫ h Tambient Ni dΓ` into nodal inputs (`h A` on 1-node truss end caps); volumetric generation and prescribed flux use the matching consistent shape weights `∫ Ni dV` and `∫ Ni dΓ`. Linear boundary faces (`tri3`/`quad4`) are rejected on quadratic parent volumes (`tet10`/`hex20`), and non-convex (bow-tie) `quad4` faces are rejected.

The default `'backward-euler'` scheme evaluates conductance at the end temperature. Pass `'crank-nicolson'` for the average of start and end temperatures. Forcing stays constant over a step, so sample smooth time-dependent sources at the midpoint for second-order accuracy. Abrupt transients can oscillate under Crank–Nicolson or consistent capacity. Resolve sharp changes with smaller steps. Both methods retain the off-diagonal capacity terms for changes in fixed temperature.

- `thermalResponse(field, element)` gives the mean temperature, world gradient in K/m and Fourier heat flux vector `−D grad(T)` in W/m².
- `thermalPower(field)` evaluates the present nodal applied, convective and internal conduction powers in W. Internal contributions sum to zero.
- `thermalEnergy(field, datum)` gives sensible heat in J relative to a uniform datum. The report's `energy` uses zero on the selected scale.
- `field.rate` gives step-average rates in K/s. Positive `field.reaction` means a thermostat supplies heat. Reactions include the storage term and any loads acting on the constrained nodes.
- The solve report returns `balance = storagePower − appliedPower − convectionPower − reactionPower` in W at the scheme's evaluation temperature. Its `residual` is the free nodal power residual norm.

## Transfer to a structural mesh

Create a dense or sparse linear structure with the same physical node positions, element order, and matching element types (`tet4`, `tet10`, `hex8` including `curvature: true`, `hex20`, or `truss` with matching `area`; `enhancedStrain` hexahedra are rejected). You can also bundle both meshes together via `createThermoelastic` / `createSparseThermoelastic` (or version 1 continuum scenarios `thermoelastic` / `sparse-thermoelastic`). Pass `{ coefficient, referenceTemperature }` as the expansion data. Each property accepts a scalar or an array with one value per element. The linear coefficient is in 1/K.

- `solveThermoelastic(part, field, expansion, options?)` solves structural equilibrium at the current temperature. The ordinary structural load remains intact across repeated calls.
- `stepThermoelastic(model, dt, options?)` and `stepThermoelastic(part, field, dt, expansion, options?)` advance both clocks with configurable `thermalIntegrator` and `structureIntegrator` (both default to `'backward-euler'`). Passing a bundled `Thermoelastic` / `SparseThermoelastic` model uses its stored `coupling` and `absoluteTemperature` automatically. Begin with synchronized times; both states commit atomically only after full convergence.
- `thermalExpansionLoad(part, field, expansion)` returns the equivalent nodal expansion force vector (`E A α ΔT_mean` on trusses and `∫ (3λ + 2μ) α (T − Tref) ∇Ni dV` on 3D solids).
- `thermoelasticDissipation(part, field, velocity, expansion, absoluteTemperature)` evaluates the Gough–Joule nodal thermal power `q = −T0 L^T v` in W (cooling in extension, heating in compression for `α > 0`). `absoluteTemperature` is required in K (finite and `> 0`), as a scalar or per-element array.
- `thermoelasticStress(part, field, element, expansion, coordinates?)` evaluates total strain, isotropic thermal strain, elastic strain, and corrected Cauchy stress on 3D `tetra`/`hexa` elements; `thermoelasticElementStress(...)` covers `truss` (using the same element-mean `ΔT` as the thermal load), `tetra`, and `hexa`. Use these for heated parts because ordinary structural stress assumes zero thermal strain.

One-way coupling (`coupling: 'one-way'`, the default) advances the thermal field first and applies the resulting thermal expansion load to the structure without mechanical heating, and does not require `absoluteTemperature`. Two-way coupling (`coupling: 'two-way'`) adds Gough–Joule dissipation `q = −T0 L^T v` and solves the coupled nonlinear step via Aitken-accelerated fixed-point iteration with atomic rollback on non-convergence; it requires a positive finite `absoluteTemperature` in kelvin (validated at construction in `createThermoelastic` / `createSparseThermoelastic` and on every two-way `stepThermoelastic` call). Material properties remain independent of temperature, and the implementation omits radiation, phase changes, fluid transport, thermal contact across separate meshes, remeshing, and finite-strain or plastic thermal expansion. Shared nodes conduct continuously across material interfaces.

## Reference checks

A standalone C++17 client against Project Chrono 10.0.0 used `ChNodeFEAxyzP`, `ChContinuumThermal`, `ChElementTetraCorot_4_P`, sparse LU and `EULER_IMPLICIT_LINEARIZED`. It read the capacity matrix via `ComputeKRMmatricesGlobal(R,0,1,0)`, internal powers via `ComputeInternalForces` and gradients via `GetPgradient`. The native client supplied generation and flux as equivalent nodal powers. It recovered fixed-node reactions by negating internal plus applied power at stationary thermostats, and formed Fourier flux from the native gradient and conductivity.

Four experiments ran to 1.2 s at step sizes 0.1, 0.05 and 0.025 s, sampled every 0.1 s. They covered an insulated tetrahedron, a fixed-temperature tetrahedron with a changing heater, a skew two-tetrahedron mesh with anisotropy and a heater switch, and a two-material slab. The three constrained cases also used `DoStaticLinear()` with the initial load. The [native regression](../../functions/tests/thermal-chrono.test.ts) checks 186 captured rows covering the latter two geometries, including before and after heater removal. The external comparison used all 921 nodal and 591 element rows for each solver.

| Maximum absolute discrepancy | Dense | Sparse |
| --- | ---: | ---: |
| Temperature, K | 1.14 × 10⁻¹³ | 1.14 × 10⁻¹³ |
| Temperature rate, K/s | 1.93 × 10⁻¹³ | 2.09 × 10⁻¹³ |
| Thermostat power, W | 5.33 × 10⁻¹³ | 5.33 × 10⁻¹³ |
| Gradient component, K/m | 1.99 × 10⁻¹³ | 1.99 × 10⁻¹³ |
| Flux component, W/m² | 1.63 × 10⁻¹² | 1.63 × 10⁻¹² |

The slab's two resistances give `28/(0.4/4 + 0.6/12) = 186.666667 W` through 1 m² and an interface temperature of 302.333333 K. The native comparisons use the measured lumped capacity and backward Euler. Independent tests check consistent capacity, convection, time convergence, free and constrained expansion and a heated single-degree oscillator. For `T = 300 + x(1−x)` in a unit cube with conductivity 6 and generation 12, refining 48 tetrahedra to 384 reduced maximum centroid temperature error from 0.0625 to 0.015625 K and flux component error from 1.5 to 0.75 W/m².
