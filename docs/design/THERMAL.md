# Heat conduction and thermal expansion

Use a four-node tetrahedral mesh to predict transient or equilibrium temperatures, heat transfer through a part and the resulting small-strain distortion. Each node carries one scalar temperature. Positions are fixed in the reference configuration.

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
| Node `position`, `temperature` | World coordinates in m and initial temperature in K or °C. Use one temperature scale throughout. |
| Node `fixed`, `capacity`, `load` | Prescribe the initial temperature, add point capacity in J/K, inject power in W. Each is optional. |
| Element `conductivity` | Positive scalar or symmetric positive definite 3×3 tensor in world axes, W/(m K). |
| Element `density`, `specificHeat`, `generation` | Positive density in kg/m³ and heat capacity in J/(kg K), optional heating in W/m³. |
| Boundary `nodes`, `flux` | Three exterior node indices and optional inward heat flux in W/m². |
| Boundary `convection`, `ambient` | Positive surface heat transfer coefficient in W/(m² K) and fluid temperature. Specify both together. |

A boundary may combine specified flux and convection. Omitted faces are insulated. Supply each exterior face at most once, in either winding. Negative loads, generation and prescribed flux remove heat. Geometry, conductivity, heat capacity, convection coefficients and the constrained node set stay constant. Change `field.load`, `generation`, `flux` and `ambient` before each solve in the corresponding node, element or boundary order. Change `prescribed` on fixed nodes to impose a new target. Leave free entries zero. Keep the prior accepted `temperature` intact for a transient solve so it can account for heating by moving temperature constraints.

The dense solver uses Cholesky with up to 1,536 nodes. The sparse path assembles directly into CSR and uses preconditioned conjugate gradients. Supply iterative controls to `solveSparseThermal(field, options)` or `stepSparseThermal(field, dt, method, options)`. Residual tolerances apply to the free equations in W. The `linear` report gives the iteration count, nonzeros and checked residual. Each connected component needs a fixed temperature or a convective face for steady conduction. Insulated components are valid in transient runs. Failed steps preserve time, temperatures, rates and reactions.

## Equations and diagnostics

In the equation `C dT/dt + K T = Q + R`, each tetrahedron contributes `V grad(Ni) · D grad(Nj)` to conductance. The default `capacityModel: 'lumped'` assigns each corner one quarter of the element capacity `ρ c V`. Choose `'consistent'` for `Cij = ρ c V (1 + δij)/20`. Extra point capacities always go on the diagonal. A convective face contributes `h A (1 + δij)/12` to conductance and `h A Tambient/3` to each of its three nodal inputs. Volumetric generation and prescribed face flux also divide equally among their supporting nodes.

The default `'backward-euler'` scheme evaluates conductance at the end temperature. Pass `'crank-nicolson'` for the average of start and end temperatures. Forcing stays constant over a step, so sample smooth time-dependent sources at the midpoint for second-order accuracy. Abrupt transients can oscillate under Crank–Nicolson or consistent capacity. Resolve sharp changes with smaller steps. Both methods retain the off-diagonal capacity terms for changes in fixed temperature.

- `thermalResponse(field, element)` gives the mean temperature, world gradient in K/m and Fourier heat flux vector `−D grad(T)` in W/m².
- `thermalPower(field)` evaluates the present nodal applied, convective and internal conduction powers in W. Internal contributions sum to zero.
- `thermalEnergy(field, datum)` gives sensible heat in J relative to a uniform datum. The report's `energy` uses zero on the selected scale.
- `field.rate` gives step-average rates in K/s. Positive `field.reaction` means a thermostat supplies heat. Reactions include the storage term and any loads acting on the constrained nodes.
- The solve report returns `balance = storagePower − appliedPower − convectionPower − reactionPower` in W at the scheme's evaluation temperature. Its `residual` is the free nodal power residual norm.

## Transfer to a structural mesh

Create an ordinary dense or sparse linear structure with the same positions, element order and four-node connectivity. Pass `{ coefficient, referenceTemperature }` as the expansion data. Each property accepts a scalar or an array with one value per element. The linear coefficient is in 1/K.

- `solveThermoelastic(part, field, expansion, options?)` solves structural equilibrium at the current temperature. The ordinary structural load remains intact across repeated calls.
- `stepThermoelastic(part, field, dt, expansion, { thermal, structure })` advances both clocks by backward Euler. Begin with synchronized times. The optional final object supplies separate iterative solver options. The thermal state advances first in a trial buffer. The structural solve uses the end temperature and both models commit only after success.
- `thermalExpansionLoad(part, field, expansion)` returns just the equivalent nodal force vector. Each element contributes `V (3λ + 2μ) α (Tmean − Tref) grad(Ni)`. The mean integrates a linear temperature field exactly against constant shape gradients.
- `thermoelasticStress(part, field, element, expansion, [b,c,d])` evaluates total strain, isotropic thermal strain, elastic strain and corrected stress at barycentric coordinates of nodes B, C, D. The default point is the centroid. Use this for a heated part because the ordinary structural stress function assumes zero thermal strain.

This is one-way coupling. Mechanical work and dissipation do not heat the field. Material properties are independent of temperature. The implementation omits radiation, phase changes, fluid transport, thermal contact across separate meshes, remeshing and finite-strain or plastic thermal expansion. Shared nodes conduct continuously across material interfaces.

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
