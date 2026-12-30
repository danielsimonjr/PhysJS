# Vehicle controllers in version 1 scenarios

The [mixed vehicle example](../../examples/mixed-vehicles.yaml) puts a car on pavement beside a tractor on deformable ground. Both chassis live in the same 3D world. Each controller has separate simulation state.

```ts
import { readFileSync } from 'node:fs';
import {
  applyTrackedVehicle,
  applyVehicle,
  getPosition,
  loadScenario,
  serializeScenario,
  step,
} from '@danielsimonjr/physjs';

const text = readFileSync('examples/mixed-vehicles.yaml', 'utf8');
const { world, controllers, scenario } = loadScenario(text, 'yaml');
const car = controllers.get('road');
const tractor = controllers.get('field');
if (car?.type !== 'wheeled' || tractor?.type !== 'tracked') {
  throw new Error('Expected the road and field controllers');
}

const dt = 1 / 120;
for (let i = 0; i < 30; i++) {
  const input = { throttle: 0.4, steering: 0 };
  applyVehicle(world, car.vehicle, { ...input, gear: 1, brake: 0 }, dt);
  applyTrackedVehicle(world, tractor.vehicle, input, dt, tractor.soil);
  step(world, dt);
}
console.log(getPosition(world, car.vehicle.chassis), getPosition(world, tractor.vehicle.chassis));
const initialJSON = serializeScenario(scenario);
```

## Authoring a controller

The [scenario document](SCENARIOS.md) accepts an optional top-level `controllers` array. Each row has the following fields.

| Field | Meaning |
| --- | --- |
| `id` | Unique, nonblank controller name |
| `chassis` | ID from `instances` identifying a dynamic 3D body |
| `type` | `wheeled`, `rayVehicle` or `tracked` |
| `options` | [VehicleOptions](VEHICLE.md) for wheeled controllers, [RayVehicleOptions](RAY_VEHICLES.md) for impulse-driven ray wheels or [TrackedVehicleOptions](TRACKS.md) for tracked controllers |
| `soil` | Optional [SoilOptions](SOIL.md) for a tracked controller's own grid |

Chassis references resolve after instance overrides and mass properties. To reuse a body template for multiple vehicles, give each instance a distinct name and use that instance name as its controller's `chassis`. Put configuration values directly in `options`. The loader never reads a path from this field.

Use `options.suspension` for physical wheel carriers. The [wishbone example](../../examples/vehicle-wishbone.json) adds [two control arms per upright](VEHICLE.md#double-wishbone-suspension) through `options.suspension.wishbone`. The controller builds its own bearings, arms and carriers. Keep those bodies out of the chassis mass and the instance list. To pause the assembly, call `setVehicleEnabled(world, car.vehicle, false)`.

## Running and replaying

`createScenario` and `loadScenario` return a `controllers` map in document order. Each entry has a `type` discriminator and a `vehicle`. A tracked entry can also have `soil`. Omitting the grid uses rigid ray contacts alone. Documents without controllers load with an empty map and retain their original fields on serialization.

Supply commands in application code. Apply every active controller once with the same dt, then step the world once. A tracked controller updates its soil grid during that call. Applying the grid separately would advance it twice.

`serializeScenario` preserves the initial definitions. Reload to reset body, wheel, belt and soil state. For a mid-run restart, save the live scene with `snapshotScenario` and pass those bytes to `restoreScenario`.

```ts
import { snapshotScenario, restoreScenario } from '@danielsimonjr/physjs';

const bytes = snapshotScenario(scene);
const resumed = restoreScenario(bytes);
console.log(resumed.world.steps, resumed.controllers.get('field'));
```

The binary checkpoint includes the original document, the rigid world, wheel spins and angles, both sprocket speeds and belt displacements, and the complete deformation and shear history of each grid. The new scene owns its buffers and maps. Continue with the same inputs and timestep for deterministic replay. The regular `snapshot(world)` only preserves the rigid world.

Use checkpoints from trusted application code with the same PhysJS version. Keep the initial document and named bindings intact. Removing a named body or changing a chassis to a non-dynamic type invalidates a checkpoint. A broken joint's original handle remains in the lookup map and `getJoint` returns undefined. Input streams, user callbacks, instrument histories and workers remain application state.
