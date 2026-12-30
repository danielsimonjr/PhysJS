# Fully parameterized ANCF shells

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

This formulation supports large rotations and modest elastic material strains. Strong compression can make the St Venant–Kirchhoff law lose stability. Very thin or nearly incompressible sections can lock. Check the mesh and quadrature sensitivity. The plies share a single through-thickness gradient and remain perfectly bonded. Independent interlaminar deformation, plastic flow, contact, distributed follower pressure and the native preintegrated force algorithm are outside this model.
