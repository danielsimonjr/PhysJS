# Motion, queries and contact response

Use SI units and right-handed axes. World vectors have two components in a planar world, where rotation and angular velocity are single-element arrays. The collision APIs return three-component world points and normals in either dimension.

## Body controls

- `applyImpulse(world, body, impulse, point?)` changes velocity immediately. An optional world application point also adds angular impulse. `applyAngularImpulse` accepts N m s. `applyForceAtPoint` adds a load for the next step.
- Transform positions with `worldPoint` and `localPoint`. Use `velocityAtPoint` for the material velocity including the angular term. `applyDrag` accepts flow velocity, density, area and drag coefficient. `applyBuoyancy` expects a known displaced volume and its centre. `explode` applies attenuated radial impulses at centres of mass.
- `setAxisLocks(w, b, { translation: [false, true], rotation: true })` restricts a planar body to horizontal motion. Pass an empty object to release locks. For individual body-frame angular locks use infinite principal moments in the typed API.
- `setBodyType` derives mass from attached shapes when returning to dynamic motion. Use `setMassProperties` after the switch for a body without mass-bearing shapes. Changes to contributing shapes replace manual mass properties. `setDensity` updates one shape and validates the resulting compound.
- `setKinematicTarget` moves a position-driven body during the next step. Velocities follow the position difference and shortest rotation, then reset at the destination. Pending targets survive snapshots.
- `sleepBody`, `wakeBody`, `setGravity`, `setGravityScale` and `setDamping` control rest and response at runtime.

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

`raycastAll` sorts by distance and then collider handle. `queryAabb` returns broadphase candidates. `projectPoint` finds the nearest closed solid, returning the input point inside. `pointQuery`, `overlap`, `raycast` and casts accept a final filter with optional excluded body or collider, sensor exclusion, groups, body types and predicate. `shapeCast` accepts a displacement and a fixed rotation, with optional skin in metres. `moveCharacter` returns a proposed position, actual translation, ground flag and slide hits. Supply a character body exclusion and apply the result with `setKinematicTarget` if appropriate.

`stepContinuous` sweeps relative translations after a trial solve, including secondary impacts after a bounce. Trial states use `structuredClone`. Each accepted slice counts toward `world.steps`. The total elapsed time is the original dt. The same external loads act over all slices. Supply either built-in stepper as `advance`. It may run repeatedly on trial worlds. The method restores the initial state if it cannot finish within `maxSubsteps` (default `substeps + 32`). CCD costs extra memory and pair checks. Large accelerations and fast rotation require short fixed intervals or additional regular `substeps`. Rotation between poses is not swept. Sensors detect discrete overlaps.

## Integration and contacts

Choose `integrator: 'angular-momentum'` for free precession of an asymmetric rigid body with finite principal moments. This variant transports spatial angular momentum through the orientation update, estimating angular velocity at the midpoint. Its translational update remains first-order semi-implicit Euler. The WASM factory delegates this integrator to the TypeScript path.

Normal contacts default to hard impulse constraints. Set `solver: { contactStiffness: 20000, contactDamping: 120 }` to solve a unilateral spring and damper implicitly at each touching point. Units are N/m and N s/m. Damping controls energy loss in this mode. Tangential impulses are projected onto the Coulomb disk. Optional rolling and spinning friction coefficients in metres cap angular impulses relative to normal impulse.

```ts
step(w, dt, {
  filter: (contact) => contact.bodyA !== ignored && contact.bodyB !== ignored,
  preSolve: (contact) => contact.colliderA === ice ? { friction: 0.01 } : undefined,
  postSolve: ({ position, impulse, normalForce }) => log(position, impulse, normalForce),
});
```

The optional hooks run on both backends. Keep filters and material callbacks pure. A false filter suppresses events and solving. A false pre-solve result suppresses impulse response and preserves detection. Post-solve runs after the step, once per solved point, reporting the world impulse on body B and average normal force.
