# Eight-node hexahedra

A trilinear brick gives each of eight corners three translations. Use it for solid blocks, swept meshes and layered volumes with shared quadrilateral faces. Set [`curvature: true`](HEXA_CURVATURE.md) on affine bricks to add nine internal bending coordinates. For bending and near-incompressible response with the original 24 coordinates, choose [enhanced assumed strains](HEXA_ENHANCEMENT.md). For curved edges and quadratic displacement fields, choose a [twenty-node brick](HEXA20.md). This page describes the ordinary eight-node case.

Run `bun run build` and `bun examples/hexahedron.ts` for a [two-cell plastic block](../../examples/hexahedron.ts) with a fixed base and a shear traction of 14 Pa. The top center moves 306.21 mm under load and retains 228.87 mm after release. The maximum equivalent plastic strain reaches 0.12125 and dissipation totals 1.577 J.

## Mesh and input

Use `HexaElement` with `type: 'hexa'` in version 1 [continuum scenarios](CONTINUUM.md). The following YAML defines one clamped cube with a nodal force. Use `loadContinuum(text, 'yaml')` and `solveSparseSolid` to find its equilibrium. JSON takes the same fields.

```yaml
version: 1
type: sparse-solid
options:
  material: corotational
  corotation: chrono-10
  nodes:
    - { position: [0, 0, 0], fixed: [true, true, true] }
    - { position: [1, 0, 0], fixed: [true, true, true] }
    - { position: [1, 1, 0], fixed: [true, true, true] }
    - { position: [0, 1, 0], fixed: [true, true, true] }
    - { position: [0, 0, 1] }
    - { position: [1, 0, 1] }
    - { position: [1, 1, 1], load: [1, 0, 0] }
    - { position: [0, 1, 1] }
  elements:
    - type: hexa
      nodes: [0, 1, 2, 3, 4, 5, 6, 7]
      young: 2700
      poisson: 0.24
      density: 2.7
```

Number a lower face counterclockwise as seen from the upper face. Then list the matching upper corners in the same order. The natural coordinates (r,s,t) range from −1 to 1. The bottom four corners have t = −1 and (r,s) = (−1,−1), (1,−1), (1,1), (−1,1). The upper four have t = 1. Node numbers refer to the global mesh. Shared corners use the same indices.

| Model family | Brick behavior |
| --- | --- |
| `structure`, `sparse-structure` | Small-strain elasticity, equilibrium, time stepping and modes |
| `solid`, `sparse-solid` | Neo-Hookean, Saint Venant–Kirchhoff, [Mooney–Rivlin](MOONEY_RIVLIN.md) or corotational elasticity, nonlinear solves and modes |
| `plastic`, `sparse-plastic` | Small-strain J2 or Drucker–Prager flow with history |
| `finite-plastic`, `sparse-finite-plastic` | Multiplicative Hencky plasticity with J2 or Drucker–Prager flow |

Plastic models require `yieldStress` on each element. They accept `hardening` and `druckerPrager` as described in [solid mechanics](SOLID_MECHANICS.md). All four families allow tetrahedra in the same mesh. The first three also accept trusses. Use `stepAdaptive` for nonlinear dynamics when you need error control. Failed increments retain the preceding accepted configuration, velocity, time and history. Scenario serialization stores initial conditions only.

## Face loads and fields

- `hexaPoint(model, index, [r,s,t])` returns the reference point, current position, displacement, velocity, eight weights and reference gradients at the requested location. The first element has index zero.
- `hexaVolume(model, index, displacement?)` computes current volume in m³ and checks the trial geometry. The element's `volume` field holds reference volume.
- `elementStress` and `solidResponse` sample the center. For other points call `hexaStressAt(structure, index, [r,s,t])` or `solidStressAt(solid, index, [r,s,t], displacement?)`. For corotational results, `corotational.stress` gives the local elastic stress in Pa.
- `hexaFaceForces(model, index, face, traction)` integrates a dead load over the reference face with 3 × 3 Gauss quadrature. Faces 0 through 5 are −r, +r, −s, +s, −t, +t. Pass a scalar pressure in Pa, positive inward, or a Cartesian traction vector in Pa. A callback can return either at each reference position. The pressure follows the local normal of a warped reference face. Reusing the forces keeps their world directions fixed during deformation.

The 24 entries in an ordinary brick face load use local connectivity order. Scatter them to the global load vector once. Contributions at shared nodes add.

```ts
const e = model.elements[index]!;
const f = hexaFaceForces(model, index, 5, [14, 0, 0]);
for (const [i, node] of e.nodes.entries())
  for (let k = 0; k < 3; k++) model.load[3 * node + k]! += f[3 * i + k]!;
```

## Integration and solver choices

For a corner with signs (a,b,c), the shape function is (1+ar)(1+bs)(1+ct)/8. The same functions interpolate position and displacement. Full integration uses the eight corner sign triples scaled by 1/√3. In plastic models each entry of `history[index].points` retains one independent material state in that order. The additional center state follows the load path with zero weight. Adaptive stepping monitors the center and all eight histories. Sparse assembly accumulates one 24 × 24 tangent per cell before inserting entries in the global sparse system.

For meshes without curvature, the default diagonal inertia gives each corner one eighth of the mass. This can shift the center of mass on a distorted cell. Set `massModel: 'consistent'` to integrate ρ Nᵢ Nⱼ det J exactly with a 3 × 3 × 3 rule, including on a trilinear map. Constant gravity then uses the row sums. The integrand has degree at most four along each coordinate.

In the default [pointwise corotational model](COROTATIONAL_SOLIDS.md), a separate polar decomposition supplies the rigid rotation at each station. For `material: 'corotational'` with `corotation: 'chrono-10'`, one frame serves the entire cell. Its first axis joins the centroids of the −t and +t faces. Orthogonalize the −s to +s centroid direction against the first axis, then take the cross product for the third. Compare the current and reference frames to extract the rotation. This reproduces the local stress and rotated force convention of ChElementHexaCorot_8. The elastic energy in this convention is a diagnostic. Internal forces can depart from its gradient, and the stress pushed forward to the current configuration can be nonsymmetric.

Newton solves differentiate the frame rotation, giving a generally nonsymmetric tangent. Sparse solves use LU for this case. Pass `{ freezeRotation: true }` to `solidResponse` or `sparseSolidResponse` as the third argument to obtain the symmetric rotated linear stiffness used by Chrono. Modal analysis also freezes this frame.

## Validation

### Axial patch and mode convergence

A one-metre prism with a square 0.2 m cross section uses E = 2700 Pa, ν = 0 and ρ = 2.7 kg/m³. Fix x and y throughout and z at the base. Uniform end traction of 27 Pa gives exactly 10 mm extension. The fundamental longitudinal frequency is √(E/ρ)/4 = 7.905694 Hz. For n equal cells and θ = π/(2n) the discrete lumped frequency is n √(E/ρ) sin(θ/2)/π. Consistent mass multiplies that value by √(3/(2+cos θ)). Both errors approach one quarter of their previous value on doubling the mesh.

| Cells | Lumped (Hz) | Consistent (Hz) |
| ---: | ---: | ---: |
| 1 | 7.117625 | 8.717275 |
| 2 | 7.704062 | 8.110128 |
| 4 | 7.854994 | 7.956585 |
| 8 | 7.893001 | 7.918400 |
| 16 | 7.902520 | 7.908869 |

The [tests](../../functions/tests/hexahedron.test.ts) also check neo-Hookean extension to stretch λ = 1.32 at nominal traction E(λ − 1/λ)/2 with ν = 0, force derivatives, closed-face pressure work, a distorted cell's integrated mass, elastic unloading and failed-solve rollback.

### Project Chrono 10.0.0

An external C++ client evaluated ChElementHexaCorot_8 on a cube, an affine skew cell, a warped cell and a rigidly transformed warped cell. All had E = 2700 Pa, ν = 0.24 and ρ = 2.7 kg/m³. Five poses per shape covered rest, rigid motion, dilation, shear and nonuniform strain with rotation. The resistance is the negative of ComputeInternalForces. The stiffness action uses duᵢ = sin(0.387(i+1)) for i starting at zero. Four GetStress samples per pose include the center and a vertex.

For dynamics, clamp the lower face and apply (2.7+0.34(i−4), −1.25+0.42(i−5), 1.8−0.61(i−4)) N to each upper node i from 4 through 7. Scale by +1 for 12 steps, zero for 8, −1 for 10 and zero for 10. Use implicit Euler at 3 ms, sparse LU, zero gravity and zero damping. The native system used up to 45 iterations, relative tolerance 10⁻¹¹ and absolute tolerance 10⁻¹³. Let the first dynamic step initialize the element. An additional explicit Setup doubled the measured stiffness on this build. The client checks K₀₀ against a separately initialized static element.

| Peak absolute component discrepancy | Chrono frame | Pointwise polar frame |
| --- | ---: | ---: |
| Resistance, 160 node vectors | 6.02 × 10⁻¹³ N | 8.70 N |
| Frozen stiffness action, 160 vectors | 1.37 × 10⁻¹² N | 101.64 N |
| Local stress, 80 tensors | 2.70 × 10⁻¹² Pa | 58.10 Pa |
| Rotation matrix | 6.67 × 10⁻¹⁶ | 0.11688 |
| Displacement, 640 node states | 3.17 × 10⁻¹³ m | 0.12671 mm |
| Velocity, 640 node states | 1.23 × 10⁻¹¹ m/s | 0.004861 m/s |

A second client prescribed eight corner motions on a unit ChElementHexaANCF_3813_9 brick with its extra center curvature held at zero. The Hencky Drucker–Prager material used E = 1000 Pa, ν = 0.25, yield stress 40 Pa, hardening 0 or 100 Pa, friction 30°, dilation 30° or 9° and each of the three calibrations. Two spatial fields and ten steps including reversal gave 24 load paths and 5,760 corner force components. On the warped path the spread of equivalent plastic strain across the PhysJS stations reached 0.13927.

The maximum corner force discrepancy was 9.58 × 10⁻¹³ N with `forceVolume: 'current'`. This option multiplies the nominal force integrand by the local volume ratio and includes its derivative in the tangent. It is nonconservative. The default reference-volume weighting preserves the usual work pairing and differed by up to 9.49 N. The control covers prescribed corner forces only. See [free curvature bricks](HEXA_CURVATURE.md) for the 33-coordinate formulation and native center-force checks. The checked-in numerical fixtures sample both external sweeps.

## Geometry checks and limits

The reference determinant must exceed 64 times machine epsilon times the cube of the longest edge. For finite-deformation trials the local volume ratio must exceed 10⁻¹² throughout the cell. The map determinant is triquadratic. PhysJS converts its 27 grid samples to Bernstein coefficients and subdivides uncertain patches by de Casteljau bisection. This catches folds between grid and quadrature points. It conservatively rejects cells unresolved after 24 levels or 1,024 splits. Tests include a hidden fold and a valid cell twisted by 120°.

These floating-point checks address local orientation. They do not test global self-intersection or overlaps with other cells. Shared quadratic edges require compatible midside nodes. Supply conforming faces yourself, especially where quadrilateral and triangular meshes meet. Full displacement integration can lock for nearly incompressible materials and slender members in bending. Refine the mesh and verify convergence. The ordinary brick has no mixed pressure variable, enhanced strain modes, reduced integration, follower pressure or contact law.
