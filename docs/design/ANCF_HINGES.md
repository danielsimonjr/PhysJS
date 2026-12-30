# Hinged joints in an ANCF cable network

Use `hinges` to connect the endpoints of two or more [ANCF cables](ANCF_CABLES.md) at a freely rotating joint. Each branch has its own node at the joint, so its tangent and stretch remain independent. A shared node without a hinge enforces continuity of the material slope as well as position.

Run [the three-branch example](../../examples/ancf-hinges.ts) with `bun examples/ancf-hinges.ts` after a build. The same options work in dense or sparse cables and version 1 JSON and YAML.

```ts
const hinge: AncfCableHinge = { nodes: [1, 3, 5] }
const cable = createSparseAncfCable({ nodes, elements, hinges: [hinge] })
cable.load.set([2, -3, 1], 6 * 1)
cable.load.set([-0.5, 0.2, 1], 6 * 3)
solveSparseAncfCable(cable, { steps: 12 })
const links = ancfCableHingeReactions(cable)
```

Each group must contain at least two distinct indices with exactly the same reference position. A node can belong to just one group. The first node is primary. In the example two links connect node 1 to nodes 3 and 5. Hinge topology is fixed for the life of the model.

- Apply mass and loads to the branches that physically carry them. All contributions enter the coupled equilibrium. A joint has no extra mass.
- Place any position restraint, [sliding guide](ANCF_CABLE_FRAMES.md#sliding-line-and-plane-guides) or [rigid position attachment](ANCF_CABLE_WORLD.md) on the primary node. Any branch may have its own slope restraint or direction link.
- Choose compatible initial translational velocities for a smooth start. A velocity difference at the joint produces a first-step impulse. If editing displacements directly, maintain exact coincidence. Time integration and static solves enforce coincidence automatically.
- Self-contact treats linked nodes as neighbors with zero material distance. Automatic detection excludes the adjacent spans even at zero exclusion length. Explicit contact patches sharing a hinge are rejected. Other pairs still follow the chosen [line contact](ANCF_LINES.md) or [patch](ANCF_CONTACT.md) controls.

## Forces and solver behavior

After a successful solve, `ancfCableHingeReactions` returns one row for each link in group and node order. `hinge` is the zero-based group index. `primary` and `other` name the nodes. `forceOnPrimary` and `forceOnOther` are opposite world-space forces in N applied at the common `position` in metres. The joint itself transmits no couple. For more than two branches the link forces use the chosen primary node as the common connection.

The raw `reaction` array includes the joint forces on each individual node. At a supported junction, sum the translational reactions over the group to obtain the **external** support force. The internal link forces cancel. `ancfCableFrameReactions` and the World attachment report already perform this sum for a position link. The intrinsic slope couple belongs only to the branch carrying the slope link.

The solver changes coordinates before applying any frame constraints. For each secondary translation, write uᵢ = y₀ + yᵢ, with u₀ = y₀ on the primary node. Set every relative yᵢ to zero, retaining those equations for reaction recovery. The displacement map T also applies to velocities. By virtual work the force map is Tᵀ. Both the full consistent mass and every tangent contribution use Tᵀ A T, including damping and contact. An entry maps to at most four entries in the hinge transformation. The sparse solve uses this mapping during assembly without forming a dense global transformation. Reaction recovery uses the inverse transpose.

The ordinary response queries still describe the original unconstrained elements in world coordinates. Use the solve or step functions to impose the joint. A failed Newton solve or rejected adaptive trial preserves the accepted state. A [World checkpoint](ANCF_CABLE_WORLD.md#checkpoints) requires the same junctions in the same order.

The ideal joint is spherical. It supports bending releases in any direction. There is no joint friction, rotational spring, break threshold, clearance or torsional degree of freedom. Free mechanisms can leave a static stiffness matrix singular. Supply sufficient restraints or use dynamics.

## Comparison with Project Chrono 10.0.0

The [tests](../../functions/tests/ancf-hinges.test.ts) use a [21-record subset](../../functions/tests/fixtures/chrono-ancf-hinges.csv) of 162 link observations from twelve native histories. Reproduce the histories as follows.

1. Use a single-threaded `ChSystemSMC`, sparse QR and zero gravity. Disable automatic mesh gravity. From points one metre along −X and −Y, and optionally −Z, run straight cables to the origin. Each branch has one or two equal `ChElementCableANCF` elements. Clamp its outer end and direct the initial unit slope along the positive axis. Use E = 100 kPa, A = 0.01 m², I = 0.0001 m⁴ and density 500 kg/m³.
2. Use separate `ChNodeFEAxyzD` tips at the origin. Add one `ChLinkNodeNode` from the X tip to each other tip. Record both node positions, both slopes, the other node velocity and `GetReactionOnNode1()` and `GetReactionOnNode2()` after every solve.
3. Apply (2, −3, 1) N at the X tip and (−0.5, 0.2, 1) N at the Y tip. Use static load multipliers 1, −0.5 and 0 in successive `DoStaticNonlinear(45)` calls. PhysJS uses 12 substeps per solve.
4. From rest, run twelve 2 ms implicit Euler steps. Apply full forces for six steps and then release. Repeat from rest with material damping time 0.002 s on every element. Use native absolute and relative tolerances 1e−12 and 1e−10 and a 120-iteration cap. Set both PhysJS Newton tolerances to 1e−10.

The table bounds the largest absolute component difference across both dense and sparse solves. Two native captures agreed exactly.

| Observation | Static | Undamped | Damped |
| --- | ---: | ---: | ---: |
| Position, m | 5.42e−14 | 2.09e−16 | 3.42e−14 |
| Slope | 1.62e−13 | 3.78e−15 | 5.90e−13 |
| Velocity, m/s | — | 3.80e−14 | 7.74e−12 |
| Link force, N | 7.76e−11 | 2.41e−12 | 6.34e−10 |

These results measure agreement for short motion and small deformations. Separate tests check initial velocity jumps, exact force balance with a support, primary-node permutation, contact exclusions, adaptive rollback and rigid-body coupling with both TypeScript and WASM rigid stepping.
