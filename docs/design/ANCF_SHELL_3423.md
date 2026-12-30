# Four-node ANCF shells with assumed strain

The 3423 element models an elastic plate or shell with four positions and four independent thickness directors. It uses 24 scalar coordinates per panel. A bilinear surface and assumed transverse strains make it useful for studying bending with fewer unknowns than the [fully parameterized 3443](ANCF_SHELLS.md). Use the [3833 element](ANCF_SHELL_3833.md) when edge nodes and through-thickness curvature are important.

## Curved cantilever

Run `bun run build` and `bun examples/ancf-shell-3423.ts`. The example refines a one-metre strip along a circular arc, applies two corner loads and releases them for a 6 ms implicit step. It uses the default physical formulation, a YAML round trip and sparse assembly.

| Panels along arc | Tip rise (mm) | First panel top center von Mises stress (Pa) | Tip rise after release (mm) |
| ---: | ---: | ---: | ---: |
| 1 | 10.02761 | 1338.45 | 10.02614 |
| 2 | 10.86019 | 1782.46 | 10.85764 |
| 4 | 11.22770 | 2087.84 | 11.22389 |

The Z reaction is −0.76 N at equilibrium. Refinement moves the first panel center toward the support, so the stress samples occur at different positions.

## A pressure-loaded panel

Use the version 1 `ancf-shell` or `sparse-ancf-shell` scenario with family `'3423'`. Quote this string in YAML. The four nodes A, B, C and D go counterclockwise around the panel from its negative X, negative Y corner. Each node needs only `position` and `gradientZ`. Supply six entries in any restraints, prescribed displacements, velocities and loads. The first three are translations and the last three are director changes. Director loads have units of N m.

```ts
import {
  createAncfShell,
  solveAncfShell,
  ancfShellResultant,
  ancfShellLayerPoint,
  ancfShellStrainModes,
  type AncfShell3423Options,
} from '@danielsimonjr/physjs';

const corners = [[0, 0], [1, 0], [1, 0.42], [0, 0.42]] as const;
const options: AncfShell3423Options = {
  family: '3423',
  nodes: corners.map(([x, y]) => ({
    position: [x, y, 0],
    gradientZ: [0, 0, 1],
    fixed: Array<boolean>(6).fill(x === 0),
  })),
  elements: [{
    nodes: [0, 1, 2, 3],
    lengthX: 1,
    lengthY: 0.42,
    layers: [{ young: 2.1e6, poisson: 0.26, density: 1200, thickness: 0.06 }],
    followerPressure: 2,
  }],
};
const s = createAncfShell(options);
solveAncfShell(s, { steps: 3, absoluteTolerance: 1e-9 });
console.log(ancfShellResultant(s).force);
console.log(ancfShellLayerPoint(s, 0, 0, 0, 0, 1).cauchyVonMises);
console.log(ancfShellStrainModes(s, 0, 0).parameters);
```

The dense and sparse shell APIs include static equilibrium, fixed and adaptive dynamics, modal analysis and load reactions. [Surface loads](ANCF_SHELLS.md) include pressure, traction and spatial couples. [Sphere contact](ANCF_SHELL_CONTACT.md) defaults to the bilinear surface, with an optional corner triangle approximation. At a specified depth the bilinear map is elevated exactly to a cubic control net for closest-point and sweep bounds. Offset contact, sliding friction, [World coupling and checkpoint replay](ANCF_SHELL_WORLD.md) use the same six nodal coordinates.

## Element mechanics

Each position through the thickness is the bilinear blend of `position + z gradientZ` at the corners. Coordinate z is in metres from the nodal surface and includes any midsurface offset. Each panel edge at a fixed depth is straight. To approximate a curved reference shape, sample both the position and thickness derivative at each corner and refine the mesh. The determinant of the reference and trial map is at most quadratic in each coordinate. The solver checks positivity between integration points with a tensor Bernstein bound and rejects singular or unresolved maps.

**Assumed natural strain (ANS).** The solver computes the in-plane Green strain directly. It interpolates the thickness normal strain from four nodal director lengths. It samples XZ shear at the centers of the two X edges and YZ shear at the centers of the Y edges on the nodal surface. Each pair is linearly interpolated across the panel. Transforming these six components from the natural reference chart into the ply axes accounts for skew geometry and material rotation.

**Enhanced assumed strain (EAS).** Five internal modes in each ply enrich XX by ξ, YY by η, XY by ξ and η and ZZ by ζ. The last coordinate spans the individual ply by default. A reference transformation at the ply center and a center-to-station Jacobian ratio map the modes into the strain basis. For mode matrix G, elasticity C and tied strain e, stationarity of the integrated energy gives

```text
A = ∫ Gᵀ C G dV
A α = −∫ Gᵀ C e dV
enhanced strain = e + G α
```

The implementation solves this scaled five-dimensional system once for the coefficients of the strain's quadratic forms. It differentiates the condensed forms for the internal force, geometric stiffness, velocity tangent and position dependence of Kelvin–Voigt damping. The coefficients and their rates are instantaneous functions of nodal state. Rejected iterations cannot leave stale material history.

**Readout.** `ancfShellLayerPoint` evaluates a position in normalized ply coordinates, including enhancement and optional damping. `ancfShellPoint` uses normalized whole-stack depth. `ancfShellStrainModes(s, element, layer)` returns the five parameters and rates in the order above. `ancfShellTiedPoint(s, element, layer, xi, eta, zeta)` evaluates elastic stress from the tied strain alone at a normalized whole-stack point. The requested material may be sampled outside its ply for diagnostic comparison. Use the enhanced layer result for mechanical interpretation.

**Options.** By default, `formulation: 'section'` ties each thickness strain to its own corner, centers the enhanced thickness mode within each ply and uses a 3³ consistent mass rule. The mass integrand has degree at most four in each coordinate. Standard material integration uses 2³ points per ply. Select `integration: 'full'` for 3³ material points. On distorted panels these are numerical quadratures. Separate modes in each ply can change the discrete bending response when splitting a layer. A constant homogeneous affine thickness stretch is preserved under subdivision in the default formulation.

For Chrono 10 volume-force replay, select `formulation: 'chrono-10'` with standard integration and zero midsurface offset. This uses the native 2³ mass rule, the common element center and whole-stack ζ in the enhanced modes. It also applies the measured A, B, D, C order of corner thickness strains to the A, B, C, D interpolation weights. The tied diagnostic evaluates the unrotated chart to match `EvaluateSectionStrainStress`. Internal work and the enhanced ply result still use the fiber angle. Pressure defaults to the geometric normal and current area in both formulations.

## Checks and native measurements

The analytical test applies unit linearized curvature to a unit-width strip. The mid-edge shear samples vanish and enhancement gives εzz = −ν εxx/(1−ν). Both integration rules recover E h³/[12(1−ν²)] for thicknesses 0.2 m and 0.0005 m. A second test uses a one-metre cantilever with a 15 mm section, zero Poisson ratio and small tip force P. The linear one-dimensional tip deflection is the sum of P/(3EI) and P/(GA) for unit length. With n panels, the bending contribution is multiplied by 1−1/(4n²). Tests verify this prediction at n = 1, 2, 4 and 8, including the factor-of-four reduction in error on each refinement. Other tests cover energy derivatives under finite deformations, damping power, rolled-back load steps, rigid motion, adaptive acceleration, coupled friction and TS/WASM replay.

An independent C++17 program measured Project Chrono 10.0.0 with `ChElementShellANCF_3423`, `ChNodeFEAxyzD`, `ChMaterialShellANCF` and `ChSystemSMC`. The native capture repeated exactly for 800 field vectors, 280 section samples, 160 point forces and 258 cantilever observations. The public regression tests retain 74 rows in `functions/tests/fixtures/chrono-3423-*.csv`. The following maximum absolute differences use the explicit Chrono convention.

| Quantity | Maximum difference | Scope |
| --- | ---: | --- |
| Generalized internal force | 4.47 × 10⁻¹¹ | 75 flat, cylindrical and rigidly moved cylindrical poses |
| Position derivative versus native force differences | 5.72 × 10⁻⁴ | Same 75 poses |
| Velocity derivative versus native force differences | 2.52 × 10⁻⁸ | Same 75 poses |
| Mass action | 4.45 × 10⁻¹⁵ | All 100 poses |
| Gravity load | 1.28 × 10⁻¹³ | All 100 poses |
| Tied strain | 7.18 × 10⁻¹⁶ | All 280 points |
| Tied elastic stress | 1.79 × 10⁻⁹ Pa | All 280 points |
| Point force weights | 1.74 × 10⁻¹⁸ | All 160 points |
| Static tip translation | 1.14 × 10⁻⁸ m | 66 corner samples |
| Dynamic tip translation | 2.91 × 10⁻¹⁰ m | 192 corner samples |
| Linear velocity | 2.17 × 10⁻⁸ m/s | 192 corner samples |
| Director rate | 1.93 × 10⁻⁷ s⁻¹ | 192 corner samples |

The field controls cover isotropic material, rotated orthotropy, an unsymmetric two-ply stack, split homogeneous layers and structural damping. They apply a rigid motion, affine displacement, nonuniform distortion and nonzero velocity in addition to rest. Matrix actions use a single direction cos(0.193 (j+1)) for zero-based scalar j. The force differences use centered perturbations of 10⁻⁵ along the same direction. Generalized quantities combine translation and director entries with different units.

The curved strip has a 1/0.65 m radius, width 0.42 m and thickness 60 mm. Corner forces (0.27, −0.1, 0.8) and (0.16, 0.19, 1.1) N act at the two free corners. The static loads use factors 0.025, 0.4 and −0.1. Independent backward Euler trajectories use factors 4, 4, 4, −1, −1, −1, 0, 0 at 6 ms per step. Native tip rises at factor 0.4 were 10.0282, 10.8612, 11.2280, 11.3381 and 11.3679 mm with 1, 2, 4, 8 and 16 panels respectively. The default section convention gave up to 0.346 mm difference in static displacement across the one- and two-panel controls.

### Remaining differences

On the first 75 poses, Chrono's reported position and velocity matrix actions differ from centered perturbations of its own forces by up to 14,644.1 and 39.46. PhysJS uses the analytical derivatives of the projected force, including rate condensation and the geometric terms of the tied strain.

The remaining 25 poses perturb the cylindrical reference coordinates and directors before a rigid transformation. Despite matching tied strains, the replay's largest discrepancy in generalized force reaches 13.18. Native net internal force and moment components on these warped cases reach 0.00871 N and 0.02291 N m. PhysJS preserves internal balance. The difference in position derivative versus native force differences reaches 2,514 in this group. Check the actual mesh and load range before relying on agreement for distorted geometries.

Distributed pressure and collision were verified separately from the native element captures. This is an elastic element with optional strain-rate damping. It does not provide plasticity, separation between plies or shell self-contact.
