# Attach a point to a moving triangle

A face tie keeps a node at a fixed material location on a triangle, optionally above or below it. Use it for a payload on a flexible panel, a connector between nonmatching mesh locations, or an eccentric attachment to three points of a spatial frame. The triangle can translate, rotate and change shape. The tie transmits the force and the resulting offset moment through its three corners.

## Use

Set `faceTies` on a spatial beam or spatial shell, dense or sparse. In the [bracket example](../../examples/face-ties.ts) a point mass is 0.1 m above a panel. Run `bun examples/face-ties.ts` after building to obtain a static displacement, three corner forces and free motion after releasing the load.

```ts
const mount: SpatialFaceTie = { node: 4, face: [0, 1, 2] }
const s = createSparseSpatialShell({ nodes, elements, faceTies: [mount] })
solveSparseSpatialShell(s, { steps: 3 })
const { position, target, normal, gap, force, reactions } = spatialFaceTie(s, 0)
```

- `node` and the three ordered `face` indices are distinct nodes in the same spatial assembly. Positive offset follows (B − A) × (C − A) for face [A, B, C].
- The default weights are the projected reference point's barycentric coordinates. The default signed `offset` is its reference height in metres. Reversing the corners reverses both the inferred height and the reference normal, preserving the same physical attachment.
- Set `weights` to a nonnegative triple summing to 1 and `offset` to a signed number to override either default. For example `{node: 4, face: [0,1,2], weights: [0.3,0.5,0.2], offset: 0.1}`. Explicit values can create an initial gap. Start from a compatible configuration for dynamics, or solve a static assembly first to avoid a large initial correction.
- The result gives current world positions in metres, the unit normal, the gap `position − target`, resolved weights, signed offset, force on the point and the three **individual** forces on the corners, in face order. All forces are in world newtons. The solver already includes them. Fixed-support reactions on the model are separate.
- A tie acts on positions only. Node rotations are independent. A separate payload needs positive mass and inertia and, for statics, restraint of its unsupported rotations. Dense and sparse beam models also allow `elements: []` with face ties and explicit nodal masses and inertias. An isolated free system can step in time but has no unique static solution.

The same inputs work in version 1 JSON and YAML continuum scenarios. Beam checkpoints retain the latest multipliers and reject incompatible tie geometry on restore. Beam sliders and face ties can operate together on one model. Shell scenarios define the initial model. Adaptive trials use private copies of tie state, so a failed or rejected trial cannot alter accepted loads. Use `spatialFaceTie` for solved constraint forces. The element response APIs report material and panel forces separately.

## Geometry, equilibrium and tangent

For point p, corners xᵢ, weights wᵢ and offset d, define

```text
c = (x₂ − x₁) × (x₃ − x₁)
n = c / |c|
g = p − Σ wᵢ xᵢ − d n
```

Three multiplier equations enforce g = 0 at every accepted solve. With λ the force on the point, the force on corner i is −wᵢ λ − d (∂n/∂xᵢ)ᵀ λ. Omitting the second term would lose the eccentric moment. A rigid translation leaves the gap unchanged, so the four forces sum to zero. A rigid rotation rotates the gap. The resultant moment is therefore g × λ, zero on a compatible pose. The virtual work λ · δg vanishes for compatible motion.

The exact Newton tangent includes all changes in the normal. With P = I − nnᵀ, a variation u gives nᵤ = P cᵤ / |c|. For two variations u and v the second derivative is

```text
nᵤᵥ = (P cᵤᵥ − nᵤ (n · cᵥ) − nᵥ (n · cᵤ)) / |c| − n (nᵤ · nᵥ)
```

Only the 12 translational coordinates and three multipliers of each tie enter the local equations. The sparse path assembles these rows and columns directly. The dynamic equations scale the gap rows by a representative nodal mass divided by the squared substep, with a minimum scale of one. The force units of the multipliers are unchanged. Tests check each column by central differences and apply opposite forces above and below an oblique face to verify a pure couple.

## Scope

This is a bilateral connection with fixed material coordinates. It cannot release, slide or model friction and there is no collision search. On a quadrilateral panel the three selected corner positions define a plane. A warped panel's bilinear surface or independent shell director can differ from that plane. The solver rejects a collapsed or near-collinear face at evaluation, but cannot detect every intermediate inversion in one large increment. Use adequate substeps, independent constraints and enough supports to avoid singular systems. Point and face nodes must belong to one model.

## Project Chrono 10.0.0 control

A native `ChLinkNodeFace` connected four free `ChNodeFEAxyzrot` nodes in one `ChMesh`. Isolating this link removed any difference in beam or panel material stiffness. The [public trajectory fixture](../../functions/tests/fixtures/chrono-face-tie.csv) contains all 48 observations at 10 ms. The full measurement used 336 observations over three step sizes.

For reproduction, use corners A = (0.07, −0.08, 0.14), B = (0.92, 0.11, 0.15), C = (0.2, 0.62, −0.1) m. Start the point at 0.47 A + 0.17 B + 0.36 C + d n and all nodes at rest. Use masses 0.42, 0.81, 0.63, 0.88 kg in point, A, B, C order and isotropic inertia 0.014 kg m² at each node. Disable gravity and damping. Apply F = (0.5, −0.64, 2.31) N to the point, G = (−0.7, 1.1, 0.31) N to B and −F − G to C. Change the load factor every 40 ms from 1 to 0 to −0.4. Multiply these loads by six throughout the final case. Run each case for 120 ms at steps of 10, 5 and 2.5 ms. Native controls used implicit Euler, sparse LU, one thread, a 40-iteration cap and absolute tolerances of 1e−13.

The table gives maximum absolute component differences against native dynamics over both PhysJS solvers. Each force is reconstructed separately from the corresponding native node's mass times velocity increment divided by timestep, minus applied load.

| Signed height (m) | Load multiplier | Position (m) | Velocity (m/s) | Point force (N) | Individual corner force (N) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 1 | 6.67e−16 | 8.48e−14 | 2.55e−11 | 1.20e−11 |
| +0.14 | 1 | 3.96e−13 | 4.04e−12 | 3.20e−11 | 9.29e−11 |
| −0.14 | 1 | 6.59e−12 | 6.52e−11 | 2.07e−10 | 1.44e−9 |
| +0.24 | 6 | 1.38e−13 | 1.33e−12 | 1.33e−11 | 2.88e−11 |

PhysJS kept the gap under 6.94e−16 m, the net tie force under 3.56e−15 N, the net moment under 1.78e−15 N m and the free assembly momentum under 1.84e−15 kg m/s. The largest native reconstructed net moment was 1.26e−9 N m in the negative offset case at 5 ms. These measurements apply to the isolated connection. The flexible panel and combined sliding support tests independently check integration with deformable elements.

In all 336 samples, Chrono 10.0.0 returned identical vectors from `GetReactionOnNode()` and `GetReactionOnTriangle()`. Both agreed with the **triangle** resultant within 3.56e−15 N and differed from the measured point force by up to 28.76 N. PhysJS uses the physical signs. To compare with these native getters sum `reactions` or negate `force`.
