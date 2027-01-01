[PhysJS Reference](../../index.md) / [Vehicles](index.md) / previewPowertrain

# previewPowertrain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:332`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-powertrain.ts#L332)

**Usage**

```ts
previewPowertrain(powertrain, input, dt)
```

`previewPowertrain(powertrain, input, dt)` computes one synchronization step of a `MappedPowertrain`—including gear shifting, CVT variator ratio, engine map interpolation, power cutoff, and physical clutch impulse/slip work—without mutating `powertrain.state`.

## Import

```ts
import { previewPowertrain } from '@danielsimonjr/physjs';
```

## Details

- Accepts `input = { speed, throttle, gear, clutch? }` where `speed` is the signed output shaft speed (rad/s after final reduction), `throttle` is in `[0, 1]`, `gear` is `"auto"` or an integer in `[-1, gears.length]` (`-1` reverse, `0` neutral), and optional `clutch` in `[0, 1]` (allowed only when `clutchTorque` is configured, default `1`). Requires positive `dt`.
- In `"auto"` mode, shifts at most one stepped gear per call based on the previous `shaftSpeed` RPM against `shiftBands[gear - 1]` (staying in gear while `shiftRemaining > 0`, and returning to gear 1 from neutral/reverse). Shifting between two nonzero gears starts a `shiftTime` interruption, scaling `engagement = pressure * (1 - min(1, wait / dt))`.
- Samples `closedThrottle` and `torqueCurve` at the previous `rotorSpeed ?? shaftSpeed` RPM (a negative speed reads as 0; the sample point is clamped to `maxRpm ?? lastKnot`) and linearly blends the two with `throttle`. Only when `maxPower` is set, full-throttle torque is also capped at `maxPower / speed`, and positive full-throttle torque is cut at or above `maxRpm ?? lastKnot`.
- In massless mode, transmits `inputTorque = engagement * previousEngineTorque` and `outputTorque = inputTorque * ratio * efficiency` (`slipWork = 0`). In physical clutch mode, solves the constrained clutch impulse against `drivetrainInertia` and reflected `outputInertia` (selecting passive back-drive efficiency `1/efficiency` or `1` when `work < 0`), reporting `slipWork` and `gearLoss` in the telemetry, and updated `rotorSpeed`/`clutchHeat` in the returned detached `state`.

### TypeScript signatures

```ts
function previewPowertrain(p: MappedPowertrain, input: PowertrainInput, dt: number): PowertrainTelemetry
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMappedPowertrain, previewPowertrain } from '@danielsimonjr/physjs';
```

### Basic Examples

Preview a synchronization step and confirm `powertrain.state` remains untouched.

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
const before = pt.state;
const t = previewPowertrain(pt, { speed: 10, throttle: 1, gear: 'auto' }, 0.05);
assert.equal(pt.state, before);
assert.equal(t.gear, 1);
assert.ok(Math.abs(t.ratio - 3.2 * 3.8) < 1e-12);
assert.equal(t.engineTorque, 120);
assert.equal(t.state.engineTorque, 120);
console.log(t.gear, Number(t.ratio.toFixed(2)), t.engineTorque, pt.state.engineTorque);
```
**Out[1]=**
```text
1 12.16 120 0
```

### Scope

Preview a physical clutch engagement and inspect flywheel deceleration, `slipWork`, and `gearLoss`.

**In[2]:=**
```ts
const pt = createMappedPowertrain({
  torqueCurve: [[800, 120], [5000, 200]],
  gears: [3.0],
  reverseRatio: 3.0,
  finalDrive: 3.5,
  efficiency: 0.9,
  drivetrainInertia: 0.25,
  outputInertia: 4.0,
  automatic: {
    closedThrottle: [[800, -10], [5000, -40]],
    shiftBands: [[1000, 4500]],
    clutchTorque: 200,
    initialSpeed: 200
  }
});
const t = previewPowertrain(pt, { speed: 5, throttle: 0.5, gear: 1, clutch: 0.8 }, 0.02);
assert.equal(t.engagement, 0.8);
assert.ok(t.inputTorque > 0 && t.inputTorque <= 160 + 1e-9);
assert.ok(t.slipWork > 0 && t.gearLoss > 0);
assert.equal(pt.state.clutchHeat, 0);
assert.ok(t.state.clutchHeat > 0);
assert.ok(t.state.rotorSpeed < 200);
console.log(t.engagement, t.slipWork > 0, t.gearLoss > 0, pt.state.clutchHeat);
```
**Out[2]=**
```text
0.8 true true 0
```

### Properties and Relations

With a CVT, the variator reduction interpolates harmonically (`1 / ((1-p)/start + p/end)`) across `[startSpeed, endSpeed]`.

**In[3]:=**
```ts
const cvt = createMappedPowertrain({
  torqueCurve: [[800, 100], [5000, 160]],
  gears: [2.0],
  reverseRatio: 2.0,
  finalDrive: 4.0,
  efficiency: 0.9,
  automatic: {
    closedThrottle: [[800, -5], [5000, -25]],
    cvt: { startSpeed: 20, endSpeed: 100, endReduction: 0.5 }
  }
});
const mid = previewPowertrain(cvt, { speed: 15, throttle: 0.5, gear: 'auto' }, 0.02);
// gearbox output speed = 15 * 4 = 60 -> progress = 0.5 -> reduction = 1 / (0.5/2 + 0.5/0.5) = 0.8
assert.equal(mid.cvt.speed, 60);
assert.equal(mid.cvt.progress, 0.5);
assert.ok(Math.abs(mid.cvt.reduction - 0.8) < 1e-12);
console.log(mid.cvt.speed, mid.cvt.progress, Number(mid.cvt.reduction.toFixed(4)));
```
**Out[3]=**
```text
60 0.5 0.8
```

### Possible Issues

Passing `clutch` on a massless powertrain, throttle outside `[0, 1]`, or non-positive `dt` throws `RangeError`.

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
for (const fn of [
  () => previewPowertrain(pt, { speed: 0, throttle: 0.5, gear: 1, clutch: 0.5 }, 0.02),
  () => previewPowertrain(pt, { speed: 0, throttle: 1.5, gear: 1 }, 0.02),
  () => previewPowertrain(pt, { speed: 0, throttle: 0.5, gear: 1 }, 0)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`advancePowertrain`](advancePowertrain.md) to commit the previewed state, and [`createMappedPowertrain`](createMappedPowertrain.md) to configure curves and clutches.

[`advancePowertrain`](advancePowertrain.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`setPowertrainState`](setPowertrainState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L332`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-powertrain.ts#L332)

<!-- END GENERATED -->
