# Twenty-node quadratic hexahedra

Use `type: hexa` and `order: 2` for bending, quadratic displacement fields and curved solid boundaries. Each corner and edge node carries three physical translations. The same 60 local coordinates enter dense and sparse stiffness, inertia, traction and stress calculations. Omitting `order` retains the [eight-node element](HEXAHEDRA.md).

Run `bun run build` and `bun examples/hexa20-bending.ts` to solve the [single-element cantilever](../../examples/hexa20-bending.ts). Its [JSON input](../../examples/hexa20-bending.json) uses a version 1 `sparse-structure` scenario. Equivalent YAML uses the following element entry under `options.elements`.

```yaml
- type: hexa
  order: 2
  integration: full
  nodes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]
  young: 1200000
  poisson: 0
  density: 2700
```

The two-metre beam has a 200 mm square cross section. A linear axial traction −Eκz on the end face produces constant curvature κ = 0.01 m⁻¹. With zero Poisson ratio, the exact small-strain displacement is (−κxz, 0, κx²/2). One full-rule element gives 20.0000000004 mm tip deflection, −1200.00000002 Pa upper-fibre axial stress and 0.016000000001 J strain energy. The exact values are 20 mm, −1200 Pa and 0.016 J. This patch test uses a straight beam and pure end moment. Other loading and curved geometry require mesh refinement checks.

## Connectivity and loads

Use natural coordinates (r,s,t) in [−1,1]³. The bottom corners A, B, C, D have (r,s) equal to (−1,−1), (+1,−1), (+1,+1), (−1,+1) at t = −1. E, F, G, H use the same order at t = +1.

| Local indices | Physical node order |
| --- | --- |
| 0–7 | A, B, C, D, E, F, G, H |
| 8–11 | AB, BC, CD, DA |
| 12–15 | EF, FG, GH, HE |
| 16–19 | AE, BF, CG, DH |

Each edge node lies at its natural midpoint. Displace its physical reference position to curve the edge. Cells sharing an edge must use the same midpoint index. The assembler rejects shared edges with mismatched interpolation orders. Fix all eight nodes of a clamped face, including its four midsides.

`hexaPoint` returns the 20 weights, physical gradients, position, displacement and velocity. `hexaStressAt` evaluates linear strain and stress. Use `solidStressAt` for the nonlinear models and `hexaVolume` for the current volume. `hexaFaceForces` integrates positive inward pressure or a world traction over a **reference** face with a 5 × 5 Gauss rule. Faces 0 through 5 correspond to −r, +r, −s, +s, −t, +t. Scatter its local xyz triples to the global nodes and add contributions at shared nodes. On a flat rectangular face with straight midpoint edges and uniform pressure, each corner receives −1/12 and each edge node +1/3 of the resultant. These signed shares preserve virtual work.

## Integration and limits

The corner basis for signs (a,b,c) is (1+ar)(1+bs)(1+ct)(ar+bs+ct−2)/8. An r-edge uses (1−r²)(1+bs)(1+ct)/4, with cyclic permutations for the other edges. The physical map and displacement use the same basis. There are no face or interior nodes.

- `integration: full` (default) uses 3 × 3 × 3 stations for stiffness and material response. `reduced` uses 2 × 2 × 2. The eight-node curvature and enhanced-strain options are incompatible with this element.
- **Use full integration for general statics.** The reduced rule has additional zero-energy modes without hourglass stabilization. For instance, the field A(r(s²−1/3), −s(r²−1/3), 0) on the natural cube has zero strain at every reduced point. With A = 0.01 m, E = 1200 Pa and ν = 0.25, full integration gives 0.1024 J. A reduced static system can be singular.
- Dense and sparse `structure`, `solid`, `plastic` and `finite-plastic` models accept this connectivity. Plasticity tracks each material station independently. Keep the rule and node order fixed through a load history. Nonlinear response uses the existing material and solver settings.
- Equal-share lumping uses ρV/20 at each node. `massModel: consistent` integrates the reference mass with 5³ Gauss points, exact for the polynomial products of degree at most nine per axis. This also preserves physical mass on curved reduced-rule cells.
- The determinant of the position Jacobian has degree at most five in each direction. A tensor Bernstein bound with adaptive subdivision checks the full reference cell and finite-strain trials. Trials require the local volume ratio to exceed 10⁻¹². Unresolved near-singular cells are rejected. This local test does not detect overlap between separate cells.

## Project Chrono 10.0.0 controls

The independent C++ client used `ChElementHexaCorot_20`, `ChNodeFEAxyz` and `ChContinuumElastic` with E = 2700 Pa, ν = 0.24 and ρ = 2.7 kg/m³. Gravity and Rayleigh damping were zero. Four full-rule tests covered a unit cube, a skew cell, a warped cell with curved edges and a rigidly moved copy of that cell. Three reduced-rule tests used the cube, the warped cell and a second curved geometry. Each element had five prescribed states covering rest, rigid motion, dilation, affine shear and a rotated nonuniform displacement. Four stress samples included a corner.

For native comparison, set `material: corotational`, `corotation: chrono-10` and use lumped mass. The moving frame follows the eight corners. The default tangent differentiates the frame rotation. Set `freezeRotation: true` when comparing the response tangent with Chrono's rotated stiffness matrix. The test direction has component sin(0.387(i+1)) at zero-based degree of freedom i.

Chrono 10.0.0's `ShapeFunctions` returned the canonical vertical order AE, BF, CG, DH. Its `ComputeJacobian` center gradients and mechanical results used BF, CG, DH, AE. The external client supplied and remapped those four mechanical slots. PhysJS uses the table above for all operations.

The static control clamped the bottom eight nodes and loaded the twelve free nodes on each full-rule cell. Separate implicit Euler runs on all seven cases used 12 steps of 1 ms, with load factors +1, 0, −1, 0 for 4, 3, 3 and 2 steps. Chrono used sparse LU. The following are peak absolute differences over both PhysJS storage paths, rounded up.

| Quantity | Absolute difference |
| --- | ---: |
| Restoring force after aligning signs | 1.16 × 10⁻¹² N |
| Frozen stiffness applied to test displacement | 1.96 × 10⁻¹¹ N |
| Local stress | 9.78 × 10⁻¹² Pa |
| Diagonal mass | 4.45 × 10⁻¹⁶ kg |
| Linear static displacement | 1.38 × 10⁻¹⁵ m |
| Transient displacement | 8.27 × 10⁻¹⁵ m |
| Transient velocity | 2.53 × 10⁻¹² m/s |

**Reduced volume matters for lumping.** For x,y,z in [0,1] and f = 4x(1−x), the curved map (x, y(1+0.32f), z(1−0.13f)) encloses 1.10448 m³. Chrono's reduced `GetVolume` returned 1.10817777778 m³, a 0.335% overestimate. The compatibility setting above, or `quadraticConvention: chrono-10` on linear structures, uses `element.hexa.reducedVolume` for lumping. The public `element.volume`, geometry queries and consistent inertia retain the physical volume.

The [native regression tests](../../functions/tests/hexa20-chrono.test.ts) replay forces, stiffness actions, stress and the first dynamic step on two curved cells. [Independent tests](../../functions/tests/hexa20.test.ts) cover interpolation, bending, inertia, folds, plastic histories and nonlinear tangent and rollback behavior. Native comparisons cover the elastic corotational element and linear static controls only.
