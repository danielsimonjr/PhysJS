[PhysJS Reference](../../index.md) / [Vehicles](index.md) / createMappedPowertrain

# createMappedPowertrain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:185`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-powertrain.ts#L185)

**Usage**

```ts
createMappedPowertrain(options)
```

`createMappedPowertrain(options)` validates and freezes a speed-mapped engine torque curve, automatic stepped or continuously variable transmission (CVT) configuration, and optional physical flywheel/clutch parameters, returning a reusable `MappedPowertrain` initialized in first gear.

## Import

```ts
import { createMappedPowertrain } from '@danielsimonjr/physjs';
```

## Details

- Requires strictly increasing non-negative `[rpm, torque]` tables (`>= 2` rows) for `torqueCurve` and `automatic.closedThrottle`, positive `gears`, `reverseRatio`, `finalDrive`, and `efficiency` in `[0, 1]`.
- For stepped automatics, `automatic.shiftBands` must supply one `[downshiftRpm, upshiftRpm]` pair (`down < up`) per forward gear. For CVTs (`automatic.cvt = { startSpeed, endSpeed, endReduction }`), `gears` must have length 1, `startSpeed < endSpeed`, `endReduction < gears[0]`, and `shiftBands` is omitted or empty (normalized to a frozen empty array).
- When `automatic.clutchTorque` is supplied, physical rotor mode is enabled and requires positive `drivetrainInertia`, positive `outputInertia`, and positive `efficiency`; `state` includes `rotorSpeed` (default `automatic.initialSpeed ?? 0`) and `clutchHeat: 0`. Supplying `initialSpeed`, `outputInertia`, or nonzero `drivetrainInertia` without `clutchTorque` throws `RangeError`.
- Initializes `state` frozen at `{ gear: 1, shiftRemaining: 0, shaftSpeed: 0, engineTorque: 0 }` (plus `rotorSpeed` and `clutchHeat` in physical mode). Rejects unknown option keys with `TypeError`.

### TypeScript signatures

```ts
function createMappedPowertrain(options: MappedPowertrainOptions | CVTPowertrainOptions): MappedPowertrain
function createMappedPowertrain(options: MappedPowertrainOptions): MappedPowertrain
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMappedPowertrain } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a 3-speed stepped automatic powertrain and inspect its frozen initial state.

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
assert.equal(pt.state.gear, 1);
assert.equal(pt.state.shiftRemaining, 0);
assert.equal(pt.state.shaftSpeed, 0);
assert.equal(Object.isFrozen(pt.options), true);
assert.equal(Object.isFrozen(pt.state), true);
assert.equal(pt.options.gears.length, 3);
console.log(pt.state.gear, pt.options.gears.length, Object.isFrozen(pt.state));
```
**Out[1]=**
```text
1 3 true
```

### Scope

Create a CVT powertrain or a physical-clutch powertrain with flywheel inertia and initial rotor speed.

**In[2]:=**
```ts
const cvt = createMappedPowertrain({
  torqueCurve: [[800, 100], [5000, 150]],
  gears: [2.6],
  reverseRatio: 2.8,
  finalDrive: 3.9,
  efficiency: 0.9,
  automatic: {
    closedThrottle: [[800, -5], [5000, -30]],
    cvt: { startSpeed: 10, endSpeed: 90, endReduction: 0.55 }
  }
});
const phys = createMappedPowertrain({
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
    clutchTorque: 350,
    initialSpeed: 100
  }
});
assert.equal(cvt.options.automatic.shiftBands.length, 0);
assert.equal(phys.state.rotorSpeed, 100);
assert.equal(phys.state.clutchHeat, 0);
console.log(cvt.options.automatic.shiftBands.length, phys.state.rotorSpeed, phys.state.clutchHeat);
```
**Out[2]=**
```text
0 100 0
```

### Properties and Relations

Mutating the caller's input arrays after creation does not alter the detached frozen powertrain options.

**In[3]:=**
```ts
const gears = [3.2, 1.8];
const curve = [[800, 100], [4000, 200]];
const pt = createMappedPowertrain({
  torqueCurve: curve,
  gears,
  reverseRatio: 3.0,
  finalDrive: 3.5,
  efficiency: 0.9,
  automatic: { closedThrottle: [[800, -5], [4000, -20]], shiftBands: [[1200, 3000], [1500, 3800]] }
});
gears[0] = 99;
curve[0][1] = 999;
assert.equal(pt.options.gears[0], 3.2);
assert.equal(pt.options.torqueCurve[0][1], 100);
console.log(pt.options.gears[0], pt.options.torqueCurve[0][1]);
```
**Out[3]=**
```text
3.2 100
```

### Possible Issues

Supplying `drivetrainInertia` without `clutchTorque`, mismatched `shiftBands` length, or non-increasing RPM throws `RangeError`.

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
const errs = [];
for (const opts of [
  { ...ptOpts, drivetrainInertia: 0.3 },
  { ...ptOpts, automatic: { ...ptOpts.automatic, shiftBands: [[1200, 3000]] } },
  { ...ptOpts, torqueCurve: [[3000, 150], [2000, 120]] }
]) {
  try { createMappedPowertrain(opts); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`previewPowertrain`](previewPowertrain.md) and [`advancePowertrain`](advancePowertrain.md) to evaluate and step the powertrain, and [`setPowertrainState`](setPowertrainState.md) to restore snapshots.

[`previewPowertrain`](previewPowertrain.md) · [`advancePowertrain`](advancePowertrain.md) · [`setPowertrainState`](setPowertrainState.md) · [`createVehicle`](createVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L185`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-powertrain.ts#L185)

<!-- END GENERATED -->
