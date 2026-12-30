# Eight-node ANCF shells with quadratic thickness

Use `family: '3833'` when the surface is described by corner and edge positions and the material needs an independent second derivative through its thickness. Each of the eight nodes carries nine scalar coordinates. The [four-node 3443 element](ANCF_SHELLS.md) remains the default. One shell model uses one family.

Run `bun run build` and `bun examples/ancf-shell-3833.ts` for a [curved cantilever comparison](../../examples/ancf-shell-3833.ts). Both models use a 1 m arc, 420 mm width, 60 mm thickness and a 0.4 N force at the center of the free edge on the outer face. Both balance −0.4 N at the clamp. With a single panel the 3443 tip rises 0.26757 mm and the 3833 tip rises 0.64993 mm. Both are coarse discretizations. Refine the mesh before using these values to estimate a physical deflection.

## Public API and scenarios

`createAncfShell` and `createSparseAncfShell` accept `AncfShellInput`. Existing `AncfShellOptions` inputs still take four `AncfShellNode` entries per panel. For an eight-node mesh use `AncfShell3833Options` and `AncfShell3833Node`. The returned model provides `family` and `dofsPerNode` for indexing. The existing static, implicit, adaptive, modal, load and contact functions take either family.

Version 1 `ancf-shell` and `sparse-ancf-shell` scenarios support JSON and YAML. Quote the family value in YAML. This panel carries positive follower pressure and a fully restrained left edge.

```yaml
version: 1
type: sparse-ancf-shell
options:
  family: '3833'
  nodes:
    - { position: [0, 0, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0], fixed: [true, true, true, true, true, true, true, true, true] }
    - { position: [1, 0, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0] }
    - { position: [1, 1, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0] }
    - { position: [0, 1, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0], fixed: [true, true, true, true, true, true, true, true, true] }
    - { position: [0.5, 0, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0] }
    - { position: [1, 0.5, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0] }
    - { position: [0.5, 1, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0] }
    - { position: [0, 0.5, 0], gradientZ: [0, 0, 1], curvatureZ: [0, 0, 0], fixed: [true, true, true, true, true, true, true, true, true] }
  elements:
    - nodes: [0, 1, 2, 3, 4, 5, 6, 7]
      lengthX: 1
      lengthY: 1
      followerPressure: 2
      layers:
        - { thickness: 0.1, young: 2100000, poisson: 0.26, density: 1200 }
```

Load the text with `loadContinuum(text, 'yaml')`. After checking the type, call `solveSparseAncfShell(shell)` and read the tip with `ancfShellPoint(shell, 0, 1, 0, 1)`. Set `shell.followerPressure[0] = 0` and call `stepSparseAncfShell(shell, 0.001)` to start unloading.

## Coordinates, energy and contact

Number the corners A, B, C, D counter-clockwise from (−1,−1) through (+1,−1), (+1,+1) and (−1,+1). Append edge nodes AB, BC, CD and DA in that order. Shared edges must reuse the same midpoint index. Fix all three nodes on a clamped edge.

The local position at physical depth z is the eight-node serendipity interpolation of **position + z gradientZ + ½ z² curvatureZ**. The three vectors have units m, dimensionless and m⁻¹. `curvatureZ` is the second derivative of the placement along a material thickness line. A cylindrical panel can have zero `curvatureZ` if those lines are initially straight. Set the cylinder shape using the actual corner and edge positions and gradients. The reference map defines a stress-free state.

Use three xyz triples in the same order for `fixed`, `velocity`, `prescribed` and `load`. Generalized forces have units N, N m and N m². Translating the shell changes only the first triple. A rigid rotation rotates all three. `ancfShellPointLoad`, `ancfShellMoment` and `ancfShellResultant` account for all derivative coordinates. Uniform pressure on a planar rectangular face with straight midpoint edges gives −1/12 of the net force to each corner and +1/3 to each midpoint. A layer at a nonzero depth also excites both derivative vectors.

- The standard rule integrates each elastic or Kelvin–Voigt layer with 3 × 3 × 2 points. This reproduces the Chrono continuous-integration rule. Use `integration: 'full'` for 5 × 5 × 5 integration, especially for strain fields varying rapidly through thickness. For a homogeneous affine plate and a pure curvature change k, the axial Green strain is kz + (kz)²/2. The energy includes a quartic term that two through-thickness points underintegrate.
- Consistent mass uses five Gauss points per axis. Each product of two weights and the reference determinant has degree at most nine per axis. A tensor Bernstein bound checks Jacobian positivity between stations on the reference and trial maps. Inverted, nearly singular and unresolved cells are rejected. These local checks do not detect separate elements overlapping.
- `closestAncfShell` and sphere contacts use the continuous serendipity surface by default. At the requested depth the biquadratic surface is expressed exactly as a degree-elevated cubic Bernstein net. Contact projection, sweep bounds, curvature derivatives, frictional angular transfer and World bindings then follow the existing shell solver. The optional `surface: 'triangles'` uses only the four corners and misses midside curvature. Bound probes start after the 9 × node-count shell coordinates.
- The material laws are three-dimensional elastic plies with optional strain-rate damping. This model assumes a bonded stack with no yielding or interface separation. Very thin layers can be ill-conditioned because the second-derivative inertia scales with thickness to the fifth power.

## Project Chrono 10.0.0 measurements

A separate C++17 client measured `ChElementShellANCF_3833` with `ChNodeFEAxyzDD`, `ChMaterialShellANCF` and `ContInt`. The controls used flat, curved and rigidly reoriented curved geometries. The curved panels had spatially varying nonzero second thickness derivatives. Five material cases covered one isotropic layer, rotated orthotropy, an eccentric orthotropic/isotropic stack, two identical plies and viscous damping. Five poses included rigid motion, affine and nonuniform deformation and nonzero rates.

Use `formulation: 'chrono-10'` on an element for this comparison. Chrono's measured convention resolves stiffness in the reference world axes and rotates the in-plane and transverse shear blocks in opposite senses. Its layer calculation shifts each physical thickness argument by (ply thickness − total thickness)/2. The inertia weights use that shift and evaluate the determinant at the unshifted ply position without the stack offset. The default `section` formulation uses local material frames and physical thickness coordinates for both the deformation and mass.

The [native regression tests](../../functions/tests/ancf-shell-3833-chrono.test.ts) retain a subset of the measurements. The matrix test vector uses cos(0.193(j+1)) for coordinate j starting at zero. The table reports maximum absolute differences for the compatibility formulation. Each generalized vector mixes the three groups of conjugate units described above.

| Measurement | Peak difference |
| --- | ---: |
| Generalized force after sign alignment | 9.24 × 10⁻¹¹ |
| Stiffness action | 9.03 × 10⁻¹⁰ |
| Velocity tangent action | 3.90 × 10⁻¹² |
| Consistent inertia action | 1.78 × 10⁻¹⁴ |
| Gravity load | 3.98 × 10⁻¹³ |
| Point-load weights | 1.74 × 10⁻¹⁸ |
| Green strain | 1.46 × 10⁻¹⁵ |
| Second Piola–Kirchhoff stress | 7.75 × 10⁻⁹ Pa |
| Spatial von Mises stress | 3.75 × 10⁻⁹ Pa |
| Static tip displacement | 3.04 × 10⁻¹⁰ m |
| Implicit tip displacement | 1.43 × 10⁻¹³ m |
| Implicit tip velocity | 1.37 × 10⁻¹¹ m/s |

The static path applies (0.27, −0.1, 0.8) and (0.16, 0.19, 1.1) N at the free corners, scaled successively by 0.025, 0.4 and −0.1. Separate implicit Euler trajectories use eight 6 ms steps, with factors 4, −1 and 0 for 3, 3 and 2 steps. For the eccentric stack the default physical section formulation differed from the native trajectories by up to 4.92 mm statically and 0.410 mm dynamically on one or two panels. Use the same convention when comparing datasets.

### Mesh sensitivity

The curved homogeneous strip has finite-element coordinates sampled along a circle of radius 1/0.65 m. In this test its initial second thickness derivative is (0.012y, −0.004, 0.027x) m⁻¹, with x and y in metres. The strip is 60 mm thick with E = 2.1 MPa, ν = 0.26 and density 1200 kg/m³. Under the second static load factor of 0.4, the low-Y free corner has the following vertical motion.

| Panels along the arc | Chrono displacement (mm) |
| ---: | ---: |
| 1 | 1.096366 |
| 2 | 6.793402 |
| 4 | 10.562359 |
| 8 | 11.088197 |
| 16 | 11.172255 |

Across all three static load factors on the 4-, 8- and 16-panel meshes, the largest absolute displacement difference from PhysJS was 2.00 × 10⁻¹² m. The single element strongly suppresses bending. The change from eight to sixteen panels is 0.0841 mm. This sequence holds the transverse discretization at one panel. It measures sensitivity to longitudinal refinement and supplies no absolute error bound.

[Analytical and consistency tests](../../functions/tests/ancf-shell-3833.test.ts) cover full integration, shape preservation, pressure, contact derivatives, force and moment balance, failed-solve rollback and a dense TypeScript to sparse WASM World checkpoint. These checks are separate from the native material and trajectory measurements.
