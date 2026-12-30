# Moving cable supports

Use `frames` in [an ANCF cable](ANCF_CABLES.md) to prescribe an absolute position, a material slope direction or both. For example, a cable sliding through a guide can change its local stretch while following the guide's axis. Run [the moving support example](../../examples/ancf-cable-frame.ts) with `bun examples/ancf-cable-frame.ts` after building the workspace.

Each `AncfCableFrame` names a zero-based `node`. Set `position` in world metres for a three-equation position link. Set `direction` to a nonzero world vector for a two-equation slope link. The vector is normalized and either sign defines the same line. It sets the slope parallel to that line while leaving the slope magnitude free. Use three ordinary slope restraints when the magnitude must also be fixed.

```ts
setAncfCableFrames(cable, [
  { node: 0, position: [0.01, 0, 0], direction: [1, 0.1, 0] }
])
stepAncfCable(cable, 0.002)
const [support] = ancfCableFrameReactions(cable)
```

Create the cable with `createAncfCable` or `createSparseAncfCable`. Version 1 `ancf-cable` and `sparse-ancf-cable` JSON and YAML scenarios accept the same `frames` array in `options`. The initial state is unchanged until a solve. Match initial targets to the cable when starting without an impact. `setAncfCableFrames` replaces all targets atomically. An empty array releases them. A node may have separate position and direction records. Each triplet can participate in only one frame and must have no ordinary fixed axes in that triplet.

Set the target for the end of a static solve or a backward Euler step. If the solver's `steps` count exceeds one, it linearly ramps the displacement in the final constraint basis. For a prescribed rotation history, supply a new direction before each physical step. An adaptive call interpolates position linearly and normalizes the linear interpolation between the initial and target directions, choosing the nearer sign of the target line. Supply intermediate targets for rotations approaching 90° and avoid configurations with zero slope.

## Reactions and equation reduction

Read `ancfCableFrameReactions` after a successful solve and before changing bindings. It returns one record per target, in order. Positions, slopes and reactions are expressed in world axes. A record reports only its own constraints.

| Output | Meaning |
| --- | --- |
| `force` | Force on the cable at `position` in N |
| `slopeForce` | Generalized force conjugate to the dimensionless `slope`, in N m |
| `torque` | Physical couple on the cable, `slope × slopeForce`, in N m |

The reaction on the support has the opposite sign. To find the moment on the cable about a point O, add (position − O) × force to torque. Using the unit direction in place of the actual material slope changes the torque on a stretched member.

For a direction link, construct an orthonormal basis Q with first column along the chosen line. Work in coordinates Qᵀ Δd for the displacement of the material slope d. Prescribe only the last two coordinates to cancel the corresponding components of Qᵀ d₀. The full consistent mass, derivatives of internal and contact forces, loads and previous velocities all use this change of basis. Each transformed matrix entry affects at most nine entries. Sparse solves retain sparse storage. The reaction includes support acceleration, material damping and mass damping. Transform the converged motion and reaction back to world axes. A rejected Newton step leaves the accepted cable state and probe histories intact.

For a check of stretch freedom, displace a straight 1 m cable to length λ = 1.12 m while holding both end positions and only the direction of the first slope. With EA = 1000 N the uniform tensile force is EA λ (λ² − 1)/2 = 142.464 N. The [inclined cable test](../../functions/tests/ancf-cable-frame.test.ts) also verifies that the first slope stretches to 1.12 with zero applied couple.

## Native Project Chrono 10.0.0 comparison

The external PyChrono client uses `ChSystemSMC`, one thread, sparse QR, no gravity and one, two or four `ChElementCableANCF` elements. The cable initially spans 1 m along X with unit X slopes, E = 100000 Pa, area 0.01 m², second moment 0.0001 m⁴ and density 500 kg/m³. Connect its root to a fixed `ChBody` by `ChLinkNodeFrame`, `ChLinkNodeSlopeFrame` or both. Rotate each link's `GetReactionOnNode()` vector to world axes using `GetFrameNodeAbs()`.

For statics, use both links and solve the tip loads (4, −2, 1), (18, −5, 7), (−2, 9, 6) and (0, 0, 0) N using `DoStaticNonlinear(45)`. PhysJS uses 16 increments per target. For dynamics, set the prescribed body pose before each 2 ms implicit Euler step. At step i from 1 through 24 use s = (1 − cos(π i / 24))/2, translation s (0.003, −0.005, 0.001) m and rotation 0.08 s radians about (0, 0.6, 0.8). Apply (6, −4, 2) N at the tip for 12 steps and release. Repeat all link combinations with zero and 0.002 s structural damping.

The table gives peak absolute component differences over both dense and sparse solves. The [public regression subset](../../functions/tests/fixtures/chrono-ancf-frames.csv) retains all static states and selected moving frames.

| Control | Samples | Tip position (m) | Force (N) | Couple (N m) |
| --- | ---: | ---: | ---: | ---: |
| Static | 12 | 8.10 × 10⁻⁹ | 1.56 × 10⁻¹² | 1.96 × 10⁻⁷ |
| Moving, undamped | 216 | 4.59 × 10⁻¹³ | 1.89 × 10⁻⁸ | 2.42 × 10⁻¹⁰ |
| Moving, damped with native limit 60 | 216 | 1.09 × 10⁻⁶ | 5.54 × 10⁻⁴ | 4.55 × 10⁻⁹ |
| Damped position link, four elements, native limit 180 | 24 | 3.28 × 10⁻¹⁴ | 1.21 × 10⁻⁸ | 0 |

In the four-element damped position-only case, Chrono reached its 60-iteration cap at step 16. The [extended run](../../functions/tests/fixtures/chrono-ancf-frames-extended.csv) repeated that trajectory with a limit of 180. Chrono's cumulative iteration counter rose from 53 to 224 in that step. The PhysJS settings and inputs stayed unchanged. The agreement is specific to these prescribed motions. The cable still has no torsion coordinate about its own tangent.
