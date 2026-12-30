# Sliding supports for B-spline beams

Use a slider when a [spline beam](BEAM_SPLINES.md) passes through a prescribed eyelet. It restrains two transverse motions and lets the material slide and rotate freely. Several supports can act on the same spline. The active span and material coordinate follow the current deformation. Reactions are available after a static solve or implicit dynamic step.

## Model and results

In `createSpatialBeam` or `createSparseSpatialBeam`, add a `sliders` array of `SpatialBeamSlider` objects. Version 1 JSON and YAML accept the same data.

```ts
const options = {
  nodes,
  elements,
  sliders: [{ member: 0, position: [0.35, 0, 0] }],
}
const beam = createSparseSpatialBeam(options)
solveSparseSpatialBeam(beam)
setSpatialBeamSlider(beam, 0, [0.65, 0.003, 0])
stepSparseSpatialBeam(beam, 0.06, { steps: 12 })
const support = spatialBeamSlider(beam, 0)
```

Run [the example](../../examples/beam-slider.ts) with `bun examples/beam-slider.ts` after building.

- `member` indexes the input element before expansion into spline spans. It must define `cosserat.spline` of degree 2, 3 or 4.
- `position` is the outlet in world metres. The optional reference `rotation` is a scalar-first unit quaternion. Its local X axis defines the nominal sliding direction. The default is the identity.
- `rule` defaults to `normal`. It locates the current centerline through the eyelet and enforces the two constraints with exact multipliers. The optional `chrono-10` convention follows the measured native sampling and incremental kinematics described below.
- `setSpatialBeamSlider` sets the next position target. It is interpolated from the last accepted position across the requested increments. Use small increments for a rapidly moving guide. The normal rule supports [adaptive dynamics](ADAPTIVE_SPATIAL.md).
- `spatialBeamSlider` reports the accepted outlet `position`, selected centerline `point`, world unit `tangent`, local position difference `offset`, compiled `element`, local fraction `t` and original knot `parameter`.
- `force` acts on the beam. `reaction` acts on the guide and `moment` is its couple about the prescribed outlet. Forces are world N and moments are world N m. The `nodes` and `forces` arrays give the transfer to active controls. The solver already applies the load. Do not add it to `beam.load` a second time.

For restart, save `spatialBeamCheckpoint(beam)` and pass it as `checkpoint` on an equivalent beam, including between dense and sparse solvers. Guide definitions are checked with the assembly. The checkpoint preserves pending targets, accepted positions and reaction multipliers. Rejected solves preserve accepted guide state and leave the pending target available for retry.

## Mechanics

For the default rule, let r(t) be the current centerline, o the outlet and a its unit X axis. Solve a · (r(t) − o) = 0 on the full member. The local polynomial is isolated on each knot span, counting a shared endpoint once. The transverse constraints are b · (r(t) − o) = 0 for the outlet's Y and Z directions b.

Eliminating the moving coordinate gives the gradient for control i

```text
dt_i = −N_i a / (a · r′)
d_i  =  N_i [b − a (b · r′) / (a · r′)]
```

Primes here denote span derivatives and Nᵢ are the position basis functions. The bracketed vector v is perpendicular to the instantaneous centerline tangent. The support therefore does no work in a pure sliding motion. Its resultant is the sum of the two v vectors times their force multipliers. The exact second variation in directions x and y is

```text
v · (δr′_x dt_y + δr′_y dt_x + r″ dt_x dt_y)
```

The dense and sparse Newton systems both include the two multiplier rows, their transposes and the multiplier-weighted geometric tangent. The constraint rows are scaled by a force-per-distance factor based on span stiffness and nodal inertia. Scaling does not add compliance. The sparse linear report includes the multiplier unknowns. The model's direct elastic response functions still describe the members and bushings alone. Use the slider query for support loads.

The model requires a single regular crossing. It rejects a missing crossing, a second distinct crossing, a span in the outlet plane or a crossing with |a · tangent| ≤ 1e−9. Keep the crossing inside the spline, clear of tangent discontinuities and independently constrained nodes. Redundant constraints can make the tangent singular. The model has no friction, outlet clearance, end stop or automatic release. Without a carrier node the outlet orientation is fixed and its position is prescribed. Use a [moving frame](MOVING_BEAM_SLIDERS.md) for a dynamic or rotating outlet with an offset reaction couple.

## Project Chrono 10.0.0

The [fixture](../../functions/tests/fixtures/chrono-beam-slider.csv) covers 38 records from a 270-record native C++ comparison with `ChLinkBeamIGAFrame` and `ChElementBeamIGA`. Use a 1 m spline along X, first control fixed, open uniform knots, Greville control locations, one or three spans and p Gauss points for degree p. Use E = 1000, G = 400, A = 0.8, Iy = 0.001, Iz = 0.002, J = 0.003, shear factors 0.125 and 0.075, and density 1.25 in SI units. Set no gravity or damping. Use one thread, sparse LU, a fixed body at the outlet and a tip force (0.06, 0.07, −0.023) N. In PhysJS select `cosserat.momentRule: 'average'`, `spline.rotationRule: 'span-log'` and `spline.massRule: 'equal'`.

Chrono 10 locates a sample by testing six equally spaced points per span. Its implicit link preserves the transverse **velocity increment** constraint at that sample. A new contact station may already have transverse velocity and offset. Both can persist. For compatibility, `rule: 'chrono-10'` selects the nearest of the same stations, applies loads in the guide's Y and Z axes, and suppresses the selected sample's transverse velocity change in a dynamic step. Changing the outlet position chooses a station. The sampled dynamic rule does not drag the point transversely or correct its positional drift. It requires fixed time steps. In statics it restrains transverse position at the sample.

### Static controls

Use native `DoStaticLinear` at degrees 2, 3 and 4 for X locations 0.4, 0.45, 0.6, 0.72 and 0.8 m. Approximate the linear response in PhysJS by multiplying the load by 1e−4 and dividing solved displacements and reactions by the same factor. Across 30 cases, the largest component differences in the two solvers were

| Guide rule | Tip displacement (m) | Reaction (N) | Knot parameter |
| --- | ---: | ---: | ---: |
| Sampled | 7.15e−9 | 8.72e−8 | 1.12e−16 |
| Normal | 0.001035 | 0.01346 | 0.0801 |

On one span, the native X = 0.45 m case selects 0.4. The normal guide resolves the crossing at the actual target.

### Dynamic controls and reaction reporting

Use three spans and degrees 2 and 3. Advance 24 steps of 2 ms with implicit Euler, changing the load factor every eight steps from 1 to 0 to −0.55. Hold the guide at 0.6 m, or move it every four steps from 4/15 to 9/15 m or from 11/15 to 6/15 m by increments of 1/15 m. Repeat the forward sweep with an explicit system update, and the stationary case at a lower iteration limit. Native tolerances were 1e−11 relative and 1e−13 absolute. All measured implicit steps reached the configured limit of 60 or 6 iterations.

**The native dynamic reaction getters depend on the iteration cap.** On the first step of the stationary quadratic case, the spline Y getter gave −0.0204709934510 N at 60 iterations and −0.00204709508319 N at 6. Both trajectories independently imply −0.000341183303108 N. PhysJS reports the force that balances momentum.

For that independent check, form each free control's translational residual using Chrono's measured mass, velocity increment divided by the step, internal force and applied force. Recover the scalar weights Nᵢ with `ComputeNF` under unit X load at the selected station. The least squares force is Σ Nᵢ rᵢ / Σ Nᵢ². The largest remaining control residual norm was 1.16e−12 N. Dividing the getter by the recorded iteration count agreed with the balance within 1.35e−8 N here. That observation alone does not establish a general conversion.

| Peak component difference over 240 dynamic samples | Tip position (m) | Tip speed (m/s) | Force vs balance (N) | Force vs raw getter (N) |
| --- | ---: | ---: | ---: | ---: |
| Sampled | 5.98e−13 | 5.36e−11 | 2.24e−10 | 0.977 |
| Normal | 2.51e−6 | 1.40e−4 | 0.859 | 1.202 |

The moving sample accumulated up to 1.54e−5 m transverse offset by norm. Enforcing position through each support move can require a large impulse. The normal rule keeps the point on the guide, which explains the difference in peak reaction as the chosen station changes.
