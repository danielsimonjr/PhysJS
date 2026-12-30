# Vehicles with suspension rays and wheel impulses

Use `createRayVehicle` to drive a dynamic 3D chassis with any number of wheels. Each wheel samples the ground along a ray. The controller applies suspension and traction impulses directly to chassis velocity before the next physics step. Use [physical wheel carriers and tire models](VEHICLE.md) when the simulation needs unsprung mass, wheel inertia, tread slip, soil or forces on the road.

The [four-wheel example](../../examples/ray-vehicle.yaml) loads a named `rayVehicle` controller. The following code commands the front wheels and prints the contact diagnostics after one update.

```ts
import { readFileSync } from 'node:fs'
import {
  createWasmStepper, loadScenario, setRayVehicleWheel, updateRayVehicle,
} from '@danielsimonjr/physjs'

const scene = loadScenario(readFileSync('examples/ray-vehicle.yaml', 'utf8'), 'yaml')
const drive = scene.controllers.get('drive')
if (drive?.type !== 'rayVehicle') throw Error('Expected rayVehicle controller')
const car = drive.vehicle
for (const i of [2, 3]) setRayVehicleWheel(car, i, { steering: 0.22 })
const dt = 0.02
const readings = updateRayVehicle(scene.world, car, dt, { excludeSensors: true })
const advance = createWasmStepper()
for (let i = 0; i < 4; i++) advance(scene.world, dt / 4)
console.log(car.speed, readings[2]?.hit?.collider, readings[2]?.sideImpulse)
```

## Frames and loads

The dynamic body handle is `car.chassis`. The local `upAxis` and `forwardAxis` indices are 0 for X, 1 for Y and 2 for Z. The defaults are Y up and X forward. The example uses Z forward. Speed is the magnitude of linear velocity at the start of the update, with the sign of its projection onto the forward axis. The controller computes each tire's rolling direction from the contact normal crossed with the steered axle. With a downward Y ray and an axle pointing along negative X, positive engine force drives toward positive Z.

| Wheel field | Interpretation | Default |
| --- | --- | --- |
| `anchor`, `direction`, `axle` | Suspension top in metres, ray direction and unsteered axle in the authored chassis frame | Required |
| `restLength`, `radius` | Metres. The ray extends by the sum of both lengths. | Required |
| `maxTravel` | Maximum deflection in metres | 5 |
| `stiffness` | Spring coefficient divided by chassis mass, s⁻² | 5.88 |
| `compression`, `relaxation` | Damping coefficients divided by chassis mass, s⁻¹ | 0.83, 0.88 |
| `maxForce` | Maximum applied support load in newtons | 6,000 |
| `frictionSlip`, `sideStiffness` | Friction budget multiplier and lateral response factor | 10.5, 1 |
| `steering` | Radians about the axis opposite the suspension direction | 0 |
| `engineForce` | Signed drive force in newtons | 0 |
| `brake` | Maximum braking impulse per wheel per update in N s, active when drive force is zero | 0 |

Change a wheel's geometry or settings with `setRayVehicleWheel`. Unspecified settings and accumulated angle survive the edit. `addRayVehicleWheel` returns the new zero-based index. Read the full settings under `car.wheels[i].options`. The wheel count is `car.wheels.length`. Use `getRayVehicleState` and `setRayVehicleState` for independent controller copies. [Scenario checkpoints](VEHICLE_SCENARIOS.md) preserve added wheels, settings, angles, coasting increments and speed together with the rigid world.

An update returns one entry per wheel, with the hard point, suspension length, contact point, normal, unclamped suspension force, applied normal impulse, tire impulses and accumulated rotation in radians. On a miss, `hit` is absent. The controller reports the ray end and opposite ray direction and carries 99% of the previous angle increment into the next frame. On contact `hit.body` and `hit.collider` identify the surface. The chassis is always excluded. The same query flags, groups and predicate apply to every wheel. Keep predicates free of scene edits. A failed query leaves earlier wheel impulses uncommitted.

## Rapier 3D measurements

The [Rapier 0.21.0 capture](../../functions/tests/fixtures/rapier-vehicle.csv) includes 72 single-wheel probes and six 24-frame trajectories. The [tests](../../functions/tests/ray-vehicle.test.ts) cover compression, rebound, force limits, drive, braking, sliding, steering, dynamic support velocity, four and six wheels, a bank and loss of contact. The comparison uses a 100 kg body with equal principal moments of 30 kg m². One 20 ms controller update precedes four 5 ms integration steps in the trajectory tests. TypeScript handles the wheel queries and impulse calculation with either rigid stepper.

| Quantity | Maximum absolute difference in 696 readings |
| --- | ---: |
| Contact flags | 0 disagreements |
| Suspension force | 0.000572 N |
| Wheel impulse component | 0.00000705 N s |
| Contact point component | 0.00000192 m |
| Accumulated wheel angle | 0.00000655 rad |
| Chassis velocity component | 0.00000687 m/s |

The lateral impulse uses a bilateral velocity correction with a factor of 0.2 and the squared angular response measured for this controller. Braking uses directional effective mass divided among grounded wheels. The elliptical traction budget uses the uncapped support force, with a factor of 0.5 on the forward impulse. The side impulse acts through 10% of the vertical lever arm to limit rolling. These choices reproduce the measured controller response. Only the chassis receives impulses, including on a moving surface. This one-way coupling does not conserve the combined momentum of two dynamic bodies. The tests do not establish equivalence for arbitrary inertia tensors, discontinuous terrain or very large rotations. In four airborne probes Rapier's JavaScript wrapper returned the zero-handle collider with a false contact flag. PhysJS omits the hit in those cases.

### Axis locks and moving supports

Use `setAxisLocks` on the chassis or a dynamic road before calling `updateRayVehicle`. Tire demand includes both bodies' scalar inverse masses even when a translation is blocked. The rotational terms use the projected world inverse inertia. The resulting change in chassis velocity respects both translation and rotation locks. Wheel telemetry can therefore show a finite braking impulse even if the chassis cannot move along the braking direction.

The [lock sweep](../../functions/tests/ray-vehicle-locks.test.ts) checks [768 Rapier 3D observations](../../functions/tests/fixtures/rapier-locks.csv) from 512 independent 12.5 ms updates. Each block covers all 64 translation and rotation masks on a 100 kg chassis with principal moments of 12, 25 and 48 kg m². Tests alternate one braking wheel with a yawed, two-wheel configuration that adds a driven wheel. The road is fixed, translating, or translating and rotating with the same or complementary locks. Across all cases peak differences stayed below 0.000233 N in suspension force, 0.000018 N s in forward impulse, 0.000005 N s in side impulse, 1.65 × 10⁻⁷ m/s in chassis linear velocity and 3.44 × 10⁻⁷ rad/s in angular velocity. All contact flags agreed. The support velocity was unchanged in both engines.

A separate 20-step test exercises eight masks with both rigid steppers. All locked chassis velocities remain zero and final world checksums agree. That check compares PhysJS backends. The native lock sweep samples the controller before world integration.

### Rays inside ground and sleeping chassis

Set `controllerConvention: 'rapier'` when creating a ray vehicle or in its scenario options to use Rapier 3D's interior contact normal and waking rules.

- A wheel ray starting inside a solid has zero hit distance. To choose its support direction, the controller casts back from the end toward the hard point against the same collider. It reverses the normal of the first surface it reaches. When that segment stays inside, a sphere uses the direction toward its center. A zero normal falls back to the direction opposite the ray. The filter still runs once per candidate.
- Positive engine force on any wheel wakes the chassis even in free flight. Suspension, braking and reverse drive can change a sleeping chassis's stored velocities without waking it. It stays still until a wake. Checkpoints preserve both the velocities and the sleep flag. Keep the default `'physjs'` rule to wake on applied impulses and use the ordinary scene ray normal.

The [interior and sleep tests](../../functions/tests/ray-vehicle-interior.test.ts) check [108 Rapier 3D 0.21.0 updates](../../functions/tests/fixtures/rapier-embedded-wheels.csv). The ground is a translating, spinning 200 kg body. Vary its geometry (banked box, ball or inclined capsule), its size, chassis height and sleep state, and drive force (−180, 0 or 180 N). One 16 ms controller update precedes a gravity-free step of 1/60 s. The wheel uses a 0.5 m spring and a 0.3 m radius.

Both steppers agreed on every contact and sleep flag. Peak differences were 1.92 × 10⁻⁷ in normal components, 0.000228 N in spring load, 0.000052 N s in tire impulse components and 0.507 µm in chassis position. Neither engine applied the opposite impulse to the road. This test covers single convex supports. Overlapping meshes, contact at a shared edge and long-term island transitions can give different results.
