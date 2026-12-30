# Connecting an ANCF cable to rigid bodies

Use `createAncfCableFrameCoupling` to attach cable nodes to bodies in a 3D World. A dynamic payload receives the reaction on every step. A static body or a kinematic target supplies a support with a measurable load. Both dense and sparse [ANCF cables](ANCF_CABLES.md) support this interface. Run [the suspended payload example](../../examples/ancf-frame-coupling.ts) with `bun examples/ancf-frame-coupling.ts` after building the package.

```ts
const pair = createAncfCableFrameCoupling(world, cable, [
  { node: 0, body: support },
  { node: 2, body: payload, mode: 'both' },
])
const report = stepCoupledAncfCable(pair, 0.002)
const cableEnd = report.frameReactions?.find(r => r.node === 2)
const payloadLoad = report.loads.find(r => r.body === payload)
```

Call the coupled step once per time interval. It advances both states. Apply pending World forces or kinematic targets before this call. Cable gravity and World gravity are separate inputs. When a step uses `advance: createWasmStepper()`, WebAssembly advances the rigid trial and the finite-element solve runs in TypeScript. The default is the ordinary World `step`.

## Links and reactions

A link specifies a zero-based node, a body handle and one of three modes.

| Mode | Equations | Optional body-local data |
| --- | --- | --- |
| `position` (default) | Three position coordinates | `offset` in metres |
| `direction` | Two components of slope normal to an axis | Nonzero `direction` |
| `both` | Position plus slope alignment | Both values |

Omitted data are captured at binding time using the **original body frame**. A change of mass centre or principal axes preserves this attachment. A slope can stretch along its assigned axis. A direction link transfers bending torque and leaves rotation about the tangent free. An ANCF cable has no independent twist coordinate. Use [a line or plane guide](ANCF_CABLE_FRAMES.md#sliding-line-and-plane-guides) on a position link to permit frictionless sliding.

The cable's ordinary [prescribed supports](ANCF_CABLE_FRAMES.md) remain active. Each node's position and slope can use different bodies. Each triplet accepts a single constraint source and must have all three component axes available. Disabling a body temporarily releases its links. Removing it makes the handle stale. Rebuild the coupling after removal. Changing a target discontinuously, or binding an initially mismatched velocity, can create a large first-step impulse.

The optional fourth argument takes a list of `{ body, sphere }` bindings for [contact probes](ANCF_CONTACT.md) configured on the same cable. For a contact-only problem, continue to use `createAncfCableCoupling`. Multiple probes and links may share a body. Each body appears once in `report.loads`, in order of first appearance among probes followed by links.

- `frameReactions` contains active links in input order with original `binding`, `node` and `body`. For each link, `force` is the force **on the cable**, `slopeForce` is conjugate to slope and `torque` is the couple on the cable about the attachment point. The latter equals `slope × slopeForce`. Use `ancfCableFrameReactions(cable)` for separately prescribed supports.
- `loads` gives the total **on each body** from the cable. A link at position x contributes −F and −M − (x − c) × F, using body mass centre c, force F and couple M. Additions from active sphere contacts use the same moment origin. All vectors use world axes, N and N m. The body already received this load in the coupled step.

## Time stepping and failure handling

Each trial starts from the unconsumed World loads and accepted cable state. The solver applies an estimated force and torque per dynamic body, advances the World, then solves the cable by backward Euler with the resulting end poses. It updates all dynamic body loads together. The two models commit only after all loads converge. A failed Newton solve, stale handle, invalid sweep, excessive turn or failed outer iteration leaves both models unchanged.

For frame links the default `iteration: 'secant'` uses Broyden's second inverse update on imposed minus returned loads. It starts each step with zero loads and inverse scale `relaxation` (default 1). The solver retains up to 24 rank-one corrections before restarting the approximation. The usual relaxed force substitution, `iteration: 'fixed-point'`, remains the default for sphere-only couplings. A light payload can have lower mass than the effective cable mass at the link. In that case simple force substitution can diverge even at small steps.

For every dynamic body the norm of the mismatch in force and separately in torque must be below its absolute tolerance plus `relativeTolerance` times the larger norm of the imposed and returned values. Defaults are `forceTolerance: 1e-7` N, `torqueTolerance: 1e-8` N m, `relativeTolerance: 1e-7` and `maxIterations: 24`. Inspect `iterations`, `forceResidual` and `torqueResidual`. The latter two are the largest absolute mismatches. Set inner cable tolerances under `newton`.

Use a step small enough to resolve changes of direction, contact and bending. The tangent must turn less than 90° in each trial. A body angular speed times step duration of π or greater is rejected. Very large mass ratios, simultaneous impacts and discontinuous velocity or pose edits may require a smaller step, lower initial relaxation or a different loading history. This method solves the attachment at the end of the interval. It does not localize the instant of a link impact. One coupling advances one World and one cable model. Use one model with disconnected components when several cables exchange reactions through the same body.

## Checkpoints

```ts
const bytes = snapshotAncfCableCoupling(pair)
const restored = restoreAncfCableCoupling(newWorld, newCable, bytes)
stepCoupledAncfCable(restored, 0.002, { advance: createWasmStepper() })
```

Restore trusted local bytes into a 3D World with the same integrator and a cable constructed from the same reference model. The cable's version 1 JSON or YAML input is suitable for reconstruction. The packet contains the World, body handles, local link data, sphere bindings, current probes, time, kinematics, reactions, prescribed targets and current and previous loads. The reference check covers geometry, mass, element data, restraints, damping and contact definitions. The solver storage can change between dense and sparse. Keep the same storage, stepper and numerical settings for exact replay. The next accepted step regenerates contact diagnostics. A truncated packet or incompatible model fails before either target state changes.

## Direct Chrono 10 comparison

The [public tests](../../functions/tests/ancf-frame-coupling.test.ts) use a [nine-sample subset](../../functions/tests/fixtures/chrono-ancf-world.csv) of 585 dynamic samples. Reproduce the 30 native trajectories as follows.

1. In single-threaded PyChrono 10.0.0 `ChSystemSMC`, disable gravity and mesh automatic gravity. Use sparse QR and `ChTimestepperEulerImplicit` with absolute tolerance 1e−12, relative tolerance 1e−10 and a 90-iteration limit.
2. Connect one, two or four identical `ChElementCableANCF` elements along the X axis over 1 m. Use initial slope (1, 0, 0), density 500 kg/m³, E = 100 kPa, A = 0.01 m² and I = 0.0001 m⁴. The cable starts at rest with its first end free.
3. Give a free `ChBody` mass 3 kg, three principal inertias of 0.08 kg m², velocity (0.025, 0.05, −0.035) m/s and world spin (0.12, −0.21, 0.16) rad/s. Place its centre at the cable tip. Initialize `ChLinkNodeFrame`, `ChLinkNodeSlopeFrame` or both from the tip node and body. Repeat each case with a position link using centre (1, 0.12, −0.04) m instead.
4. Run 13 steps at 2 ms and repeat from the initial state for 26 steps at 1 ms. Rotate each link's `GetReactionOnNode()` by `GetFrameNodeAbs().GetRot()`, reverse the sign and include the position link's moment arm for the torque on the body.
5. For PhysJS, set both inner tolerances to 1e−10. Use outer relative tolerance 1e−9, force tolerance 1e−8 N and torque tolerance 1e−9 N m. Compare the world rotation vector, velocities, body and endpoint positions, tip slope and the two body reaction vectors.

Peak absolute component differences across both dense TypeScript and sparse cable with WASM rigid stepping are shown below. Bounds round upward. The first two columns include every step. The third aligns the fine run to the observation times of the coarse run.

| Quantity | 2 ms step | 1 ms step | 1 ms step sampled every 2 ms |
| --- | ---: | ---: | ---: |
| Body position, m | 1.80e−8 | 8.68e−9 | 8.68e−9 |
| Rotation vector, rad | 1.05e−6 | 5.17e−7 | 5.17e−7 |
| Linear velocity, m/s | 1.15e−6 | 5.68e−7 | 5.68e−7 |
| Spin, rad/s | 5.38e−5 | 2.70e−5 | 2.70e−5 |
| Cable tip position, m | 6.87e−8 | 3.41e−8 | 3.41e−8 |
| Cable tip slope | 4.76e−7 | 2.41e−7 | 2.41e−7 |
| Free root position, m | 1.52e−8 | 8.23e−9 | 8.23e−9 |
| Body force, N | 7.21e−4 | 7.24e−4 | 7.26e−5 |
| Body torque, N m | 1.20e−4 | 1.18e−4 | 2.33e−5 |

The initial velocity mismatch creates a large first-step reaction. At matched observation times the finer step reduced every listed discrepancy. The peak force discrepancy across **all** steps stayed close to 0.00072 N. Rigid rotation integration and the partitioned reaction solve both differ from Chrono. This comparison covers small rotations over 26 ms. It does not establish accuracy under large rotations, twisting sections, sustained impacts or many-body contact. PhysJS took at most ten outer iterations. Chrono took at most six Newton iterations in its full system. These iterations do different work.

The tests also check the total linear and angular impulse of a freely spinning payload against the consistent cable mass, including slope momenta, plus mixed probe and attachment reactions, automatic mass-frame changes, disabled links, rollback and checkpoint replay.
