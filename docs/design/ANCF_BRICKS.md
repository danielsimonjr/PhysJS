# Fully parameterized 3843 bricks

Use this eight-node solid for thick members, warped reference geometry and loads that act inside a volume. Each corner carries position and three independent spatial gradients. Opposite surfaces can deform independently. The dense and sparse models use the same nonlinear solver, load and contact paths as the [ANCF shells](ANCF_SHELLS.md).

## A curved cantilever

Run `bun run build` followed by `bun examples/ancf-brick.ts`. The example creates two cells along a one-metre curved member, serializes the mesh to YAML and solves its equilibrium. The free end carries 30 Pa outward pressure, a 5 N vertical force and a −0.2 N m couple about Y. The tip center rises 1.06566 mm. At normalized coordinates (0, 0, 0.9) in the first cell the spatial von Mises stress is 808.25 Pa. The supports carry −6.83481 N in Z. After release and one 6 ms implicit step the rise is 1.04465 mm.

A single cube with a prescribed support and top pressure can be built directly.

```ts
import {
  createSparseAncfBrick,
  ancfBrickFace,
  ancfBrickPoint,
  solveSparseAncfShell,
  ancfShellResultant,
  type AncfBrickOptions,
} from '@danielsimonjr/physjs';

const corners = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
] as const;
const options: AncfBrickOptions = {
  family: '3843',
  gravity: [0, 0, 0],
  nodes: corners.map(position => ({
    position,
    gradientX: [1, 0, 0],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
    fixed: Array<boolean>(12).fill(position[2] === 0),
  })),
  bricks: [{
    nodes: [0, 1, 2, 3, 4, 5, 6, 7],
    lengthX: 1, lengthY: 1, lengthZ: 1,
    young: 2.1e6, poisson: 0.26, density: 1200,
  }],
};
const s = createSparseAncfBrick(options);
const top = ancfBrickFace(s, 0, 5);
if (top === undefined) throw Error('Expected an exposed face');
s.followerPressure[top] = -500;
solveSparseAncfShell(s, { absoluteTolerance: 1e-8 });
console.log(ancfBrickPoint(s, 0, 0, 0, 1).position, ancfShellResultant(s).force);
```

To use JSON or YAML, put these options in a version 1 scenario with type `ancf-shell` or `sparse-ancf-shell`. Quote the family string in YAML. The dedicated constructors `createAncfBrick` and `createSparseAncfBrick` infer the family, so a direct inline object can omit it. The dense form accepts at most 1,536 coordinates, including six per sphere. Sparse assembly retains a local 96 × 96 tangent per cell. The shared solve functions include `solveAncfShell`, `stepAncfShell` and `ancfShellModes` and their sparse counterparts.

## Material map and loads

- Supply A–D counterclockwise on the lower Z face as in the cube above. Put E–H directly above those four in the material chart. Use the same X, Y and Z chart directions at shared nodes. Neighbors across an entire face must agree on its two material lengths and share all four nodes in opposite cyclic order. Face matching uses node indices. Coincident independent meshes and hanging nodes require separate handling.
- Lengths are the dimensions in the material chart, in metres. Gradients are the dimensionless derivatives of position with respect to those coordinates. For a curved reference shape evaluate the map and its first derivatives at each corner. Each `fixed`, `prescribed`, `velocity` and `load` array has twelve entries in position, X, Y, Z gradient order. Gradient loads have units of N m. Prescribed displacements and gradient changes are relative to the imported shape.
- The interpolation blends cubic Hermite edges along all three directions and subtracts two copies of the common trilinear field. No additional mixed derivatives are required. The Jacobian determinant has degree at most eight per coordinate. The solver bounds its Bernstein coefficients and subdivides unresolved regions. It rejects inverted or numerically unresolved maps and trial steps. This local condition does not detect distant surfaces crossing each other.
- Each cell has one three-dimensional St Venant–Kirchhoff material. Supply either Young's modulus `young` and `poisson`, or an `orthotropic` object with `young1/2/3`, `poisson12/13/23` and `shear12/13/23` using the same engineering convention as [ANCF beams](ANCF_ORTHOTROPY.md). Optional `alphaDamp` in seconds multiplies the Green strain rate. The default `section` axes follow the reference X tangent and XY plane. A unit `materialRotation` quaternion in [w,x,y,z] order rotates the axes within that frame.
- Call `ancfBrickPoint(s, cell, xi, eta, zeta)` with all three coordinates in [−1, 1]. The result includes position, velocity, strain and stress in material axes, reference-axis Green strain and second Piola stress, spatial von Mises stress and reference volume per unit natural volume. `ancfBrickPointLoad(s, cell, xi, eta, zeta, force, couple?)` returns a full generalized load vector. A spatial couple acts through half the spatial curl of the virtual displacement. The vector is evaluated at the current state. Recompute it if its application geometry changes. Add it to existing loads to retain gravity.

## Exterior faces and contact

The model stores volume cells in `bricks`. The `elements` list holds exterior faces, ordered by input cell and then face number. `ancfBrickFace(s, cell, face)` returns the exterior index, or `undefined` on an interior interface. The table gives the two in-plane axes in order of increasing face coordinates.

| Face number | Outward side | In-plane axes |
| --- | --- | --- |
| 0 | −X | Z, Y |
| 1 | +X | Y, Z |
| 2 | −Y | X, Z |
| 3 | +Y | Z, X |
| 4 | −Z | Y, X |
| 5 | +Z | X, Y |

Use exterior indices for `ancfShellPoint`, `followerPressure`, `surfaceLoads`, and candidate faces or patches for spheres. Face depth is always zero. Positive pressure points outward. Default pressure uses the current area, geometric normal and 5 × 5 Gauss points per face. Spatial couples and friction use the full volume gradients for material spin. Their conjugate forces can involve coordinates away from the four face corners. `ancfShellResultant` includes the gradient contributions to moments.

[Sphere contact](ANCF_SHELL_CONTACT.md) defaults to the cubic face and zero added surface radius. A sphere uses the nearest face unless you partition its candidate surfaces into patches. The optional triangle representation uses only the four face positions. [World coupling](ANCF_SHELL_WORLD.md) supports the same rigid sphere bindings, adaptive subdivisions and checkpoint replay. These surface interactions assume initially exterior probes. Deeply embedded centers need separate recovery. This model has no brick self-contact, plasticity, damage or mixed pressure field.

## Integration and independent checks

Standard material integration uses 4 × 4 × 4 Gauss points. Use `integration: 'full'` for 7 × 7 × 7. Warped-cell stiffness involves the inverse reference Jacobian, so neither order is universally exact. Consistent inertia in the default formulation uses an 8 × 8 × 8 rule, sufficient for the polynomial mass integrand of degree at most fourteen in each direction. For direct Chrono 10 replay, select `formulation: 'chrono-10'` with standard integration. This uses world reference axes and the measured 4 × 4 × 4 mass convention. On the warped isotropic controls the two inertia rules differed by up to 9.50 × 10⁻⁷ kg in total mass. Section axes can have a much larger effect on curved orthotropic members.

An external C++17 client used Project Chrono 10.0.0 `ChElementHexaANCF_3843`, `ChNodeFEAxyzDDD`, `ChMaterialHexaANCF` and `ChSystemSMC`. The 2,386 captured rows comprise 2,080 field vectors, 130 stress points, 32 point-load probes and 144 moving or loaded corner samples. The regression suite stores 82 of these rows in `functions/tests/fixtures/chrono-3843-*.csv`. The full comparison below uses the explicit Chrono convention, continuous force integration and one native preintegration control on a distorted cell. PhysJS evaluates stations directly in both cases.

| Measured quantity | Maximum absolute difference |
| --- | ---: |
| Generalized internal force | 1.37 × 10⁻⁸ |
| Position tangent action | 3.04 × 10⁻⁸ |
| Velocity tangent action | 1.01 × 10⁻¹¹ |
| Consistent mass action | 1.43 × 10⁻¹⁴ |
| Generalized gravity load | 3.13 × 10⁻¹³ |
| Green strain | 1.17 × 10⁻¹⁵ |
| Second Piola stress | 5.67 × 10⁻⁹ Pa |
| Spatial von Mises stress | 3.70 × 10⁻⁹ Pa |
| Point force or couple transfer | 1.12 × 10⁻¹⁵ |
| Static tip position | 5.73 × 10⁻¹⁶ m |
| Transient tip position | 1.58 × 10⁻¹⁴ m |
| Transient tip velocity | 2.59 × 10⁻¹² m/s |
| Transient gradient rate | 2.65 × 10⁻¹¹ s⁻¹ |

The field checks use straight, cylindrical, warped and rigidly transformed warped shapes. The five poses include a rigid displacement, affine and nonuniform deformation and nonzero rates. The matrix actions use the vector cos(0.193 (i + 1)) for zero-based scalar i. These maxima mix position and gradient entries with different units. They test one direction per matrix. These measurements apply to the given controls.

The motion controls use a 1 × 0.42 × 0.24 m cantilever, clamped at X = 0, under (2.7, −1, 8) and (1.6, 1.9, 11) N at the two upper free corners. Load factors are 0.025, 0.4, −0.1 in statics and 4, 4, −1, −1, 0, 0 in independent 6 ms backward Euler steps. Chrono used sparse LU. At factor 0.4 the curved isotropic control's low-Y upper corner rose 0.5120, 0.8414 and 0.9906 mm with one, two and four cells along the arc. Agreement with the native discrete element still leaves considerable coarse-mesh bending error.

Separate tests check a polynomial kinetic-energy integral, a single-gradient eigenfrequency, finite axial extension, rotated material axes, a fold between stations, pressure work on all six faces, tangent finite differences, force and moment balance, solve rollback and TypeScript to WASM World replay. Distributed face loads and contact use these independent checks outside the native volume comparison.
