# Bonded layers in ANCF beams

A strip can bend under a centered tensile force when its stiffer material lies on one side of the geometric center. Run `bun examples/ancf-layers.ts` after building. The [example](../../examples/ancf-layers.ts) uses a 1 m clamped beam with two equally thick plies, Young moduli of 1.5 and 4.2 MPa and a 15 N axial end force. Moving the stiffer layer from the top to the bottom changes the computed tip displacement along Z from +4.09188 to −4.09188 mm. At the same material interface the normal stress is 1,086.43 Pa in the softer ply and 3,041.99 Pa in the stiffer one.

## Define the stack

Both dense and sparse [fully parameterized ANCF beams](ANCF_BEAMS.md) accept `AncfLayeredBeamElement` alongside homogeneous elements. Use the following element in a version 1 `ancf-beam` or `sparse-ancf-beam` scenario. The same keys work in JSON and TypeScript.

```yaml
- nodes: [0, 1]
  width: 0.1
  integration: full
  layers:
    - thickness: 0.04
      young: 1500000
      poisson: 0
      density: 430
    - thickness: 0.04
      young: 4200000
      poisson: 0
      density: 1200
```

- Supply at least one layer in order from the negative to the positive reference Z face. All layers span the width. Each `thickness` is positive and expressed in m. The height equals their sum and the geometric centerline lies at half that height.
- Each `AncfBeamLayer` gives its own density in kg/m³, isotropic or [orthotropic constants](ANCF_ORTHOTROPY.md), and optional `materialRotation`, `shearFactorY`, `shearFactorZ` and `alphaDamp`. The complete element sets `nodes`, `width`, optional `length`, `materialFrame` and `integration`. Omit element-level height and material fields for a stack.
- Prepared `model.elements[i].layers` entries report the index, thickness, bottom, top and center offset in m and the constitutive properties. The original element-level material fields reflect the layer at Z = 0. Use the layer list to inspect a heterogeneous section and `model.totalMass` for its assembled system mass.
- Every layer shares the parent coordinates. For a Hermite element these are two positions and six vector gradients. A [quadratic element](ANCF_QUADRATIC.md) uses three positions and six transverse directors. Bonding is perfect. The displacement and velocity are continuous across interfaces. Stress components can jump. There are no slip, delamination, layer-specific warping, plasticity, through-width subdivisions or progressive failure variables.

## Stress and section resultants

`ancfBeamPoint(model, element, t, eta, zeta)` still uses the entire width and height. It returns `layer` and the reference section coordinate `z` in m. At an interface the query chooses the ply on its positive Z side within floating-point roundoff. To recover both values use local transverse coordinates with `ancfBeamLayerPoint`. Here the upper face of layer 0 and lower face of layer 1 are the same physical location.

```ts
const below = ancfBeamLayerPoint(beam, 0, 0, 0.5, 0, 1)
const above = ancfBeamLayerPoint(beam, 0, 1, 0.5, 0, -1)
const section = ancfBeamSection(beam, 0, 0.5)
```

All point queries give second Piola stress in material axes and `cauchy` in world axes. Compare world components when adjacent layers have different material orientations. The last two coordinates default to zero. In a layer query this means the center of that layer.

`ancfBeamSection` returns world `force` in N and `moment` in N m on the positive-X cut about the current geometric centerline, plus a `layers` list with each contribution about that same point. Denote the current transverse directors by Y and Z and the reference transverse coordinates in m by y and z. The section integrates

```text
dF = σ (Y × Z) dy dz
dM = (y Y + z Z) × dF .
```

Here σ includes material damping. The section uses three Gauss points in each direction within each ply and full point stresses, even for selectively integrated elements. A displacement element enforces equilibrium through weighted nodal forces. Pointwise traction recovery on a coarse mesh can differ from applied loads. For example the two axial contributions on the positive side of the midspan cut in the four-element example are 5.56125 and 8.78493 N. Their sum is 14.34618 N. For the actual support force use `beam.reaction` after solving and check convergence under mesh refinement for local quantities.

## Formulation and analytical checks

The position in ply i at normalized height ζ uses z = zᵢ + hᵢ ζ / 2, where zᵢ and hᵢ are its center and thickness. The reference and current Jacobians use this offset throughout. Integration applies the selected rule independently to each ply. The default selective rule evaluates the Poisson correction on each ply centerline. Subdividing one material into multiple plies changes this reduced integration rule. For an affine reference geometry, full integration preserves the homogeneous solution under artificial subdivisions. Six axial and two Gauss points along each transverse direction per layer integrate the consistent mass, gravity load and eccentric inertia.

The [mechanics tests](../../functions/tests/ancf-layers.test.ts) check stress jumps, current-area traction under finite stretches and rigid rotation, free fall, damping power, modal frequencies, scenario loading and failed-step rollback. Two useful controls use axial coordinate X, width b and thickness coordinate Z.

1. Impose uₓ = a X − k X Z and u𝓏 = k X²/2 on isotropic plies with zero Poisson ratio. At X = 0, let d = a − k Z. Then Pₓₓ = Eᵢ (d + 3d²/2 + d³/2). Integrating b Pₓₓ and b Z Pₓₓ analytically over the plies gives axial force and bending moment. The test uses a = 0.033 and k = 1.16/m.
2. For a unit-length beam release only the tip Z director's x coordinate q. The motion uₓ = q X Z gives axial strain q Z and engineering shear q X at first order. At zero Poisson ratio and unit shear factors, the generalized stiffness is b ∫ E(Z) (Z² + 1/6) dZ and mass is b ∫ ρ(Z) Z² dZ / 3 in the unit-length coordinates. Both eigensolvers recover √(K/M)/(2π).

## Project Chrono 10.0.0 controls

Chrono 10.0.0 provides one material per `ChElementBeamANCF_3243`. An external C++ client assembled one native element per layer, using Chrono's continuous integration, `ComputeInternalForces`, `ComputeKRMmatricesGlobal`, `ComputeMmatrixGlobal` and `GetPK2Stress`. The client supplies the interlayer kinematics, global assembly, Newton iterations and backward Euler update. The measurements validate the layered formulation against this construction. They do not establish a native Chrono layered element or a comparison of Chrono system integrators.

For each ply, translate each endpoint of its native element by zᵢ times the corresponding Z director. Add zᵢ (Zᴮ − Zᴬ) / L to **both** endpoint X slopes. This is the exact translation of the cubic Hermite centerline because the Z director varies linearly. Rotate the resulting eight vectors by the inverse of the ply orientation to use Chrono's fixed material axes. The combined map T is linear in the parent coordinates. Apply T to initial positions, current positions and rates, assemble forces by Tᵀ f and matrices by Tᵀ A T.

All controls use a straight 1 m member of width 0.1 m and total height 0.08 m. Native factors k₁ = 0.83, k₂ = 0.76 correspond to `shearFactorZ` and `shearFactorY`. In the following table I denotes an isotropic material with E = 1.3 MPa and ν = 0.26. O₁ and O₂ denote [orthotropic materials 3 and 2](ANCF_ORTHOTROPY.md#project-chrono-1000-measurements), respectively. Rotation angles are about Z. Triples list the plies from bottom to top.

| Stack | Materials | Thicknesses (mm) | Densities (kg/m³) | Angles (rad) | Damping times (ms) |
| --- | --- | --- | --- | --- | --- |
| 0 | I, I, I | 20, 40, 20 | 1000, 1000, 1000 | 0, 0, 0 | 3, 3, 3 |
| 1 | O₁, I, O₁ | 15, 50, 15 | 1550, 470, 1550 | −0.52, 0, 0.52 | 3, 8, 3 |
| 2 | O₁, O₂, O₁ | 14, 36, 30 | 1320, 420, 1610 | −0.37, 0.22, 0.51 | 0, 6, 2 |

The [36 imposed states](../../functions/tests/fixtures/chrono-ancf-layers-local.csv) include six deformations per stack with damping both disabled and enabled. Impose the listed tip positions, directors and rates on one clamped element. The restoring force is opposite PhysJS `internal`. Apply the tangent and damping matrices to xⱼ = cos(0.97 j) in zero-based coordinate order. Query each ply at (t,η,ζ) = (0.6,0.35,0.65), corresponding to native (0.2,0.35,0.65). The largest component differences were 3.53 × 10⁻¹² in restoring forces, 2.10 × 10⁻¹¹ in tangent action, 5.69 × 10⁻¹⁴ in damping action, 5.78 × 10⁻¹⁵ in mass entries and 3.21 × 10⁻⁹ Pa in second Piola stresses. Generalized force entries use N or N m.

The [99 solved observations](../../functions/tests/fixtures/chrono-ancf-layers-paths.csv) use each stack on meshes of 1, 2 and 4 elements. Apply (12,−0.14,0.18) N to the tip and +0.06 and −0.06 N m to its Y-director z and Z-director y coordinates. For static loading use multipliers 0.25, 0.5, 1, −0.25 and 0 with four equal increments to each target. From rest, separately apply unit loading for 15 ms and release for 15 ms using 1 ms backward Euler steps. Use absolute residual tolerances of 10⁻¹⁰ for static equilibrium and 10⁻⁸ for motion. Dynamic reactions include the full consistent inertia terms.

| Path | Samples | Tip position (m) | Gradient | Speed (m/s) | Gradient rate (1/s) | Root reaction (N or N m) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Static | 45 | 1.03 × 10⁻¹³ | 1.73 × 10⁻¹³ | — | — | 6.03 × 10⁻¹² |
| Dynamic | 54 | 1.87 × 10⁻¹³ | 1.70 × 10⁻¹¹ | 1.43 × 10⁻¹¹ | 1.28 × 10⁻⁹ | 5.19 × 10⁻⁹ |

The table shows maxima over the full external comparison. The [focused tests](../../functions/tests/ancf-layers-chrono.test.ts) include every imposed state and four complete load histories. Discretization errors can be much larger than the differences between implementations. For stack 2 the static tip Z displacement under unit loading changes from 0.33203 mm on one element to 0.99003 mm on two and 1.13958 mm on four.
