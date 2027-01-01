[PhysJS Reference](../../index.md) / [Vehicles](index.md) / setPowertrainState

# setPowertrainState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:258`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-powertrain.ts#L258)

**Usage**

```ts
setPowertrainState(powertrain, state)
```

`setPowertrainState(powertrain, state)` validates and atomically replaces the evolving `PowertrainState` of a `MappedPowertrain` (for example when restoring a checkpoint) without altering its configuration.

## Import

```ts
import { setPowertrainState } from '@danielsimonjr/physjs';
```

## Details

- Requires `gear` (integer in `[-1, gears.length]`), finite `shaftSpeed` and `engineTorque`, and `shiftRemaining` in `[0, automatic.shiftTime ?? 0]`.
- In physical clutch mode (`clutchTorque !== undefined`), also requires finite `rotorSpeed` and non-negative `clutchHeat`; in massless mode, those keys are rejected with `TypeError`.
- Enforces consistency invariants: in neutral (`gear === 0`), `shiftRemaining` must be `0`, and `shaftSpeed` must be `0` unless the controller is a non-physical CVT. A non-physical CVT rejects negative `shaftSpeed` in every gear and allows positive `shaftSpeed` in neutral. Violations throw `RangeError`.
- Freezes a shallow copy of `state` onto `powertrain.state`.

### TypeScript signatures

```ts
function setPowertrainState(p: MappedPowertrain, state: PowertrainState): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { advancePowertrain, createMappedPowertrain, setPowertrainState } from '@danielsimonjr/physjs';
```

### Basic Examples

Save a powertrain state snapshot, advance further, then restore the saved state identically.

**In[1]:=**
```ts
const ptOpts = {
  torqueCurve: [[800, 120], [3000, 220], [6000, 160]],
  gears: [3.2, 1.9, 1.2],
  reverseRatio: 3.5,
  finalDrive: 3.8,
  efficiency: 0.92,
  automatic: {
    closedThrottle: [[800, -10], [6000, -45]],
    shiftBands: [[1200, 3500], [1600, 4200], [2000, 5000]],
    shiftTime: 0.2
  }
};
const pt = createMappedPowertrain(ptOpts);
advancePowertrain(pt, { speed: 12, throttle: 0.8, gear: 'auto' }, 0.05);
const saved = { ...pt.state };
advancePowertrain(pt, { speed: 40, throttle: 1, gear: 'auto' }, 0.05);
setPowertrainState(pt, saved);
assert.deepEqual(pt.state, saved);
assert.equal(Object.isFrozen(pt.state), true);
assert.equal(Number(pt.state.shaftSpeed.toFixed(2)), 145.92);
console.log(pt.state.gear, Number(pt.state.shaftSpeed.toFixed(2)), Object.isFrozen(pt.state));
```
**Out[1]=**
```text
1 145.92 true
```

### Scope

Restore physical clutch state including `rotorSpeed` and accumulated `clutchHeat`.

**In[2]:=**
```ts
const pt = createMappedPowertrain({
  torqueCurve: [[800, 120], [5000, 200]],
  gears: [3.0, 1.8],
  reverseRatio: 3.2,
  finalDrive: 3.5,
  efficiency: 0.92,
  drivetrainInertia: 0.25,
  outputInertia: 2.5,
  automatic: {
    closedThrottle: [[800, -10], [5000, -40]],
    shiftBands: [[1200, 3500], [1600, 4200]],
    clutchTorque: 300
  }
});
setPowertrainState(pt, {
  gear: 2,
  shiftRemaining: 0,
  shaftSpeed: 180,
  engineTorque: 150,
  rotorSpeed: 195,
  clutchHeat: 42.5
});
assert.equal(pt.state.gear, 2);
assert.equal(pt.state.rotorSpeed, 195);
assert.equal(pt.state.clutchHeat, 42.5);
console.log(pt.state.gear, pt.state.rotorSpeed, pt.state.clutchHeat);
```
**Out[2]=**
```text
2 195 42.5
```

### Properties and Relations

Restoring a checkpoint makes subsequent `advancePowertrain` calls deterministic and repeatable.

**In[3]:=**
```ts
const ptOpts = {
  torqueCurve: [[800, 120], [3000, 220], [6000, 160]],
  gears: [3.2, 1.9, 1.2],
  reverseRatio: 3.5,
  finalDrive: 3.8,
  efficiency: 0.92,
  automatic: {
    closedThrottle: [[800, -10], [6000, -45]],
    shiftBands: [[1200, 3500], [1600, 4200], [2000, 5000]],
    shiftTime: 0.2
  }
};
const pt = createMappedPowertrain(ptOpts);
const snap = { gear: 1, shiftRemaining: 0, shaftSpeed: 200, engineTorque: 180 };
setPowertrainState(pt, snap);
const r1 = advancePowertrain(pt, { speed: 15, throttle: 0.6, gear: 'auto' }, 0.02);
setPowertrainState(pt, snap);
const r2 = advancePowertrain(pt, { speed: 15, throttle: 0.6, gear: 'auto' }, 0.02);
assert.deepEqual(r1, r2);
assert.equal(Number(r1.outputTorque.toFixed(2)), 2013.7);
console.log(r1.gear, Number(r1.outputTorque.toFixed(2)), r1.outputTorque === r2.outputTorque);
```
**Out[3]=**
```text
1 2013.7 true
```

### Possible Issues

Out-of-range gear, `shiftRemaining > shiftTime`, nonzero `shaftSpeed` in neutral, or extra physical keys on a massless powertrain throw.

**In[4]:=**
```ts
const ptOpts = {
  torqueCurve: [[800, 120], [3000, 220], [6000, 160]],
  gears: [3.2, 1.9, 1.2],
  reverseRatio: 3.5,
  finalDrive: 3.8,
  efficiency: 0.92,
  automatic: {
    closedThrottle: [[800, -10], [6000, -45]],
    shiftBands: [[1200, 3500], [1600, 4200], [2000, 5000]],
    shiftTime: 0.2
  }
};
const pt = createMappedPowertrain(ptOpts);
const errs = [];
for (const bad of [
  { gear: 9, shiftRemaining: 0, shaftSpeed: 0, engineTorque: 0 },
  { gear: 1, shiftRemaining: 0.5, shaftSpeed: 0, engineTorque: 0 },
  { gear: 0, shiftRemaining: 0, shaftSpeed: 10, engineTorque: 0 },
  { gear: 1, shiftRemaining: 0, shaftSpeed: 0, engineTorque: 0, rotorSpeed: 10, clutchHeat: 0 }
]) {
  try { setPowertrainState(pt, bad); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError","TypeError"]
```

## See Also

See [`createMappedPowertrain`](createMappedPowertrain.md) to construct the controller and [`advancePowertrain`](advancePowertrain.md) to evolve its state.

[`createMappedPowertrain`](createMappedPowertrain.md) · [`advancePowertrain`](advancePowertrain.md) · [`previewPowertrain`](previewPowertrain.md) · [`setVehicleState`](setVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L258`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-powertrain.ts#L258)

<!-- END GENERATED -->
