# Colliders, sensors and terrain

Every collider has a shape and positive density. The optional `offset` and `rotation` are relative to the body. Use metres for offsets, a one-element array of radians in a planar world and a unit quaternion in wxyz order in 3D. Bounds, contacts, queries and ray hits use the same composed transform. The origin of each finite solid shape must coincide with its own centroid; use `convexPolygon`, `convexHull`, `roundedPolygon`, `roundedTriangle`, `roundedConvexHull` or `frustumHull` to centre arbitrary point clouds automatically.

## Interaction controls

| Descriptor | Runtime setter | Default | Effect |
| --- | --- | --- | --- |
| `enabled` | `setColliderEnabled` | true | Disabled shapes leave the broadphase and scene queries. They retain their mass. |
| `sensor` | `setSensor` | false | A sensor pair emits overlap events and applies no impulses. |
| `contactSkin` | `setColliderContactSkin` | 0 m | Add this distance to the separation maintained by physical contacts. |
| `collisionGroups` | `setCollisionGroups` | all bits | Reject a pair before narrowphase detection. |
| `activeCollisionTypes` | `setActiveCollisionTypes` | omitted | Select pairs by the two body types before narrowphase detection. |
| `activeHooks` | `setActiveHooks` | omitted | Subscribe to solid and sensor pair filters before the narrowphase. |
| `activeEvents` | `setActiveEvents` | omitted | Subscribe to contact or sensor transitions and force reports. |
| `solverGroups` | `setSolverGroups` | all bits | Keep detected contacts and events but skip impulses for rejected pairs. |
| `contributesMass` | Set at creation | true for solids | Set to false to attach geometry without changing mass or inertia. |

Use `setColliderMaterial` to edit friction, restitution, rolling friction or spinning friction without recreating the handle. `setDensity` recomputes the mass contribution of one solid and rejects changes that disturb the compound balance. Pass `{ updateMass: false }` to `addCollider`, `addColliders`, `removeCollider`, `removeColliders`, or `setDensity` to defer mass aggregation across multiple edits, then call `applyMassFromShapes(world, body)` once to rebuild mass, inertia, and any automatic mass frame.

Pass each setter the world, collider handle and new value. Both group fields take `{ membership, filter }` with unsigned 32-bit integer masks. Each side's membership must share a bit with the other side's filter. For example, two layers with memberships 1 and 2 and filters 2 and 1 interact only across layers. A filter of zero rejects every pair.

`findContacts` reports detected manifolds, including sensors and pairs excluded from solving. Pairs on the same body and pairs suppressed by a joint remain excluded. By default, a sensor can overlap another prescribed body even when neither is dynamic. During each step the engine compares actual contacts with the last set of touching pairs. Read `sensorBegin` and `sensorEnd` through `drainEvents`, inspect active sensor visitors per collider with `getSensorOverlaps`, or list every active sensor pair involving a body with `getBodySensorOverlaps`. Test all enabled shapes of a body against the scene at its current or a hypothetical transform with `overlapBody`. Each event names both collider and body handles. If the kind of a pair changes, the old kind ends before the new one begins. Removal, disabling and separation produce an end event at the next step. Sensor events use discrete overlap checks, so a fast object can cross an entire trigger between samples.

### Body-type masks

Set `activeCollisionTypes` on either collider to select body-type pairs. The two masks combine by bitwise OR. An omitted mask on the other collider then counts as `ActiveCollisionTypes.DEFAULT`, which accepts all pairs involving a dynamic body. To turn a pair off this way, both masks must exclude it. Collision groups, joint exclusions and disabled states still apply. Scene rays and shape queries use [separate filters](QUERY_INDEX.md#query-methods).

For example, this stationary trigger observes a kinematic platform and ignores a dynamic visitor whose own type mask is also zero.

```ts
import {
  ActiveCollisionTypes as Pairs, ActiveEvents, addBody, addCollider, createWorld,
  drainEvents, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const ball = { shape: { type: 'circle', radius: 0.5 }, density: 1 } as const;
addCollider(world, addBody(world, { type: 'static' }), {
  ...ball,
  sensor: true,
  activeCollisionTypes: Pairs.KINEMATIC_FIXED,
  activeEvents: ActiveEvents.COLLISION_EVENTS,
});
for (const [type, x] of [['kinematic-position', -0.8], ['dynamic', 0.8]] as const) {
  const body = addBody(world, { type, position: [x, 0] });
  addCollider(world, body, { ...ball, activeCollisionTypes: Pairs.NONE });
}
step(world, 0.01);
console.log(drainEvents(world).filter(e => e.type === 'sensorBegin').length); // 1
```

Combine `DYNAMIC_DYNAMIC`, `DYNAMIC_FIXED`, `DYNAMIC_KINEMATIC`, `KINEMATIC_KINEMATIC`, `KINEMATIC_FIXED` and `FIXED_FIXED` as needed. Fixed means PhysJS `static`. Kinematic covers both position and velocity control. The Rapier 0.21.0 value of `ALL` omits `FIXED_FIXED`. Use `EVERY_PAIR` to include it. Two prescribed bodies can produce a solid manifold and transitions, with no impulse response. Existing scenes that omit both masks keep the original dynamic-or-sensor selection. Explicit masks also apply to sensors, speculative contacts and rigid continuous collision detection.

Use unsigned integer masks in JSON and YAML. Undefined bits are rejected. Pass `undefined` to a setter to restore the omitted field. A change to the collision mask invalidates cached impulses and rechecks sleeping supports. For a packed voxel grid call `setVoxelGridSettings` on its owner. Joined grids must agree on the collision mask.

### Pair filter subscriptions

Use `activeHooks` when the decision depends on the two colliders or their bodies. For example, a gate can refuse entry, permit passage with an event, or ignore the visitor entirely.

```ts
import {
  ActiveHooks, SolverFlags, addBody, addCollider, createWorld,
  drainEvents, setActiveHooks, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const gate = addBody(world, { type: 'static' });
const visitor = addBody(world, {
  type: 'dynamic', position: [0.99, 0], linearVelocity: [-1, 0],
});
const disk = { density: 1, shape: { type: 'circle', radius: 0.5 } } as const;
const entrance = addCollider(world, gate, disk);
addCollider(world, visitor, disk);
setActiveHooks(world, entrance, ActiveHooks.FILTER_CONTACT_PAIRS);
const passes = new Set([visitor]);

step(world, 0.01, {
  filterContactPair(_a, _b, bodyA, bodyB) {
    const other = bodyA === gate ? bodyB : bodyA;
    return passes.has(other) ? SolverFlags.EMPTY : SolverFlags.COMPUTE_IMPULSE;
  },
});
console.log(drainEvents(world).map(e => e.type)); // ['contactBegin']
```

The masks on both endpoints combine with bitwise OR. The two arguments after the collider handles identify their respective bodies. Returning `null` discards a solid pair before narrowphase detection. `SolverFlags.EMPTY` retains contacts and events without impulses. `SolverFlags.COMPUTE_IMPULSE` keeps the normal solver group and material checks. If either endpoint is a sensor, only `ActiveHooks.FILTER_INTERSECTION_PAIRS` applies. Its `filterIntersectionPair` callback returns a boolean. `ActiveHooks.ALL` enables both filters. With no subscription or no corresponding callback, normal pair processing applies.

- Body-type masks, collision groups and joint exclusions run first. The callbacks see broadphase candidates, including some separated pairs. Later `filter` and `preSolve` callbacks receive actual manifolds.
- Callbacks run synchronously on the host before contact recycling or worker dispatch. Island substeps and ordered Box substeps use the initial decision. For `stepContinuous`, provide the same pair callbacks in the options. Sweeps split only for impulse-producing pairs. Retries can repeat callbacks, so keep them pure. Raw geometry queries such as `findContacts` are independent of step callbacks.
- The masks persist in snapshots and JSON and YAML scenarios. Supply the functions again when stepping a restored world. Change a subscription with `setActiveHooks`. Pass `undefined` to clear it.

#### Rapier pair filter measurements

The [800 Rapier 0.21.0 measurements](../../functions/tests/fixtures/rapier-hooks.csv) use every ordered combination of the four masks on two balls. Cases include a separated pair with overlapping bounds, initial contact, body-type exclusions, collision groups and solver groups. [Both dimensions](../../functions/tests/pair-hooks.test.ts) matched all 216 solid callbacks, 144 sensor callbacks, 224 collision starts and 48 impulse responses on TypeScript and both WASM builds. Speed differences stayed below 10⁻⁶ m/s. A [two-worker test](../../functions/tests/pair-workers.test.ts) compares mixed decisions against serial stepping. The native measurements cover the first step. Subsequent callback counts can differ with broadphase refresh and sleep scheduling.

### Event masks

When either collider sets `activeEvents`, a pair queues begin and end events if either mask includes `ActiveEvents.COLLISION_EVENTS`. An omitted event mask contributes zero in this check. Without either mask, both kinds of transitions are enabled. Use `ActiveEvents.NONE` for silence, `CONTACT_FORCE_EVENTS` for forces or `ALL` for transitions and forces. [Hit speed](#contact-reports) is independent. A silent pair still appears in contact and overlap inspection.

Changing the event mask leaves bodies asleep and preserves existing pair history. Subscribing during contact produces no extra begin. Separation checks the current subscriptions. Removing or disabling either collider or its body sends an end only for an announced begin. This history survives checkpoint restoration. Re-enabling starts a new pair under the current subscriptions.

[Independent Rapier 2D and 3D 0.21.0 measurements](../../functions/tests/fixtures/rapier-interaction.json) used two radius-0.5 m balls 0.8 m apart and a 10 ms zero-gravity step. Both PhysJS broadphases match all 1,024 results over 16 mask choices, 16 ordered body pairs and solid or sensor contact in both dimensions. The [tests](../../functions/tests/active-collision.test.ts) also cover a timing difference. After separation and return with both masks zero, enabling only the fixed collider and moving the other by 1 mm produced no native event until separation and return. PhysJS reevaluates on the next detection pass and reports the extra begin and end. A separate 1 kg ball striking a fixed ball at 2 m/s at tangency stopped on both engines and gave 200 N when a force subscriber requested a lower threshold.

### Live collider poses and predicted contacts

Use `setColliderPoses` to move one or more attached shapes. Each entry specifies a handle and either position, rotation or both. The default frame is the world. With `space: 'body'`, use the original body frame, including on bodies that automatically recompute the centre of mass and principal axes.

```ts
import {
  addBody, addCollider, createWorld, getColliderPose, setColliderPoses, shapeContact,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const arm = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const pin = addBody(world, { type: 'static' });
const disk = { density: 1, shape: { type: 'circle', radius: 0.25 } } as const;
const a = addCollider(world, arm, disk);
const b = addCollider(world, pin, disk);
setColliderPoses(world, [
  { handle: a, position: [0.4, 0], space: 'body' },
  { handle: b, position: [0.95, 0] },
]);
const hit = shapeContact(getColliderPose(world, a), getColliderPose(world, b), 0.1);
console.log(hit?.separation.toFixed(2)); // 0.05
```

All entries refer to the pre-edit frames. An omitted component keeps its placement. The edit preserves the shape, handle, material and filtering settings. The batch validates the final mass distribution before committing, wakes affected bodies and invalidates stale impulses. Follow the same rules as `setColliderShapes` for chain or voxel owners and segments with ghost vertices.

`getColliderPose` returns a detached shape and world transform. Use it in any [pair or motion query](QUERY_INDEX.md#relative-velocity-and-local-witnesses). `shapeContact(a, b, prediction, options)` returns a single witness pair when the signed gap is at most the nonnegative prediction distance in metres, which defaults to zero. The optional fourth argument takes the same `cache` and `useRadii` fields as `shapeDistance`. The result includes `normal`, `pointA`, `pointB`, signed `separation`, unsigned `distance`, and the local surface points and outward normals used by `castShapePair`. These direct geometry queries ignore collision groups, contact skins and sleep state.

#### Rapier live pose measurements

The [pose tests](../../functions/tests/collider-poses.test.ts) compare [576 Rapier 0.21.0 cases](../../functions/tests/fixtures/rapier-poses.csv) across 2D and 3D. The moving part of a compound is a ball, box, capsule or rounded box. Eight edits per shape vary both translation and rotation. A target ball samples three gaps with three prediction distances. Across TypeScript and both WASM builds all 384 hits and 192 misses matched. Maximum component differences were below 0.4 µm for shape positions, 0.2 µm for mass centres, 51 µm for contact points and 0.000135 for normals. Signed gaps differed by less than 45 µm.

The reference program uses parent-relative edits and steps the world before reading the transforms. PhysJS also accepts persistent world-space edits by converting them to the authored frame immediately. Comparisons use one nearest contact on the positive local x side. They do not establish agreement for nonunique witnesses such as parallel faces or coincident centres.

## Contact skins

Use a small `contactSkin` to keep a visible clearance between two rigid surfaces. The pair's target gap is the sum of its skins. For example, this ball should settle near y = 0.4 m above a floor at y = 0 in a world with downward gravity.

```ts
const floor = addCollider(world, addBody(world, { type: 'static' }), {
  shape: { type: 'halfSpace2d', normal: [0, 1] },
  density: 1,
  contactSkin: 0.1,
});
const ball = addBody(world, { type: 'dynamic', position: [0, 1] });
addCollider(world, ball, {
  shape: { type: 'circle', radius: 0.25 },
  density: 1,
  contactSkin: 0.05,
});
for (let i = 0; i < 240; i++) step(world, 1 / 120);
setColliderContactSkin(world, floor, 0); // The new target centre height is 0.3 m.
```

Read the distance with `getColliderContactSkin(world, handle)`. Values are nonnegative metres and must remain finite when doubled. Zero removes the stored setting. The field works on JSON and YAML collider descriptors and owned chains. A live edit keeps the handle, geometry, mass and inertia. It wakes affected physical bodies, including sleepers reached by an expanded skin. It clears the edited collider's cached impulses and manifolds. Unrelated contacts keep their warm starts. The next step reports any contact transitions.

- Both broadphases, the serial and parallel solvers, and `stepContinuous` use the combined skin. Contact depth equals the sum of the skins minus the signed geometric separation. The point stays midway between the original surface witnesses. For two physical colliders, subtract both skins from the reported depth to recover geometric penetration.
- `findContacts(world, { margin })` and the solver's `contactMargin` extend detection beyond that gap. Speculative points have negative depth. Contact events start at zero depth. Actual resting clearance depends on solver settings, compliance, timestep and load.
- If either collider is a sensor, the pair ignores both skins. Direct and indexed queries, `colliderAabb`, debug geometry, rays and shape casts use the original surfaces. A cast's own `skin` option specifies an independent clearance. Ray-based wheel and instrument samples also use geometric distances.
- A large skin can greatly increase candidate counts and separate the rendered geometry from the point of force application. The solver still uses the original features, contact radii and lever arms to the geometric midpoint. Skin cannot add volume to a surface or enable a half-space pair that the engine otherwise excludes.

### Reference measurements for contact skins

[Rapier 2D and 3D 0.21.0 measurements](../../functions/tests/fixtures/rapier-contact-skin.json) use the ball and skins above on either an upward half-space or a box 0.5 m thick with its top at y = 0. [The regression suite](../../functions/tests/contact-skin.test.ts) reads these values without loading an external engine.

| Probe | Rapier in both dimensions | PhysJS |
| --- | --- | --- |
| Ball centred at y = 0.35 m | Geometric distance 0.10 m and solver distance −0.05 m | Depth 0.05 m and midpoint at y = 0.05 m |
| Sensor at the same gap, then ball centred at y = 0.20 m | Separate, then overlapping | Same |
| Downward 4 m ray and ball cast from y = 2 m | Fractions 0.5 and approximately 0.4375 | Fractions 0.5 and 0.4375 |
| Ball released from y = 1 m at 10 m/s² downward for 240 steps of 1/120 s | Centre y ≈ 0.39993 m | Within 0.002 m of the measured height |
| One CCD step of 1/30 s from y = 2 m at −120 m/s in zero gravity | Centre y ≈ 0.245 m on the box and −2 m on the half-space | `stepContinuous` resolves both at y ≈ 0.4 m |

The last row records a difference in high-speed behavior. PhysJS sweeps to the combined skin even when neither original surface touches during the interval. These measurements check specific distances and events. They do not establish identical contact points, trajectories or solver impulses.

## Infinite half-spaces

Use `halfSpace2d` for a closed half-plane or `halfSpace` for the corresponding 3D solid. Each boundary passes through the collider origin. Its nonzero local `normal` points into free space and is normalized for distance tests. A world point `p` is inside when `dot(p - origin, normal) <= 0` using the transformed origin and normal. The ordinary collider `offset` and `rotation` move that boundary relative to its body.

```ts
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, {
  shape: { type: 'halfSpace2d', normal: [0, 1] },
  offset: [0, -1],
  density: 1,
});
```

This floor occupies every point at or below y = −1 m. [Two crates on a 3D floor](../../examples/half-space.yaml) uses the same convention for a pair of bodies a million metres apart. Both JSON and YAML accept these descriptors.

- By default a half-space contributes zero mass and requires a static or kinematic owner. A dynamic owner needs an explicit mass and inertia on the half-space collider. The density field remains required in both cases.
- A finite object contacts the plane at its most deeply projected feature. The contact normal points out of the half-space when the half-space is the first collider. A two-point edge or a four-point face can support a resting crate.
- `colliderAabb` exposes infinite coordinates. An axis-aligned plane has one finite bound in the active dimensions. The built-in broadphases keep these shapes outside their finite trees and sweeps, checking the most negative corner of each finite candidate's bounding box. The public dynamic tree still expects finite boxes. Debug lines mark the local tangent directions and outward normal.
- Direct and indexed queries support infinite targets. Both linear casts and rotating casts also accept an infinite probe against finite targets. `stepContinuous` accounts for kinematic planes translating and rotating relative to finite bodies. A rotating plane is bounded for each pair using the distance between the two pivots and the finite body's extent.
- Two half-spaces can have an unbounded intersection. `overlap` tests it geometrically. The solver skips infinite/infinite pairs, including sensor pairs. Casting one half-space against another throws. Filter out the other plane or restrict the cast to finite targets.

### Moving planes with finite inertia

Use an infinite contact boundary to model the face of a finite mechanism. For example, this planar plate has a mass of 2 kg and a moment of inertia of 0.75 kg m². Its upper face is 0.1 m above its center of mass.

```ts
const plate = addBody(world, { type: 'dynamic' });
addCollider(world, plate, {
  shape: { type: 'halfSpace2d', normal: [0, 1] },
  offset: [0, 0.1],
  density: 1,
  massOverride: { mass: 2, inertia: [0.75], centroid: [0, -0.1] },
});
```

The carrier supplies all inertial data for this collider. The geometry only defines the boundary. Specify three principal moments in 3D. A scalar mass alone cannot determine the moments. The override must contribute to the body's mass. The usual compound center and principal-axis rules apply. A normal edit preserves the override. Convert the body to static or kinematic before clearing the override with `setDensity`. A dynamic half-space cannot be reset to density alone.

The [moving plane tests](../../functions/tests/half-space-mass.test.ts) compare [96 impacts](../../functions/tests/fixtures/rapier-plane-mass.csv) with Rapier 0.21.0. A 1 kg ball moves down at 3 m/s against a plane moving up at speed u. At horizontal offset x, with plane mass M, polar inertia I and restitution e, the upward impulse is (1 + e)(3 + u)/(1 + 1/M + x²/I). Both steppers match this impulse and the plane's angular response. The three velocity components agree with the reference within 0.0000003 m/s or rad/s. Position updates differ at 120 Hz by up to 6.113 mm for the plane and 15.281 mm for the ball. In the captured steps, restitution affects the final velocity and leaves the reference positions unchanged.

### Rapier measurements

[Captured 2D and 3D values](../../functions/tests/fixtures/rapier-half-space.json) came from the external Rapier compatibility packages at version 0.21.0. [The tests](../../functions/tests/half-space.test.ts) use the recorded numbers without loading another engine. In 2D the probe plane had outward normal `[0.6, 0.8]`. In 3D the same test used the YZ plane coordinates with x = 0.

| Test | Rapier | PhysJS |
| --- | --- | --- |
| Ray from `[1.2, 1.6]` along `[-2.4, -3.2]` | Fraction 0.5 | Fraction 0.5 |
| Radius 0.25 m ball along the same translation | Fraction 0.4375 | Fraction 0.4375 |
| Ball centred at `[0.12, 0.16]` | Separation −0.050000012 m | Separation −0.05 m |
| Project `[2, 1]` onto the solid | Approximately `[0.8, -0.6]` | `[0.8, -0.6]` |
| Solid ray starting inside | Distance zero, zero normal | Distance zero, normal opposite the ray |

For an axis-aligned floor at y = 0, a ball started at y = 2 m with velocity −120 m/s, zero gravity and a timestep of 1/30 s. With CCD enabled in each Rapier build, the ball reached y = −2 m on the first step. PhysJS splits the step at first touch and stops at y = 0.25 m. After resetting to y = 1 m at rest under −10 m/s² for 240 steps of 1/120 s, both Rapier builds settled at y ≈ 0.24993 m. The PhysJS regression requires agreement within 2 mm.

## Compound rigid bodies

For concave geometry, [convex decomposition](DECOMPOSITION.md) builds a non-overlapping compound from a polygon with holes, indexed closed loops or a closed triangle mesh. See the [window and bracket example](../../examples/decomposition.ts).

`addColliders(world, body, descriptors)` attaches a whole set and returns handles in input order. `removeColliders(world, handles)` checks all affected bodies before removing any part. A dynamic body uses the combined mass, centre of mass and principal moments of its contributing solids. Volumes add, including overlapping regions. Sensors have mass unless explicitly excluded. For a body with explicit inertia, set `contributesMass: false` on every fixture to keep those values. Removing the last mass-bearing solid restores infinite mass and inertia, the engine defaults.

The solver stores the centre of mass at the body origin, with axes along principal moments. To author solids in another frame, `principalCompound` computes the translation and principal rotation with MathTS. The returned pose preserves the authored geometry if supplied to the new body. Repeated moments can admit multiple equivalent orientations. The planar version only recentres the parts.

```ts
import { addBody, addColliders, createWorld, principalCompound } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const shape = { type: 'sphere', radius: 0.1 } as const;
const { position, rotation, colliders } = principalCompound(world, [
  { shape, density: 1000, offset: [0, 0, 0] },
  { shape, density: 2000, offset: [1, 2, 0] },
]);
const body = addBody(world, { type: 'dynamic', position, rotation });
const handles = addColliders(world, body, colliders);
```

When attaching directly, the mass-weighted offsets must sum to zero and the combined off-diagonal inertia terms must vanish within relative tolerance 1e-12. Invalid edits throw before changing the world. Static and kinematic bodies do not require this balance.

### Automatic mass frames

Use `massFrame: 'automatic'` when the parts of a dynamic body may move, appear, disappear or change density. The [example platform](../../examples/automatic-mass.yaml) starts with three spheres and unequal loads. The default `'principal'` mode keeps the balance checks above.

```ts
import {
  addBody, addCollider, createWorld, getBodyMassFrame, getBodyOriginPose,
  getPosition, setColliderMass
} from '@danielsimonjr/physjs';

const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const part = { shape: { type: 'circle' as const, radius: 0.5 }, density: 1 };
addCollider(w, body, { ...part, offset: [-2, 0], massOverride: 1 });
const right = addCollider(w, body, { ...part, offset: [2, 0], massOverride: 3 });
getBodyOriginPose(w, body).position; // [10, 0]
getBodyMassFrame(w, body).position;  // [1, 0] relative to the original frame
getPosition(w, body);               // [11, 0] in the world
setColliderMass(w, right, 1);
getPosition(w, body);               // [10, 0]
```

- The body descriptor specifies the original pose. Collider offsets and rotations, chain vertices and grid origins stay in that frame. Use `getColliderPlacement` for those collider coordinates. A collider's stored record and `getPosition`, `getRotation`, `worldPoint` and `localPoint` use the current solver frame. Use `setBodyOriginPose(world, body, position, rotation)` to move the original frame directly.
- Adding, editing or removing contributing solids updates the centre and principal axes. The solver keeps world linear and angular velocities, including while the body spins. Momentum can change when material is added or removed. The accumulated torque is transported to the new centre so a previously applied point force keeps its moment about any fixed point.
- The refit transforms both ends of affected joints, including local anchors, axes, relative rest orientations and spherical targets. Unedited geometry stays fixed in space. Custom attachment data held by an application must be converted into the new solver frame before reuse. When binding reduced mechanisms or controllers that write solver poses directly, account for the mass frame explicitly.
- The frame and original collider placements are part of a world snapshot. JSON and YAML scenarios retain the initial configuration. A checkpoint retains live changes. Removing the last contributing solid restores the original frame and infinite mass. Switching back to dynamic recomputes the frame from the current solids.
- A refit scans the body's parts and reconstructs each tensor about the new centre. Batch changes with `setColliderShapes` to avoid repeated solves. Closely spaced eigenvalues can produce different equivalent principal directions. Balance still depends on finite representable masses, transforms and moments.

#### Measured edits in Rapier

The [native samples](../../functions/tests/fixtures/rapier-recenter.json) use Rapier 2D and 3D 0.21.0 with zero gravity. Use position (1, 2, 3) m, rotation π/2 about +z, velocity (3, 4, 5) m/s and spin 2 rad/s about +z. Drop z for planar vectors. Add radius 0.5 m balls at (−2, 0, 0), (2, 0, 0) and (0, 1, 1) with masses 1, 3 and 2 kg. Set the second mass to 2 kg, move the third ball to (1, −1, 0.5), set the first density to 2 and remove the second. Call `recomputeMassPropertiesFromColliders` after each edit. Apply an impulse (1, 2, 3) N s at (2, 2.5, 4) m and take 24 steps of 1/240 s.

The [comparison](../../functions/tests/automatic-mass.test.ts) runs TypeScript, scalar WASM and automatic WASM. Through the seven edits, original positions differed by less than 10⁻¹² m and world mass centres by less than 0.12 µm per component. After the impulse the largest angular velocity difference was 5.49 × 10⁻⁶ rad/s. The largest principal-moment difference was 0.000812 kg m² for the two remaining spatial balls. At 100 ms, origin components differed by less than 5.8 µm in 2D and 20 µm in 3D with `angular-momentum`. The default semi-implicit Euler model omits gyroscopic transport and differed by about 1.6 mm in 3D.

## Editing live geometry

Call `setColliderShape(world, handle, shape)` between steps to replace one collider's shape while preserving its handle, owner and local pose. Density, material, surface velocity, masks, sensor state and enabled flag carry over. The setter copies input geometry. Read the new record with `getCollider` after the edit.

Use `setColliderShapes(world, edits)` to change several colliders together. Each entry supplies `handle` and `shape`. Optional `offset` and `rotation` replace the corresponding local pose components. Validation checks each affected dynamic body's **final** mass balance, so two offset parts can grow together.

```ts
import { addBody, addColliders, createWorld, setColliderShapes } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
const handles = addColliders(world, body, [-1, 1].map(x => ({
  shape: { type: 'sphere' as const, radius: 0.2 },
  offset: [x, 0, 0],
  density: 800,
})));
setColliderShapes(world, handles.map(handle => ({
  handle,
  shape: { type: 'sphere' as const, radius: 0.3 },
})));
```

A rejected batch leaves the world unchanged, including masses, caches, queued events and sleeping state. Handles must be live and distinct. An edit preserves velocities and recomputes the contributing mass and principal inertia. The body's momentum can therefore change. Set `contributesMass` on a batch entry to change its mass mode. A surface always has `contributesMass: false`, and that setting carries over when the surface becomes a solid unless explicitly overridden. Removing the last mass contribution restores infinite mass and inertia.

Live queries see the new shapes immediately. A previously captured [query index](QUERY_INDEX.md) keeps its old geometry until `refresh()`. The broadphase updates bounds on its next search. Edits discard recycled geometry for the changed handles and clear corresponding warm impulses, including other contacts on bodies whose mass was recomputed. Physical edits wake the owners, previous supports and sleepers newly contacted by the edited shapes. Sensor overlaps never wake a sleeping counterpart. The next step compares the new contacts with the previous touching pairs and emits begin or end events for transitions.

## Editable voxel grids

`addVoxelGrid` attaches occupied cells to a body in 2D or 3D. The cells become a non-overlapping set of solid rectangles or boxes. Adjacent cells with a rectangular footprint can share one collider. Empty space between distant cells costs no extra storage. The [runnable scenario](../../examples/voxels.ts) edits two floor chunks, slides a crate across their boundary and restores a checkpoint.

```ts
const base = addBody(world, { type: 'static' });
const tiles = [[0, -1], [1, -1]];
const west = addVoxelGrid(world, base, tiles, [1, 1], { origin: [-2, 0] });
const east = addVoxelGrid(world, base, tiles, [1, 1]);
combineVoxelStates(world, west, east, [2, 0]);
setVoxel(world, east, [0, -1], false);
setVoxels(world, west, [
  { cell: [1, -1], filled: false },
  { cell: [0, 0], filled: true },
]);
```

The lower corner of cell `i` is `origin + i * voxelSize`, component by component, in body-local metres. A grid follows the body's translation and rotation. The origin defaults to zero and every cell dimension must be positive.

| Cell input | Interpretation |
| --- | --- |
| Coordinate rows such as `[[-1, 0], [0, 0]]` | Signed 32-bit integer indices in each dimension |
| `Int32Array` | Packed pairs or triples of integer indices |
| `Float32Array` or `Float64Array` | Packed sample points relative to the grid origin, mapped to `floor(point / voxelSize)` |

Duplicate cells contribute volume once. An empty grid can receive cells later. `getVoxel` checks one index, and `getVoxelGrid` returns a copy with sorted occupied cells, settings, neighbors and current collider handles. `setVoxel` edits one cell. `setVoxels` validates a whole batch and uses the last value for each index. Edits repack the affected grids and recompute shared boundaries, so batch related changes together. These are sparse rebuilds with a cost dependent on the occupied cells and the linked chunks.

### Neighboring chunks and contact behavior

`combineVoxelStates(world, a, b, shift)` links two disjoint grids on one body or on separate bodies with parallel, equally oriented local axes. Match their cell sizes, sensor and enabled flags, contact skins and collision and solver masks. Their world origins must differ by whole cells measured along those axes. The optional shift is the origin of B relative to A in cell units. PhysJS checks a supplied shift against those origins. A link is bidirectional. Editing either chunk updates the other's covered faces automatically. Use `separateVoxelStates` to break a link. Removing a grid with `removeVoxelGrid` also exposes its neighbors' boundary faces. Removing the owner body removes all its grids and releases their neighbors.

Each owner keeps its own mass, inertia, collider handles and motion. A lattice link records the relative alignment and has no mechanical effect on the two bodies. They can still collide with each other. A gap, relative rotation or disabled neighbor exposes the shared patches to other objects. When two linked owners align at another whole-cell offset, the solver finds the new shared faces at the sampled poses. Fractional shifts, edge touches and corner touches leave those faces exposed.

#### Moving lattice offsets

While owners move, edits still use the saved lattice to check overlap. Call `realignVoxelStates(world, a, b)` to make the current shift the reference for later edits. The two grids must already be linked on separate bodies. The call verifies the orientation, integer shift and occupied cells before publishing either side. If any check fails, both grids retain their original links.

At the reference offset, contact and sliding queries use cached patches. A different offset requires checking the packed boxes of the linked grid for each candidate face. Coverage uses positive shared area in 3D or positive shared length in 2D. A body with an automatic mass frame keeps its lattice in the original frame. A query index keeps the old coverage until refreshed. Older snapshots of linked grids that began apart still resolve their shared faces after motion. Restoring them preserves the original snapshot checksum.

The [reference runs](../../functions/tests/fixtures/rapier-voxel-shifts.json) use Rapier 2D and 3D 0.21.0 with two separate fixed voxel colliders, gravity 10 m/s² down and unit cells covering x from −3 to 3 m, y from −1 to 0 m and z from −0.5 to 0.5 m in 3D. Put the left origin at x = −1 or −3 m, the right at x = 0 and combine with shift (1, 0) or (3, 0), appending zero in 3D. A frictionless cube with half extent 0.25 m and locked rotation starts at (−0.75, 0.25) m moving right at 2 m/s. The [PhysJS tests](../../functions/tests/voxel-shifts.test.ts) first link the left grid two cells farther away and then move it into place. At every fifth step through step 45 at 60 Hz, all 36 x positions agreed within 1 µm and heights within 40 µm. The reference checks the final alignment. Separate tests cover rebinding, rollback, casts with omitted neighbors and moving owner sweeps.

Sliding casts respect exclusions when deciding which neighboring boxes cover the face. For continuous collision detection, PhysJS samples both owners at the candidate time of impact. A neighboring chunk that moves away and returns in a single step can expose a corner even when its end pose matches its start. The check follows the sweep's motion model and assumes each rigid pivot translates linearly over the trial interval. Subdivide paths that accelerate or change spin axis within that interval.

The contact filter rejects a normal that points through a face patch covered by a neighbor. It also rejects a diagonal normal using that patch at a shared edge. Exposed portions of a partially covered face stay active. Both broadphases, worker jobs, `stepContinuous` and sliding shape casts use this filter. As with other packed solids, deeply embedded objects can require repositioning after terrain edits. The filter cannot compute a minimum escape direction for the entire union.

- Rays, point tests, ordinary shape casts, overlap queries and sensors use the solid boxes. A hit gives a collider handle. `getParentVoxelGrid` maps it back to its grid. Multiple boxes can report hits or events for one grid. Query indices retain the old geometry until `refresh()`.
- Use `getBodyVoxelGrids` and `getVoxelColliders` for ownership lookup. A packed box keeps its handle while its lower corner remains the start of a box. Keep the grid handle across edits and look up its current parts again after splits and merges.
- `setVoxelGridSettings` patches material, density and interaction settings for the whole grid. Direct changes to an owned collider are rejected. Separate linked chunks before changing a shared interaction setting to an incompatible value. After applying matching settings to both, link them again.
- A successful edit retires affected contact geometry and impulses, wakes affected physical bodies and preserves pair history for the next event update. Invalid edits leave the world unchanged. World and scenario checkpoints include the occupied cells, packed solids and links.

#### Fractional offsets and rotated surfaces

Use `linkVoxelSurfaces(world, a, b)` when the two grids have different cell pitches, a fractional offset along the seam, or different local axes. For example, the [voxel surface scene](../../examples/voxel-surfaces.yaml) joins a tile turned 90° to an upright tile with a shallower foundation. Their upper surfaces meet at X = 0. A box can move across the joint without striking an internal vertical wall.

```ts
import {
  addBody, addVoxelGrid, createWorld, linkVoxelSurfaces,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, -10] });
const west = addBody(world, {
  type: 'static', position: [0, -1.25], rotation: [Math.PI / 2],
});
const east = addBody(world, { type: 'static', position: [0, -1] });
const a = addVoxelGrid(world, west, [[0, 0]], [1.25, 3]);
const b = addVoxelGrid(world, east, [[0, 0]], [3, 1]);
linkVoxelSurfaces(world, a, b);
```

- A surface link can join two grids on the same body or on separate moving bodies. Match the same interaction settings as for a lattice link. The grids retain separate occupancy, mass and collider handles. The link applies no forces and leaves collisions between the owners intact.
- Opposing faces must share a plane and overlap over positive length in 2D or area in 3D. For a rotated footprint the filter tests the actual witness in the neighboring box's local axes. It keeps exposed ledges and exterior normals. A gap, a pure point or edge touch in 3D, or volumetric overlap during motion leaves that pair of faces exposed. Near machine precision the separating-axis test allows roundoff up to one millionth of the smallest box half extent. It cannot weld a crack or merge overlapping solids.
- Creating a link or editing occupancy checks the packed boxes for overlap at their current poses before committing. A failed check leaves both grids intact. During motion the solver samples the current poses, including both owners at the candidate time for continuous collision. A disabled, excluded or body-type-incompatible neighbor cannot hide the face in that contact. A sliding cast respects its query exclusions. Ordinary solid queries still see the underlying boxes.
- `getVoxelGrid` lists surface links in both `neighbors` and `surfaceNeighbors`. Use `separateVoxelStates` before switching link modes. `realignVoxelStates` applies only to lattice links. The surface mode evaluates neighboring packed boxes on demand and bypasses manifold recycling for affected pairs. A link or occupancy edit can check every pair of packed boxes across that boundary. For aligned chunks `combineVoxelStates` can reuse the stored face patches.

The [surface tests](../../functions/tests/voxel-surfaces.test.ts) compare [Rapier 2D and 3D 0.21.0 measurements](../../functions/tests/fixtures/rapier-voxel-surfaces.json) from a 0.5 m frictionless box with locked rotation. Its centre starts at X = −0.75 m, Y = 0.25 m, moving at 2 m/s over a level floor under 10 m/s² downward gravity. Run 45 steps at 60 Hz. The floor spans X from −3 to 3 m with a boundary at zero. In 3D its width is 2 m about Z = 0, increased to 2.5 m on the deeper left tile.

| Floor geometry | Rapier final X | PhysJS with surface link |
| --- | ---: | ---: |
| One continuous voxel, or two equal tiles combined at a one-cell shift | 0.7499993 m | Used as the continuous-floor reference |
| Left tile 1.25 m deep, right tile 1 m deep | −0.25 m | 0.75 m |
| Same depths with the left tile turned 90° about Z | −0.25 m | 0.75 m |

Rapier's link API takes integer shifts between matching grids. The unequal tiles were measured as separate native colliders, where the box snagged. PhysJS surface links extend this case to a continuous floor. For both linked layouts the sampled X and Y positions agreed with both native continuous-floor controls within 1 µm and 40 µm respectively, and velocity components within 0.000001 m/s. These bounds cover every fifth step in these scenes. With links omitted, the PhysJS 3D slider snagged and the 2D slider crossed.

An independent footprint check casts a ball of radius 0.025 m from X = 0.5 m by −1 m against a single fixed voxel ending at X = 0. The planar tile is turned 90°. In 3D the end face is a unit square rotated 45° about X. Seven of 14 casts hit, with time fractions within 0.000002 of the native values. At all 14 sampled positions PhysJS suppressed the opposing face exactly where the independent cast found coverage. The samples avoid grazing contacts.

### Moving voxel corners

The [full-turn regression](../../functions/tests/voxel-turn.test.ts) places two unit cells side by side with their shared top corner at the origin. The left cell turns clockwise once about its bottom left corner during a 20 ms step. The right one has no angular velocity. A ball of radius 0.25 m starts at (−0.6, 0.4) m and travels at (45, −20) m/s relative to the right cell. In 3D the ball travels in the midplane of the extrusion.

At 10 ms the left cell is clear. The relative ball centre (−0.15, 0.2) m is exactly one radius from the exposed corner. Projecting out 43 m/s of inward velocity along (−0.6, 0.8) gives a frictionless rebound at (19.2, 14.4) m/s. Checking only the endpoint poses previously missed this collision. Both broadphases and the TypeScript, scalar WASM and automatic WASM steppers now report a first hit at half the interval. When both chunks translate together without relative rotation the shared edge stays covered.

The [Rapier 0.21.0 casts](../../functions/tests/fixtures/rapier-voxel-corner.json) independently check the exposed cell. Cast a ball against a single voxel at (0, −1) in 2D or (0, −1, −0.5) in 3D. Over a normalized interval of 1, the voxel translates by `translationX` along X and the ball adds (0.9, −0.4) m to that translation. The four time fractions agree within 0.000036, equivalent to 0.72 µs over the 20 ms step. The maximum normal component difference is below 0.002. The native casts measure the exposed surface. They do not exercise the rotating neighbor, whose pose follows the specified arc in the PhysJS test.

### Mass and scenario authoring

Density defaults to 1. The mass and inertia of occupied boxes add exactly as for ordinary compound solids. In the default mass mode a dynamic body's origin must remain the centre of mass and its axes must remain principal. [Automatic mass frames](#automatic-mass-frames) preserve the original lattice when occupied volume changes. A batch can change symmetric parts together to preserve that frame. A change that violates those conditions fails atomically. For arbitrary asymmetric edits with fixed dynamics, set `contributesMass: false` and specify the body's mass and inertia.

Use `voxels(data, voxelSize, options)` to generate plain collider descriptors for `principalCompound` or an asset's `colliders` array in JSON or YAML. This exports the packed geometry. For live occupancy, shared-face filtering and further edits, use [named voxel grids](SCENARIOS.md#named-voxel-grids) or attach a grid with `addVoxelGrid` after loading the scenario and save a checkpoint.

### Rapier voxel measurements

[Reference data](../../functions/tests/fixtures/rapier-voxels.json) came from Rapier 2D and 3D 0.21.0 outside the dependency tree. [Regression tests](../../functions/tests/voxels.test.ts) check mass, centroid, principal moments, ray hits, point containment and motion. The initial cells have X indices −1 and 0 with other indices zero. The input repeats the second cell. Cell dimensions are 2 × 1 m in 2D and 2 × 1 × 1.5 m in 3D, with density 3.

| Occupancy along X | 2D mass and polar moment | 3D mass and principal moments |
| --- | --- | --- |
| −1, 0 | 12 and 17 | 18 and [4.875, 25.5, 27.375] |
| Add 1 | 18 and 55.5 | 27 and [7.3125, 83.25, 86.0625] |
| Then remove 0 | 12 and 53 | 18 and [4.875, 79.5, 81.375] |

The motion test used two adjacent 4 × 4 chunks of unit cells, five cells deep in 3D. It removed and replaced a boundary cell before releasing a frictionless 0.5 m box at x = −1.25 m and y = 0.25 m. After 60 steps of 1/60 s at 10 m/s² downward, both Rapier builds reported x ≈ 0.749999 m and horizontal speed 2 m/s. PhysJS matched the final positions within 0.1 mm. The same probe using a ball hit a WebAssembly `unreachable` trap in the pinned builds. The ball regressions check conservation of horizontal speed in PhysJS independently.

## Surface geometry

Zero-thickness `segment2d` and `triangle` shapes support contacts and raycasts on both sides by default. They have no mass. Use the following helpers to produce an array for `addColliders` or for a JSON or YAML asset's `colliders` field.

- `chain2d(vertices, { closed: true })` builds a closed planar outline. For an open chain omit `closed`. Each vertex has two components. Supply the first point only once for closed outlines.
- `triangleMesh(vertices, indices)` builds a face per flat triple of zero-based indices. Each vertex has three components. Degenerate faces are rejected.
- `heightfield(heights, { origin, spacing })` builds two triangles per grid cell on a rectangular grid. Heights are metres above the origin along +Y. Columns run along +X and rows along +Z. The default origin is [0, 0, 0] and default spacing is [1, 1].

```ts
import { addBody, addColliders, createWorld, heightfield } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const faces = heightfield([[0, 0, 1], [0, 0, 1]], {
  origin: [-2, 0, -1],
  spacing: [2, 2],
  friction: 0.6,
});
addColliders(world, ground, faces);
```

Each face or segment has a separate handle and runs through the normal sweep-and-prune broadphase. Adjacent pieces can return multiple hits at seams. Ray tests ignore rays parallel to the surface. Use small enough timesteps for thin geometry.

### Updating terrain vertices

`addTriangleMesh` attaches the faces in index order and returns a binding containing the owning body, face handles, vertex count and a frozen copy of the index triples. Pass the binding to `setTriangleMeshVertices` with a complete replacement vertex array in body coordinates. The vertex count and connectivity remain fixed. Per-face settings and handles survive the update. A missing face, changed owner or degenerate triangle rejects the entire operation.

```ts
import { addBody, addTriangleMesh, createWorld, setTriangleMeshVertices } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const vertices = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]];
const mesh = addTriangleMesh(world, ground, vertices, [0, 2, 1, 0, 3, 2]);
vertices[2] = [1, 0.4, 1];
setTriangleMeshVertices(world, mesh, vertices);
```

World snapshots include the current face geometry. Keep the binding alongside the snapshot for later edits. Its numeric handles belong to the originating world. Restoring that world to a snapshot containing the same mesh restores the faces behind those handles.

For faces created with `addColliders`, call `setTerrainGeometry(world, handles, descriptors)` with the same number of segments or triangles on one body in their original order. Regenerate the descriptors with `heightfield`, `triangleMesh` or `chain2d`. Only the new geometry, local poses and one-sided settings are used. Material and interaction settings stay with the live handles. Regenerate an entire one-sided chain when changing shared vertices so both adjacent segments receive updated ghost angles. If using `setColliderShapes` directly for an independent chain segment, supply its new ghost vertices or set `oneSided` explicitly to replace its adjacency.

Geometry changes take effect between simulation steps. They do not sweep the vertices through intermediate positions or impart a deformation velocity. Use small updates for moving terrain.

### Live Box3D contact patches

Use `box3DContactHooks(world, options)` to step a rigid stack with one friction impulse at the centre of each supporting footprint. It works on direct PhysJS worlds. Omit the hooks for the usual independent contact rows. The [recording importer](DIAGNOSTICS.md#retained-mesh-contacts-in-box3d-replay) has separate tuning and mesh bindings.

```ts
import {
  addBody, addCollider, addTriangleMesh, box3DContactHooks, createWorld, step,
} from '@danielsimonjr/physjs';

const world = createWorld({
  dims: 3,
  gravity: [0, -10, 0],
  solver: { contactRecycleDistance: 0.05 },
});
const floor = addBody(world, {
  type: 'kinematic-velocity',
  linearVelocity: [0.5, 0, 0],
});
const mesh = addTriangleMesh(
  world, floor,
  [[-2, 0, -2], [-2, 0, 2], [2, 0, -2], [2, 0, 2]],
  [0, 1, 2, 2, 1, 3],
  { friction: 0.6 },
);
for (const y of [0.205, 0.605]) {
  const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, y, 0] });
  addCollider(world, body, {
    shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] },
    density: 1000,
    friction: 0.6,
  });
}
const hooks = box3DContactHooks(world, { meshes: [mesh.handles] });
for (let frame = 0; frame < 100; frame++) step(world, 0.01, hooks);
```

- Pass one list of live triangle handles per mesh. Each group must belong to a single body and a handle can occur only once. An array returned by `addColliders` for a height field works too. The hooks copy membership. Vertex edits preserve it. Rebuild the hooks after adding or removing members, or when recreating a scene. Snapshots store the impulses and anchors. Supply the hooks again after restoring a snapshot.
- `identifyEdges` defaults to true. For spheres the solver assigns a shared ridge or peak to one contact. Face projections take precedence, followed by the closest boundary point with ties broken by handle. Separate faces inside a valley can each support the sphere. For capsules and hulls the solver suppresses lateral impulses along seams flatter than about five degrees (normal dot product above 0.9962). The two faces must share an oppositely directed edge and both pass contact filtering. Steeper creases remain active. Set this option to false to bypass feature ownership. The four-point reduction still applies to each patch.
- `oneSided: true` skips response when the opposing collider centre lies behind a triangle according to its winding. Back faces cannot supply recycled points. The default allows both sides. These options affect the solver only. Raycasts, geometric overlap events and contact filters still see the original triangles.
- The 3D sequential solver groups registered mesh contacts and box or convex-polyhedron pairs. It clips nearly parallel supporting faces, keeps up to four corners per patch, then solves normal compression once. After integration it measures the new anchor gaps, relaxes normal loads, and solves twist and a two-axis Coulomb disk before moving to the next patch. Sliding shares and `postSolve` impulses stay attached to the source colliders. Mesh material and conveyor values use the retained point counts. Mesh contact includes a 5 mm rest offset and any configured skins.
- The default normal response uses `hertz: 30`, `dampingRatio: 10` and `maxSpeed: 3` m/s. It applies across the step. Other shape pairs keep their ordinary per-point friction rows by default. Cone friction is incompatible. Supply the hooks to each TypeScript, WASM or parallel step, spreading them into the step options when adding callbacks.

By default a translating support can reuse a complete hull footprint within the configured contact recycling distance. Rotating and dynamic mesh supports use fresh clips. For a moving or spinning platform, replace the hook construction above with

```ts
const hooks = box3DContactHooks(world, {
  meshes: [mesh.handles],
  oneSided: true,
  movingSupports: true,
});
```

`movingSupports` reserves the stiffer contact spring for static supports, so kinematic platforms use Box3D's moving contact response. With warm starting and positive `contactRecycleDistance`, it also allows independent patches under spheres, capsules and hulls to retain their anchors across motion of either body. The solver updates separation from the two local anchors and applies opposite impulses with separate moment arms. It bounds relative travel since the last fresh clip using the extents of both shapes and requires each body to turn less than ten degrees. Computing the bounds scans every triangle of each participating nonstatic mesh once per contact pass. The [native recycling code](https://github.com/erincatto/box3d/blob/v0.1.0/src/physics_world.c) describes the reference motion test.

A `postSolve` report with `recycled: true` used the old geometric footprint. A point can be `persisted` even after a new clip if the solver matched its previous impulse. Editing the mesh, losing a required triangle through filtering or detection, or exceeding the motion limit forces a fresh clip of the affected patch. Use `setBodyContactRecycling(world, floor, false)` to force fresh clips on that body while retaining the moving spring.

Individual triangles and clusters can change ownership earlier than in Box3D. Nonmanifold edges, inconsistent winding and unmatched endpoints can expose internal edges. Fast motion across a narrow crest, multiple simultaneous patches, different joint ordering and long stacks can all affect stability.

#### Box3D 0.1.0 stack measurements

The [live tests](../../functions/tests/box3d-live.test.ts) use [independent C API measurements](../../functions/tests/fixtures/box3d-stacks.csv) from `b3World_Step` and `b3Body_GetContactData`. All scenes disable sleeping, enable warm starting and use one 10 ms substep. The mesh has eight by four 0.75 m cells with two triangles per cell. The hull dimensions and density match the example. The table bounds maximum absolute component differences over every body and frame. All 882 body samples in these six cases matched the native solved point counts. Persistence counts differed by up to three points per body and frame. The TypeScript, scalar WASM and automatic WASM runs agreed on final checksums, including a midpoint snapshot restart during the longer runs.

| Native scene | Steps | Position | Linear velocity | Angular velocity |
| --- | ---: | ---: | ---: | ---: |
| Two dynamic hulls, oblique impact and spin | 1 | 0.02 µm | 0.000022 m/s | 0.00023 rad/s |
| Frictionless, rotation-locked hull sliding down a 0.175 rad incline | 40 | 1.2 µm | 0.000007 m/s | 0 |
| Free hull on the incline translating downhill at 0.75 m/s | 40 | 1 mm | 0.0055 m/s | 0.067 rad/s |
| Three hulls on the horizontal mesh | 100 | 3 mm | 0.040 m/s | 0.080 rad/s |
| Two hulls on a mesh rotating at 0.4 rad/s | 100 | 19 mm | 0.044 m/s | 0.20 rad/s |
| Three hulls on a box translating at 0.5 m/s | 100 | 5 mm | 0.050 m/s | 0.32 rad/s |

In the first case the upper hull approached at (2, −3, −1) m/s with 7 rad/s of spin about Y in zero gravity. Both engines reduced spin to 3.5 rad/s on each hull. A PhysJS control using the same normal response with separate point friction differed from Box3D by up to 0.176 m/s and 1.195 rad/s. On the rotating platform that control gave a smaller position error of 15.6 mm and a larger speed error of 0.193 m/s.

For the locked slider, set the initial speed to 4 m/s downhill. The 40 additional samples with native `b3MeshDef.identifyEdges` disabled show a lateral speed of −2.101 m/s by frame 40. Disabling edge identification in PhysJS gave −1.093 m/s. Enabling it kept the lateral speed below 0.000001 m/s in both engines. These measurements cover discrete rigid contact in the listed scenes.

#### Box3D 0.1.0 active edges and moving supports

The [edge tests](../../functions/tests/box3d-edges.test.ts) and [folded quad](../../functions/tests/box3d-live.test.ts) use [18 independent C API traces](../../functions/tests/fixtures/box3d-edges.json). They use upward winding, native `b3MeshDef.identifyEdges`, zero friction and restitution, density 1 and a rotation-locked solid. The strip uses four triangles spanning ±1 m in X and Z with height proportional to |X|. The fan joins the four corners at a central vertex. Both engines gave a sphere one contact on the pyramid peak and four inside the bowl. A horizontal capsule in the 25% trough retained an extra point with a speculative gap of 94.14 mm. The hull on the 25% roof produced four points per slope. All 195 samples matched the native point counts, totalling 502 solved points.

The five moving cases use `movingSupports: true`, `oneSided: true`, warm starting, a 50 mm recycling distance and one 10 ms substep. The mesh moves at (0.25, 0, 0.1) m/s and spins about Y at 0.5 rad/s or tilts about Z at −0.35 rad/s. The free plate has mass 0.3 kg and identity inertia in zero gravity. Other moving scenes use gravity of −10 m/s² along Y. The TypeScript and both WASM runs agreed on final checksums after midpoint restarts of the WASM runs.

| Motion | Recycled frames in both engines | Maximum position difference | Maximum linear speed component difference |
| --- | ---: | ---: | ---: |
| Sphere in spinning trough | 34/40 | 0.2 µm | 0.000006 m/s |
| Sphere on tilting sheet | 44/50 | 0.2 µm | 0.000006 m/s |
| Sphere against free spinning plate | 9/12 | 0.2 µm | 0.000006 m/s |
| Capsule in spinning trough | 33/40 | 0.2 µm | 0.000006 m/s |
| Hull on tilting sheet | 35/40 | 0.65 mm | 0.011 m/s |

These are upper bounds over both bodies. The first four cases matched the native recycling schedule and persisted point counts on every frame. Total normal impulse differed by less than 0.0000004 N·s per step and the free plate test conserved linear momentum within 10⁻¹² kg·m/s. In the hull test, a triangle can leave current detection before Box3D releases the footprint. Eight frame-level recycling decisions differed, with up to one point of persistence difference and less than 0.00075 N·s of normal impulse difference per step.

For rotating supports beyond 10 degrees or multi-material/multi-slope meshes, `box3DContactHooks` also provides two opt-in controls (both off/merged by default to preserve Box3D 0.1.0 trace parity):

- `persistMovingPatches: true` (requires `movingSupports: true`): co-rotates cached mesh normals and anchor frames with the moving support so persistence depends only on relative solid-to-support rotation/slip, and recycles clusters independently rather than all-or-nothing. A triangle that leaves detection, or that a filter or `preSolve` rejects, forces a fresh clip of its cluster.
- `splitResponse: 'merged' | 'cluster' | 'material'` (default `'merged'`): `'cluster'` averages friction, restitution and conveyor velocity independently per slope/normal cluster, and `'material'` additionally partitions coplanar seams by effective material, belt velocity and `userMaterialId` so opposing belts or dissimilar friction zones apply independent impulses. When `'material'` yields more than one patch, Coulomb friction is solved at each contact point and the patch has no separate twist limit.

#### Several Box3D solves per contact update

Choose `substeps` when a rotating support or stack needs more frequent impulse and position updates between collision checks. Use the same live mesh handles as above.

```ts
const frame = box3DContactHooks(world, {
  meshes: [mesh.handles],
  movingSupports: true,
  oneSided: true,
  substeps: 4,
});

step(world, 0.01, frame);
```

The default of one preserves the single-pass behavior. A count greater than one selects the following discrete frame schedule on the TypeScript, WASM and parallel steppers.

- Detect, filter, select supporting faces and clip footprints once. In the example each 10 ms frame then has four 2.5 ms passes. Dynamic pairs run before contacts with a static or kinematic support. Each group keeps detection order. Each pass performs one velocity sweep, integrates motion, relaxes contacts and applies friction. This approximates the priority of the [Box3D contact graph](https://github.com/erincatto/box3d/blob/v0.1.0/src/constraint_graph.c). For one persistent graph that also schedules complete joints, choose [orderedJoints](MOTION.md#ordered-box3d-contacts-and-joint-events). Per-body extra iterations and substeps are incompatible with this schedule.
- Contact normals, moment arms, patch centres and the contact bodies' world inverse inertia stay fixed for the frame. The two transformed local anchors give the separation on each pass. With `movingSupports: true` or `recycleSolids: true` a recycled patch can start with distinct arms. The solver uses their change in separation from the start of this frame. Each pass carries forward the last relaxed impulses, even when `warmStart: false` clears them between frames. Restitution runs at the end against the initial approach speed.
- Loads act throughout the interval and kinematic pose targets interpolate between passes. With the default semi-implicit integrator, a free asymmetric body gets one Newton correction to the implicit gyroscopic equation in principal coordinates per pass. A normalized quaternion increment advances the turn. Angular locks keep their projected motion. Choosing the `angular-momentum` integrator keeps its momentum update instead. The spatial step caps solved angular speed at π / (4 × frame duration) rad/s before integrating.
- Fresh sphere/sphere and capsule/sphere pairs require actual contact including any skins, following Box3D's [convex pair tests](https://github.com/erincatto/box3d/blob/v0.1.0/src/convex_manifold.c). Other shapes can use the speculative contact margin. This rule affects response only. Detection, callbacks and queries retain their PhysJS geometry. A new contact outside the selected set waits until the next frame. For fast crossings use [continuous collision detection](MOTION.md) with its own substep controls.
- `postSolve` receives a point per pass with `substep.offset` and `substep.dt` in seconds after the frame commits. The `persisted` flag records an incoming cache match. The final pass supplies the impulse for the next frame. Hit and force events combine all passes and use the outer duration. Time, step count and sleeping advance once. The profile sums solve work and counts collision detection once. Supply the hooks again after restoring a snapshot.

#### Box3D 0.1.0 spatial substep measurements

The [frame tests](../../functions/tests/box3d-substeps.test.ts) use [820 native body samples](../../functions/tests/fixtures/box3d-substeps.txt) in 507 frames. The [setups](../../functions/tests/fixtures/box3d-substeps.ts) repeat the stacks, tilting sheet, spinning trough and free plate above with `movingSupports` and `oneSided` enabled. Each frame lasts 10 ms. The C probe reads `b3Body_GetContactData` after `b3World_Step`. Its final normal impulse corresponds to the last pass. All 3,844 point observations agreed in count, including both observations of a point between two sampled bodies. The TypeScript and WASM checksums matched after midpoint restores.

| Setup | Passes | Frames | Maximum position component error | Maximum velocity component error | Maximum spin component error |
| --- | ---: | ---: | ---: | ---: | ---: |
| Two hulls, 0.4 rad/s turntable | 4 | 100 | 0.56 mm | 0.0063 m/s | 0.012 rad/s |
| Two hulls, 1.2 rad/s turntable | 8 | 40 | 0.39 mm | 0.0031 m/s | 0.009 rad/s |
| Three hulls, horizontal mesh | 4 | 40 | 0.17 mm | 0.008 m/s | 0.014 rad/s |
| Three hulls, translating box | 4 | 40 | 0.74 mm | 0.010 m/s | 0.014 rad/s |
| Hull on translating incline | 4 | 30 | 0.03 mm | 0.0002 m/s | 0.009 rad/s |
| Sphere or capsule on moving mesh, including free plate | 2 or 4 | 12–50 | 0.7 µm | 0.00004 m/s | 0.000000005 rad/s |

The four warm moving sphere and capsule trials agreed on the recycling decision at every frame. With warm starting disabled, Box3D still flagged geometric persistence on 39 of 40 frames. The default spatial hooks reported zero cache matches. The optional [ordered graph](MOTION.md#cold-start-contact-lifetime) matched all 39 flags even with the recycling distance set to zero. The turning hulls differed by up to three persisted points per body. The largest difference in the final normal impulse summed per body was 1.804 N·s on the translating box. A free hull starting at (7, 3, −2) rad/s in zero gravity finished 50 frames within 0.00013 rad/s per component of Box3D.

In the oblique impact, Box3D's single-precision centres and hulls produced a 29.8 nm gap. The test uses `Math.fround(0.6)` for the upper centre to preserve a positive gap and select the speculative response. Velocity differences stayed below 0.000001 m/s. With exactly touching inputs the contact spring engaged and the difference reached 0.05596 m/s. These short traces measure these specific initial conditions. Different clipping, contact order, floating-point precision or changes of support can produce larger errors.

#### Retaining contacts between solids

For boxes or convex polyhedra stacked on a rotating deck, enable `recycleSolids` to reuse a supporting footprint across steps. The same option covers pairs drawn from hulls, spheres and capsules. It defaults to false. Use `movingSupports` separately for a mesh in the same scene.

```ts
import { box3DContactHooks, setContactRecycleDistance, step } from '@danielsimonjr/physjs';

setContactRecycleDistance(world, 0.05);
const hooks = box3DContactHooks(world, { recycleSolids: true, substeps: 4 });
step(world, 0.01, {
  ...hooks,
  postSolve(point) {
    if (point.recycled && point.substep?.offset === 0) {
      console.log(point.contact.bodyA, point.contact.bodyB, point.position);
    }
  },
});
```

- Fresh solid patches use one friction solve at the footprint centre, moving-support compliance on kinematic bodies, and Box3D box-face winding. On a fresh clip the solver can identify a surviving corner or clipped edge pair even after a slide beyond `warmStartRadius`. Spheres carry one feature. A pair of parallel capsules can keep the first feature as its footprint shrinks to one point.
- Reuse requires a positive recycling distance, permission from both bodies and either warm starting or the [ordered graph](MOTION.md#cold-start-contact-lifetime). The solver keeps the original normal, moment arms and point order while updating separation from the current poses. It tests cumulative relative translation and the swept arc since the last fresh clip. Each body must turn less than ten degrees. PhysJS also refreshes after a change of more than ten degrees in the detected normal.
- `setContactRecycleDistance(world, 0)` or `setBodyContactRecycling(world, body, false)` forces a fresh clip. Feature matching still applies. With `warmStart: false` the solver discards impulses between frames. Only `orderedJoints: true` retains geometric anchors in this case. Geometry or skin edits invalidate the affected cache. Filtering either collider out of a solve drops its history.
- Detection and filtering run before reuse. A new sphere/sphere or sphere/capsule pair must touch within 10⁻¹² m including any skin. An existing patch can bridge a small gap while the pair remains detected and within the motion limits. `postSolve.recycled` describes the solved footprint. The profile's `recycledManifolds` separately counts geometric narrowphase reuse. Queries and overlap events keep their usual geometry.
- With live candidates, one scan of the collider store bounds the extents of each participating nonstatic body, including offset parts. Unsupported attached geometry forces a fresh clip. Voxel blocks and colliders with `fixInternalEdges` keep their previous response. Snapshots preserve the new cache entries. Older snapshots begin with a fresh clip. Supply the hooks again on restore.

#### Box3D 0.1.0 solid pair measurements

The [tests](../../functions/tests/box3d-solids.test.ts) compare [13 setups](../../functions/tests/fixtures/box3d-solids.ts) against [independent C API measurements](../../functions/tests/fixtures/box3d-solids.txt) from `b3World_Step`, `b3World_GetCounters` and `b3Body_GetContactData`. Each world has one contact pair. The tests normalize its body order and compare the mean of the moment arms on each body. Each frame lasts 10 ms with one or four passes, sleeping disabled and a 50 mm recycling distance except for the distance and angular controls.

All 352 frames matched the native reuse decision and point counts. Of 928 solved points, 892 persisted. Across all scenes, maximum component differences stayed below 0.6 µm for rider position, 0.000025 m/s for velocity, 0.001 rad/s for spin and 10 µm for mean moment arms. Mean separation differed by less than 0.3 µm and the summed final-pass normal impulse by less than 0.000025 N·s. TypeScript, scalar WASM and automatic WASM gave matching final checksums with midpoint restarts on WASM.

| Example | Recycled frames | Observation |
| --- | ---: | --- |
| Box sliding at 0.73 m/s | 27/32 | A fresh clip after 51.1 mm retains all four corner features. |
| Two free boxes in zero gravity | 11/12 | The PhysJS pair conserved linear momentum within 10⁻¹¹ kg·m/s. |
| Sphere on a capsule tilting at −0.35 rad/s | 29/32 | The old patch bridged a submicrometre gap on frame 2. |
| Sphere spinning at 1.25 rad/s with 200 mm distance | 33/36 | The angle limit triggered fresh clips on frames 15 and 29. |
| Two capsules with one turning at 0.4 rad/s | 22/24 | The two-point patch became one point on frame 17. |

With the option enabled on the earlier 0.4 rad/s turntable, both engines reused 194 body pairs across 100 frames, including the contact between the two boxes. The maximum position difference changed from 0.549 to 0.560 mm and the maximum speed component difference from 0.00622 to 0.00697 m/s. On the translating three-box stack the maximum position difference fell from 0.732 to 0.162 mm. These results cover short discrete traces. A change of support, a different clipping order, a missed speculative pair or a longer stack can change the response.

### One-sided chains

An ordered edge faces to the **right** as you travel from its first vertex to its second. For example, `[[4, 0], [0, 0], [-4, 0]]` supports a body above the floor. A counterclockwise loop faces outward. Reversing the vertices reverses the active side. Solid contacts, solid continuous collision detection, and scene queries (overlaps, rays, shape casts) observe this winding; live sensor overlaps and `stepContinuous({ sweepSensors: true })` swept sensor crossings evaluate one-sided 2-D chains and heightfields two-sided. Point queries, nearest-point projection and broadphase bounds remain geometric. At a convex corner, the default `cornerPolicy: 'unique'` gives one segment ownership of the front-side sensor overlap.

Use `addChain` for a live one-sided chain owned by a body. Pass at least two body-local vertices for an open chain or three for a loop. A loop closes automatically, so omit the repeated start vertex. An open chain can have `ghostBefore` and `ghostAfter` neighbours beyond its endpoints in body coordinates. Use the actual adjoining points from the next section of terrain when joining multiple open chains. Omitting a neighbour leaves that end exposed. A loop computes both neighbours automatically.

```ts
const ground = addBody(world, { type: 'static' });
const floor = addChain(world, ground, [[4, 0], [0, 0], [-4, 0]], {
  ghostBefore: [8, 0],
  ghostAfter: [-8, 0],
  materials: [{ friction: 0.2 }, { friction: 0.7 }],
});
const [first, last] = getChainSegments(world, floor);
spliceChainVertices(world, floor, 1, 0, [[2, 0.5]]);
// The new slope is segment 1. The original last segment is now segment 2.
setChainMaterial(world, floor, { friction: 0.4 }, 1);
```

- `getChain` returns a copy of the body handle, topology and ordered segment handles. Use `getParentChain` on a collider to look up its owner, `getBodyChains` to list a body's chains and `hasChain` to test a handle. A non-chain collider or expired segment has no parent.
- `setChainVertices(world, floor, vertices, options)` replaces the path. Handles and collider settings follow segment indices. Extra segments inherit the last segment's settings. Pass `{ closed: true }` to close a path and remove its endpoint ghosts. Use `{ closed: false }` to open it, or `{ ghostAfter: null }` to clear a neighbour.
- `spliceChainVertices(world, floor, start, deleteCount, inserted)` keeps the handle of each surviving start vertex with its outgoing edge. Replacements reuse deleted slots. Extra inserted edges inherit the preceding edge's settings, or the first edge's at index zero. Indices are zero-based. The range must lie inside the vertex array.
- The optional `materials` array contains one patch shared by all segments or one patch per segment. A patch overrides any of the four friction and restitution coefficients supplied at the top level. Read coefficients with `getChainMaterial(world, floor, index)`. Omit the index in `setChainMaterial` to update every segment. Ordinary collider controls for masks, sensor mode, surface velocity, events and materials remain available on each segment.
- `removeChain` retires every segment. Removing the parent body also removes its chains. Direct removal or shape replacement of owned segments throws. Disabling a segment leaves its neighbours' ghost geometry in place.
- Topology edits reject non-finite points, degenerate or reversing edges, crossings and non-adjacent touches before committing. A successful edit rebuilds adjacency, wakes changed solid supports and invalidates their cached impulses and manifolds. Unchanged segments keep their caches. Contact and sensor transitions are reported on the next step. Refresh captured query indices explicitly. Snapshots include the topology, segment ownership and handle counters.

See [the runnable chain example](../../examples/chain.ts) for a sweep, loop conversion, deletion and restore. Run `bun examples/chain.ts` after building the packages. [Named chains in 2D assets](SCENARIOS.md#named-chains-in-2d-assets) covers JSON, YAML and checkpoints.

For reusable scenario descriptors or independent edges, `chain2d(vertices, options)` still defaults to two-sided segments. Pass `oneSided: true` for the same right-facing convention and optional body-local endpoint ghosts on an open path. The resulting loose colliders keep their initial adjacency until you regenerate them. On an individual `segment2d` descriptor the ghost points use the segment's **local** frame. Each ghost must be distinct from its associated endpoint.

#### Box2D chain measurements

[Captured data](../../functions/tests/fixtures/box2d-chain.json) and [regressions](../../functions/tests/owned-chain.test.ts) cover an open line and square loops of both windings. The native Box2D 3.2.0 run used an identity static body in a separate default world per chain. `b2CreateChain` received the listed points, explicit open ghosts and one default surface material per segment with friction `0.1f * (i + 1)`. The run checked `b2Chain_GetSegments`, `b2Shape_GetParentChain`, `b2Chain_GetSurfaceMaterial` and handle invalidation after `b2DestroyChain`. The tests use recorded numbers, so running them requires no native engine.

For the listed circle centres, `b2CollideChainSegmentAndCircle` used radius 0.25 m and the identity transform. Each contact row records the segment index and the x and y components of its normal. PhysJS matches distinct normals within 10⁻⁶ and the 0.05 m penetration within 10⁻⁷ m. The incoming segment owns an exact flat seam. In an inward corner both useful face normals remain. At an outward corner Box2D produced the same radial normal twice. The default PhysJS policy splits the outward directions at the bisector and emits that normal once.

For each front sign `s`, the native run cast from `[1, s]` through displacement `[0, -2*s]` using `b2World_CastRayClosest` and `b2World_CastShape` with a single-point proxy of radius 0.25 m. Both engines returned ray fraction 0.5 and missed from the reverse side. The native shape fraction was 0.3774999976. PhysJS reports first touch at 0.375, 5 mm earlier along this 2 m path.

#### Independent Box2D corner contacts

The default `cornerPolicy: 'unique'` gives one segment ownership of a shared radial contact. To let each segment report contacts independently, use `cornerPolicy: 'box2d'` on `addChain`, on `chain2d` with `oneSided: true`, or on individual one-sided segment descriptors. This matters when each edge has its own contact events, material or solver filter.

Pass `{ cornerPolicy: 'box2d' }` to `replayBoxRecording` for both existing and newly created chains in a recording. For a two-stage replay, pass the option to `decodeBoxSnapshot` and pass its result as options to `replayBoxCommands`. Setting the option only in the command stage affects new chains. It leaves the corner policy of any pre-existing bindings intact.

```ts
import { addBody, addChain, addCollider, createWorld, findContacts, setChainVertices } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0], solver: { contactMargin: 0.02 } });
const base = addBody(world, { type: 'static' });
const path = [[-2, 0], [0, 0], [0, 2]];
const corner = addChain(world, base, path, {
  ghostBefore: [-4, 0], ghostAfter: [0, 4], cornerPolicy: 'box2d',
});
const ball = addBody(world, { type: 'dynamic', position: [0.12, -0.16] });
addCollider(world, ball, { density: 1, shape: { type: 'circle', radius: 0.25 } });
console.log(findContacts(world).length); // 2 with the same radial normal
setChainVertices(world, corner, path, { cornerPolicy: 'unique' });
console.log(findContacts(world).length); // 1
```

A policy edit keeps segment handles, wakes affected supports and invalidates the old contact geometry and impulses. Omit the policy during an edit or splice to preserve it. The setting also works in JSON/YAML chain assets and survives checkpoints.

- **Circles** use independent projections onto both adjacent edges. Both can accept the same outward radial normal. A collinear seam still assigns the endpoint to the incoming segment.
- **Capsules and convex polygons** use the support directions allowed by the neighbouring faces. Flat and inward junctions favour the segment normal. At convex turns, an exposed polygon face can supply the reference plane. Like Box2D 3.2.0 the calculation uses a 0.01 sine tolerance and a 0.5 mm core distance threshold in metre units.
- **Contact points** keep the ends of the clipped edge, deepest first. A zero-width clip can produce two coincident points. A rounded vertex meeting a chain vertex can use the chain endpoint directly. The margin tests the closest core pair including radii and skins. Either or both clipped endpoints can then lie outside the margin. The worker receiver checks the change in depth against the midpoint offsets and locally verifies any patch whose two points both exceed the margin.
- **Scope** covers discrete `findContacts`, solver contacts and sensors in both steppers and workers. Geometric overlap queries, ray and shape casts and continuous impact detection retain their usual ownership rules. These specialized pairs skip scene simplex caching. Exact-pose manifold recycling still applies. Set `solver.contactMargin` and the separate `findContacts` option `margin` to 0.02 m for the native speculative distance.

The [325 recorded poses](../../functions/tests/fixtures/box2d-corners.csv) use 13 positions and orientations, five directed turns (−90°, 0°, 45°, 90° and 135°) and five shapes. Each zero-gravity world starts with a chain from (−2, 0) through the origin to the recorded outgoing endpoint. The outer ghosts extend each segment by its own length. Shape IDs 0 through 4 select a 0.25 m circle, a vertical capsule with 0.14 m core half-height and 0.11 m radius, a box of half extents (0.23, 0.15) m, a rounded box with core half extents (0.17, 0.09) m and 0.06 m radius, and the triangle (−0.25, −0.1), (0.25, −0.1), (0, 0.2) m. The native run measured `b2Body_GetContactData` and `b2World_GetContactEvents` after one 1 ms step and the individual collision routines at the starting transforms.

The [regressions](../../functions/tests/chain-corners.test.ts) match all 287 segment pairs and 507 points by count in both collider orders. Both segments reported a contact in 51 poses. Four patches had both endpoints beyond the margin. Native positions and depths agreed within 2 μm and unit normals within 2 × 10⁻⁶, with two exceptions detailed below.

- At poses 10 and 32 the circle centre lies exactly on the edge. Box2D returned a zero normal and the circle centre. PhysJS preserves the depth, uses the unit right normal and computes the midpoint along it.
- Native begin events covered all 287 pairs. PhysJS issued 237 begin events. Its usual transition rule excludes the 50 pairs whose points were all still separated. The comparison covers initial manifolds and event counts. Subsequent motion depends on solver settings and contact order.

## Convex solids

A `convexPolyhedron` takes at least four noncoplanar local vertices. MathTS computes volume moments and constructs the hull when no indices are supplied. For imported geometry, [ordered index triples](QUERY_INDEX.md#preserving-convex-mesh-order) preserve the facet and edge identifiers through shape edits, scenario files and snapshots. Supply vertices centred at the mass centroid. A dynamic body must use its principal frame. Use `principalCompound` to reorient a set of mass-bearing parts.

A `cylinder` or `cone` takes `radius` and `halfHeight`. Both extend along local +Y. For half-height h the cylinder extends from −h to +h. The cone's base is at −h/2 and the tip is at 3h/2. This puts its mass centroid at the origin. The engine uses analytic support and ray functions, with a sampled rim for finite cap contact patches. MathTS integrates the inertia of each unit solid on first use. Subsequent shapes scale the cached second moments. Use `frustumHull(bottomRadius, topRadius, height, sides)` for a polygonal frustum.

The [query index](QUERY_INDEX.md) accelerates repeated casts and overlap checks against a fixed scene capture, including terrain.

## Rounded solids

A positive `borderRadius` in metres sweeps a disc or sphere around the entire core. All other dimensions describe the **inner core**. For example, half extents of [0.4, 0.2, 0.3] and a radius of 0.05 make a box with outer dimensions of 0.9 × 0.5 × 0.7 m. To match a specified outside size, subtract the radius from each outside half extent. For zero rounding, use the ordinary shape.

| Type | World | Core parameters |
| --- | --- | --- |
| `roundedRectangle` | 2D | `halfExtents` with two positive numbers |
| `roundedPolygon` | 2D | `vertices` of a strictly convex counterclockwise polygon |
| `roundedBox` | 3D | `halfExtents` with three positive numbers |
| `roundedCylinder` | 3D | Positive `radius` and `halfHeight` along local Y |
| `roundedCone` | 3D | Positive base `radius` and `halfHeight` with tip along local +Y |
| `roundedTriangle` | 3D | Exactly three non-collinear `vertices` in either winding |
| `roundedConvexPolyhedron` | 3D | At least four noncoplanar `vertices` defining a solid convex hull |

For an asymmetric polygon, rounding may shift its centroid. The `roundedPolygon` helper copies and translates the supplied core vertices to put the **finished solid** at the origin. Use the returned descriptor in a collider or scenario.

```ts
import { addBody, addCollider, createWorld, roundedPolygon } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic' });
const shape = roundedPolygon([[0, 0], [3, 0], [0, 4]], 0.2);
addCollider(world, body, { shape, density: 5 });
```

The border contributes to mass, centroid and inertia. Boxes integrate flat slabs and circular or spherical sectors. Polygons add edge strips and vertex sectors to the MathTS core moments. Cylinders integrate discs through the rounded rims. The same border participates in contact witnesses, raycasts, projections, shape casts and continuous collision detection. Box rays solve for the distance to each relevant face, edge or corner. Cylinder rays use iterative distance refinement at the curved rims. Cylinder caps retain the ordinary cylinder's sampled contact patch.

### Rounded cones, triangles and hulls

A `roundedTriangle` has two flat faces separated by twice the border radius. A `triangle` has zero thickness and zero mass. `roundedTriangle(vertices, borderRadius)` and `roundedConvexHull(vertices, borderRadius)` copy and translate the input to centre the finished volume. Both preserve the input orientation. Raw descriptors in a scenario must already use that centre. Use `principalCompound` to align a dynamic body's inertia axes when the solid is asymmetric.

```ts
import {
  addBody, addColliders, createWorld, principalCompound, roundedConvexHull,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const shape = roundedConvexHull([[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]], 0.05);
const frame = principalCompound(world, [{ shape, density: 750 }]);
const body = addBody(world, { type: 'dynamic', rotation: frame.rotation });
addColliders(world, body, frame.colliders);
```

Hull and triangle mass properties integrate the core volume, face prisms, circular edge sectors and spherical vertex patches. Cone mass properties use MathTS Gaussian quadrature over horizontal discs spanning the base rim, straight side and spherical tip. A rounded cone's origin follows its finished volume centroid. The cone's total height is `2 * (halfHeight + borderRadius)`. Rays use distance to the core, so edge and vertex hits follow the curved surface. The cone base uses a sampled contact patch.

The [rounded block scenario](../../examples/rounded.yaml) drops a rounded box onto a rounded cylinder. The [rounded solids scenario](../../examples/rounded-solids.yaml) drops a cone and an octahedron onto a rounded triangle. Load either file with `loadScenario(text, 'yaml')`.

### Matching core-only mass

By default, rounded colliders include the border in mass and inertia. Choose `massModel: 'core'` on a rounded collider to compute these from its inner shape. This keeps the full border for contacts and queries. `contributesMass: false` still excludes the entire collider from the body mass. The core of a 3D triangle has zero volume and automatically contributes no mass, so provide other mass-bearing parts or explicit body mass and inertia.

For cones and asymmetric hulls the core centroid can lie away from the geometry origin. The stored `centroidOffset` measures that shift in body axes. Use `principalCompound` to translate and rotate the colliders into the aggregate principal frame. The caller's `offset` always places the geometry origin.

```ts
import { addBody, addColliders, createWorld, principalCompound } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const frame = principalCompound(world, [{
  shape: { type: 'roundedCone', radius: 1, halfHeight: 2, borderRadius: 0.5 },
  density: 1,
  massModel: 'core',
}]);
const body = addBody(world, {
  type: 'dynamic',
  position: frame.position,
  rotation: frame.rotation,
});
addColliders(world, body, frame.colliders);
```

The core centroid in this example is 1 m above its base. The rounded volume centroid is about 1.1485019477 m above that base. PhysJS places the body about 0.148502 m below the geometry origin. The core has mass 4π/3 kg and principal moments 0.4π, π and π kg m².

The same option works in JSON and YAML collider entries. An edit that replaces one rounded shape with another retains its mass model. Pass `massModel: 'full'` to `setColliderShapes` to restore the default. Switching to an ordinary shape clears the option. Changing a dynamic body's mass model must preserve the centred principal frame. A failed edit leaves the previous mass and geometry intact.

[Rapier 0.21.0 samples](../../functions/tests/fixtures/rapier-rounded-mass.json) compare borders of 0.125 and 0.5 m at unit density. The [tests](../../functions/tests/rounded-core-mass.test.ts) check a rectangle, a three-point convex polygon, a box, a cylinder, a cone, a tetrahedron and a spatial triangle. For these shapes the sampled masses agree within 0.000005 kg and principal moments within 0.00005 kg m². Rapier 2D's dedicated `roundTriangle` constructor gave 6.5 kg m² for (0, 0), (3, 0), (0, 2). Its `roundConvexHull` constructor and the analytical polygon integral give 13/6 kg m². PhysJS uses the polygon integral for the core unless you request the first-vertex convention.

The [geometry regressions](../../functions/tests/rounded-solids.test.ts) compare independent shell and slice integrals, the six entries of a rotated box tensor and selected ray distances captured from Rapier 3D 0.21.0. Eight sampled distances agree within 0.0001 m. At the rounded cone's curved rim and tip the captured distances differ from the analytic circular sections by up to 0.00472 m. The tests check PhysJS against the analytic values as well.

### First-vertex triangle inertia

Choose `massModel: 'firstVertex'` for a three-point `polygon` or `roundedPolygon` when reproducing a dedicated Rapier 2D triangle. The border still takes part in contacts. The area centroid sets the centre of mass. The polar moment is the integral about the **first vertex**, including the parallel-axis term from the centroid to that vertex. This convention makes the order of the vertices significant. A cyclic permutation can change the angular response of an otherwise identical shape. Keep the first vertex fixed when reversing the winding to make the input counter-clockwise.

For example, the triangle (3, 1), (4, 5), (−2, 3) with density 1 has a centroidal moment of 26.27778 kg m². The first-vertex moment is 89.83333 kg m². Starting the list at (4, 5) gives 130.16667 kg m². Use `principalCompound` to position an uncentred core. Replacing the triangle with a different kind of polygon clears the first-vertex convention.

The [Rapier 2D 0.21.0 captures](../../functions/tests/fixtures/rapier-planar-inertia.json) use seven vertex lists at densities 1 and 2.5. The three entries in each `moments` array come from `ColliderDesc.triangle`, `roundTriangle` and `roundConvexHull`. The latter two use a 0.35 m border. The [comparison tests](../../functions/tests/collider-inertia.test.ts) match all 42 results within 0.0001 kg m².

### Fixed mass and principal moments

A solid collider can carry a measured mass independently of its volume. Supply `massOverride` in a collider descriptor, JSON or YAML, or call `setColliderMass` on a live handle. A number keeps the mass fixed and recomputes the inertia when the shape changes. An object keeps the mass, local centroid and principal moments fixed. The collider record gives the effective density of the current shape. Use `setDensity` to return to a uniform material.

```ts
import { addBody, addCollider, createWorld, setColliderMass, setColliderShape, setDensity } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, {
  shape: { type: 'box', halfExtents: [1, 2, 3] },
  density: 2,
});
setColliderMass(world, handle, 7);
setColliderShape(world, handle, { type: 'sphere', radius: 0.8 });
setColliderMass(world, handle, { mass: 5, inertia: [2, 3, 4] });
setDensity(world, handle, 1.5);
```

Use one positive polar moment in 2D or three positive principal moments in 3D, in kg m². An optional `rotation` gives the orientation of the principal axes in the 3D shape frame as a quaternion in wxyz order. The optional `centroid` is a point in the shape frame, in metres. Both default to the shape frame's axes and origin. The descriptor still requires a positive density. When the shape is a surface it has no volume and cannot take an override.

Bodies retain their centred principal frames during edits. Use `principalCompound` at construction or `setColliderShapes` to edit multiple parts and their poses in one transaction. Each part may specify either `density` to return to a uniform material or `massOverride` to set new mass properties. If the result would move the centre or turn the principal axes, the entire edit fails.

The [native measurements](../../functions/tests/fixtures/rapier-collider-mass.json) start with a rectangle or box of half extents 1, 2 and, in 3D, 3 m. The Rapier 0.21.0 worlds apply the operations above, using a centroid of (0.5, −0.75, 0.25) m and a 0.6 rad rotation about z for the fixed 3D properties. The planar case uses the first two coordinates and a moment of 4 kg m². The native sequence restores the box before resetting density. Each sample starts at rest and receives an angular impulse of 3 N m s in 2D or (3, 4, 5) N m s in 3D. PhysJS uses a new principal frame for the off-centre samples. Across twelve states, the angular velocity differences stay below 0.0000005 rad/s per component.

## Planar contacts

The 2D distance test merges ordered convex edges in the plane. Its nearest boundary point gives separation or minimum translation depth, including deep containment. Disks and capsules add their radii to point and line cores. The solver clips incident edges to produce at most two contact points. The planar motion and contact results retain the world storage convention of a zero Z component.

## Material mixing and surface velocity

For each of `friction`, `restitution`, `rollingResistance`, `rollingFriction` and `spinningFriction`, an optional `combine` entry selects how two coefficients mix. With no explicit rule the catalog uses geometric mean for friction and maximum for the other coefficients. A single explicit rule overrides the default. When both colliders supply different rules, the later rule in `COMBINE_RULES` wins. The order is geometric mean, average, minimum, multiplication and maximum. For example, `combine: { friction: 'min', restitution: 'multiply' }` selects the lower friction and the product of the two restitution coefficients. A `preSolve` override wins for that step.

Use `setMaterialRules(world, handle, rules)` to replace the entire rule object. An empty object restores the defaults. Use `surfaceVelocity` at creation or `setSurfaceVelocity(world, handle, [2, 0])` at runtime for a conveyor moving at 2 m/s in the collider's local X direction. Only the velocity difference tangent to the contact affects the friction rows, and the Coulomb bound still applies. Geometry remains in place. A zero vector stops the belt.

### Rolling resistance and angular impulse

Set `rollingResistance` to a nonnegative dimensionless coefficient on either collider or on a chain segment. Its default is zero. For example, a 0.25 m wheel with coefficient 0.04 on a flat segment can resist rotation with up to 0.01 N m of torque per newton of normal force.

```ts
const wheel = addCollider(world, body, {
  shape: { type: 'circle', radius: 0.25 },
  density: 1,
  rollingResistance: 0.04,
});
setColliderMaterial(world, wheel, { rollingResistance: 0.02 });
```

The solver first mixes the coefficients, taking their maximum by default. It then multiplies the result by the larger contact radius. The larger coefficient and radius can belong to different colliders. For contact radii Rₐ and Rᵦ, mixed coefficient c and nonnegative normal impulses Jᵢ at the contact points, the bound on the magnitude of the angular impulse is c max(Rₐ, Rᵦ) Σ Jᵢ. A contact with zero normal impulse provides no resistance.

| Collider | Contact radius in metres |
| --- | --- |
| Circle, sphere, capsule in either dimension | `radius` |
| Rounded polygon, rounded rectangle | `borderRadius` |
| Sharp box in 3D | One quarter of the minimum half-extent |
| Convex polyhedron | One quarter of the shortest distance from the volume centroid to a face |
| Sharp rectangle, polygon, segment or triangle | 0 |
| Other rounded shapes | `borderRadius` |
| Sharp cylinder or cone | `radius` |

The first five rows follow the shape conventions in [Box2D 3.2.0](https://github.com/erincatto/box2d/blob/v3.2.0/src/contact.c) and [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/src/contact.c). The last two specify PhysJS extensions. Compound colliders use each contacting part's geometry. Each manifold has one bounded angular impulse. In 2D it acts about Z. In 3D its three components share a Euclidean norm bound, including twist about the contact normal. The solver uses the relative angular velocity and joint or body mobility to compute a stopping impulse and projects it onto that bound. The 3D calculation excludes locked directions using the MathTS symmetric eigensolver. The rigid `postSolve` callback exposes `angularImpulse` when angular resistance is active. Reduced-coordinate reports always include it. The vector acts on B in world coordinates, in N m s. It excludes the moment of the contact force. Each point receives its share of the manifold couple in proportion to its normal impulse.

The `rollingFriction` and `spinningFriction` fields use metres. At each point with normal impulse J, the two tangential components of the rolling impulse share a circular bound of `rollingFriction × J`. This corrects the previous independent axis caps, which allowed up to √2 times the specified maximum during diagonal rolling. The twist about the normal has its own absolute bound of `spinningFriction × J`. In 2D only rolling about Z is available. The compression friction model fixes these budgets at the end of compression. Setting these together with `rollingResistance` activates both mechanisms. Use only one formulation to avoid doubling resistance. A `preSolve` override of `rollingResistance` replaces the dimensionless coefficient for the step. An explicit `preSolve` override of `rollingFriction`, including zero, takes precedence and disables the radius-scaled constraint for that contact. The separate `spinningFriction` setting still applies.

With `solver.warmStart` enabled, a matched point stores its world rolling, twist and radius-scaled impulses separately. The next solve rescales them by the ratio of time steps, projects each onto its new axes and mobile directions, and clamps each by its current load bound. A departing point loses its share. A single manifold never receives the full radius-scaled impulse once per vertex. Snapshots retain these values. Old snapshots without angular entries start with zero angular impulse. Disable warm starting to recompute the impulses from zero on every step.

#### Native angular velocity comparisons

The [regression](../../functions/tests/rolling-resistance.test.ts) compares four 10 ms frames with one substep per frame against local runs of Box2D 3.2.0 and Box3D 0.1.0. Disable gravity, sleep, sliding friction and restitution. Start a unit-density ball of radius 0.25 m at y = 0.25 m moving down at 1 m/s, with angular velocity 10 rad/s in 2D or (3, 4, 0) rad/s in 3D. The stationary support has coefficient 0.05 and touches the ball at the origin. Use a radius 0.75 m ball at y = −0.75 m or a box at y = −1.5 m with half-extents (3, 1.5) or (3, 1.5, 2) m.

| Support | Moving coefficient | Box2D ω | PhysJS 2D ω | Box3D ω (x, y) | PhysJS 3D ω (x, y) |
| --- | ---: | ---: | ---: | --- | --- |
| Ball | 0.10 | 7.599999905 | 7.6 | 1.200026155, 1.600034952 | 1.2, 1.6 |
| Ball | 0 | 8.800000191 | 8.8 | 2.100013018, 2.800017357 | 2.1, 2.8 |
| Box | 0.10 | 9.199999809 | 9.2 | 2.100013018, 2.800017357 | 2.1, 2.8 |

Angular velocities are in rad/s. The omitted Z component was below 2 × 10⁻⁸ rad/s in magnitude. For the first row, the impulse bound is 0.075 m times the normal impulse. The disk and sphere have mass-to-inertia ratios of 32 and 40 m⁻² respectively. Stopping the downward motion therefore reduces their angular speeds by 2.4 and 3 rad/s. These comparisons check final velocities after impact. The native engines can distribute the normal impulse differently across frames. PhysJS rebuilds the angular constraint at each step and retains its own contact generation and solver ordering.

#### Sustained rolling and twist

The [persistence tests](../../functions/tests/persistent-resistance.test.ts) also measure the response under gravity. The smaller body starts at rest in translation on the same 0.75 m ball. Gravity is −10 m/s² along Y. Use a moving coefficient of 0.02 and a stationary coefficient of zero, with the other material and time-step settings above. The effective rolling length is 0.015 m. Under a steady normal force the expected angular decelerations are 4.8 rad/s² in 2D and 6 rad/s² in 3D.

| Frame | Box2D ω | PhysJS 2D ω | Box3D ω (x, y) | PhysJS 3D ω (x, y) |
| ---: | ---: | ---: | --- | --- |
| 1 | 10 | 9.952 | 2.966170, 3.954893 | 2.964, 3.952 |
| 5 | 9.856130 | 9.760 | 2.820003, 3.760003 | 2.820, 3.760 |
| 20 | 9.088004 | 9.040 | 2.280013, 3.040016 | 2.280, 3.040 |

At frame 20 the Box2D run retains 0.048004 rad/s more spin. The largest component difference in the Box3D result is below 0.000017 rad/s. The TypeScript, scalar WASM and auto-selected WASM integrators use the same contact solver.

For a separate check of the length-based laws use a 3D sphere with initial angular velocity (3, 2, 4) rad/s, `rollingFriction: 0.015`, `spinningFriction: 0.01` and zero `rollingResistance`. The gravity-loaded ball geometry, zero sliding friction and 20 steps of 10 ms are unchanged. PhysJS rigid and floating-base spheres both end at (2.28, 1.20, 3.04) rad/s. Their mass is 1 kg and their isotropic inertia is 0.025 kg m². An independent Chrono 10 NSC run used unit-density `ChBodyEasySphere` bodies, the same inertia-to-mass ratio, both material lengths on both bodies, Bullet collision and the default PSOR solver. It ended at (1.754228, 0.624917, 2.338970) rad/s. This comparison shows the numerical difference between the two solvers under combined rolling and spin loads. PhysJS retains the two independent bounds above.

## Contact reports

Pass `contactForceThreshold` in newtons or `hitSpeedThreshold` in metres per second when creating a collider, including in JSON and YAML. Both are optional and nonnegative. The lower requested threshold for a pair wins. The threshold comparison is strict. `setColliderEventThresholds` replaces both thresholds without waking bodies. Pass an empty object to clear them. Without an explicit event mask, setting a force threshold subscribes that collider to force reports. With an explicit mask, only `CONTACT_FORCE_EVENTS` subscribes it. This flag defaults the force threshold to zero when cleared or omitted. Only force subscribers participate in the minimum threshold.

```ts
setColliderEventThresholds(world, wheel, { contactForceThreshold: 100, hitSpeedThreshold: 2.5 });
step(world, 1 / 120);
for (const event of drainEvents(world)) {
  if (event.type === 'hit') console.log(event.point, event.normal, event.approachSpeed);
  if (event.type === 'contactForce') console.log(event.totalForce, event.maxForceMagnitude);
}
```

Each solved manifold can emit one `hit` followed by one `contactForce` event per step. The hit is the contact point with the fastest pre-solve closing speed among those receiving a positive normal impulse. The point is the initial surface midpoint. This includes speculative impacts that apply an impulse before penetration. Force reports sum the normal impulses and divide by the timestep. They include the vector acting on collider B, its magnitude, the peak point force magnitude and direction, and the manifold point count. Friction is excluded. Normals point from the lower handle toward the higher handle. Positions and directions use world xyz in both dimensions. Sensors and disabled solver pairs produce no impulse reports. Overlap transitions retain their separate semantics.

### Body motion and pair inspection

`stepWithReports` returns the final frame poses, newly queued events and per-point solver results. It accepts the usual stepper and optional hooks. With `createParallelStepper`, await the result. Reports own copies of the data and do not drain the existing event queue. Read or drain the regular queue outside the hooks.

```ts
import {
  createWasmStepper,
  getBodyContacts,
  querySensorOverlaps,
  stepWithReports,
  type ColliderHandle,
  type World,
} from '@danielsimonjr/physjs';

const advance = createWasmStepper();
export function observe(world: World, sensor: ColliderHandle) {
  const report = stepWithReports(world, 1 / 60, advance);
  for (const move of report.moves) {
    const contacts = getBodyContacts(world, move.body);
    console.log(move.position, move.rotation, move.fellAsleep, contacts.length);
  }
  return querySensorOverlaps(world, sensor);
}
```

Each enabled, awake dynamic or kinematic body appears once in slot order, including stationary bodies. A body going to sleep produces a final pose with `fellAsleep` set. The position and rotation use PhysJS body coordinates. For an offset centre in a native recording, use [getBoxBodyPose](DIAGNOSTICS.md#body-origins-and-mass-frames) to recover the authored origin.

| Inspection | Meaning |
| --- | --- |
| `report.contacts` | Solved points for the complete step, including substeps and any applied impulses, even when warm starting is off |
| `getBodyContacts(world, body)`, `getColliderContacts(world, shape)` | Non-sensor pairs touching at the last detection pass and the available warm-start data. A suppressed response can have no impulses. |
| `getSensorOverlaps(world, sensor)` | Visitors accepted in the last detection pass, respecting the filter used then |
| `querySensorOverlaps(world, sensor, filter?, options?)` | Visitors at the current poses. Supply the same application filter for the same exclusions. Set `includeJointExcluded: true` in the options to include visitors on bodies joined to the sensor owner, as in Box frame-end sampling. |

The inspection functions omit removed or disabled colliders. A teleport can change the current geometry before the next detection pass. A pair key identifies the collider handles and can repeat on re-entry. These queries scan the corresponding pair or collider collection. Request one report per step when a complete set of point forces is needed.

[Native samples](../../functions/tests/fixtures/box-body-moves.json) use Box2D 3.2.0 and Box3D 0.1.0 with 22 steps of 0.125 s, no gravity, a stationary sensor at the origin, and all radii 0.5 m. One dynamic visitor moves at 1 m/s from X = −1.125 m. A kinematic body travels at −0.5 m/s. Another dynamic body stays disabled. A stationary body sleeps on frame 4. A second stationary body wakes on frame 4 and sleeps on frame 7. Each row holds the frame, visitor count and sorted triples of body index, X position and sleep flag. Both native runs produced the same values.

[Tests](../../functions/tests/observations.test.ts) compare those values in 2D and 3D with TypeScript and scalar and SIMD WASM. Current-pose queries match native sensor occupancy on frames 1 through 17. The normal pre-integration detection pass observes the same visitor on frames 2 through 18. [Worker tests](../../functions/tests/parallel.test.ts) compare report ordering and event delivery with the serial path.

### Impact comparisons

[Event tests](../../functions/tests/reference-events.test.ts) use a centred collision of two unit-density circles or spheres of radius 0.5 m with centres at x = ±0.5 m, velocities ∓2 m/s along X, no gravity, zero friction, restitution 0.75 and a timestep of 1/120 s. Rapier JS 0.21.0 returned a single force event with both force thresholds set to 0 or 100 N and none at 400 N. The measured force on the second body was 329.867218 N in 2D and 219.911484 N in 3D. PhysJS agrees within 0.00005 N.

With hit events enabled on both shapes and one substep, Box2D 3.2.0 and Box3D 0.1.0 each reported a single impact at 4 m/s for thresholds of 0 and 2.5 m/s and none at 5 m/s. PhysJS reports the midpoint at x = 0, as did Box3D. Box2D returned x = 0.000962019 m. Box3D ordered the two shapes in reverse, flipping the normal. The tests compare the signed force in handle order and bound the point difference by 1 mm.


[Separate-owner samples](../../functions/tests/fixtures/rapier-voxel-owners.json) repeat the box crossing with two independent fixed bodies and two independent velocity-driven bodies. Both chunks travel at the indicated speed. The box starts 2 m/s faster. The reference combines the chunks with shift (4, 0) or (4, 0, 0), then propagates a removal and reinsertion at (3, 3) or (3, 3, 2). The [tests](../../functions/tests/voxel-owners.test.ts) compare steps 15, 30, 36, 38, 40, 45 and 60 within 10 µm horizontally, 0.4 mm vertically and 0.00005 m/s in velocity.

| Rapier 0.21.0 | Ground speed (m/s) | Final x (m) | Final y (m) |
| --- | ---: | ---: | ---: |
| 2D | 0 | 0.749999 | 0.249912 |
| 2D | 1 | 1.750002 | 0.249649 |
| 3D | 0 | 0.749999 | 0.249930 |
| 3D | 1 | 1.750002 | 0.249721 |

## Additional body mass

`setAdditionalMass(world, body, value)` adds inertia without allocating a collider or participating in contact detection. The input replaces any previous addition. Supply zero to clear it. Use `getAdditionalMass` to retrieve an independent copy. This setting persists across edits to colliders and checkpoints. The current dynamic body's properties update immediately.

- A positive number in kg increases the total mass, preserving the collider centre and multiplying every finite collider-derived principal moment by the ratio of new to old mass. Without mass-bearing geometry, only translation responds.
- A record supplies `mass`, `inertia` and optionally `centroid` and `rotation` in the original body frame. Use one polar moment in 2D, three principal moments and an optional unit quaternion in 3D. Each moment is about the extra mass's own centroid. An automatic mass frame follows the combined centre and principal axes. A fixed principal frame requires the combined centre and tensor to match that frame.
- The calculation starts from mass-bearing colliders. A manual `setMassProperties` override lasts only until the next recomputation. Non-dynamic bodies retain their additional mass setting for a subsequent return to dynamic motion.

```ts
import { addBody, addCollider, createWorld, setAdditionalMass } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setAdditionalMass(world, body, { mass: 2, centroid: [0.5, 0], inertia: [0.1] });
```

In a JSON or YAML scenario set `additionalMass` alongside `body` on the asset, or supply it on an instance to override that value. The loader computes the resulting mass frame before evaluating an off-centre persistent force.

### Rapier added mass comparison

The [added mass test](../../functions/tests/additional-mass.test.ts) repeats 168 Rapier 0.21.0 measurements in 2D and 3D, changing mass, removing shapes and restoring a different one. The largest absolute differences were below 2.4 × 10⁻⁷ kg for finite mass, 5.2 × 10⁻⁸ m for the mass centre, 2.7 × 10⁻⁵ per kg m² for inverse inertia and 2.7 × 10⁻⁵ rad/s for angular velocity after an impulse. When both contributions vanish, Rapier reports zero mass and PhysJS reports Infinity. Both have zero inverse mass. The comparison maps the two readings to the same no-response case.
