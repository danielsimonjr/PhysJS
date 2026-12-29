# Recording, replay and diagnostics

A recording stores full local [world snapshots](../../functions/src/world/snapshot.ts). Each frame includes the simulation clock, bodies and handle generations, colliders, joints, pending loads, kinematic targets, contact caches, sleep state and event queue. Replaying a frame restores that state into the supplied world. No physics step runs during playback.

```ts
import {
  addBody, createRecording, createWorld, debugDraw, recordStep,
  replay, seekFrame, seekTime, worldCounters,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
addBody(world, { type: 'dynamic', position: [0, 5, 0], mass: 1 });
const history = createRecording(world, 240);
for (let i = 0; i < 120; i++) recordStep(world, history, 1 / 120);

seekFrame(world, history, 60);
console.log(worldCounters(world));
seekTime(world, history, 0.75);
replay(world, history, (state, frame) => {
  debugDraw(state, {
    body(handle, _type, position) {
      console.log(frame.index, handle, position);
    },
  });
}, 120, 0);
```

## Frame semantics

- `createRecording(world, capacity)` captures frame zero immediately. Capacity defaults to 600 frames, including that first sample. Storage scales with the sum of snapshot sizes. Use a short history or capture fewer samples for large simulations.
- `recordFrame(world, history)` saves the current state. `recordStep(world, history, dt, advance)` advances and then saves. Its default backend is `step`. A custom backend can call the WASM stepper, continuous collision detection or an application-specific wrapper.
- When capacity is reached the oldest frame drops out. Surviving frames keep their original indices. Indices count samples, which can differ from world step numbers.
- `seekFrame` takes an absolute frame index. `seekTime` takes world time in seconds and selects the last sample at or before that time. It performs no interpolation. Requests outside the retained interval throw. Times are binary64 values, so use a frame index to identify an exact sample.
- `replay` calls the visitor synchronously in either direction including both endpoints. It defaults to the full retained range, oldest first. The supplied world ends at the final frame. To preserve an active simulation, replay into a separate world with the same dimensions and integrator.
- Recording requires nondecreasing world time and step count. Start a new recording to branch from an earlier state. A restored world owns new data arrays and maps, so reacquire references after a seek.

Use only trusted, compatible local snapshots. Treat the frame list and its buffers as read-only. Application objects, external callbacks, random sources and external subsystem state must be captured separately by the caller.

## Diagnostics

`worldCounters(world)` reports time, steps, live and dynamic bodies, body capacity, sleepers, collider and joint counts, enabled collider and sensor counts, touching and sensor pair counts, cached contact points and queued events. Pair and cache counts reflect the last completed detection and solve. Sensor counts include disabled sensors.

`debugDraw(world, callbacks)` accepts any subset of the following callbacks.

| Callback | Arguments |
| --- | --- |
| `body` | Handle, body type, position, rotation, sleeping flag |
| `shape` | Enabled collider handle, copied local shape, composed world position and rotation, sensor flag |
| `line` | Collider handle and two world-space wireframe endpoints |
| `aabb` | Collider handle and world-space axis-aligned bounds |
| `joint` | Joint handle and two world-space anchors |
| `contact` | Current geometric contact manifold, including sensor overlaps |

World vectors use xyz and rotations use wxyz, even for planar worlds. Curves are approximated for wireframe display. Hull lines include triangulation edges. Planar broadphase bounds include the solver's embedding along z. Requesting contacts runs collision detection on a temporary sweep order without draining events or changing the world's checksum. This reports geometric overlap before application-specific filtering. Avoid changing the world from drawing callbacks.
