# Springs between ANCF cable points

Use `springs` to connect two [ANCF cable](ANCF_CABLES.md) branches or to support a material point with a fixed anchor. Both ends can also lie on one span. Run [the preloaded support](../../examples/ancf-springs.ts) with `bun examples/ancf-springs.ts` after building.

```ts
const connector: AncfCableSpring = {
  a: { element: 0, parameter: 0.72 },
  b: { position: [0.84, 0.2, 0] },
  stiffness: 180,
  damping: 3,
  restLength: 0.21
}
const cable = createSparseAncfCable({ nodes, elements, springs: [connector] })
stepSparseAncfCable(cable, 0.002)
const [load] = ancfCableSpringForces(cable)
```

Each endpoint selects one of `{ node }`, `{ element, parameter }` and `{ position }`. A parameter in [0, 1] follows the material coordinate of a cubic span, with 0 at its first node. A position in metres stays fixed in the world. At least one endpoint must belong to the cable. Indices are zero based. Use version 1 JSON or YAML with type `ancf-cable` or `sparse-ancf-cable`. Coupled cable checkpoints require matching springs.

## Loads and energy

The axial `stiffness` in N/m and `damping` in N s/m (default zero) are nonnegative and cannot both vanish. Omit `restLength` for the initial straight distance between attachments or give a positive neutral length in metres. The latter can prestress the network even on a cable span with the Chrono initial force subtraction. This is a massless, bidirectional element with no slack, unilateral stop, bending moment or failure criterion. Coincident points have no axial direction and are rejected. A stationary anchor has no rigid body dynamics.

For current positions A and B, write L = |B − A|, n = (B − A)/L, extension e = L − L₀ and relative velocity v = vB − vA. The signed tension is k e + c (v · n). The force on A is the tension times n. The force on B is opposite. A positive tension pulls the ends together. `ancfCableSpringForces` reports endpoints, forces, extension, length, speed v · n, tension, stored energy k e²/2 and dissipated power c (v · n)². It uses current velocities. Static equilibrium omits the viscous term.

`ancfCableResponse` and `sparseAncfCableResponse` return the same rows under `springs`, with totals `springEnergy` and `springPower` included in `strainEnergy` and `materialPower`. The attachment weights conjugate to nodal positions and slopes transfer point forces by virtual work. The position Jacobian includes changes of direction in both the force and its scalar speed. Transverse relative motion makes the damped tangent nonsymmetric. The sparse dynamic solver uses LU in that case. Both paths support adaptive stepping.

## Chrono 10.0.0 control

Connect a clamped one-metre X-directed cable tip at (1, 0, 0) to either a fixed point or another parallel cantilever tip at (1.05, 0.3, 0.4) m. Use one, two and four equal ChElementCableANCF spans per cable with E = 100 kPa, A = 0.01 m², I = 0.0001 m⁴, density 500 kg/m³, zero gravity. Add a ChElementSpring between tip nodes, 130 N/m, initially unloaded. Apply forces (2, 3, −1) and (0, −1, −2) N at the flexible tips. Start each history from rest.

Static force multipliers were 1, −0.5, 0 with Chrono DoStaticNonlinear(60) and 12 PhysJS load increments per target. Dynamic runs used twelve implicit Euler steps of 2 ms with load removed after step six. The two dynamic spring damping values were 0 and 2.5 N s/m. Chrono used SparseQR, relative and absolute dynamic tolerances 1e−10 and 1e−12. Both PhysJS Newton tolerances were 1e−10.

Largest absolute component differences over 18 histories and 162 observations, including both storage choices, rounded up:

| Load history | Position (m) | Velocity (m/s) | First tip slope | Signed force (N) |
| --- | ---: | ---: | ---: | ---: |
| Static | 1.80e−9 | 0 | 2.69e−9 | 4.75e−9 |
| Undamped motion | 1.30e−13 | 4.55e−11 | 3.92e−12 | 7.94e−13 |
| Damped motion | 1.31e−13 | 4.58e−11 | 3.96e−12 | 3.31e−11 |

[Regression tests](../../functions/tests/ancf-springs.test.ts) replay 14 native records. Chrono's element connects nodes. Between-node coupling is checked separately through virtual work, rigid motion and finite differences of energy and both force derivatives.
