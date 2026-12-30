# Fully parameterized ANCF shells

This guide covers the default four-node 3443 family. Use the [eight-node 3833 shell](ANCF_SHELL_3833.md) for edge nodes and independent second derivatives through the thickness. For a three-dimensional mesh with eight corner nodes per cell, see [ANCF bricks](ANCF_BRICKS.md). The [3423 shell](ANCF_SHELL_3423.md) uses a bilinear surface, assumed natural strains and five enhanced modes per layer.

Use `ancf-shell` or `sparse-ancf-shell` for initially curved, laminated quadrilaterals with deformable thickness. The absolute nodal coordinate formulation (ANCF) uses position and three independent material gradients at each corner. Through-thickness stretch, transverse shear and gradient inertia participate in equilibrium. This is useful when thickness compression, eccentric laminates or transient section stresses matter. See [director shells](SPATIAL_SHELLS.md) for rotating unit directors, follower pressure and damageable interfaces.

## A loaded strip

Run `bun run build` followed by `bun examples/ancf-shell.ts`. The example clamps one end of a curved two-panel strip and loads the top surface at the free end. Its nominal radius is 1/0.65 m, width is 0.42 m and the two plies are 18 and 42 mm thick. The laminate center is 9 mm above the nodal surface. Under (0.25, 0, 0.9) N the low-Y tip rises 3.93674 mm and the supports carry −0.90000 N in Z. At the interface below and above the first panel center the spatial von Mises stresses are 815.17 and 589.78 Pa. After four 6 ms implicit steps without the force the tip remains 3.89717 mm above its reference position.

The following single-panel setup also works as a version 1 `loadContinuum` YAML scenario.

```yaml
version: 1
type: sparse-ancf-shell
options:
  nodes:
    - position: [0, 0, 0]
      gradientX: [1, 0, 0]
      gradientY: [0, 1, 0]
      gradientZ: [0, 0, 1]
      fixed: [true, true, true, true, true, true, true, true, true, true, true, true]
    - position: [1, 0, 0]
      gradientX: [1, 0, 0]
      gradientY: [0, 1, 0]
      gradientZ: [0, 0, 1]
      load: [0, 0, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    - position: [1, 0.42, 0]
      gradientX: [1, 0, 0]
      gradientY: [0, 1, 0]
      gradientZ: [0, 0, 1]
      load: [0, 0, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    - position: [0, 0.42, 0]
      gradientX: [1, 0, 0]
      gradientY: [0, 1, 0]
      gradientZ: [0, 0, 1]
      fixed: [true, true, true, true, true, true, true, true, true, true, true, true]
  elements:
    - nodes: [0, 1, 2, 3]
      lengthX: 1
      lengthY: 0.42
      layers:
        - { thickness: 0.06, density: 1200, young: 2100000, poisson: 0.26 }
```

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseAncfShell,
  ancfShellPoint,
  stepAdaptive,
} from '@danielsimonjr/physjs';

const strip = loadContinuum(readFileSync('panel.yaml', 'utf8'), 'yaml');
if (strip.type !== 'sparse-ancf-shell') throw new Error('Expected a sparse ANCF shell');
solveSparseAncfShell(strip, { steps: 3 });
const tip = ancfShellPoint(strip, 0, 1, 0, 1);
console.log(tip.position, tip.cauchyVonMises);
strip.load.fill(0);
stepAdaptive(strip, 0.001);
```

## Coordinates, constraints and loads

Supply the four corner indices in order (−,−), (+,−), (+,+), (−,+) in the material X and Y chart. Use positive nominal material intervals `lengthX` and `lengthY` in metres. These determine the scaling of gradient degrees of freedom. All incident panels must use compatible surface coordinates and the same material directions at a shared corner. A folded crease or a seam with discontinuous gradients requires a separate representation.

Each block of twelve coordinates consists of position in metres followed by dimensionless `gradientX`, `gradientY` and `gradientZ` vectors, all in world axes. These are derivatives of the reference placement with respect to material distances. For a curved strip parameterized by arc length, use the unit tangent as `gradientX`. Use this same order for `fixed`, `load`, `velocity`, `prescribed` and the model arrays. Prescribed values are changes from rest on constrained coordinates. A full clamp fixes all twelve values. Position forces use N and generalized gradient forces use N m. `ancfShellMoment(shell, node, shell.reaction)` sums the couples of those three gradient forces about that node. Include the moment of the translational reaction when reducing to an external origin.

`ancfShellPointLoad(shell, panel, xi, eta, zeta, force)` returns the generalized load for a fixed world force acting on a material point. It includes all gradient terms required by virtual work. Add its entries to `shell.load` to retain any existing loads such as gravity. The three normalized coordinates range from −1 to +1. For example, (1, 0, 1) is the center of the positive-X edge on the positive-Z face.

## Materials and integration

Supply `layers` from negative to positive Z. Each ply has positive `thickness` in metres and `density` in kg/m³, an optional `angle` in radians, and either `young` and `poisson` or `orthotropic` with `young1`, `young2`, `young3`, `poisson12`, `poisson13`, `poisson23`, `shear12`, `shear13`, `shear23`. Use Pa for the moduli. The three-dimensional reciprocal compliance must be positive definite.

With the default `formulation: 'section'`, the local X tangent and the normal to the reference X–Y tangents define the material frame at each station. Positive angles turn local X toward local Y about that normal. The physical center of the entire stack lies at `midsurfaceOffset` from the nodal surface along the interpolated thickness gradient. Each ply fills its own thickness interval without gaps or overlaps.

The interpolation blends cubic Hermite curves from each pair of opposite edges, subtracts the common bilinear position field and adds the bilinear through-thickness gradient times signed material depth. The deformed and initial mappings give the deformation gradient F. Green strain E = (FᵀF − I)/2 drives a three-dimensional St Venant–Kirchhoff material. Optional `alphaDamp` in seconds adds the ply's Kelvin–Voigt contribution, giving second Piola–Kirchhoff stress S = C (E + alphaDamp dE/dt). The solver differentiates the strain rate with respect to both positions and velocities. Model-wide `damping` separately scales the mass matrix.

| Quantity | Default integration per ply | `integration: 'full'` |
| --- | --- | --- |
| Resistance and tangent | 4 × 4 × 2 | 7 × 7 × 3 |
| Mass and gravity | 7 × 7 × 3 | 7 × 7 × 3 |

The mass integrand has polynomial degrees at most (12, 12, 4). The higher order rule integrates it exactly up to roundoff. The rule also resolves the quartic depth dependence of elastic energy in a flat affine reference panel. Use refinement checks for distorted or curved panels. A tensor Bernstein positivity test bounds the degree (6, 6, 2) map determinant over the entire reference and trial element. Inverted configurations, nearly singular maps and unresolved subdivisions are rejected. This local check cannot detect distant pieces passing through each other.

## Output and solvers

- `createAncfShell` and `createSparseAncfShell` prepare a constant consistent `massMatrix` in CSR including translation–gradient coupling. `mass` contains only its diagonal. The optional nodal `mass` adds a point mass to the position coordinates.
- `ancfShellResponse` and `sparseAncfShellResponse` return the positive internal resistance, separate position and velocity derivatives (`tangent` and `dampingMatrix`), `strainEnergy`, `materialPower` dissipated in the plies and `kinetic`. The response excludes loads, mass-proportional damping and inertial forces.
- `ancfShellPoint` uses the full thickness coordinate, choosing the positive-Z ply at an interface. `ancfShellLayerPoint` accepts a zero-based layer index after the panel index and a thickness coordinate relative to that layer. Query the lower ply at +1 and the upper ply at −1 to compare stresses on both sides. `strain` and `stress` are Green strain and second Piola–Kirchhoff stress in material axes. `referenceStrain` and `referenceStress` rotate them into global reference axes. `vonMises` is based on second Piola–Kirchhoff stress. Use `cauchy` and `cauchyVonMises` for true spatial stress.
- `solveAncfShell` and `solveSparseAncfShell` perform incremental static equilibrium. `stepAncfShell` and `stepSparseAncfShell` advance implicit Euler. `stepAdaptive` also supports both models. Successful solves update the committed displacement, rates, reactions and previous load. Failed trials leave that state unchanged. The dense path accepts up to 128 nodes. The sparse path uses element-local matrices and sparse LU.
- `ancfShellModes` and `sparseAncfShellModes` give undamped modes about a stable configuration using the consistent mass. Check equilibrium before interpreting frequencies.

## Impact and spherical probes

For indentation, moving tools and oblique impacts, add `sphereContact` to either model. [Spherical contact on ANCF shells](ANCF_SHELL_CONTACT.md) covers interpolation, friction, swept checks and comparisons with Chrono. For two-way reaction loads, ordinary rigid contacts and checkpoints, see [ANCF shell and rigid World coupling](ANCF_SHELL_WORLD.md). Six coordinates per probe follow the twelve-coordinate shell blocks. The dense limit is 1,536 coordinates in total. The modal routines omit contact stiffness.

## Distributed surface loads

Run `bun examples/ancf-shell-pressure.ts` to load a clamped panel with pressure on its middle surface and additional pressure, traction and a couple on its top face. At equilibrium the high-Y free corner rises 20.1354 mm. The applied Z force is 3.77773 N and the applied moment about the world Y axis is −2.12642 N m. The supports balance both. After removing the center pressure, reversing the outer load at half amplitude and advancing six 6 ms steps, the corner rise is 19.9028 mm.

For a single uniform pressure use `followerPressure` on the element. Positive pressure acts in the chosen positive material direction. It acts at the center of the stack, including any `midsurfaceOffset`. To load a face, vary the pressure over a panel or apply several distributions simultaneously, supply a top-level `surfaceLoads` array. Its contributions add to the uniform element pressure. For example, include the following under `options` in the YAML panel above.

```yaml
surfaceLoads:
  - element: 0
    zeta: 1
    pressure: [0, 4, 8, 0]
    normal: geometric
    area: current
    order: 5
    traction: [0.4, 0, 0]
    couple: [0, -0.08, 0]
  - element: 0
    zeta: -1
    pressure: 3
    scale: 0.5
```

- `zeta` ranges from −1 on the negative-Z face to +1 on the positive-Z face. Its default is zero. The load sign is independent of depth. To press inward, use positive pressure on the bottom face and negative pressure on the top face.
- `pressure` uses Pa. `traction` gives a world force per area in N/m². `couple` gives a world moment per area in N m/m². For any field, supply one scalar or vector for a uniform distribution or four such values in panel corner order for bilinear interpolation. Tractions and couples retain their world direction.
- `normal: 'geometric'` uses the current unit cross product of the surface tangents at the specified depth. `normal: 'director'` uses the current unit thickness gradient, which can tilt away from the surface normal under transverse shear. `area: 'current'` integrates against the deformed area. `area: 'reference'` keeps the undeformed measure while the pressure direction still follows the surface.
- `order` is the number of Gauss stations per surface direction. Supported values are 1, 2, 3, 4, 5 and 7. The default section model uses the geometric normal, current area and five stations in each direction. This integrates a bilinear current-area geometric pressure exactly up to roundoff, since the product of shape, pressure and oriented area has degree at most nine per direction. Normalization, curved reference measures and inverse-gradient terms can make the other integrals nonpolynomial. Check convergence for such fields.
- For the uniform element pressure use `pressureNormal`, `pressureArea` and `pressureOrder` to select the same controls. In `formulation: 'chrono-10'`, both forms default to the director, current area and one-point integration to reproduce the native pressure loader. This rule can distribute a very different gradient load from a resolved surface integral.

### Newton solves and reaction recovery

Change `shell.followerPressure[i]` in Pa for element i and `shell.surfaceScale[j]` for the dimensionless multiplier of surface field j. Its initial value comes from `scale`, defaulting to one. The static solver interpolates these targets, dead loads and prescribed values over the requested `steps`. Transient steps hold the target loads constant. A failed static, implicit or adaptive solve leaves the last accepted targets and physical state intact. The user-supplied target values remain available for a retry.

`ancfShellLoadResponse(shell, u)` and `sparseAncfShellLoadResponse(shell, u)` return `force` and `tangent` for these surface fields at an optional trial displacement. Gravity, nodal loads and point loads in `shell.load` are separate. For the surface force Q, the tangent is ∂Q/∂u. Newton uses the generally nonsymmetric difference between the material and load tangents. Static line search integrates the work over each trial segment with Simpson's rule. The integration is exact for current-area geometric pressure along that segment, without requiring a global potential. The modal routines use the structural stiffness alone and omit the load derivative.

A surface couple m performs virtual work against half the curl of the current virtual displacement. The contribution on shape Nᵢ per unit area is (m × ∇ₓNᵢ)/2. The derivative includes the variation of that spatial gradient, computed using the full invertible three-dimensional mapping. The pressure derivative also includes changes in area and direction.

`ancfShellResultant(shell, load, about, u)` reduces any generalized vector to a world `force` and `moment` about the specified point, using the given configuration. Defaults are the committed reactions, world origin and current displacement. This reduction includes the couples associated with each gradient as well as the moment of each position force. At static equilibrium with consistent assembly, adding the resultants of the surface fields, `shell.load` and `shell.reaction` gives zero. For a transient include the consistent inertial and damping terms.

### Native load controls

An independent Chrono 10.0.0 C++17 client measured `ChLoaderPressure` and a `ChLoaderUVdistributed` field using the 3443 element's `ComputeNF` projection. It used the material and geometry controls below. The field cases were uniform pressure at one point or 4 × 4 points, bilinear traction and couple at 4 × 4 points, and all fields combined at 4 × 4 points. The client evaluated four poses of each panel at rest, under rigid motion, at affine strain and under nonuniform deformation. Native positive pressure uses the opposite sign, so a +37.5 Pa PhysJS pressure corresponds to `SetPressure(-37.5)`.

The motion experiment loaded one panel with either its first and last corners fixed, or its last two corners fixed. It ran three nonlinear equilibria followed by a separate ten-step, 6 ms implicit Euler sequence with reversal and release. At each pose the client saved the raw load vectors, the active forces assembled by `ChLoadContainer::IntLoadResidual_F` and the balance residual recovered from the native mass, acceleration, internal resistance and assembled load. This residual supplies the reference support forces. It also verifies that the free equations are satisfied to within 6.46 × 10⁻⁸ in generalized units.

Use the default `loadAssembly: 'consistent'` for forces and moments on their physical corners and complete constrained reactions. In Chrono 10, [ChLoad::LoadIntLoadResidual_F](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/physics/ChLoad.cpp) consumes the next force block only on a free node. With corners A and D fixed, B receives A's force block and C receives B's block. With C and D fixed, the active loads agree with the default. The optional top-level `loadAssembly: 'chrono-10'` reproduces this indexing for distributed loads only and requires whole-node restraints. It drops the fixed blocks, so the reactions in this replay mode can omit loads applied directly to supports. It is independent of the material convention.

| Native surface comparison using matching conventions | Peak absolute component difference |
| --- | ---: |
| 1,536 raw load rows | 7.11 × 10⁻¹⁵ |
| Load tangent product vs centered difference at ±10⁻⁶ | 1.99 × 10⁻⁹ |
| 768 static rows, position and gradient | 6.16 × 10⁻¹¹ m, 1.24 × 10⁻¹⁰ |
| Static support residual | 8.43 × 10⁻⁸ |
| 2,560 dynamic rows, position and velocity | 1.30 × 10⁻¹³ m, 6.08 × 10⁻¹² m/s |
| Dynamic support residual | 9.63 × 10⁻¹⁰ |

Rows contain three-vector slots, including gradient coordinates. Force and moment components use N and N m respectively. The direction for the finite difference is the same cosine vector as in the material comparison. The independent second run reproduced all 4,864 rows exactly.

Keeping all other conventions fixed, the largest free-coordinate difference between the raw and assembled native load was 1.341 with A and D fixed. Switching to consistent indexing changed static position by up to 4.326 mm and transient position by up to 0.867 mm. With C and D fixed, both paths match the native motion and the corrected support comparison subtracts the missing raw loads at C and D. On the prescribed poses, changing only the pressure normal to geometric changed generalized load components by up to 0.253. Changing only the pressure integration order to five changed them by up to 0.558.

For the regression subset and independent checks run `cd functions && bun test tests/ancf-shell-surface.test.ts tests/ancf-shell-surface-chrono.test.ts`. They include every column of the mixed load Jacobian, the resultant of an eccentric bilinear traction and couple, integration order, uniform acceleration, constrained equilibrium, inertial reactions and rollback.

## Chrono 10.0.0 comparison

Use `formulation: 'chrono-10'` and standard integration for comparison with `ChElementShellANCF_3443` in `IntFrcMethod::ContInt` mode. Three implementation details affect this comparison.

1. Chrono uses the global reference axes. In-plane material axes turn by −angle and the principal transverse shear axes by +angle. The compatibility path includes the resulting off-diagonal shear modulus.
2. If H is the total thickness and h is the current ply thickness, the ply stiffness, inertia shape values and ply stress queries use the physical material depth shifted by (h − H)/2. Whole-element strain queries retain the ordinary coordinate. With this shift, layers can extend outside the physical shell and splitting an identical material can change the response.
3. The volume factor for inertia and gravity uses each ordinary ply interval with zero midsurface offset. The force and stiffness integrals use the derivative at the shifted material point.

An isolated C++17 client exercised flat, curved and rigidly reoriented 1 × 0.42 m reference panels at rest, under rigid motion, under affine deformation and in two nonuniform states with and without velocity. It varied isotropy, rotated orthotropy, unequal offset plies, an identical-material split and 0.004 s strain-rate damping. A separate test loaded clamped one- and two-panel strips through static reversal and a twelve-step implicit Euler transient with 0.006 s steps. Chrono used sparse LU and `DoStaticNonlinear(25)`. PhysJS used three Newton load increments. A second external run reproduced all 1,746 reference rows exactly.

| Comparison in compatibility mode | Largest absolute component error |
| --- | ---: |
| 1,200 vector rows, generalized force | 4.19 × 10⁻¹¹ |
| Position tangent, damping and mass products | 7.57 × 10⁻¹⁰, 1.43 × 10⁻¹², 6.22 × 10⁻¹⁵ |
| Generalized gravity | 1.43 × 10⁻¹³ |
| 210 points, Green strain | 7.78 × 10⁻¹⁶ |
| Second Piola–Kirchhoff and spatial von Mises stresses | 2.39 × 10⁻⁹ Pa, 1.99 × 10⁻⁹ Pa |
| 48 static tip rows, position and gradient | 1.64 × 10⁻¹¹ m, 2.86 × 10⁻¹¹ |
| 288 dynamic tip rows, position and velocity | 1.82 × 10⁻¹³ m, 1.84 × 10⁻¹¹ m/s |
| Dynamic tip gradient and rate | 1.55 × 10⁻¹², 2.71 × 10⁻¹⁰ s⁻¹ |

Matrix products use d[i] = cos(0.193 (i + 1)) for zero-based coordinate i. Their components mix generalized units. The default section convention also matches the single-ply isotropic controls. Across the remaining controls the default differs from Chrono by up to 4.312 mm in static tip position, 0.871 mm in dynamic tip position and 76.15 kPa in spatial von Mises stress. These differences quantify the effect of the two conventions. Physical accuracy requires a separate validation.

Run `cd functions && bun test tests/ancf-shell.test.ts tests/ancf-shell-chrono.test.ts` for the analytical checks and the native regression subset. The tests cover affine energy and stress, rigid rotation of a curved laminate, virtual work and moment balance, layer subdivision, a constrained thickness mode, a hidden fold, finite differences of both tangents, uniform acceleration and failure rollback.

## Limits

This formulation supports large rotations and modest elastic material strains. Strong compression can make the St Venant–Kirchhoff law lose stability. Very thin or nearly incompressible sections can lock. Check the mesh and quadrature sensitivity. The plies share a single through-thickness gradient and remain perfectly bonded. Independent interlaminar deformation, plastic flow, self-contact, distributed edge loads and the native preintegrated force algorithm are outside this model.
