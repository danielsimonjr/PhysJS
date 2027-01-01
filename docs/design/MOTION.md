# Motion, queries and contact response

Use SI units and right-handed axes. World vectors have two components in a planar world, where rotation and angular velocity are single-element arrays. The collision APIs return three-component world points and normals in either dimension.

## Body controls

- `applyImpulse(world, body, impulse, point?)` changes velocity immediately. An optional world application point also adds angular impulse. `applyAngularImpulse` accepts N m s. `applyForceAtPoint` adds a load for the next step.
- Transform positions with `worldPoint` and `localPoint`. Use `velocityAtPoint` for the material velocity including the angular term. `applyDrag` accepts flow velocity, density, area and drag coefficient. `applyBuoyancy` expects a known displaced volume and its centre. `explode` applies attenuated radial impulses to enabled dynamic bodies at their centres of mass; `applyExplosion(world, options)` applies Box2D/Box3D-style surface-proximity, projected-cross-section impulses (with inner `radius`, outer `falloff`, `filter`, optional `occlusion` and `wake` control) at each shape's nearest surface witness so off-centre blasts impart realistic spin. A direct `applyImpulse` call can also edit a paused body.
- `setAxisLocks(w, b, { translation: [false, true], rotation: true })` restricts a planar body to horizontal motion. See [world-axis locks](#world-axis-locks) for individual 3D rotation controls.
- `setBodyType` derives mass from attached shapes when returning to dynamic motion. Use `setMassProperties` after the switch for a body without mass-bearing shapes. Changes to contributing shapes replace manual mass properties. `setDensity` updates one shape and validates the resulting compound.
- `setKinematicTarget` moves a position-driven body during the next step. Velocities follow the position difference and shortest rotation, then reset at the destination. Pending targets survive snapshots.
- `sleepBody`, `wakeBody`, `wakeTouching`, `setGravity`, `setGravityScale` and `setDamping` control rest and response at runtime. Connected dynamic bodies (through active non-sensor contacts or non-filter joints) sleep as an island only once every member is ready, while static bodies, sensors and filter joints never merge islands. `wakeTouching(world, body, options?)` wakes sleeping dynamic bodies touching `body` (and, unless `propagate: false`, their connected sleeping islands) in deterministic slot order. Read runtime parameters back with `getGravity`, `getGravityScale` and `getDamping`, inspect or clear accumulated one-step loads with `getForce`, `getTorque`, `resetForces` and `resetTorques`, list live handles with `colliderHandles`, `getBodyColliders`, `jointHandles` and `getBodyJoints`, and attach opaque application metadata with `userData` on descriptors or `getBodyUserData` / `setBodyUserData`, `getColliderUserData` / `setColliderUserData`, and `getJointUserData` / `setJointUserData` (stored in a host-side `WeakMap` so any JS value is kept by reference across `step`, transactional substeps, parallel steps, coupled steps, and same-world `restore`; `snapshot`/`restore` across worlds or serialized bytes preserve snapshotable values including `null` and `bigint` in canonical handle order and safely omit non-serializable values like functions or class instances; `checksum` hashes only physical simulation state so lockstep peers with different local metadata agree).

### Targets in the authored frame

Use `setKinematicOriginTarget` when the platform has an offset centre or when translation and rotation arrive separately. The position and orientation describe the original body frame. A second command can replace just one component. The centre and principal axes come from mass-bearing geometry when the body uses `massFrame: 'automatic'`. The body still has zero inverse mass. Editing its geometry preserves any pending origin command.

```ts
const platform = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, platform, {
  shape: { type: 'rectangle', halfExtents: [1, 0.2] }, offset: [1, 0], density: 1,
});
setKinematicOriginTarget(world, platform, { position: [2, 0] });
setKinematicOriginTarget(world, platform, { rotation: [Math.PI / 2] });
const destination = getNextBodyOriginPose(world, platform);
step(world, 0.25);
const motion = getKinematicMotion(world, platform, [2, 1]);
```

The example starts with the centre at (1, 0) m and ends at (2, 1) m. Its centre velocity is (4, 4) m/s. Angular velocity for contacts defaults to at most π/4 radians divided by the step, here π rad/s. Set `angularStepLimit` in (0, π] to change this budget. The final pose reaches the full target. Continuous, island and ordered Box substeps share the budget in proportion to their duration. For a physically continuous path with large angular motion, use shorter commands.

In 2D the rotation takes the shorter turn. In 3D the quaternion sign selects the direction, including turns over π. Flipping the sign of the current orientation without changing its axis gives no spin. The ordinary `setKinematicTarget` API continues to use the centre and principal axes, shortest turn and uncapped speed.

`getKinematicMotion` returns the last accepted origin command's centre and angular velocities, with optional point velocity measured at the final pose. The next enabled step without an origin command clears that report. This keeps the platform stationary between commands. In JSON and YAML place `kinematicTarget` on the asset or override the whole command on an instance. The [platform example](../../examples/kinematic-platform.yaml) shows both. A checkpoint preserves the pending command and velocity report.

#### Rapier kinematic measurements

The [controls](../../functions/tests/fixtures/rapier-targets.csv) use Rapier 0.21.0 in both dimensions. There are 144 planar and 432 spatial commands. Each uses a centred, offset or two-part mass distribution with no external contacts. Rapier ran with one and four solver iterations. Both gave the same kinematic rule. The tests compare those traces with one PhysJS step on TypeScript and both WASM paths, including commands issued in both orders and rotation-only commands. Across all samples, the largest component differences were below 30 nm for origins, 150 nm for centres, 18 µm/s for centre velocity, 8 µrad/s for angular velocity and 24 µm/s for the probe velocity. [Separate tests](../../functions/tests/kinematic-origin.test.ts) exercise subdivisions, pauses, mass edits and checkpoint replay. The controls do not establish contact impulse agreement or continuous impact timing during capped turns.

### Projected wind loads

`applyWind(world, collider, wind, options)` adds forces for the next step and returns the world-space application points and force vectors. Apply once per simulation step. For a collection of parts, select only the exposed colliders. The model does not infer sheltering or aerodynamic interference.

```ts
import { applyWind, step, type ColliderHandle, type World } from '@danielsimonjr/physjs';

export function gust(world: World, panel: ColliderHandle) {
  const velocity = world.dims === 2 ? [5, 3] : [5, 3, 0];
  const loads = applyWind(world, panel, velocity, { drag: 0.5, lift: 0.35, maxSpeed: 3 });
  step(world, 1 / 120);
  return loads;
}
```

Relative flow is wind velocity minus `drag` times surface velocity at the sample point. The default drag is 1 and lift is 0. An optional `maxSpeed` in m/s caps the speed used to calculate dynamic pressure. The default fluid density is 1.225 kg/m³. The 2D model assumes unit thickness. Sleeping bodies wake by default. Set `wake: false` to skip them. Disabled shapes and bodies and non-dynamic owners receive no loads.

Circles and spheres receive a resultant at their centre. Capsules use the projected width and a surface offset. Planar rectangles and polygons use windward edges. Spatial boxes and convex polyhedra integrate triangle loads with local surface velocities. Rounded boxes and hulls use the inner faces. Other shapes are unsupported. The triangulation of a moving polygonal face can affect its load.

[Live wind tests](../../functions/tests/wind.test.ts) use the [recorded Box measurements](DIAGNOSTICS.md#wind-subscriptions-and-waking-neighbors). Holding the applied loads constant over two 10 ms substeps reproduces the sampled position, linear speed and spin components within 4 × 10⁻⁷ on TypeScript and WASM.

### Pausing a body

Set `enabled: false` in a body descriptor, including in a JSON or YAML scenario, to start a rigid body outside simulation. Call `setBodyEnabled(world, body, enabled)` to switch participation and `isBodyEnabled(world, body)` to read it. This works for static, kinematic and dynamic bodies. A sleeping body can support a stack. A paused body cannot.

```ts
import {
  addBody, addCollider, createWorld, getPosition, setBodyEnabled, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, {
  type: 'dynamic', position: [1, 2], linearVelocity: [3, 0], enabled: false,
});
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
for (let i = 0; i < 60; ++i) step(world, 1 / 120);
console.log(getPosition(world, body)); // [1, 2]
setBodyEnabled(world, body, true);
for (let i = 0; i < 60; ++i) step(world, 1 / 120);
console.log(getPosition(world, body)); // approximately [2.5, 0.729167]
```

The body keeps its handle and counts toward `bodyCount`. Its colliders retain their individual flags and mass contributions. Paused colliders drop out of world queries, swept collision tests and contacts. Rebuild any previously captured query index to reflect changes. A joint only solves with both endpoints enabled. Pausing releases supported sleepers and invalidates cached forces. The next step reports ended overlaps if the bodies are still apart. Reactivation also checks sleeping neighbors at the current pose.

Direct edits remain available. Velocities, accumulated loads and kinematic targets survive a pause and a checkpoint. The next active step consumes one-step loads and targets. [Box recording playback](DIAGNOSTICS.md#disabled-bodies-in-box-recordings) follows the native velocity and force rules. Individual particles of an active soft body and proxies of an active multibody scene must stay enabled. An explicit soil pad also needs an enabled owner.

For an independent comparison, use Rapier JS 0.21.0 in each dimension with one solver iteration and sleeping off. Start the same ball with Z components zero in 3D. Call `setEnabled(false)` immediately after setting its velocity. After 60 steps the position and velocity were unchanged and a +X ray from x = −2 m at the centre height missed. After enabling and stepping another 60 times, both native runs returned (2.500000954, 0.729167044) m, (3, −5) m/s and a ray distance of 4.000000954 m. [Regression tests](../../functions/tests/body-enabled.test.ts) check the position and distance to 1 μm. They also exercise both broad phases, the scalar and SIMD WebAssembly paths, two workers, named restarts and slot reuse.

### World-axis locks

Use `setAxisLocks` on a dynamic body to zero selected velocity components immediately and wake the body. Each call replaces the previous settings. Omit a field to free that motion or pass `{}` to release everything. By default, switching body types clears the locks.

Two options keep the locks with the body, as Box2D and Box3D do. `setBodyType(world, body, type, { preserveLocks: true })` keeps them through a type change. `setAxisLocks(world, body, locks, { allowPrescribed: true })` also accepts a static or kinematic body. Stored locks stop a `kinematic-velocity` body on the locked axes immediately. A `kinematic-position` body still reaches its target.

```ts
import {
  addBody, applyAngularImpulse, createWorld, getAngularVelocity, getAxisLocks, setAxisLocks,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const rotor = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 2, 3] });
setAxisLocks(world, rotor, {
  translation: [true, true, true],
  rotation: [true, false, true],
});
applyAngularImpulse(world, rotor, [50, 4, 0]);
console.log(getAngularVelocity(world, rotor)); // [0, 2, 0] rad/s
const locks = getAxisLocks(world, rotor);
setAxisLocks(world, rotor, { ...locks, rotation: false }); // keep the centre fixed
```

- Use `true` for a locked axis. Translation takes `[x, y, z]` in 3D or `[x, y]` in 2D. Rotation takes `[x, y, z]` in 3D or `[z]` in 2D. The boolean form still locks all rotation (`true`) or frees all rotation (`false`). The getter returns a copy and uses booleans for those two cases.
- The axes stay fixed in world space. With two free spin axes, successive rotations can change all three Euler angles. Explicit pose edits with `setRotation` still work. To suppress torque response along a principal axis that turns with the body, set that body-frame inertia to `Infinity` in the typed API.
- Let `P` zero the locked world axes. Torques, impulses, contact rows and joint rows use `P R I⁻¹ Rᵀ P`, with `R` the body orientation and `I` its principal inertia. This matches Rapier 3D's impulse response on a tilted asymmetric cuboid. A torque on a locked axis cannot drive a free axis. Damping acts on the allowed spin.
- When rotation is constrained, the `angular-momentum` integrator uses the solved world angular velocity throughout each turn, including CCD trials. Free-flight precession resumes when all angular axes are released. The method does not compute reaction torques at a lock. Use a joint when you need a measured reaction.
- Save the current settings in a world snapshot or define initial `axisLocks` on [scenario assets and instances](SCENARIOS.md#document-contract).

### Reusing constraint responses

Each velocity row stores the angular velocity change per unit impulse for each participant, including the current world rotation, principal moments and rotation locks. The same vectors enter the effective mass and all subsequent velocity sweeps at that pose. A fresh row recomputes them. They travel with their solver island when work is transferred to a worker and expire with that solve.

The solver uses the MathTS fixed-size vector kernels to update shared velocities in place. [The regression test](../../functions/tests/row-response.test.ts) compares 96 three-body configurations with a reference that applies the inertia transform on every impulse. It checks shared velocity references, mixed locks, rotation-only bodies and cached world tensors over eight sweeps per configuration.

### Body dominance and extra solver iterations

`setBodySolverOptions(world, body, options)` updates the supplied fields on a dynamic body. Read the resolved values with `getBodySolverOptions`. Type changes reset the settings. Snapshots preserve them. In [dominance.yaml](../../examples/dominance.yaml), both instances inherit three extra sweeps and the follower overrides the asset's group.

- `dominanceGroup` is an integer from −127 to 127, default 0. Equal groups react to one another. When the groups differ, only the lower group receives the contact impulses, including friction, rolling and restitution. This intentional one-way interaction can change overall momentum. Static and kinematic surfaces still take precedence. Joints still act on both partners. Dominance applies to ordinary rigid contacts, including ones in a coupled stack. Direct contacts on articulated links keep their reduced-coordinate response.
- `dominanceMotion: 'moving'` uses the dominant body's live linear and angular velocity. This default lets a moving body push a follower and still respond to a floor or a joint during the same sweep. The `'stationary'` option uses zero velocity in lower-group contacts to match the measured Rapier behavior. The dominant body continues to integrate in either mode.
- `additionalPgsIterations` defaults to zero. The largest request among bodies connected by rigid contact or joint rows adds that many projected Gauss-Seidel sweeps to the island. Multiple islands assigned to one worker keep their individual budgets. Shared static floors and kinematic platforms do not link islands. With `coupleRigidBodies`, the joint rigid and articulated block takes the maximum request of the participating rigid bodies. Extra sweeps leave the integration timestep unchanged.
- `additionalSolverIterations` defaults to zero. A positive request splits the rigid island's integration interval into `1 + max(requests)` equal substeps. Each substep runs the velocity solve with the usual sweep count, including any `additionalPgsIterations`. Both requests accept nonnegative integers.
- `canSleep: false` keeps the body awake during automatic sleep checks. The global switch still controls the entire world. `sleepLinearSpeed`, `sleepAngularSpeed` and `sleepTime` inherit world defaults in m/s, rad/s and seconds. Motion above either threshold resets the rest timer. Changing a setting wakes the body.

#### Rapier dominance and convergence measurements

[Captured data](../../functions/tests/fixtures/rapier-body-solver.json) come from separate Rapier 2D and 3D 0.21.0 builds. The [tests](../../functions/tests/body-solver.test.ts) use touching balls of radius 0.5 m and mass 1 kg, no gravity or friction, and one 1/120 s step. The first two centres are at x = ±0.5 m in PhysJS. Shifting all centres by the same amount has no effect on the test.

For an impact at 3 and −1 m/s with restitution 0.5, equal groups left at 0 and 2 m/s. A dominant left ball gave 3 and 0.5 m/s in both Rapier builds. A dominant right ball gave −1.5 and −1 m/s. The stationary option matched these speeds within 1e−6 m/s with the restitution threshold set to zero. The moving option gave 3 and 5 m/s with the left ball dominant, accounting for the relative closing speed of 4 m/s.

For the convergence check, place three balls in a row with initial speeds 3, 0 and 0 m/s and restitution zero. Request the extra iterations on the last ball with `setAdditionalPgsIterations`. Rapier used one outer and one internal PGS iteration. PhysJS used two base sweeps to match the measured stiff-contact update. The table gives the first ball's speed after one step in m/s.

| Extra sweeps | Rapier default stiffness | Rapier contact_natural_frequency = 1e7 | PhysJS |
| --- | --- | --- | --- |
| 0 | 1.146192 | 1.125 | 1.125 |
| 1 | 1.062739 | 1.03125 | 1.03125 |
| 2 | 1.043054 | 1.0078125 | 1.0078125 |
| 8 | 1.036979 | 1.00000191 | 1.00000191 |

The default stiffness left a speed difference of up to 0.03698 m/s. The tests also check both follower speeds, worker checksums, live group changes, joint reactions and restart.

#### Local integration substeps

```ts
// Use four local substeps for the bob and its dynamic neighbours.
setBodySolverOptions(world, bob, { additionalSolverIterations: 3 });
step(world, 1 / 60, {
  postSolve(point) {
    if (point.substep) console.log(point.substep.offset, point.substep.dt, point.impulse);
  },
});
```

The rigid stepper groups enabled dynamic bodies connected by responding contacts and non-filter joints, including springs. Sensor overlaps, contacts suppressed by solver masks or hooks, and shared static or kinematic supports leave unrelated groups independent. A queued kinematic pose follows the same translation and shortest rotation at each group's local times. A force or torque acts over the entire requested interval. Spring loads, motor impulses and contact geometry are recomputed for each local solve.

The graph is chosen at the start of each `step`. The broadphase, contact begin/end events, `filter` and `preSolve` use that initial detection. Later solves revisit only the selected pairs. Use [continuous stepping](#sweeps-and-continuous-motion) for new impacts during an interval. Each accepted CCD slice can run its own island substeps. The TypeScript and WASM steppers share this path. The parallel stepper can dispatch initial collision jobs and solves the local trajectories on the caller. Coupled soft-body and reduced-coordinate scene steppers retain their own integration schedules.

One call advances `world.steps` once and updates sleep timers from the final velocities over the outer interval. The solver can wake sleepers during local solves. `postSolve` receives the solved points in time order after commit. Each `substep` gives the offset and duration in seconds, including for single-step groups when another group requests subdivision. Sum impulses for the frame. Hit and force thresholds use each local solve, and joint reactions show the last local solve. Profiles count detected manifolds and initial constrained islands once and sum solved points and row work over all substeps.

[Recorded samples](../../functions/tests/fixtures/rapier-island-substeps.json) from Rapier 2D and 3D 0.21.0 were identical across dimensions. The [regression tests](../../functions/tests/island-substeps.test.ts) use one 0.1 s step, one outer solver iteration, one internal sweep, sleep disabled and two frictionless, nonbouncing 1 kg balls of radius 0.5 m. Each state is `[x, y, vx, vy]`. Starting from rest in gravity −10 m/s², the measured falls for 0, 3 and 7 extra iterations were 0.1, 0.0625 and 0.05625 m. In both engines a touching or rope-connected pair requesting 1 and 3 extra iterations fell 0.0625 m together. With a 5 N horizontal force and 3 extra iterations the displacement was 0.03125 m. PhysJS matched within 1e−7 m.

Two cases used zero gravity. At initial contact with speeds 3 and 0 m/s, both engines reached 1.5 m/s with a position difference below 0.171 mm. On a shared platform rising 0.2 m, Rapier moved the four-step passenger by 0.199773 m and the single-step passenger by 0.296634 m. PhysJS moved both by 0.2 m at 2 m/s and reset the position-driven platform's velocity at the target. Rapier retained about 2 m/s on the platform.

## Sweeps and continuous motion

```ts
import { addBody, addCollider, createWorld, shapeCast, stepContinuous } from '@danielsimonjr/physjs';

const w = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(w, { type: 'static', position: [5, 0] });
addCollider(w, wall, { shape: { type: 'rectangle', halfExtents: [0.1, 5] }, density: 1 });
const shape = { type: 'circle', radius: 0.25 } as const;
const hit = shapeCast(w, shape, [0, 0], [10, 0]);
console.log(hit?.fraction); // 0.465
const ball = addBody(w, { type: 'dynamic', linearVelocity: [1000, 0] });
addCollider(w, ball, { shape, density: 1 });
stepContinuous(w, 0.01); // split at impact
```

`raycastAll` sorts by distance and then collider handle. `queryAabb` returns broadphase candidates. `projectPoint` finds the nearest closed solid, returning the input point inside. `pointQuery`, `overlap`, `raycast` and casts accept a final filter with optional excluded body or collider, sensor exclusion, groups, body types and predicate.

### Reusing a search during a continuous step

Pass a caller-owned `simplexCache` to `stepContinuous`, to the `continuous` options of `stepMultibodyScene` or `stepMultibodyScenes`, or to Box replay. The same cache type works with [discrete queries](QUERY_INDEX.md#reusing-simplices-across-a-scene). Use separate instances to measure the two paths independently.

```ts
import { createContactSimplexCache, stepContinuous } from '@danielsimonjr/physjs';

const simplexCache = createContactSimplexCache();
stepContinuous(world, 1 / 60, { simplexCache });
const { warmStarts, evaluations, fallbacks, entries } = simplexCache.stats;
```

A moving pair can reuse separating vertices at the next time sample or when a shorter trial revisits the same feature. Each search reprojects the vertices and checks their support in the new configuration. A change of geometry or an incompatible feature starts a fresh search. Half-spaces, smooth cores without a finite vertex set and analytical point or segment pairs bypass this pass. The reduced-radius recovery probe in a recording always starts cold.

The counters cover one complete step including retries, or a whole replay. Only the last recorded frame's swept pairs remain available at the end of playback. A rejected step or failed replay leaves the previous caller-owned cache intact. Restoring a world replaces shape objects, so the next search on those handles starts cold. The cache contains no impulses, stays outside snapshots and has no effect unless passed to a call. A different search path can change roundoff near tied witnesses.

For rigid motion with a constant spin, a separating plane can follow neither body when two edges move past one another. PhysJS estimates a plane direction from a second distance query, then bounds both rotating supports along that direction. A change of feature can make the estimate less efficient. The interval still has to pass the support bounds. On a long rotation the enclosing spheres of both pivots can also certify an interval free of collisions.

[Rotation tests](../../functions/tests/endpoint-sweep.test.ts) cover a capsule that first reaches a ball after 384 revolutions and a triangle passing a box at an initial gap of 2.364 µm. The latter uses poses from the immediate-response replay of `edge-impact-1.b3rec`. A separate projection onto the three box axes, the triangle normal and nine edge cross products locates the later impact at fraction 0.21415783817. The native recording comparisons use ordered, deferred impact response. They measure a different trajectory.

A very short impact slice can otherwise turn a pre-existing overlap elsewhere into a large velocity. Rigid CCD uses the duration of the regular substep for Baumgarte contact recovery. It uses the actual slice duration for closing a speculative gap. Custom steppers should forward the third argument to the TypeScript or WASM stepper. A [regression](../../functions/tests/body-ccd.test.ts) checks a 1 µm gap closing at 400 m/s beside a resting overlap.

A speculative contact can produce a normal impulse before actual impact. Repeating a shorter trial changes the impulse and sometimes leaves the same rotating contact just before the new endpoint. After two refinements, PhysJS accepts that solved contact if its remaining linear and angular travel fits within one quarter of solver slop and less than one sixteenth of both inner radii. For a single triangular surface against a solid, the bound uses the smaller of the facet inradius and the solid inner radius. Two surfaces, unbounded or unsupported shapes and curved link paths still require full refinement. When a sequence of retries keeps approaching the endpoint, the solver halves the interval and sweeps it again. The time budget and rollback still apply. Smaller tolerances can require more refinements.

The [continuous search tests](../../functions/tests/sweep-cache.test.ts) include callback rejection, budget exhaustion, a multibody slider, edits, and [64 recorded projectile sweeps](DIAGNOSTICS.md#angular-integration-during-playback).

### Selective sweeps and predictive contacts

Use the body solver settings to mark fast dynamic bodies for time-of-impact tests.

```ts
setBodySolverOptions(world, projectile, { ccdEnabled: true });
stepContinuous(world, 1 / 60, { onlyEnabled: true });
```

If either member is marked, its pair can split the timestep. Every body advances over the same sequence of accepted time intervals. With `onlyEnabled` omitted, `stepContinuous` retains its global sweeps. The plain `step` and WASM stepper perform discrete steps. To use WASM in the adaptive loop, pass a reusable `createWasmStepper()` as `advance`.

For speculative constraints, set `softCcdPrediction` in metres on a dynamic body. This works in the ordinary, WASM and worker steppers. The larger prediction distance of the two partners can extend the world's contact margin. Both broadphases expand their candidate search, then the contact solver caps the closing speed at the current effective gap divided by the step duration. [Contact skins](COLLIDERS.md#contact-skins) count towards the protected gap. Prediction leaves geometric queries and sensor ranges unchanged. Longer ranges may introduce speculative rows and link islands earlier. Prediction can miss large turns and glancing impacts. Choose sweeps for these cases. Both settings default to off and can be specified on JSON or YAML assets or instances.

#### CCD measurements

The [Rapier 2D and 3D 0.21.0 samples](../../functions/tests/fixtures/rapier-ccd.json) and [comparison tests](../../functions/tests/body-ccd.test.ts) use a frictionless ball of radius 0.1 m approaching a fixed wall from the left. The wall extends from −0.02 to 0.02 m. Gravity and restitution are zero, the timestep is 1/60 s and Rapier uses one solver iteration. Compare x and horizontal velocity for the first two steps from (−1 m, 120 m/s) or (−0.4 m, 60 m/s).

- With a predictive range covering the initial gap, both engines end the first step at −0.12 m and the second at rest. PhysJS carries the average approach speed for one step (52.8 or 16.8 m/s). Rapier reports zero velocity immediately.
- With hard CCD enabled, PhysJS reaches −0.12 m and stops in the first step. In the measured builds Rapier reached −0.115 m with the incoming speed and stopped during the next step. This also occurred when the native CCD flag was false and the prediction distance was insufficient. The experiment checked both native flag and distance getters before stepping.
- An unselected PhysJS projectile with insufficient prediction can cross the wall in a single step. The tests retain this difference and verify that a selected target protects the same pair.

### Rotating casts

`shapeCast` accepts an initial `rotation`, an optional `skin` in metres and an optional `angularDisplacement` in radians. Use a single angle in 2D and a world axis times an angle in 3D. The default pivot is the shape origin. If supplied, the world `pivot` translates by the displacement and the shape orbits it. Use `fraction` to locate the first contact on a turn. The `distance` field measures pivot travel and is zero during pure rotation.

```ts
const rotor = { type: 'rectangle', halfExtents: [2, 0.01] } as const;
const hit = shapeCast(w, rotor, [0, 0], [0, 0], {
  angularDisplacement: [2 * Math.PI],
  excludeSensors: true,
});
```

For an absolute final orientation, use `endRotation` with normalized interpolation. Scene casts also accept `linearSlop` for the Box core-gap convention and `canEncroach` for translating movers. See [endpoint rotations and sweep tolerances](QUERY_INDEX.md#endpoint-rotations-and-sweep-tolerances) for the interpolation rule, initial-contact behavior and tested limits.

`stepContinuous` sweeps the solved translation and rotation of both bodies, including off-centre colliders and secondary impacts after a bounce. It preserves whole turns from integrated velocities and uses the shortest rotation for position targets. A rotating support-plane bound accounts for changes in the leading vertex. An orbiting ball uses a squared-distance bound to handle narrow, nearly concentric clearances.

Pass a pure `preContinuous(hit)` predicate to `stepContinuous` to ignore selected sweep candidates. A `ContinuousImpact` contains the two bodies and colliders in increasing collider-handle order, a normal pointing from A to B and one world-space witness midpoint. The estimated impact time from the start of this trial is `hit.fraction * hit.duration`. A false result keeps searching for other candidates. Discrete contacts already present still need a step filter if the same pair should pass through. Initial overlap, sensors and candidates ruled out by earlier hits do not require a callback. Trial refinement may repeat calls. A thrown error or non-boolean result restores the starting world. See [Box callback subscriptions](DIAGNOSTICS.md#deferred-impacts) for recorded streams.

Trial states use `structuredClone`. Each accepted slice counts toward `world.steps`. The total elapsed time is the original dt. The same external loads act over all slices. Supply either built-in stepper as `advance`. It may run repeatedly on trial worlds. The method restores the initial state if it cannot finish within `maxSubsteps` (default `substeps + 32`). CCD costs extra memory and pair checks. Motion is interpolated with constant velocity per trial. Use shorter regular `substeps` for highly accelerated motion, changes of spin axis and long-lived contacts. Sensors detect discrete overlaps.

### Characters

`moveCharacter` proposes a position, actual translation, ground flag and slide hits without changing the world. Use `excludeBody` for a character already represented in the world. Set `maxSlope` in radians and `snapToGround` in metres. The optional stair check requires ground support, head clearance, a clear path and a walkable tread. It only consumes requested horizontal motion. Dynamic stairs require `includeDynamicBodies: true`.

```ts
const move = moveCharacter(w, shape, [0, 0.251], [0.05, 0], {
  excludeBody: character,
  autostep: { maxHeight: 0.3, minWidth: 0.25 },
  snapToGround: 0.1,
});
const velocity = solveCharacterCollisionImpulses(w, move, [3, 0], 75);
setKinematicTarget(w, character, move.position);
```

The optional impulse step takes the attempted velocity in m/s and finite character mass in kg. It applies inelastic normal impulses at the hit points on movable bodies and returns the character velocity after recoil. This accounts for inertia and locked degrees of freedom. Apply it once per proposal if the controller is responsible for pushing. Avoid applying a second response for the same contact in the world solver.

#### Character slopes and impact data

Set `slide: false` to stop at the first blocking hit. The default slides along the surface. When two or more active planes meet in a 2D or 3D concave crease, `moveCharacter` computes the exact Euclidean projection onto the feasible cone and applies a crease-safe outward bisector nudge instead of oscillating between faces. `maxSlope` and `minSlideSlope` then apply to this projected motion for every active plane. A steep face stops the push into it, and a downward part of the input still slides down. A character that `minSlideSlope` holds moves only level along the slope. For simultaneous hits, the sweep selects a face with a slope limit first. The face normals determine the order for tied slope faces. Small normal perturbations (below `1e-5`) do not cancel legitimate tangential input on flat floors or gentle slopes, and repeated zero-fraction hits on overlapping coplanar surfaces terminate cleanly. `minSlideSlope` is the minimum angle in radians where a downward displacement can produce automatic downhill motion. The default of zero preserves sliding on any incline. A requested downhill step and any sideways motion along the contour stay available. `maxSlope` independently limits uphill movement. `supported` detects an upward-facing surface, while `grounded` also requires it to be walkable.

`normalNudge` adds an outward displacement in metres to the next slide segment. It defaults to zero. The controller sweeps this displacement so it can meet another obstacle. Each hit reports `point` on the obstacle, `shapePoint` on the moving shape, and local segment displacements `applied` and `remaining` before slide projection. `distance` is travel in metres along the segment and `fraction` is the proportion travelled. Witness points are world triples in both dimensions.

[Rapier 0.21.0 samples](../../functions/tests/fixtures/rapier-character.json) use a ball of radius 0.5 m, offset 0.01 m, unit Y up, and a fixed half-space. For a wall at x = 1.51 m the requested displacement [2, 1] m produced [1, 0.5] m with sliding off and [0.998, 1] m with a 2 mm nudge and sliding on. For slopes of 30° and 60° the ball starts at x = 0, y = 0.51 / cos(angle) above a plane through the origin rising to the right. Both engines suppress downhill drift on a 30° slope under vertical input with the minimum slide angle at 45°. Lowering it to 15° produces about [−0.433, −0.250] m per metre of downward input.

The [character tests](../../functions/tests/character-reference.test.ts) check 28 translations, applied and remaining segments and both witnesses to 2 μm per component. Rapier's ground flag matches `supported` in these cases. Its zero-nudge behavior at exact tangency can repeatedly report the same hit. The comparisons use positive nudges and do not establish identical behavior in corners or on moving platforms.

#### Kinematic platforms and stationary recovery

Use `platformDt` in seconds to transfer the motion of kinematic obstacles during a slide. For a ball of radius 0.5 m, the following settings allow up to 0.25 m of stationary recovery per query.

```ts
const proposal = moveCharacter(world, ball, position, desiredTranslation, {
  excludeBody: character,
  skin: 0.01,
  platformDt: 1 / 60,
  groundPrediction: 0.05,
  maxRecovery: 0.25,
  normalNudge: 0.0001,
  maxSlides: 20,
});
```

All three optional distances and times below default to zero.

- `platformDt` multiplies the platform velocity at the obstacle witness, including rotation. By default a blocking hit triggers the transfer (matching Rapier 0.21.0). Set `carryStanding: true` alongside `platformDt` to carry a standing or purely horizontally moving character on a supporting kinematic platform without needing a downward probe input and suppress inward pull stalls on descending platforms; jumping (`dot(displacement, up) > 0`) still detaches cleanly and carried motion is swept against walls and dynamic obstacles. For position targets, the velocity is the last accepted motion. For a contact patch, the last active point sets the remaining normal displacement and the average point supplies the tangential velocity. Each tangential component retains the largest absolute contribution from nearby kinematic surfaces, avoiding duplicate travel across slide iterations. The subsequent sweep checks other obstacles.
- `groundPrediction` extends the support search beyond the skin without changing the proposed position. The `supported` flag requires a normal with an upward component of at least 0.001. The stricter `grounded` flag also requires a walkable slope. Use `snapToGround` separately to adjust height.
- `maxRecovery` limits the total length of up to four corrections when the requested displacement is at most 10 µm. The controller resolves the deepest overlap exceeding 10 µm first and tries to restore the skin distance. These corrections do not create impact impulses. If the budget runs out, another call can continue recovery.

The [600 controls](../../functions/tests/fixtures/rapier-platforms.csv) use Rapier 2D and 3D 0.21.0. Each dimension covers two time steps, six platform motions, five starting gaps and five requests. The platform is a box centered at (0, −0.25, 0) with half extents (4, 0.25, 4) in metres. The ball starts at (0.35, 0.5 + gap, 0.4). Drop Z in 2D. Use the options above with the step in the data. The [regression tests](../../functions/tests/character-platforms.test.ts) preserve the support decisions, collision counts and displacements for comparison.

| Control | 2D | 3D |
| --- | ---: | ---: |
| Matching support decisions | 300/300 | 300/300 |
| Matching collision counts | 299/300 | 276/300 |
| Movement within 0.1 mm per component | 288/300 | 242/300 |
| Maximum component difference | 86.5 mm | 175 mm |

All 348 trials without a reported Rapier collision agreed within 30 nm per component. In 2D, all 200 trials on static, horizontal, rising or positive-spin platforms agreed within 15 µm. Differences increase on descending surfaces and at repeated grazing hits. In the largest 3D discrepancy, a ball initially overlapping a translating platform by 0.15 m used all 20 slide iterations in Rapier and remained still. PhysJS completed 0.175 m of horizontal motion. The platform geometry stays fixed during these casts. The platform velocity changes the proposed displacement after each blocking hit.

The [wide-foot tests](../../functions/tests/character-footprint.test.ts) use [288 additional native captures](../../functions/tests/fixtures/rapier-foot.csv) with 1 m square and cubic characters. The prescribed platforms rise, translate and rotate during the requested step. The tests include partial contact, yawed supports and up to eight active witnesses. All support flags and hit counts agree. Peak vertical displacement differences were 16.4 µm in 2D and 30.3 µm in 3D. In 272 cases all components agreed within 32 µm.

The remaining 16 probes show a distinct difference. Rapier reported a vertical normal with Y component 0.9999999403953552 and omitted the remaining horizontal input after the cast. PhysJS preserves this motion along a level surface. The largest difference was 93.51 mm. Subtracting the recorded untravelled input from the discrepancy leaves under 0.1 µm along either horizontal axis. The test keeps the raw and adjusted comparisons separate.

#### Pushing a group of obstacles

Use `moveCharacterAndPush` when a kinematic character should push objects near each blocking hit. Pass the attempted displacement and its duration. Apply the returned position to the character separately. The query commits obstacle velocities and queues wake events. Its `pushes` array names the body and collider, world-space point and impulse in N s at each active witness.

```ts
const result = moveCharacterAndPush(world, ball, position, attempted, {
  excludeBody: character,
  mass: 70,
  dt: 1 / 60,
  skin: 0.01,
  pushPrediction: 0.05,
  normalNudge: 0.0001,
  maxSlides: 20,
});
```

At each blocking hit the attempted normal velocity is the untravelled normal displacement divided by `dt`. For every qualifying contact let **n** point from the character to the obstacle, **u** be this attempted normal velocity and **v** the obstacle point velocity. The applied impulse equals **n** times the positive part of (**u** − **v**) · **n** times the two masses' reduced mass. Spin affects **v** at the next witness. Tangential movement stays with the character. This convention is useful for kinematic motion. For a character with equal recoil use `solveCharacterCollisionImpulses` on a separate `moveCharacter` result.

`pushPrediction` extends the skin by 0.05 m by default. Use zero for a narrower search. The push search includes nearby dynamic bodies that were outside the sweep but close to the character at impact. It honors body and collider exclusions, group filters and active flags, always skips sensors and uses the same translation and rotation for contact queries as for the cast. The character orientation is fixed during the sweep. `characterContactPatches` exposes the signed gaps and obstacle witnesses used to calculate impulses. Its margin includes any desired skin. It returns contacts in collider handle order. A pure ground snap or stationary recovery creates no push.

The [regressions](../../functions/tests/character-push.test.ts) compare Rapier 0.21.0 with impulses enabled in [576 primary cases](../../functions/tests/fixtures/rapier-push.csv) and [160 signed-axis cases](../../functions/tests/fixtures/rapier-push-axes.csv). A 1 or 8 kg ball or box approaches a 2 kg face with a 4 kg neighbour. The tests vary initial spin, center offset, separation, speed and step size. Six spatial face responses establish corner order, with the other loads and offsets testing that order. All 736 collision counts agreed. Maximum component differences were 27.7 µm in displacement, 5.59 µm/s in target velocity, 1.93 µrad/s in target spin and 0.923 mm/s in neighbour velocity. These controls use axis-aligned faces. Broadphase traversal among multiple colliders on the same body can change the result. The response can supply energy to the obstacles since the character acts as a prescribed drive.

#### Clipped box faces

When two spatial boxes meet along parallel faces, the character controller uses every point of their intersection polygon. It visits character corners inside the obstacle footprint, then obstacle corners inside the character footprint, then crossings in obstacle edge order. Each shape contributes its own corner at coincident vertices. A shared world position can therefore appear twice. The lever arms end on the obstacle surface. The rigid solver keeps its own reduced manifold.

The [face tests](../../functions/tests/character-clip.test.ts) replay [1,120 independent Rapier 0.21.0 updates](../../functions/tests/fixtures/rapier-clip.csv) across both directions on every axis. The 256 planar and 864 spatial probes vary offsets, containment, contact width, rotation about the motion axis, attempted displacement and character mass. All collision counts agreed. Peak differences stayed below 0.162 mm in displacement, 0.070 mm/s in obstacle velocity and 0.010 mrad/s in obstacle spin. The first 16 spatial layouts established the traversal convention. The remaining 20 check rotated outlines, up to eight edge crossings and coincident edges or vertices. For faces with different normals, PhysJS uses the general contact manifold and the order can differ from Rapier.


#### Tilted box faces

When the contact normal is perpendicular to just one face, the controller projects the two faces along that normal. Each corner or edge crossing has its own separation. Only points within the prediction distance participate. The point on the obstacle determines the lever arm. For an edge against an edge with neither face perpendicular to the normal, the controller uses the ordinary contact manifold.

The [tilted box tests](../../functions/tests/character-tilted.test.ts) compare [288 single pushes](../../functions/tests/fixtures/rapier-tilted-push.csv) against Rapier 0.21.0. A 2.5 kg box travels along X toward a spinning 2 kg obstacle. Vary both orientations, offset and direction. Each comparison disables sliding and uses a 10 mm skin and a 20 ms update. The 72 planar and 216 spatial pushes include three glancing cases where the cast direction differs by up to 0.0553 in one component.

| Input to the push | Peak linear speed difference | Peak spin difference |
| --- | ---: | ---: |
| PhysJS sweep, all 288 cases | 0.191 m/s | 0.097 rad/s |
| PhysJS sweep, 285 cases outside the three glancing cases | 0.00524 m/s | 0.00206 rad/s |
| Recorded hit position and normal for all 288 cases | 5.77 µm/s | 4.76 µrad/s |

The last row isolates contact ordering and the sequential impulse calculation. The first row measures the whole move. Peak world translation differences stayed below 0.139 mm. The earlier contact ordering produced up to 6.69 rad/s of spin error on this set. These controls use one dynamic obstacle. Multiple hits, nonconvex meshes and edge-to-edge transitions need separate checks.

### Mover collision planes

Use `castMover` to sweep a mover along a translation with mover slop and sliding initial-contact rules (returning `{ fraction, hit? }`, defaulting to `excludeSensors: true`), `collideMover` to collect contacts at the mover's current pose, `solvePlanes` to correct a proposed translation, and `clipVector` to remove motion into active obstacles. These functions leave the world and input planes unchanged. Both `castMover` and `collideMover` are also available on `createQueryIndex(world)`. The example starts a capsule 5 cm inside the floor.

```ts
import {
  addBody, addCollider, clipVector, collideMover, createWorld, solvePlanes
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, {
  shape: { type: 'halfSpace2d', normal: [0, 1] },
  density: 1,
});
const capsule = { type: 'capsule2d', radius: 0.25, halfHeight: 0.5 } as const;
const planes = collideMover(world, capsule, [0.5, 0.7], { excludeSensors: true });
const move = solvePlanes([0.2, -0.1], planes);
const velocity = clipVector([2, -1], move.planes);
// move.delta ≈ [0.2, 0.045] m, velocity = [2, 0] m/s
```

The query accepts a finite shape, its origin and the usual [scene filters](QUERY_INDEX.md). Supply `rotation: [angle]` for planar shapes or a wxyz quaternion in 3D. Sensors participate by default. An attached character should exclude its own body. `createQueryIndex(world).collideMover(shape, origin, options)` queries the captured scene. The direct and indexed results are ordered by collider handle. Each plane includes the body and collider handles, an outward unit `normal`, an `offset` in metres and a `point` on the obstacle's unrounded core relative to the mover origin, along world axes. For a ball the point is its centre. Contact skins do not affect this geometric query.

For a hand-authored plane, `dot(normal, delta) >= offset` describes permitted translations. Use a positive offset for penetration, zero for touching and a negative offset for clearance. Both solver inputs and outputs have two or three components. The solver allows 5 mm of overlap and accumulates an outward `push` for each plane. It may release a previous correction as it visits later planes. The upper bound `pushLimit` defaults to infinity. For a soft obstacle use, for example, `{ ...plane, pushLimit: 0.03, clipVelocity: false }` to allow at most 3 cm of correction while leaving the velocity unchanged. A zero limit disables the correction entirely.

`move.planes` retains each input plane's metadata and includes its final push. Each solve starts with zero pushes. `clipVector` removes only inward velocity on planes with positive push and `clipVelocity` enabled, which is the default. Clipping makes one pass in input order. Changing the order can change the velocity at an oblique corner. The solve stops when the sum of absolute push changes in a pass is below 5 mm. `iterationCount` is the zero-based index of that pass, or 20 if the solve reached its limit. Opposing planes may have no feasible solution.

The planes describe a local approximation at one pose. Use `shapeCast` or `moveCharacter` to check travel to a new obstacle. A capsule axis already inside a solid core can have no unique closest normal. The query omits these ambiguous capsule planes except for 3D ball and capsule obstacles, where a stable perpendicular is chosen within 5 mm of the core. A point-like mover then uses the target's local +Y. One-sided chains and covered voxel faces follow PhysJS contact rules. Transformed planar witnesses use the documented origin-relative frame even where native Box2D returns a body-local point.

#### Box2D and Box3D plane measurements

The [native samples](../../functions/tests/fixtures/mover.json) use [Box2D 3.2.0](https://github.com/erincatto/box2d/blob/v3.2.0/include/box2d/collision.h) and [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/include/box3d/collision.h) with metres as the length unit. Each row in `cases` records the inputs and the native `SolvePlanes` and `ClipVector` results. [Tests](../../functions/tests/mover-planes.test.ts) match the reported iteration count in all 22 cases. Maximum component errors were below 0.43 μm for displacement and 0.19 μm/s for velocity. The opposing planes exhausted all 20 passes and differed by up to 8.78 μm in accumulated push. All other pushes differed by less than 0.14 μm.

Each `scene` records four native `World_CollideMover` queries with masks 1, 3, 7 and 8. A capsule of radius 0.4 m and half-height 0.5 m at (11, −2) or (11, −2, 0) meets balls of radius 0.4 m. One ball is a sensor. The third query rotates the axis toward (0.6, 0.8). The fourth passes through a ball's centre and yields no planar result and one spatial plane. The tests compare by shape ID because native tree traversal order can vary. Normal components agree within 2 × 10⁻⁷ and plane offsets and witness coordinates within 0.2 μm.

## Integration and contacts

Choose `integrator: 'angular-momentum'` for free precession of an asymmetric rigid body with finite principal moments. This variant transports spatial angular momentum through the orientation update, estimating angular velocity at the midpoint. Its translational update remains first-order semi-implicit Euler. The [WASM builds](WASM.md#spin-under-changing-loads) share the MathTS midpoint calculation with TypeScript.

### Gyroscopic Euler and damping order

Set `world.integrator` to `gyroscopic-euler` in a JSON or YAML scenario, or pass `integrator: 'gyroscopic-euler'` to `createWorld`. The default remains `semi-implicit-euler`. All three choices support TypeScript, scalar WASM and SIMD WASM.

After applying forces and torques, rotate angular velocity into the principal frame. With angular velocity ω, diagonal moments I and angular momentum L = Iω, form a trial vector L′ = L − Δt (ω × L). Scale L′ to the length of L and transform I⁻¹L′ back to the world frame. Solve the contacts and joints using the corrected velocity. Advance the pose before applying the damping factors 1 / (1 + c Δt) to the final linear and angular velocities. This also changes the travel of damped bodies in 2D. The spin correction applies to 3D dynamic bodies with finite positive principal moments and free rotation. Locks still project the permitted motion. A continuous sweep recovers the turn before damping, including complete revolutions.

This explicit update follows the [Rapier correction](https://github.com/dimforge/rapier/blob/475caa3ff4646fd9a796b67d14116256f4962bc7/src/dynamics/rigid_body.rs) and the [order of substep operations](https://github.com/dimforge/rapier/blob/475caa3ff4646fd9a796b67d14116256f4962bc7/src/dynamics/solver/staged_island_solver/worker.rs). Normalizing the momentum preserves its magnitude during the correction. Energy and world direction can drift. Use a shorter step for rapid precession.

The [132 Rapier samples](WASM.md#spin-under-changing-loads) compare both integrators with identical inputs. At 120 Hz, the maximum driven 3D angular velocity difference fell from 0.02401 to below 0.000098 rad/s. The peak damped position difference fell from 1.007 mm to below 1.08 µm. At 480 Hz the largest angular velocity difference across all gyroscopic Euler cases was below 0.000106 rad/s. The reference uses single precision. [Tests](../../functions/tests/gyroscopic-euler.test.ts) cover the post-torque momentum length, prescribed kinematics, planar damping, full-turn CCD, and scenario replay.

### Contact response

Normal contacts default to hard impulse constraints. Set `solver: { contactStiffness: 20000, contactDamping: 120 }` to solve a unilateral spring and damper implicitly at each touching point. Units are N/m and N s/m. Damping controls energy loss in this mode. Tangential impulses are projected onto the Coulomb disk. Optional rolling and spinning friction coefficients in metres cap angular impulses relative to normal impulse.

```ts
step(w, dt, {
  filter: (contact) => contact.bodyA !== ignored && contact.bodyB !== ignored,
  preSolve: (contact) => contact.colliderA === ice ? { friction: 0.01 } : undefined,
  postSolve: ({ position, impulse, normalForce }) => log(position, impulse, normalForce),
});
```

The optional hooks run on both backends. Keep filters and material callbacks pure. A false filter suppresses events and solving. A false pre-solve result suppresses impulse response and preserves detection. Post-solve runs after the step, once per solved point, reporting the world impulse on body B and average normal force.


When warm starting is active, `postSolve` reports `persisted` for a point matched against the previous step. Each cached point can be used once. Matching uses positions relative to both bodies so a shared translation preserves a resting pair. Opposed normals discard the match. Tangential impulses are reprojected when the basis rotates.

## PID body control

A controller tracks a dynamic body's world pose and velocity. Apply its correction once per control sample, before stepping the world. The returned linear and angular vectors are velocity increments in m/s and rad/s. They are independent of body mass.

```ts
import { addBody, applyPidCorrection, createPidController, createWorld, step } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const controller = createPidController(world, body, {
  kp: 3, ki: 0.1, kd: 0.8, integralLimit: 2, maxCorrection: 0.5,
});
for (let i = 0; i < 120; i++) {
  applyPidCorrection(world, controller, { position: [3, 2], rotation: [0.5] }, 1 / 120);
  step(world, 1 / 120);
}
```

On each axis, let e be target position minus measured position, or the rotation vector of target orientation times inverse measured orientation. The controller adds e dt to the integral and then returns kp e + ki integral + kd (target velocity − measured velocity). The optional symmetric caps apply to the accumulated error and to the returned increment. Only the integral term uses dt. Gains depend on the control rate. Feedback can inject energy and does not impose a physical actuator force limit. Use a motorized joint for a torque or force budget.

- Supply position or rotation to track a pose. Omitting its velocity targets rest. Supplying only velocity preserves the accumulated pose error and adds no new error. Omitting a whole channel leaves its history and velocity alone.
- Use `pidCorrection` to sample and advance the integral without writing the velocities. Calling `applyPidCorrection` as well would sample twice.
- `setPidAxes` selects outputs from `x`, `y`, `angZ` in 2D and also `z`, `angX`, `angY` in 3D. Masked outputs accumulate error. Body locks suspend integration and correction on the locked axes. Use `resetPidIntegrals(controller, axes?)` before re-enabling an axis if old error should be discarded.
- `setPidGains(controller, gains, axes?)` replaces the gains and optional caps on selected axes. Without a selection, resets and gain changes apply to every axis. For deterministic restart, copy the controller with `structuredClone` when snapshotting its world and restore the pair together.
- Rotations use [angle] or [w, x, y, z]. The default shortest turn treats a quaternion and its negative as the same target. In 3D, select `rotationPath: 'quaternion'` to follow the signed quaternion arc, with angles up to 2π. Use continuous quaternion signs for that mode. A zero vector part has no defined turn axis and gives zero correction.

### Rapier PID comparison

[Tests](../../functions/tests/pid.test.ts) replay [measurements](../../functions/tests/fixtures/rapier-pid.json) from the separate Rapier 2D and 3D 0.21.0 JavaScript builds. The initial pose, velocity and targets are given by the test's `rig` function. A zero-gravity dynamic ball has radius 0.5 m and density 1. The sampled corrections use gains (2, 3, 4), 0.125 s intervals, a two-axis mask on the third reading, then a reset and per-axis gain changes. During the 60-step run, gains are (0.4, 0.03, 0.5) and dt is 1/120 s. Each PhysJS stepper agrees at steps 1, 10, 30 and 60 within 2 × 10⁻⁵ in each measured position, velocity and spin component.

Use separate Rapier controllers for translation and rotation in this comparison. With one shared Rapier controller, requesting angular correction also affected the next linear integral. The second x increment changed from 9.5 to 9.125 m/s. PhysJS keeps the channels independent. Rapier 3D also follows the quaternion sign. For a 5 radian target about X with proportional gain 1, reversing the target sign changed its correction from 5 to −1.28318524 rad/s. The signed path reproduces this behavior. It matters in the 60-step run when angular error passes π.

## Speed and contact response

`step` and the WebAssembly stepper accept optional controls on each call. They also apply during [Box command playback](DIAGNOSTICS.md#explosions-and-world-settings). A custom replay stepper should forward these hooks to its underlying integrator.

```ts
step(world, 1 / 60, {
  maxLinearSpeed: 40,
  contactResponse: {
    hertz: 15,
    dampingRatio: 1,
    maxSpeed: 2,
    restitutionIterations: 2,
    propagate: false,
  },
});
```

`maxLinearSpeed` is a positive limit in m/s applied after forces and constraints, before advancing positions. Explicit position targets still resolve to their destinations. Restitution in the optional relaxation pass can produce larger post-step speeds.

`contactResponse` replaces the ordinary normal bias and stiffness law for that call. Penetration drives an implicit spring relative to each contact's effective mass. The solver limits frequency to 1 / (8 × timestep), doubles it against fixed supports and halves the damping ratio against fixed supports in 3D. `maxSpeed` caps the recovery contribution in m/s. The three continuous parameters must be finite and nonnegative. After moving, the solver estimates the new gap along the original normal, removes the recovery bias and applies 0–63 restitution sweeps. `propagate` includes non-bouncing support contacts in those sweeps. Joint rows and tangential friction are solved before relaxation. If the normal impulse decreases, the solver clips sliding, rolling and twist impulses to their reduced limits before recording velocities and contact reports. A larger restitution impulse does not increase those friction budgets. The hooks are per-call inputs and are not stored in snapshots.

For rigid joint recovery, use `jointResponse: new Map([[handle, { hertz: 2, dampingRatio: 0.5 }]])`. Both values must be finite and nonnegative. Each key must identify a live joint. A selected joint uses an implicit spring on its bilateral locking constraints, followed by one velocity projection after moving. Frequency is limited to 1 / (4 × timestep). A zero frequency disables positional recovery while preserving the velocity projection. Reaction readback includes the impulse before this projection. The bias also affects correction of violated stops. Bounded rows, motors and independent springs keep their own impulse laws. A tuned multi-axis anchor uses separate scalar rows. Omit the map for ordinary stabilization.

## Ordered Box2D contacts and joint events

`box2DContactHooks(world)` puts rigid contacts and planar joints in the same ordered solve. Use it when an impact transmits a load through a tether, pivot or weld. An impact can briefly exceed a joint's load threshold even when the final constraint reaction is small.

```ts
import {
  addBody, addCollider, addJoint, box2DContactHooks, box2DJointEvents,
  createWorld, getJointReaction, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0], solver: { sleeping: false } });
const ground = addBody(world, { type: 'static' });
const support = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
const striker = addBody(world, {
  type: 'dynamic', mass: 1, position: [2, 0], linearVelocity: [-4, 0],
});
for (const body of [ground, support, striker]) {
  addCollider(world, body, {
    shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 0, restitution: 0,
  });
}
const weld = addJoint(world, {
  type: 'fixed', bodyA: ground, bodyB: support, anchorA: [1, 0],
});
const hooks = box2DContactHooks(world);
const limits = new Map([[weld, { forceThreshold: 20 }]]);
for (let frame = 0; frame < 3; frame++) step(world, 0.01, hooks);

const impact = box2DJointEvents(world, limits)[0]; // step 3, about 46.38 N
const relaxed = getJointReaction(world, weld);    // force X about 11.09 N
```

- `box2DJointEvents` reads a snapshot of the last completed ordered step. It returns one record per qualifying joint in handle order with `step`, `joint`, `force` in N and `torque` in N·m. The two loads are magnitudes. A joint qualifies when either supplied threshold is met or exceeded. Thresholds must be finite and nonnegative. Omit the map to inspect all solved joints, including zero loads. An empty map selects none. Calling this function leaves the reports available. It is separate from `drainEvents` and does not detach a joint.
- `getJointReaction` gives the final signed force and couple after the velocity correction. The ordinary `breakForce` and `breakTorque` checks still use this reaction. In ordered mode the hinge torque and prismatic force exclude the independent axial spring. Use `getJointReaction(world, joint, 'spring')` for that contribution. Wheel reactions include suspension force.
- Pass the hooks on each step. The default contact response uses 30 Hz, damping ratio 10, a recovery speed cap of 3 m/s, two restitution passes and propagation off. Override these with `hertz`, `dampingRatio`, `maxSpeed`, `restitutionIterations` and `propagate`. Joint recovery defaults to 60 Hz and damping ratio 2. The step's `jointResponse` map can override them per joint.
- Snapshots preserve the assignments, compression loads and relaxed joint impulses. Reapply the hooks after restoring. Skipping the hooks returns to ordinary PhysJS scheduling and clears the ordered reports. The recording importer keeps its own [joint event and weld policies](DIAGNOSTICS.md#common-joint-tuning-and-threshold-events).

### Scheduling and scope

Each manifold or joint is one item in a 24-colour graph. Items in a regular colour cannot share a dynamic body. The solver reserves surviving assignments before inserting new items. Dynamic pairs take the first available colour from 0 through 19. A pair with a static or kinematic endpoint takes the last free colour from 22 down to 1. Overflow uses colour 23 and runs first. This follows the [Box2D 3.2.0 constraint graph](https://github.com/erincatto/box2d/blob/v3.2.0/src/constraint_graph.c). New joints precede new contacts, which use PhysJS detection order. Group assignments can differ when native allocation, sleeping or filtering changes insertion order.

By default one ordered call performs one biased sweep, integrates motion and relaxes the constraints in the same order. It replaces the ordinary iteration count for that call. Each manifold relaxes its normal loads before rolling and sliding friction. Joint anchors use the integrated poses in the second sweep. Restitution limits the returned impulse to the coefficient times the available compression, including any additional compression during propagation. Warm starting reuses compatible relaxed impulses. Turning it off retains the graph order.

This mode supports discrete 2D rigid worlds with the nine [Box2D 3.2.0 joint families](https://github.com/erincatto/box2d/blob/v3.2.0/include/box2d/types.h). Use `fixed` for a weld, or select `distance`, `revolute`, `prismatic`, `wheel`, `motor`, `mover`, `pogo` or `filter` directly. A prismatic joint first solves its spring, drive and stops along the guide, then couples the transverse constraint and angular lock in a two-axis solve. A wheel applies its angular motor before suspension, travel stops and transverse constraint. External `spring` loads can coexist. Other joint families, mimic and shaft couplings, cone friction and extra per-body sweeps or substeps are rejected.

### Planar motor, mover and pogo joints

- A `motor` solves its angular spring and velocity drive first, followed by its linear spring and velocity drive. Each linear channel solves X and Y together at the moving anchor points. The vector magnitudes have separate `maxSpringForce` and `maxMotorForce` caps. A velocity-only drive holds its effective mass for the frame. A linear spring refreshes that mass for both channels as the anchors move. The event uses the combined load. Use `getJointReaction(world, joint, 'motor')` or `'spring'` to see the separate relaxed contributions.
- A `mover` drives the relative velocity of the body centres. Its `maxVelocityForce` is a pair of independent X and Y force caps. Offset anchors produce no spin. Call `setMoverDrive` between steps to change the target and caps.
- A `pogo` measures length along the up axis of body B and applies force along the supplied world normal. Both directions and the effective mass stay fixed during the frame. Each biased pass advances the internal spring speed and moves the bodies. Relaxation then aims for zero relative speed along the normal, within the tension and compression caps. This allows a mover to climb a step without keeping the corrective speed. `getPogoState` returns the current projected length, internal speed and relaxed impulse. `setPogoSpring` with zero hertz holds the internal speed and clears the impulse on the next solve.
- A `filter` joint, a disabled pogo spring and a motor with all channels off still occupy a graph colour when active. Their load is zero, so a zero threshold reports them. Ordinary PhysJS scheduling and spring motion remain available by omitting the hooks.

### Multiple substeps per contact update

Set `substeps` to a positive integer to keep the current contact graph through several integration passes. For example, with the world and subscriptions above, advance a single frame and inspect the first crossing for each joint.

```ts
const fourPasses = box2DContactHooks(world, { substeps: 4 });
step(world, 0.01, fourPasses);
for (const { joint, step, substep, force, torque } of box2DJointEvents(world, limits)) {
  console.log(joint, step, substep, force, torque);
}
```

- Detection, `filter`, `preSolve`, pair transitions and sleeping run once per frame. Force and torque act throughout the interval. Position targets interpolate to each boundary. Contact normals and moment arms stay fixed while the solver recomputes separation from the moving local witnesses. Angular integration uses a normalized increment and caps free spin at π / (4 × frame duration) rad/s before applying constraint impulses.
- Every pass uses the previous relaxed impulses, even when `warmStart: false` prevents carry between frames. Restitution runs at the end with compression accumulated over the frame. Hit and force events combine all substep impulses. The force denominator is the outer duration. `world.time` and `world.steps` advance once.
- `postSolve` receives each point per pass, including `substep.offset` and `substep.dt` in seconds, after the whole frame commits. `profile` receives one summary with point, row and job totals. The ordinary stepper, WASM steppers and worker pool use the same schedule.
- When `substeps > 1`, `box2DJointEvents` includes a one-based `substep`. It returns the first qualifying load for each joint, sorted by handle. Omitting the subscription map selects the first solved load. A snapshot preserves the latest frame's samples, so different thresholds can be tested after restoring. This costs one sample per solved joint per pass. `getJointReaction` reads the final relaxed pass. Break limits are evaluated after each pass.

Each new call to `step` refreshes the geometry. Several individual calls can give different results from one call with several substeps, especially near a new impact or a contact that disappears during motion. The fixed graph cannot discover a new pair outside the contact margin until the next call. Continuous impact detection and sensors retain PhysJS timing. Servo, stop prediction and explicit spring settings use PhysJS row construction. Rotation, moving guide mass, friction and limit transitions can diverge from native arithmetic.

### Box2D 3.2.0 impact measurements

The [mixed impact tests](../../functions/tests/box2d-graph.test.ts) compare [public C API measurements](../../functions/tests/fixtures/box2d-graph.txt) from 16 scenes. Disks have radius 0.5 m and density 1. Each scene starts with touching disks on the X axis, zero gravity, sleeping and continuous motion off, and ten 10 ms steps with one substep each. The tests cover fixed and moving supports, off-centre anchors, velocity motors, two-joint chains, warm and cold starts and simultaneous impacts with restitution 0.65. Thresholds are 20 N and, for motorized pivots, 2.1 N·m.

All 160 occupied-colour masks and all 180 subscription decisions agreed, including 75 notifications. For comparison, applying those thresholds to ordinary PhysJS reactions gave 40 different decisions. Box2D's public joint events identify the joint. The comparison uses the separate post-step force and torque getters for numerical reaction bounds. The example above shows the difference in timing. TypeScript, scalar WASM and automatic WASM runs agreed on final world checksums including a midpoint restore on the WASM runs.

| Upper bound on absolute component differences | Moving offset pivot | Other 15 scenes |
| --- | ---: | ---: |
| Position | 12 µm | 2 µm |
| Linear velocity | 0.00012 m/s | 0.00002 m/s |
| Angular speed | 0.00016 rad/s | 0.00004 rad/s |
| Joint force | 0.009 N | 0.001 N |
| Joint torque | 0.0004 N·m | 0.0004 N·m |

The largest position difference occurs with the pivot 0.15 m above the line through two moving disk centres. These results measure short impacts. Large turns, long contact chains, multiple points per manifold and mixed loading can amplify differences in collision geometry and integration.

### Box2D 3.2.0 four-substep measurements

The [substep tests](../../functions/tests/box2d-substeps.test.ts) compare [260 native frames](../../functions/tests/fixtures/box2d-substeps.txt) from 26 scenes. Each outer step lasts 10 ms, split into four 2.5 ms passes. The first 16 scenes repeat the impacts above. Additional cases include rails driven at 0.75 m/s with a 35 N cap, 3 Hz wheel suspensions driven at 3 rad/s with a 2 N·m cap, and strikers separated by gaps of 2.5 to 17.5 mm.

The public C API gives the joint ID once per qualifying frame. To infer timing, each trial repeats prior frames, then advances the final frame for one through four passes, retaining the first prefix that reports the joint. The shorter trials keep the same 2.5 ms pass duration. This assumes frame-dependent limits do not engage. All reaction and trajectory comparisons use full frames.

All 260 occupied-colour masks and 300 threshold decisions agreed, including 100 notifications and their inferred first passes. A striker at 2 m/s crossed the 20 N threshold on pass one, two, three or four as the starting gap increased. Two linked disks 12.5 mm away triggered both joints on pass three. Giving the rear disk an extra 1 m/s triggered the moving joint on pass one while the grounded joint still triggered on pass three.

| Upper bound on absolute component differences | Aligned prismatic stop | Other 25 scenes |
| --- | ---: | ---: |
| Position | 21 µm | 2 µm |
| Linear velocity | 0.004 m/s | 0.00015 m/s |
| Angular speed | 0.00035 rad/s | 0.00035 rad/s |
| Joint force | 0.016 N | 0.016 N |
| Joint torque | 0.00021 N·m | 0.00021 N·m |

The first 16 scenes stayed below 0.001 N force error. The aligned rail reached its lower travel stop near frame seven and produced the largest velocity difference. The moving wheel produced the largest force difference. These bounds describe the sampled initial conditions.

### Box2D 3.2.0 motor, mover, pogo and filter measurements

The [drive tests](../../functions/tests/box2d-drives.test.ts) compare [540 native frames](../../functions/tests/fixtures/box2d-drives.txt) with the [27 scene definitions](../../functions/tests/fixtures/box2d-drives.ts). Each uses ten 10 ms frames at both one and four passes per frame. Disks of radius 0.5 m and density 1 have friction 0.4. Gravity, sleeping, continuous collision and contact recycling are disabled. Trials include moving endpoints, offset anchors, cold starts, a filter preceding a motor, a zero-hertz pogo and an inclined ground normal. The motor can apply up to 20 N for velocity and 14 N for the spring. The mover caps X at 12 N and Y at 4 N. Pogo limits are 11 N in tension and 29 N in compression.

All 540 graph masks and subscription decisions agreed, including 230 notifications with one pass and 240 with four passes. All first qualifying passes agreed using the prefix method above. At 2 m/s, a striker starting 5, 10 or 15 mm away triggered each of the three drives on pass two, three or four respectively. TypeScript, scalar WASM and automatic WASM runs reached the same checksums with a midpoint restore on the WASM paths. Separate tests compare serial and worker job results.

| Upper bound on absolute component differences | Four passes with the three exact gaps | Other trials |
| --- | ---: | ---: |
| Position or pogo length | 22 µm | 0.6 µm |
| Linear velocity | 0.000052 m/s | 0.000003 m/s |
| Angular speed | 0.0000024 rad/s | 0.0000024 rad/s |
| Joint force | 0.011 N | 0.00013 N |
| Joint torque | 0.000022 N·m | 0.000022 N·m |
| Pogo internal speed | 0.00028 m/s | 0.000009 m/s |
| Pogo impulse | 0.0000003 N·s | 0.0000003 N·s |

The largest differences occurred when the starting gap was an exact multiple of one pass's travel. The 5 mm motor case reached 0.01076 N force error. The 15 mm pogo case reached 21.76 µm of position error. Near those boundaries, small changes in separation can change the corrective impulse. These short trials leave high spin, sleeping transitions, changing step durations and long mechanisms unmeasured. Use PhysJS joint anchors in world coordinates and its initial relative rotation as the angular spring reference.

## Angular inertia and effective point mass

Use `getBodyMassProperties(world, body)` to inspect the current principal moments, their inverses, scalar mass and inverse mass, the per-axis inverse mass and the world angular response. Returned arrays are independent copies. A planar angular matrix is a single row with one entry about z. A spatial matrix uses three rows in x, y, z order. The principal basis follows the mass frame exposed by `getBodyMassFrame`.

A lock projects both the input impulse and the output velocity onto the available world axes. `effectiveWorldInverseInertia` gives the angular velocity change per angular impulse. `effectiveAngularInertia` inverts that map on the mobile subspace. Locked directions have zero rows. In 3D the spectral solve uses the same relative cutoff as the rolling solver, 10⁻¹² after scaling by the largest absolute entry. Extremely small responses can be excluded from this inverse.

```ts
import { addBody, createWorld, effectiveMassAtPoint } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 3, inertia: [2] });
const atCentre = effectiveMassAtPoint(world, body, [0, 0], [0, 1]); // 3 kg
const atEnd = effectiveMassAtPoint(world, body, [2, 0], [0, 1]); // 3/7 kg
```

For a unit direction n and the offset r from the live centre of mass, the inverse point mass is nᵀ M⁻¹ n + (r × n)ᵀ I⁻¹ (r × n). The query normalizes a finite nonzero direction. An immobile point returns Infinity. It measures the isolated body's immediate velocity change. Joint reactions and subsequent solver iterations can change the motion.

### Rapier mobility comparison

The [body inertia test](../../functions/tests/body-inertia.test.ts) reads 32 planar and 256 spatial measurements using Rapier 0.21.0. At four orientations, every combination of translation and rotation locks receives an off-centre impulse. The largest component differences in inverse mass, inverse principal moments and world inverse inertia were below 1.2 × 10⁻⁸ in 2D and 1.9 × 10⁻⁷ in 3D. The velocity differences at the centre and impulse point, including angular rates, were below 3.3 × 10⁻⁸ and 1.3 × 10⁻⁶ respectively in SI units. The tests also verify the angular pseudoinverse identity, point response, infinite moments, collider recentering and checkpoint restore. The pseudoinverse and point mass are checked algebraically. Rapier supplied the inverse response and measured velocities.

## Persistent forces and torques

`setPersistentLoad(world, body, { force, torque, point })` replaces the continuous load on a dynamic body. Missing components become zero. Use `addPersistentLoad` to accumulate more. An optional force point is expressed in world coordinates. PhysJS evaluates its moment about the current centre of mass at assignment and holds the resulting force and torque fixed in world space. To model a thruster that turns with the body, update it when the orientation changes.

```ts
import {
  addBody, addPersistentLoad, clearPersistentLoad, createWorld, getPersistentLoad, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const rotor = addBody(world, { type: 'dynamic', mass: 2, inertia: [2.5] });
addPersistentLoad(world, rotor, { force: [1, 0], point: [0, 2] });
step(world, 1 / 120);
clearPersistentLoad(world, rotor, 'force');
const held = getPersistentLoad(world, rotor); // { force: [0, 0], torque: [-2] }
```

Use `'torque'` to clear only the torque. Omitting the component clears both. Each edit wakes the body by default. Pass a final `false` to preserve its sleep state. Pausing retains the load, and changing the body type or removing the body discards it. Checkpoints include the stored values. One-step forces, one-step torques and gravity are independent. The rotational UPT observations include held and one-step loads. The asset and instance property `persistentLoad` accepts the same components in [JSON and YAML scenarios](../../examples/persistent-loads.yaml).

### Rapier load comparison

The [load tests](../../functions/tests/persistent-loads.test.ts) exercise four sequences of 72 steps against Rapier 0.21.0 with a 2 kg body, isotropic inertia, two force points and separate torque and force resets. At 120 Hz using one and four substeps in each dimension, the maximum absolute component differences were below 1.9 × 10⁻⁶ for load, 8.5 × 10⁻⁶ for linear and angular velocity, and 1.12 µm for position, in SI units. PhysJS checksums agreed after every step on TypeScript and both WASM paths. The reference cases use free motion. Collision splits, pause, sleep, checkpoints and rollback on invalid input are separate PhysJS tests.

## Ordered Box3D contacts and joint events

Choose `orderedJoints: true` when a collision transmits a load through a spatial mechanism. With this option an entire joint, a solid contact manifold or the normal clusters of a mesh contact each occupy one graph colour. Omitting it keeps the existing [Box3D contact schedule](COLLIDERS.md#several-box3d-solves-per-contact-update).

```ts
import {
  addBody, addCollider, addJoint, box3DContactHooks, box3DJointEvents,
  createWorld, getJointReaction, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const base = addBody(world, { type: 'static' });
const rider = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0, 0] });
const striker = addBody(world, {
  type: 'dynamic', mass: 1, position: [2, 0, 0], linearVelocity: [-4, 0, 0],
});
for (const body of [base, rider, striker])
  addCollider(world, body, {
    shape: { type: 'sphere', radius: 0.5 }, density: 1, friction: 0, restitution: 0,
  });
const guide = addJoint(world, {
  type: 'prismatic', bodyA: base, bodyB: rider, anchorA: [1, 0, 0],
  axis: [1, 0, 0], motorSpeed: 0.75, maxMotorForce: 35,
});
const hooks = box3DContactHooks(world, { orderedJoints: true, substeps: 4 });
step(world, 0.01, hooks);
const limits = new Map([[guide, { forceThreshold: 20 }]]);
const impact = box3DJointEvents(world, limits)[0]; // substep 1, 35 N
const relaxed = getJointReaction(world, guide);
```

- Each pass solves compression in [Box3D graph order](https://github.com/erincatto/box3d/blob/v0.1.0/src/constraint_graph.c), moves the bodies, then relaxes in the same order. The graph uses the [24-colour allocation above](#scheduling-and-scope). Contacts apply friction after their normal rows. Spatial restitution runs at the end of the frame. Detection happens once. The ordinary iteration count is replaced by one sweep per pass. Joint recovery defaults to 60 Hz and damping ratio 2, adjustable through the step's `jointResponse` map.
- The supported families are `distance`, `filter`, `fixed` (weld), `hinge` (revolute), `motor`, `parallel`, `prismatic`, `spherical` and `wheel`. Independent `spring` loads may coexist. Other joints, shaft couplings, mimic, cone friction and extra per-body passes are incompatible. Use this option with discrete 3D worlds on the TypeScript, WASM or parallel steppers. It is independent of the recording importer.
- The solver couples the three components of an anchor or velocity motor. Each motor cap bounds the magnitude of its vector impulse divided by the pass duration. Hinges and parallel joints use two perpendicular components of relative rotation. If the axes are exactly opposite, a deterministic tangent supplies a recovery direction. A spatial slide landing on its stop to within floating-point roundoff gets a hard velocity projection. Actual penetration uses the selected recovery rate.
- Surviving constraints retain their colours. Compatible relaxed impulses warm start the next pass. With `warmStart: false` impulses carry only within the frame. Snapshots preserve the graph and samples. Reapply the hooks on each step, including after restore. An ordinary step clears the graph and reports. Native insertion order, sleep, contact recycling and overflow can change colour assignments.

### Connected pairs and body reactivation

Use `setJointCollideConnected(world, joint, boolean)` to change contact eligibility without replacing the joint or its anchors. Read the setting with `getJoint(world, joint)?.collideConnected`. A changed setting wakes both bodies. Every joint between the bodies must allow a new pair. In ordinary PhysJS steps and `findContacts`, an excluding joint blocks the pair immediately.

After an ordered step, adding an excluding joint drops existing contacts in 2D. With spatial `orderedJoints: true`, an existing finite contact survives creation until its padded bounds separate, an endpoint is disabled, or a true-to-false edit destroys it. This includes separated pairs that had no solved point. Enable collisions and then disable them to discard a retained pair explicitly. Grouped mesh triangles share one allocation. Both ordered schedules pay for a padded broadphase pass and saved bounds for each finite proxy. It leaves sensor, query and sweep filtering unchanged. Custom filters on a live step still apply to actual contact manifolds.

With either ordered schedule, `setBodyEnabled` removes a disabled body's incident constraints. Once both endpoints are active, the most recently created attached joint re-enters first. A new contact can take a different colour. Disabling and re-enabling between steps also resets its contact lifetime. A snapshot taken between edits and the next step saves this pending order. Direct body deactivation preserves PhysJS velocities and clears live joint reactions. [Ordered Box replay](DIAGNOSTICS.md#connected-contacts-and-reactivation) reproduces native velocity resets and retained joint impulses.

After removing an excluding joint, a pair without a previous contact waits for a new proxy search. To request immediate discovery on the next step, enable collisions before removal. The [planar JSON](../../examples/joint-removal.json) and [spatial YAML](../../examples/joint-removal.yaml) scenarios start with two balls and an excluding filter.

```ts
const { world, joints } = loadScenario(source, 'yaml');
const hooks = box3DContactHooks(world, { orderedJoints: true });
step(world, 0.01, hooks);
const link = joints.get('exclusion')!;
setJointCollideConnected(world, link, true);
removeJoint(world, link);
step(world, 0.01, hooks);
```

Omit the setter to wait for movement. A stationary pair can remain suppressed indefinitely. This matches the [measured native removal behaviour](DIAGNOSTICS.md#joint-removal-and-overflow). The ordinary solver discovers eligible pairs each step. `findContacts` continues to check current geometry independently of any waiting list. Snapshots and scenario checkpoints retain pending requests, the order of reactivated links, and separate serial lists for joints and contacts in the overflow colour. Use the same hooks after restoring. [Ordered recording diagnostics](DIAGNOSTICS.md#serial-contacts-and-impulses) distinguish the net impulse transferred in one frame from the native contact accumulator. Ordered recordings also retain the [pair allocation order](DIAGNOSTICS.md#simultaneous-pair-allocation) across simultaneous proxy changes. Box3D uses the imported spatial trees for this purpose.

### Cold-start contact lifetime

With `orderedJoints: true` and `warmStart: false`, the solver can track a solid or mesh contact across frames while starting each frame with zero impulses. Enable `recycleSolids` for convex pairs and supply `meshes` for triangle groups. Use `movingSupports` for moving meshes. A positive recycling distance and a sufficient detection margin let a separating pair keep its graph entry until it leaves the motion bounds. Both bodies must permit reuse. No new separated sphere pair enters the solve.

A `postSolve` point with `recycled` used the earlier local anchors. A `persisted` point matched a previous point, which can also happen after a fresh clip. These flags report geometry. The inter-frame impulse cache stays empty. Shape or skin edits discard the affected anchors. Filtering out a pair or removing its collider ends the match. Snapshots preserve the anchors. Ordinary stepping and the default spatial hooks keep their existing cold-start behavior.

### Steering and rotation

Run `bun examples/box3d-wheel.ts` after building to [steer a spinning hub with initial camber](../../examples/box3d-wheel.ts). It reverses the steering command after 120 ms and reports the spin and steering torques separately. With the ordered hooks the wheel solves spin, suspension, steering, travel stops, bearing alignment and the transverse guide in sequence.

- With no steering controls the bearing aligns the two axles as a coupled pair of angular constraints. Spin remains free. Set a steering frequency of zero for passive steering or give a nonzero frequency and a damping ratio to track `steeringAngle`. Use `setWheelSteering` to change the target.
- Steering follows the azimuth of the wheel axle around the suspension axis. For unit suspension axis **u** and axle **v**, its angular derivative is `(u − (u·v)v) / (1 − (u·v)²)`. This keeps steering orthogonal to spin while camber is being corrected. Near parallel axes, steering azimuth becomes undefined. A bounded tangent and angle-based camber correction return the wheel to the regular range. The steering drive's actual torque magnitude is bounded by `maxSteeringTorque`. Spin has its own `maxMotorTorque`.
- With the default semi-implicit integrator, a one-pass ordered step uses the same implicit gyroscopic correction, solved speed limit π/(4 × frame duration) and normalized Euler rotation as a multi-pass frame. The explicit `angular-momentum` integrator retains its own update.

### Reading spatial joint loads

`box3DJointEvents(world, limits)` reads the latest completed frame, in joint handle order. Each record contains `joint`, `step`, `force` and `torque`, with a one-based `substep` for multiple passes. Either finite nonnegative threshold can trigger the record, including equality. The solver keeps one compression sample per joint per pass. A query returns the first matching sample per joint. Omit the map to see every solved joint or pass an empty map to select none. Querying does not consume events or break joints.

Forces and torques are magnitudes in N and N·m before relaxation. As in [Box3D's joint event test](https://github.com/erincatto/box3d/blob/v0.1.0/src/joint.c), an independent prismatic or hinge spring is omitted and wheel torque uses the spin motor alone. A filter can trigger a zero threshold. For signed world-space force and torque after the last relaxation use `getJointReaction`. Its optional `'motor'` and `'spring'` arguments separate the two contributions.

To reproduce Box3D 0.1.0's threshold conventions for parallel, hinge and spherical joints, call `box3DJointEvents(world, limits, { nativeTorque: true })`. Parallel and hinge joints use the perpendicular quaternion constraint impulses in the event magnitude. Near alignment that contribution is about twice its physical torque. For spherical limits, the report uses B's axis for twist and adds the positive cone impulse along the normalized cross product of A's and B's axes. The report axes stay fixed for all passes of the frame. Coincident axes give a zero cone contribution. Zero-angle cones and PhysJS-specific per-axis controls retain the physical convention. Applied impulses, warm starting, motor caps, break checks and `getJointReaction` stay unchanged. See the [native threshold and signed getter measurements](DIAGNOSTICS.md#box3d-joint-reaction-reports).

### Box3D 0.1.0 mixed graph measurements

The [native capture](../../functions/tests/fixtures/box3d-graph.txt) covers all nine families with touching spheres of radius 0.5 m and density 1 kg/m³. Each of [20 setups](../../functions/tests/fixtures/box3d-graph.ts) uses ten 10 ms frames with one, four or eight passes, zero gravity and sleeping and CCD off. The [regression](../../functions/tests/box3d-graph.test.ts) compares every frame in TypeScript, scalar WASM and SIMD WASM, including a mid-run restore.

All 94 native joint IDs on 88 frames matched with `nativeTorque: true`, including six frames with both joints. Physical thresholds differed only on frame five of the parallel joint trial at 2.1 N·m. The public native event API exposes frame membership only. The graph colour masks matched on all 200 frames. In the cold-start distance trial both separating contacts kept their colours through frame ten.

| Maximum absolute component difference | Position | Linear velocity | Angular velocity |
| --- | ---: | ---: | ---: |
| 18 trials without wheel or prismatic stops | 1.1 µm | 1.5 µm/s | 3.6 µrad/s |
| Prismatic drive with stops | 0.15 mm | 0.026 m/s | 0 |
| Wheel suspension and spin motor | 7 mm | 0.182 m/s | 1.26 rad/s |

The [native prismatic getter](https://github.com/erincatto/box3d/blob/v0.1.0/src/prismatic_joint.c) places axial force last for these +X guides and adds both stop magnitudes. At the upper stop, 35 N from the drive and −35 N from the stop give 70 N in that getter and zero net force in PhysJS. The [native revolute getter](https://github.com/erincatto/box3d/blob/v0.1.0/src/revolute_joint.c) returns 6 N·m for the pure 3 N·m motor. The live tests account for these conventions when comparing readback. Ordered replay can [report the native getter vectors separately](DIAGNOSTICS.md#box3d-joint-reaction-reports). With that conversion the 18 trials without wheel or prismatic stops stayed within 0.00036 N and 0.007 N·m. The [non-steering wheel warm start](https://github.com/erincatto/box3d/blob/v0.1.0/src/wheel_joint.c) applies the previous spin contribution twice in the pinned version. PhysJS applies it once and keeps the physical cap. Expect differences with active stops, steering, large swings, asymmetric inertias and longer chains.

### Box3D 0.1.0 wheel, travel and rotation measurements

An [independent capture](../../functions/tests/fixtures/box3d-axles.txt) records 24 frames from each of [22 trials](../../functions/tests/fixtures/box3d-axles.ts). Every 10 ms frame has one or four passes. Gravity, sleep and continuous detection are off. The [tests](../../functions/tests/box3d-axles.test.ts) use the TypeScript and both WASM steppers. They compare the entire motion, readback and joint event history, including a restart after frame twelve.

| Trials | Observations over the full interval |
| --- | --- |
| Steering enabled, initial camber zero | Steering angle within 0.000021 rad and spin speed within 0.000005 rad/s, including a ±0.1 rad stop |
| Initial camber 0.32 rad | Spin speed within 0.000005 rad/s from rest and 0.0086 rad/s with initial angular velocity (−1.5, 2.5, 4) rad/s and target reversal. Steering differed by up to 0.0027 rad. |
| Cold sphere contacts | All 120 contact lifetime decisions matched, including 102 occupied frames and 97 persisted points. Position differed by less than 1.5 µm. |
| Free asymmetric box and high-speed sphere | Angular velocity components within 0.0000034 rad/s, quaternion components within 0.00000013. The 120 rad/s sphere was limited to 78.54 rad/s. |

The test sphere's mass is π/6 kg and its inertia is π/60 kg·m². A 3 N·m motor can increase spin by at most 0.572958 rad/s in a 10 ms frame. In the fixed-steering warm trial, Box3D's second frame advances from 0.572958 to 1.718873 rad/s. That implies 6 N·m while the getter reports 3 N·m. PhysJS applies the physical cap, reaching 1.145916 rad/s. The acceleration difference also occurs within a multi-pass frame when inter-frame warm starting is off. Peak spin differences reached 4.84 rad/s on the way to the 10 rad/s target. This changed 25 of 528 event decisions. The other 503 decisions agreed. All 528 occupied-colour masks agreed.

The [Box3D prismatic stop](https://github.com/erincatto/box3d/blob/v0.1.0/src/prismatic_joint.c) begins prediction within a quarter of the allowed travel. In the one-pass 5 m/s trial with a 35 N drive, the body moved 43.31553 mm on frame one against a 35 mm upper stop. PhysJS predicts over the entire pass and stopped at 35 mm. In the four-pass trials the largest positional difference stayed below 0.48 mm and the largest speed difference below 0.000015 m/s. These observations apply to the specified unloaded guides. Impacts and moving supports can change stop behavior.
