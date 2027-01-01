[PhysJS Reference](../../index.md) / [Vehicles](index.md) / getVehicleAntiRollState

# getVehicleAntiRollState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:559`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-suspension.ts#L559)

**Usage**

```ts
getVehicleAntiRollState(world, vehicle)
```

`getVehicleAntiRollState(world, vehicle)` reads the installed front and/or rear anti-roll torsion-bar states (`{ front?, rear? }`), including left/right crank angles, twist, torque, elastic energy, damping power, and world-space drop-link reactions.

## Import

```ts
import { getVehicleAntiRollState } from '@danielsimonjr/physjs';
```

## Details

- Validates intact carriers via `checkStruts(world, vehicle)`. Returns an empty object `{}` when the vehicle has no physical struts or no `suspension.antiRoll` bars installed.
- When `front` or `rear` anti-roll bars are configured, each axle state includes `left` and `right` `VehicleAntiRollArmState` (`angle` rad about chassis `+X`, `speed` rad/s, world `tip` and `pickup`, `linkError`, `momentArm`, `force`, `pivotForce`, `pivotTorque`), plus `twist` (right minus left angle, rad), `speed` (rad/s), `torque` (N m), `elasticEnergy` (J), and `dampingPower` (W).
- Throws `RangeError` if any attached carrier or anti-roll body/joint has been detached or corrupted.

### TypeScript signatures

```ts
function getVehicleAntiRollState(world: World, vehicle: Vehicle): VehicleAxles<VehicleAntiRollState>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld, detachVehicleSuspension, getVehicleAntiRollState } from '@danielsimonjr/physjs';
```

### Basic Examples

Read front anti-roll bar state on a vehicle configured with a front torsion bar.

**In[1]:=**
```ts
const treadTire = {
  model: 'tmsimple', width: 0.22, nominalLoad: 4000, maxLoad: 12000,
  referenceFriction: 0.8, radialStiffness: 200000,
  longitudinal: { stiffness: [80000, 140000], peakForce: [4400, 8200], slidingForce: [3400, 6200] },
  lateral: { stiffness: [65000, 110000], peakForce: [4000, 7400], slidingForce: [3200, 5800] }
};
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const suspOpts = {
  unsprungMass: 25,
  inertia: [1.2, 1.2, 1.2],
  limits: [0.1, 0.55]
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: {
    ...suspOpts,
    antiRoll: {
      front: { lever: 0.25, drop: 0.12, mass: 2, inertia: [0.02, 0.02, 0.02], stiffness: 600, damping: 15 }
    }
  }
});
const arb = getVehicleAntiRollState(world, vehicle);
assert.ok(arb.front !== undefined && arb.rear === undefined);
assert.ok(Math.abs(arb.front.twist) < 1e-12);
assert.ok(Math.abs(arb.front.elasticEnergy) < 1e-12);
console.log(arb.front !== undefined, arb.rear === undefined, Number(arb.front.twist.toFixed(4)));
```
**Out[1]=**
```text
true true 0
```

### Scope

Returns `{}` when a vehicle has no anti-roll bars or no physical suspension.

**In[2]:=**
```ts
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, baseVehicleOptions);
const arb = getVehicleAntiRollState(world, vehicle);
assert.deepEqual(arb, {});
console.log(JSON.stringify(arb));
```
**Out[2]=**
```text
{}
```

### Properties and Relations

Configuring both `front` and `rear` anti-roll bars reports independent left/right crank arms for both axles.

**In[3]:=**
```ts
const treadTire = {
  model: 'tmsimple', width: 0.22, nominalLoad: 4000, maxLoad: 12000,
  referenceFriction: 0.8, radialStiffness: 200000,
  longitudinal: { stiffness: [80000, 140000], peakForce: [4400, 8200], slidingForce: [3400, 6200] },
  lateral: { stiffness: [65000, 110000], peakForce: [4000, 7400], slidingForce: [3200, 5800] }
};
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const suspOpts = {
  unsprungMass: 25,
  inertia: [1.2, 1.2, 1.2],
  limits: [0.1, 0.55]
};
const bar = { lever: 0.25, drop: 0.12, mass: 2, inertia: [0.02, 0.02, 0.02], stiffness: 500, damping: 10 };
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, antiRoll: { front: bar, rear: bar } }
});
const arb = getVehicleAntiRollState(world, vehicle);
assert.ok(arb.front && arb.rear);
assert.equal(arb.front.left.tip.length, 3);
assert.equal(arb.rear.right.pickup.length, 3);
console.log(Object.keys(arb).join(','), arb.front.left.tip.length);
```
**Out[3]=**
```text
front,rear 3
```

### Possible Issues

Querying anti-roll state after detaching suspension throws `RangeError`.

**In[4]:=**
```ts
const treadTire = {
  model: 'tmsimple', width: 0.22, nominalLoad: 4000, maxLoad: 12000,
  referenceFriction: 0.8, radialStiffness: 200000,
  longitudinal: { stiffness: [80000, 140000], peakForce: [4400, 8200], slidingForce: [3400, 6200] },
  lateral: { stiffness: [65000, 110000], peakForce: [4000, 7400], slidingForce: [3200, 5800] }
};
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const suspOpts = {
  unsprungMass: 25,
  inertia: [1.2, 1.2, 1.2],
  limits: [0.1, 0.55]
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: {
    ...suspOpts,
    antiRoll: { front: { lever: 0.25, drop: 0.12, mass: 2, inertia: [0.02, 0.02, 0.02], stiffness: 500, damping: 10 } }
  }
});
let errName = '';
detachVehicleSuspension(world, vehicle);
try {
  getVehicleAntiRollState(world, vehicle);
} catch (e) {
  errName = e.name;
}
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`getVehicleSuspensionState`](getVehicleSuspensionState.md) for full strut states and [`createVehicle`](createVehicle.md) to configure `suspension.antiRoll`.

[`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`createVehicle`](createVehicle.md) · [`detachVehicleSuspension`](detachVehicleSuspension.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L559`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-suspension.ts#L559)

<!-- END GENERATED -->
