# Two-body impact comparison

[Measured samples](../../functions/tests/fixtures/head-on.json) record a single impact from five external runs. [The regression test](../../functions/tests/reference-impact.test.ts) checks the same experiment using both PhysJS steppers. No external engine runs in the build or tests.

## Experiment

Use SI units. Create a fresh world with gravity −9.81 along Y. Set both bodies moving freely, with no damping, rotation, initial angular velocity or other constraints. The planar shapes are disks and the spatial shapes are spheres. All Z components are zero. Each shape has radius 0.5, friction zero and restitution 0.75.

| Body | Initial centre (x, y) | Initial velocity (x, y) | Density |
| --- | --- | --- | --- |
| A | (−1, 2) | (2, 0) | 1 |
| B | (1, 2) | (−2, 0) | 2 |

Advance 120 times with a fixed 1/120 s external step. Read world positions and velocities immediately after steps 15, 30, 31, 32, 60 and 120. Each sample contains the step number followed by x, y, vx, vy for A and then B. Density is mass per unit area in 2D and mass per unit volume in 3D.

### Capture settings

Generate any replacement samples outside the workspace. The existing captures used these settings on Linux x86-64.

- [Box2D v3.2.0](https://github.com/erincatto/box2d/tree/v3.2.0) and [Box3D v0.1.0](https://github.com/erincatto/box3d/tree/v0.1.0) used the C APIs with GCC 14.2, single precision, native instructions and floating point contraction disabled. Start with default world, body and shape definitions. Disable sleeping, create A before B, set the shape material on each disk or sphere and request one substep in each world step.
- [Rapier 2D](https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.21.0) and [Rapier 3D](https://www.npmjs.com/package/@dimforge/rapier3d-compat/v/0.21.0) used the standalone 0.21.0 WASM distributions with Node 24.22.3. Set the world timestep, create dynamic bodies with sleeping disabled and attach ball colliders. Leave solver iterations at their defaults.
- [Chrono 10.0.0](https://github.com/projectchrono/chrono/tree/10.0.0) used the Project Chrono Linux PyChrono build `py312h98ab86c_1198` with one OpenMP thread. Use `ChSystemNSC`, the Bullet collision backend and `ChBodyEasySphere` with collision enabled and visualization disabled. Share a `ChContactMaterialNSC` and call `DoStepDynamics` for each interval.
- PhysJS uses the default semi-implicit Euler integrator and contact settings with `step` or `createWasmStepper()`. Run `cd functions && bun test tests/reference-impact.test.ts` to check the captures.

## Results

Analytically the bodies touch at 0.25 s. Conservation of horizontal momentum and a relative separation speed of 3 m/s give outgoing velocities −8/3 and 1/3 m/s. PhysJS checks both invariants to ten decimal places. These are absolute differences at the sampled times, rounded up. Horizontal velocity comparisons exclude the one frame in which Box3D and PhysJS are on opposite sides of the impact.

| Reference | First sampled negative A vx | Largest x difference (m) | Largest y difference (m) | Largest vx difference after both bounce (m/s) |
| --- | ---: | ---: | ---: | ---: |
| Chrono | 31 | 2.2e−10 | 1e−13 | 3e−10 |
| Box2D | 31 | 0.01667 | 0.000003 | 4e−7 |
| Box3D | 32 | 0.05605 | 0.000003 | 2e−7 |
| Rapier 2D | 31 | 0.01667 | 0.03065 | 4e−7 |
| Rapier 3D | 31 | 0.01667 | 0.03065 | 2e−7 |

At step 31 Box3D still reports A moving at +2 m/s while PhysJS reports −8/3 m/s. The test checks the step of the reversal separately. Rapier accumulates a different vertical displacement even before first contact. The test bounds vertical error over time separately from horizontal contact error. These margins apply only to this scene. Oblique impacts, friction, dense stacks, articulated systems and material failure require their own comparisons.

## Oblique impact with sticking and sliding

The [second experiment](../../functions/tests/reference-oblique.test.ts) isolates friction during restitution. Use the same builds and step size as above, gravity zero, density 1 on both bodies, radius 0.5 m, zero initial spin and restitution 0.75. Begin touching at (−0.4, −0.3) and (0.4, 0.3) m with velocities (2, 0) and (−2, 0) m/s. Repeat with friction coefficients 0.4 and 0.05. The [external samples](../../functions/tests/fixtures/oblique.json) store vx, vy, angular velocity about Z for each body at step 12.

The relative normal closing speed is 3.2 m/s and the tangential speed is 2.4 m/s. Write jn and jt for the normal and tangential impulse magnitudes divided by the mass of one body. Tangential velocity changes by K jt, where K = 6 for disks and K = 7 for spheres including spin. With friction 0.4 all the models stop sliding, giving jn = 2.8 and jt = 2.4/K. At friction 0.05 sliding persists.

| Contact law at friction 0.05 | Normal impulse / mass (m/s) | Tangential impulse / mass (m/s) | Spin (rad/s) |
| --- | ---: | ---: | ---: |
| PhysJS default, disk | 2.800000 | 0.140000 | 0.560000 |
| PhysJS default, sphere | 2.800000 | 0.140000 | 0.700000 |
| Box2D and Rapier 2D | 2.800000 | 0.080000 | 0.320000 |
| Box3D and Rapier 3D | 2.800000 | 0.080000 | 0.400000 |
| Chrono NSC, sphere | 2.835192 | 0.141760 | 0.708798 |

Set the `frictionModel` field inside `solver` when creating the world. Each setting applies to rigid contact rows on both steppers and in workers.

- `'coulomb'` is the existing default. The tangential disk radius is μ times the entire normal impulse, including restitution.
- `'compression'` solves friction and rolling resistance during compression. Only contacts that carried positive normal impulse receive the separate normal restitution pass. In this test the friction budget is μ × 1.6, consistent with the measured Box and Rapier responses. The final normal pass does not re-solve the joint rows. Check joint drift when using this setting for impacts on constrained bodies.
- `'cone'` jointly projects the normal and two tangential impulses onto the friction cone using a diagonal effective-mass metric. The associated friction law couples sliding and normal separation. For the sliding test the normal impulse per mass is (5.6 + 2.4 μ)/(2 + K μ²), consistent with the measured Chrono response. This law can separate surfaces under tangential motion. Speculative contacts across a positive gap retain the ordinary disk projection.

The compression and cone settings reproduce the corresponding reference velocities to within 4e−7 m/s per component and spins to within 1.1e−5 rad/s across the two friction values. The largest angular difference occurs in the 3D Rapier sticking run. These bounds apply to isolated disks and spheres. More general inertia tensors, multi-contact friction and constrained rebounds require additional tests.

## Finite sweeps and separated surface points in 3D

Pass `nscContact` on a rigid step to use a projected successive over-relaxation (PSOR) contact solve. It includes speculative contacts within the world's contact margin. Use this setting for comparisons with Chrono's non-smooth contact (NSC) formulation, especially when sliding starts before geometric touch.

```ts
import { createWorld, step, type NscContactOptions } from '@danielsimonjr/physjs';

const world = createWorld({
  dims: 3,
  solver: { iterations: 60, warmStart: false, contactMargin: 0.004 },
});
const nscContact: NscContactOptions = { tolerance: 1e-13 };
// After attaching the bodies and colliders, pass the same options on each step.
step(world, 0.002, {
  nscContact,
  postSolve({ pointA, pointB, impulse }) {
    // B receives impulse at pointB and A receives its opposite at pointA.
  },
});
```

The option also works with the Wasm stepper and parallel rigid workers. Supply it again after restoring a snapshot. Omitting it keeps the world's usual contact law. It overrides the ordinary disk or diagonal-metric cone projection. The solver rejects 2D worlds, compression friction, contact stiffness and a simultaneous `contactResponse`. The reduced-coordinate scene solver has its own contact formulation.

- Each point has one normal and two tangential rows. The three trial impulses use the same scale, `omega` divided by the mean diagonal inverse effective mass of responding rows. They are projected together onto the circular Coulomb cone, then applied before visiting the next point. The relaxation factor defaults to 1 and must lie strictly between 0 and 2. Reduce it if strongly anisotropic contacts oscillate. This range alone cannot guarantee convergence.
- Write depth $d$ as positive for overlap, $h$ for step length and $u$ for relative normal speed, positive when separating. The target speed is $\min(d/h, v_\mathrm{max})$, with `maxRecoverySpeed` defaulting to 0.6 m/s. A rebound $b=-eu$ replaces this target when it exceeds both `minBounceSpeed` (default 0.15 m/s) and $-d/h$. Thus an accepted bounce can be slower than overlap recovery. `bouncePhase: 'incoming'` (default) measures the rebound before force integration. Use `'free'` to include velocity changes from the step's loads. Both solve against the loaded velocities before advancing positions.
- The default `tolerance` of zero runs the full iteration budget. A positive value in m/s ends contact-only islands after a sweep if each normal's **pre-update** closing deficit was below tolerance. This one-sided test can stop while friction is still changing. Islands with joint rows always run their full budget.
- The reported `position` stays at the manifold midpoint. Reconstruct each surface point by offsetting along the normal by half the signed depth, positive on A and negative on B. The separate arms affect slip, angular impulses and contact work. An isolated pair conserves total linear momentum. Tangential impulses applied at separated points can leave a net couple of magnitude $|d|\,|J_t|$. Choose the margin with care.
- The existing rolling and twist resistance limits still apply independently. Multipoint ordering, joint row updates, contact generation and warm starting remain those of PhysJS. A positive gap can produce an outward impulse from sliding alone. Keep this in mind for static loads, broad margins and coarse steps.

### Direct Chrono controls

The [34 single-step cases](../../functions/tests/fixtures/chrono-nsc.json) use Chrono 10.0.0, Bullet with a suggested envelope of 2 mm per body and 1 mm margin, PSOR tolerance 1e−13 and warm starting disabled. A 10 kg sphere of radius 0.2 m meets a fixed 12 × 2 × 12 m box or a second moving 6 kg sphere of radius 0.25 m. PhysJS uses a half-space in the fixed cases. Each sample records its own speeds, angular rates, gravity, step size, friction and iteration budget. Rotations about (1, 2, 3) apply to the complete initial scene. Columns `a` and `b` hold final world linear then angular velocity. Run `cd functions && bun test tests/nsc-contact.test.ts` to check both steppers.

At 2 m/s tangential speed, 1 mm gap, friction 0.8 and a 2 ms step, the first projected sweep gives 0.251524 m/s outward velocity. The native one-sided test stops there. Continuing to a fixed point gives 0.339506 m/s. With 0.1 mm overlap, 0.2 m/s incoming speed, gravity 10 m/s², a 10 ms step and restitution 0.7, the measured outgoing speed is 0.010 m/s. The incoming rebound is below threshold. Switching to free velocity would instead yield 0.210 m/s.

| Control | Cases | Largest absolute linear component difference (m/s) | Largest absolute angular component difference (rad/s) |
| --- | ---: | ---: | ---: |
| Zero rolling resistance, including rotated scenes, moving pairs and gravity | 32 | 0.0000714 | 0.000302 |
| Rolling resistance of 2 or 3 mm | 2 | 0.000417 | 0.291 |

The rolling cases have a maximum difference of 0.00215 rad/s in the angular velocity vector projected onto the tangent plane. In the tilted case Chrono reduces the initial spin about the normal from 0.3 rad/s to about 0.000002 rad/s. PhysJS preserves that spin at zero twist resistance. The [tests](../../functions/tests/nsc-contact.test.ts) check the transverse error and the preserved spin separately. These measurements do not bound the error in stacks or constrained machinery.

### Reproducing the Chrono 10 spin response

**Warning** — the following compatibility setting can arrest spin across a gap with zero normal load. Keep the default `spinProjection: 'bounded'` for physical torque limits.

```ts
const world = createWorld({
  dims: 3,
  solver: { iterations: 160, warmStart: false, contactMargin: 0.004 },
});
// Both surfaces in this experiment have rollingFriction of 0.003 m
// and spinningFriction of 0 m.
step(world, 0.002, {
  nscContact: { spinProjection: 'chrono10', tolerance: 1e-13 },
});
```

The switch applies only when the mixed per-point `rollingFriction` is positive and `spinningFriction` is exactly zero. Dimensionless `rollingResistance` alone does not activate it. A positive spinning length always limits the axial impulse to that length times the normal impulse. Removing both lengths disables both per-point couples. Changes to collider materials or contact overrides take effect on the next solve.

At an active point the diagnostic applies an equal and opposite angular impulse about the normal. In each sweep its change is minus `omega` times the relative spin divided by the combined inverse inertia about that axis. A locked axis with zero response gets no impulse. Without any other coupling each sweep multiplies remaining relative spin by `1 − omega`. The impulse has no normal-load limit. Read the signed world couple on B from `postSolve.angularImpulse` in N m s, including at zero normal impulse. Use `warmStart: false` throughout the comparison. A cached couple would be clipped to zero by the physical zero-length bound, and a load-independent impulse from an old contact must not carry into a new contact or another material. The solver rejects the compatibility option with warm starting enabled.

The [native controls](../../functions/tests/fixtures/chrono-nsc-spin.json) use the previous Chrono setup with a 2 ms step. A 10 kg, 0.2 m sphere with 3 mm rolling length starts at −3 rad/s about the normal, 3 mm above the box and moving away at 1 m/s. At zero spinning length Chrono and the diagnostic apply +0.48 N m s on the sphere despite zero normal impulse. With 1 mm spinning length both preserve −3 rad/s. Beyond the contact envelope at 6 mm both preserve spin regardless of length.

| Single-step cases | Count | Peak relative spin error, bounded (rad/s) | Peak relative spin error, chrono10 (rad/s) |
| --- | ---: | ---: | ---: |
| Positive rolling length, zero spinning length | 16 | 3.240 | 0.00000192 |
| Positive spinning length | 13 | 0.00493 | 0.00493 |
| Both lengths zero | 3 | <1e−12 | <1e−12 |

The controls include a moving 6 kg sphere, tilted contacts, finite sweeps at relaxation factors 0.75, 1 and 1.2, and sliding. A separate six-step run changes both materials on a loaded pair at 10 m/s² gravity and reverses the input spin. Reducing the spinning length from 10 µm to exactly zero changes the measured output from 1.999987 to approximately 0 rad/s for a 2 rad/s input. The diagnostic stays within 0.000961 rad/s on this sequence. A TypeScript checkpoint before the zero crossing replays exactly in Wasm.

The diagnostic reproduces the measured axial discontinuity only. Normal loads and transverse rolling remain subject to PhysJS constraints. For example, after a 1 mm overlap impact at 1 m/s with no sliding friction, Chrono gives about 0.04537 N m s of rolling impulse against 14.99983 N s of normal impulse. A 3 mm bound permits about 0.04500 N m s. PhysJS retains that bound. These tests cover isotropic spheres, with no guarantee of matching anisotropic inertia, interacting patches or native solver ordering.

### Joint rows in the same NSC sweep

Select individual rigid joints with `nscContact.joints`. Each selected joint contributes scalar equations visited in anchor, tilt, drive and stop order. Both bodies can move. Unselected joints retain their ordinary constraints and block solvers.

```ts
import {
  addBody, addJoint, createWorld, step,
  type JointHandle, type NscJointOptions,
} from '@danielsimonjr/physjs';

const w = createWorld({ dims: 3, solver: { iterations: 60, warmStart: false } });
const bodyA = addBody(w, { type: 'static' });
const bodyB = addBody(w, {
  type: 'dynamic', position: [0.3, 0, 0], mass: 2, inertia: [0.2, 0.2, 0.2],
});
const h = addJoint(w, {
  type: 'hinge', bodyA, bodyB, anchorA: [0, 0, 0], axis: [0, 0, 1],
});
const joints = new Map<JointHandle, NscJointOptions>();
joints.set(h, { model: 'lock', frameA: [1, 0, 0, 0] });
step(w, 0.002, { nscContact: { joints, maxRecoverySpeed: 0.6, omega: 1 } });
```

- `'lock'` accepts spherical and hinge joints. It projects the anchor offset on A's rotating marker axes, with the force on both bodies applied at B's anchor. Differentiating the rotating axes gives this common lever point even when the anchors are split. A hinge adds two components of the vector part of its relative unit quaternion, measured in the marker's XY plane.
- `'direction'` accepts hinges and universals. Its first three equations use the world XYZ anchor differences, with forces applied at the respective anchors. A separated pair can therefore receive a net moment. A hinge projects B's two rotating tangents onto A's shaft axis. A universal keeps its two journals perpendicular using their dot product.
- `frameA` is an optional unit quaternion in A's local coordinates, scalar first. The spherical default is A's body frame. The hinge marker Z must agree with A's local hinge axis. By default X is the normalized projection of body X onto its normal plane, using body Y when the absolute local X component of the axis is at least 0.9. Y completes the right-handed frame. A universal uses its joint axes and rejects a separate marker.
- For each scalar residual $C$ use the target $-C/h$ clamped symmetrically by `maxRecoverySpeed`. The units are m/s for offsets and inverse seconds for the dimensionless angular equations. The limit is per equation. For example, at 0.2 rad tilt and a cap of 0.6, the lock and direction equations yield 1.206 and 0.612 rad/s respectively for an isolated isotropic rotor. Each row uses its actual inverse effective mass with relaxation `omega`. The world's usual joint correction fraction is bypassed on these rows.
- Singular starts have a bounded geometric fallback. At hinge swing of 60 degrees or more, use the shortest rotation between shaft axes. At universal departures of 60 degrees or more from perpendicular, use a normalized cross axis and the angular residual. These safeguards can differ from Chrono at large misalignments. Drive, spring and stop rows about the free coordinate retain their PhysJS timing and effort bounds.

Pass the map again after restoring a snapshot and remove entries for broken or deleted joints. Stale handles, compliant anchor settings, soft pin bushings and a simultaneous `jointResponse` on the same handle are rejected. Finite budgets are sensitive to the frame axes, equation order and contact set. Joint islands always use the full sweep budget.

The [40 native measurements](../../functions/tests/fixtures/chrono-nsc-links.json) use Chrono 10.0.0 NSC, no gravity, cold PSOR, a 2 ms step and tolerance 1e−14. The first 32 cover `ChLinkLockSpherical`, `ChLinkLockRevolute`, `ChLinkRevolute` and `ChLinkUniversal` with a fixed or moving A. Chrono initializes each link with B first and A second. The cases vary offset, marker rotation, lever arm, angular speed, relaxation (0.85 to 1.15), recovery cap and budget (1 to 90 sweeps). The final eight constrain a 10 kg, 0.2 m sphere with a lock revolute against a floor with friction 0.4, at 0.4 mm overlap or 0.15 mm clearance. Bullet uses a 10 × 2 × 10 m box and PhysJS a half-space. Both use a combined 4 mm envelope and zero restitution.

| Largest absolute component difference | Ordinary joints, m/s | Selected joints, m/s | Ordinary joints, rad/s | Selected joints, rad/s |
| --- | ---: | ---: | ---: | ---: |
| 32 isolated steps | 2.716 | 2.67 × 10⁻¹⁵ | 49.39 | 1.28 × 10⁻¹⁴ |
| 8 steps with floor contact | 0.299 | 5.49 × 10⁻⁶ | 1.906 | 3.39 × 10⁻⁵ |

Both columns use the same NSC contact option. The largest isolated differences include deliberate large initial displacements that engage recovery clipping. [Public checks](../../functions/tests/nsc-links.test.ts) cover TypeScript and Wasm, paired momentum, torque limits, singular starts and rollback on invalid inputs. See [loaded belt closure](TRACKS.md#measured-pin-constraints) for a longer comparison.

### Box envelopes against half-spaces

Pass `boxPlaneEnvelope` in metres to `findContacts` or in a rigid step's `nscContact`. This option models the feature locations measured in Chrono 10 with a Bullet box supported on a large box face. Use a 3D half-space for that support. For a 2 mm envelope on each object, choose a 4 mm pair margin. The default envelope is zero.

```ts
import { addBody, addCollider, createWorld, findContacts, step } from '@danielsimonjr/physjs';

const margin = 0.004;
const w = createWorld({
  dims: 3,
  solver: { iterations: 60, warmStart: false, contactMargin: margin },
});
const floor = addBody(w, { type: 'static' });
const pad = addBody(w, { type: 'dynamic', position: [0, 0.016, 0] });
addCollider(w, floor, { density: 1, shape: { type: 'halfSpace', normal: [0, 1, 0] } });
addCollider(w, pad, { density: 1200, shape: { type: 'box', halfExtents: [0.055, 0.015, 0.095] } });
const nscContact = { boxPlaneEnvelope: 0.002 };
const points = findContacts(w, { margin, ...nscContact })[0]!.points;
step(w, 0.002, { nscContact });
```

Here all four gaps are 1 mm. The X and Z arms are 57 and 97 mm in absolute value. Increasing only the contact margin leaves those arms at 55 and 95 mm. An envelope changes the torque transmitted by an impulse and can also change whether a tilted corner is inside the search range.

For envelope $e$, grow each half-extent by $e$ and move the resulting box witness by $e$ along the outward ground normal. The support plane is unchanged. If $n$ is the unit ground normal in box coordinates, the smallest gap decreases by $e(\lVert n\rVert_1-1)$, between zero and $(\sqrt{3}-1)e$. Requiring $0 \leq e \leq \mathrm{margin}/2$ bounds the expansion within the broadphase search. Keep the envelope small relative to the box. The true shape, inertia and spatial queries remain unchanged. A contact skin adds its usual stand-off distance separately.

- The incident face starts at its negative corner in both transverse coordinates. Flip the higher-index transverse coordinate first, then the lower one, then the higher one again. Keep this order through clipping. Ordering matters for a finite number of sweeps.
- Pair-local support is rebuilt from the current plane normal, including in collision workers and local island substeps. Marked pairs skip manifold recycling. Sensor, voxel-linked and internal-edge-filtered shapes retain ordinary geometry. Other shape pairs, continuous sweep geometry and body mass remain unchanged.
- A half-space has no boundaries. Use the mode on faces wide enough to avoid edges. It omits Bullet’s persistence of earlier points beyond the envelope. The option belongs to the query or step, so supply it again after restoring the world.

#### Independent box measurements

Chrono 10.0.0 used Bullet, a suggested margin of 1 mm, cold NSC with 60 PSOR sweeps, no gravity, zero restitution, sliding friction 0.8 and a 2 ms step. A 4 kg box measuring 110 × 190 × 30 mm slips and spins over a fixed 40 × 20 × 1 m support. The first 120 measurements vary the per-body envelope over 1, 2 and 4 mm, rotation of the whole assembly, body pitch up to 0.51 rad, coupled roll and five initial clearances. A further 24 cover every box face in both creation orders. [The public test](../../functions/tests/box-plane.test.ts) replays [32 of these samples](../../functions/tests/fixtures/chrono-box-plane.csv) with TypeScript and Wasm. Each row holds case, envelope, world normal, centre, quaternion, entering linear and angular velocities, point count, outgoing linear and angular velocities, then box and floor witnesses, normal impulse and world impulse on the box for each point.

| NSC setting over 144 cases | Points recovered out of 268 | Peak linear speed vector error (m/s) | Peak angular speed vector error (rad/s) |
| --- | ---: | ---: | ---: |
| Margin only | 252 | 0.1878 | 4.5413 |
| Box envelope | 268 | 0.00003072 | 0.001274 |

With the envelope enabled, the largest error norm over the two concatenated witnesses was 8.45 × 10⁻⁸ m. The combined error norm for normal impulse and the three world impulse components peaked at 0.000509 N s. These controls used the default PhysJS integrator. Even the 32 free-flight samples showed up to 0.001273 rad/s angular error, so the remaining difference includes rotational integration.

### Box and cylinder contacts

Use `boxCylinderMargin` for a box and a solid cylindrical roller whose sharp rims would otherwise generate a clipped contact patch. A positive value is an **inward radius in metres**. It selects one contact witness per collider pair. The box shrinks by that radius on each half-axis. The cylinder shrinks by the same amount in radius and half-height. Each core is then swept by a sphere of that radius. The face planes, end planes and cylindrical wall stay fixed. A positive `margin` can also admit separated points. Zero inward radius preserves ordinary geometry and clipping.

```ts
const world = createWorld({
  dims: 3,
  gravity: [0, 0, -9.81],
  solver: { contactMargin: 0.004, warmStart: false, iterations: 60 },
});
const pad = addBody(world, { type: 'static', position: [0, 0, -0.015] });
addCollider(world, pad, {
  shape: { type: 'box', halfExtents: [0.40, 0.09, 0.015] },
  density: 1, friction: 0.4,
});
const wheel = addBody(world, {
  type: 'dynamic', position: [-0.1, 0.058, 0.2553],
  linearVelocity: [0.8, 0, 0], angularVelocity: [0, 2, 0],
  mass: 25.76, inertia: [0.618, 1.12, 0.618],
});
addCollider(world, wheel, {
  shape: { type: 'cylinder', radius: 0.255, halfHeight: 0.0325 },
  density: 1, friction: 0.4, contributesMass: false,
});
const profile = { boxCylinderMargin: 0.001 };
const contacts = findContacts(world, { margin: 0.004, ...profile });
step(world, 0.002, { nscContact: profile });
```

The radius must be smaller than each half-extent, cylinder radius and half-height on the selected pairs. Pair-local rounding preserves mass, inertia and geometry on all other pairs. Sensors, voxel-linked and internal-edge-filtered colliders keep ordinary geometry. The rounded pair skips recycled manifolds. Workers and island substeps use the same temporary geometry. Supply the options again after restoring a snapshot. Queries for distance, ray hits and continuous sweeps still use the authored collider shapes.

#### Chrono 10 finite search

The default rounded profile uses the ordinary GJK convergence criterion. For the single-precision Bullet comparison, add `boxCylinderSearch: 'chrono10'` to the same profile on the query and step. This diagnostic is sensitive to world orientation and feature size. **It can change the sign of a small gap or change a load from braking to driving.** It requires a positive inward radius.

An independent Chrono 10.0.0 probe classified a test point against a triangle with a fourth vertex of varying height. Across four edge lengths from 0.1 to 2 m, the classifier treated tetrahedra with an absolute determinant of 9.99 × 10⁻⁵ m³ as degenerate and distinguished opposite sides at 1.001 × 10⁻⁴ m³. The determinant is six times the tetrahedron volume. A second probe called the installed detector directly on the same transformed shapes as the dynamic trials. With the cylinder first it reproduced all 194 reported clearances within 1 μm, including when the equal-vertex tolerance was set to zero. With the box first only 25 matched. PhysJS fixes the search direction to world +Y from the box toward the cylinder, switching its sign in reverse pair order. An exactly axial direction selects the positive local X rim point.

The diagnostic tests a determinant threshold of 10⁻⁴ m³ when adding a fourth GJK support point. For the closest simplex vector $v$, let $D=|v|$ and $w$ be the new support point in direction $-v$. The core distance lies between the supporting plane $v \cdot w / D$ and the current upper bound $D$. PhysJS only accepts the early stop when the lower bound is positive, the current surface gap is within range, and the interval width is at most the search margin and each remaining core half dimension. Otherwise it continues searching. This prevents the early exit from discarding an in-range candidate or treating overlapping cores as separated. The uncertainty bound applies to distance. It does not bound displacement of a witness along a nearly flat patch.

#### Independent impact and rolling controls

The native stand used a 25.76 kg uniform cylinder of width 65 mm, radius 255 or 305 mm, a fixed box, 60 cold PSOR sweeps, 500 Hz, zero gravity and restitution and friction 0.4. The 270 controls combine inward radii of 0.3, 1 and 2 mm, envelopes of 1 and 2 mm per shape, nine poses and five offsets including misses. The cases cover overhang, tilted contact, rotated assemblies and contact between an end cap and a thin guide. The PhysJS pair margin is twice the envelope. Errors below are RMS norms of the outgoing velocity differences over all 270 trials.

| Geometry and search | Points | Cases disagreeing on contact | Linear (m/s) | Angular (rad/s) |
| --- | ---: | ---: | ---: | ---: |
| Native Chrono | 194 | 0 | 0 | 0 |
| Ordinary sharp manifold | 336 | 22 | 0.20493 | 0.35786 |
| Rounded shapes with ordinary manifold clipping | 390 | 28 | 0.19968 | 0.34758 |
| Inward radius, one closest witness | 198 | 28 | 0.19985 | 0.34755 |
| Inward radius, bounded finite search | 198 | 28 | 0.05709 | 0.12317 |

Of the 182 cases with a point in both single-witness profiles and Chrono, 26 ordinary closest distances and 120 sampled distances matched within 10 μm. The sampled profile still had maximum errors of 0.463 m/s and 1.178 rad/s over the 270 trials. This comparison leaves differences in precision, deep overlap handling and the positive-gap search boundary.

The [public tests](../../functions/tests/box-cylinder.test.ts) run [54 measured cases](../../functions/tests/fixtures/chrono-box-cylinder.csv) on both steppers. They cycle the offset index through all combinations of station, envelope and requested margin. Fixture fields are case ID, envelope, requested margin, station, offset, native box and cylinder model margins, box lengths and quaternion, cylinder radius, position and quaternion, incoming velocity and spin, native count and outgoing velocity and spin. A detected point appends gap, cylinder and box witnesses, normal toward the cylinder, scalar normal impulse and impulse on the cylinder. The native collision model reported a reduced 1.14 mm margin on 20 narrow-guide cases. Reading the actual child dimensions showed that those cores had already used the requested 2 mm.

For a rolling control use the example above and run 120 steps. Add 800 N downward and torque about world Y of 0, +140 and −140 N m over three 40-step intervals. With initial tilt −0.01 rad about X, peak errors changed from 2.89 to 2.23 mm in position and from 1.46 to 0.424 rad/s in spin when switching from closest to sampled. In a second control centred at Y = 0 with zero tilt, load and drive torque, the position error **increased** from 0.46 to 3.98 mm. Chrono retained four surface points on 447 of 480 steps across four rolling trajectories. The single-witness profiles recompute one point per pair and do not reproduce that persistence. All 270 stand trials and all four rolling controls repeated exactly between the TypeScript and Wasm steppers.

#### Rolling supports across steps

To keep a moving patch, turn on `boxCylinderPersistence` in the previous example. The option works with either rounded search. It needs a positive `boxCylinderMargin` and a positive world contact margin. Use the same margin when previewing the next patch.

```ts
const rolling = {
  boxCylinderMargin: 0.001,
  boxCylinderSearch: 'chrono10',
  boxCylinderPersistence: true,
} as const;
for (let i = 0; i < 120; i++) {
  applyForce(world, wheel, [0, 0, -800]);
  applyTorque(world, wheel, [0, i < 40 ? 0 : i < 80 ? 140 : -140, 0]);
  step(world, 0.002, { nscContact: rolling });
}
const preview = findContacts(world, { margin: 0.004, ...rolling });
```

Each step still computes one new support. Before inserting it, PhysJS transports the previous supports in each collider frame. Each pair keeps its original **world normal**. Two local anchors include half the contact margin per side. Their separation along the normal, plus the contact margin and minus both contact skins, gives the effective gap. Undoing the extra envelope gives the individual force application points. Each NSC block uses its own normal, tangent frame and two moment arms.

- A support expires when either the effective gap exceeds the regular contact margin by more than the breaking distance or the transverse displacement exceeds that distance. The breaking distance is 0.3 times the sum of the inward radius and half the regular contact margin. It is capped by the margin and each remaining core half-size. For the example it is 0.9 mm. Soft CCD prediction does not enlarge it.
- To avoid ghost loads, old points with normals opposing the fresh normal or over one margin deeper than the fresh support are discarded. Without a fresh point, only separated supports beyond the nominal range can remain. Fast motion, large pose changes and large margin-to-feature ratios can therefore break history earlier than in Chrono.
- Refresh the nearest local cylinder anchor within the breaking distance. Otherwise append until four points are present. For a fifth point keep the deepest support and favour the widest quadrilateral using the cross product of two local chords. Expired slots are backfilled from the end. Finite sweep budgets make slot order observable.
- For this option `manifold.points` uses slot order, and `manifold.normal` in queries and filters describes the first slot. Read each `point.roller` for its own normal, local anchors, effective world points and number of successful transports since the latest refresh. In `postSolve`, `contact.normal`, `pointA` and `pointB` describe that report's impulse. Force events sum individual normal vectors weighted by force. Their scalar magnitude still sums the individual force magnitudes. Hit events use the fastest approaching support's direction. Equal and opposite impulses preserve linear momentum. Distinct arms can transmit a couple, with the transverse lever bounded by the breaking distance.
- Snapshots include the moving supports. Supply the options again after restoring. Queries leave history unchanged. An ordinary step, a profile change, removal of the pair or disabling recycling clears its history. Explicit `recycleContacts: false` or `setBodyContactRecycling(world, body, false)` selects fresh supports. Impulse warm starting is independent. History also works with cold starts, worker collision jobs and island substeps.

**Independent rolling measurements.** Chrono 10's Bullet manifolds gave the relative breaking distance above across 36 combinations of size, envelope and inward radius and four overrides of the global breaking threshold. The reference recorded each fresh candidate before comparing it with retained local anchors. Replaying the recorded local candidates in a separate double-precision calculation recovered all 1,856 ordered pairs within 1 μm. Reconstructing local candidates in PhysJS from the recorded world midpoints, gaps and poses matched all slots on 476 of 480 steps. One changed slot persisted over the last four centred steps.

The following live tests use only the initial state and externally applied loads. They use Bun 1.4.2, the bounded finite search and the example's inertia and solver. Peak errors against the native trace are Euclidean norms. Offset is 58 mm along Y, tilt is −0.01 rad about X. Loaded runs apply the force and reversing torque above.

| Run | Position, fresh (mm) | Position, retained (mm) | Spin, fresh (rad/s) | Spin, retained (rad/s) |
| --- | ---: | ---: | ---: | ---: |
| Centred, unloaded | 3.980 | 1.829 | 0.158 | 0.150 |
| Offset, unloaded | 0.877 | 0.947 | 0.124 | 0.049 |
| Offset, loaded | 2.067 | 1.720 | 0.819 | 0.627 |
| Offset, loaded and tilted | 2.234 | 1.749 | 0.424 | 0.789 |

The retained run produced 1,856 points with four on 448 steps. TypeScript and Wasm agreed on every report in this runtime. Changes to support selection, arithmetic or the runtime can change the active set, especially for near-flat patches. The tilted spin result illustrates that retention can increase peak error. The [short fixture](../../functions/tests/fixtures/chrono-roller-patch.csv) contains the first 12 measured steps in each loaded run. Fields are run, step, downward load, Y torque, position, quaternion, world velocity, angular velocity and number of reports.

#### Carrying the search direction across world frames

For explicit control over the finite search, supply `boxCylinderSeed` with `boxCylinderSearch: 'chrono10'`. The seed is a unit three-vector in world axes, pointing from the box toward the cylinder. The solver reverses it for the opposite handle order. For example, a change of coordinates from Chrono's X forward, Y left, Z up to X right, Y up, Z backward sends each vector $(x,y,z)$ to $(-y,z,-x)$. The detector's Y seed therefore becomes $(-1,0,0)$.

```ts
const settings = {
  boxCylinderMargin: 0.001,
  boxCylinderSearch: 'chrono10',
  boxCylinderSeed: [-1, 0, 0],
} as const;
const patch = findContacts(world, { margin: 0.004, ...settings });
step(world, 0.002, { nscContact: settings });
```

Rotate all poses, forces and velocities consistently. On an exactly axial seed the cylinder's positive local X rim point resolves the tie. Preserve that local orientation too, even though rotation about the symmetry axis leaves the solid unchanged. A seed change invalidates retained supports, including a change between omitted and explicit world Y. The cached seed is copied, serialized and checked when restoring a snapshot. Workers and local island substeps use the same seed.

**Numerical sensitivity.** An explicit seed selects fixed-order arithmetic for the radial length of each sampled cylinder support. For local radial coordinates $x,z$ and $a=\max(|x|,|z|)$, evaluate $a\sqrt{(x/a)^2+(z/a)^2}$, returning zero when $a=0$. Omitting the seed preserves the previous world Y search and host `Math.hypot`. In the first native stand case, `Math.hypot(0.02629896753631375, -0.1436624233538325)` differed by one unit in the last place between Bun 1.4.2 and Node 24.22.3. This changed the number of radial evaluations and shifted the witness by 1.42 μm.

Across 270 impacts the two runtimes originally differed by over 10⁻⁶ in at least one reported component on 15 rows. Explicit world Y reduced that count to zero, with maximum absolute component difference 1.57 × 10⁻¹⁴. Across 480 single-point rolling steps the corresponding count fell from 53 to zero with peak difference 4.21 × 10⁻⁹. The centred run agreed exactly between runtimes, both reaching 4.183 mm peak position error relative to Chrono. This improves repeatability without guaranteeing bitwise portability or greater physical accuracy.

The next control uses the original 270 native outputs. PhysJS rotates the **entire** stand and transforms its results back into the native frame. The comparison uses a single witness, a 2 ms step, cold starts and 60 sweeps as above. Paired witnesses count when the norm of their concatenated errors is less than 0.1 mm.

| Coordinate convention and explicit seed | Matching witnesses | RMS linear error (m/s) | RMS angular error (rad/s) |
| --- | ---: | ---: | ---: |
| Native axes, +Y | 112 | 0.05706 | 0.12271 |
| Rotated axes, +Y | 0 | 0.10576 | 0.20347 |
| Rotated axes, −X | 113 | 0.05854 | 0.13270 |

All three yielded 198 points, with 28 disagreement cases on contact presence. TypeScript and Wasm matched within each runtime. The finite search remains sensitive to near ties after a change of coordinates. [The regression](../../functions/tests/box-cylinder.test.ts) rotates every other row of the 54-case fixture and checks measured arms and velocity vectors on both steppers.
