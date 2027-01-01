[PhysJS Reference](../../index.md) / [Vehicles](index.md) / advancePowertrain

# advancePowertrain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:454`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-powertrain.ts#L454)

**Usage**

```ts
advancePowertrain(powertrain, input, dt)
```

`advancePowertrain(powertrain, input, dt)` runs `previewPowertrain(powertrain, input, dt)`, commits the resulting `state` onto `powertrain.state`, and returns the full `PowertrainTelemetry` for that step.

## Import

```ts
import { advancePowertrain } from '@danielsimonjr/physjs';
```

## Details

- Calls `previewPowertrain(p, input, dt)` directly and assigns `p.state = result.state`, so all validation rules, gear-shift hysteresis, CVT interpolation, and physical clutch equations are identical to `previewPowertrain`.
- Useful for driving standalone powertrains—for example feeding torque into a tracked vehicle carrier or a custom driveline test stand—across successive fixed timesteps.
- Because `previewPowertrain` validates all inputs before returning, an invalid call throws without mutating `powertrain.state`.

### TypeScript signatures

```ts
function advancePowertrain(p: MappedPowertrain, input: PowertrainInput, dt: number): PowertrainTelemetry
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { advancePowertrain, createMappedPowertrain, previewPowertrain } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance a stepped automatic across two steps and observe the automatic upshift and its torque interruption (`engagement` 0).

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
const s1 = advancePowertrain(pt, { speed: 35, throttle: 1, gear: 'auto' }, 0.05);
const s2 = advancePowertrain(pt, { speed: 35, throttle: 1, gear: 'auto' }, 0.05);
assert.equal(s1.gear, 1);
assert.equal(s2.gear, 2);
assert.equal(s2.shifted, true);
assert.equal(s2.engagement, 0);
assert.equal(pt.state.gear, 2);
console.log(s1.gear, s2.gear, s2.shifted, s2.engagement);
```
**Out[1]=**
```text
1 2 true 0
```

### Scope

Advance a physical clutch powertrain across steps to accumulate `clutchHeat` and spin down slip.

**In[2]:=**
```ts
const pt = createMappedPowertrain({
  torqueCurve: [[800, 120], [5000, 200]],
  gears: [3.0],
  reverseRatio: 3.0,
  finalDrive: 3.5,
  efficiency: 0.92,
  drivetrainInertia: 0.25,
  outputInertia: 3.0,
  automatic: {
    closedThrottle: [[800, -10], [5000, -40]],
    shiftBands: [[1000, 4500]],
    clutchTorque: 250,
    initialSpeed: 180
  }
});
const a = advancePowertrain(pt, { speed: 6, throttle: 0.6, gear: 1 }, 0.02);
const b = advancePowertrain(pt, { speed: 8, throttle: 0.6, gear: 1 }, 0.02);
assert.ok(a.slipWork > 0);
assert.ok(pt.state.clutchHeat >= a.slipWork);
assert.ok(b.state.rotorSpeed < 180);
console.log(a.slipWork > 0, pt.state.clutchHeat >= a.slipWork, b.state.rotorSpeed < 180);
```
**Out[2]=**
```text
true true true
```

### Properties and Relations

`advancePowertrain` returns the exact telemetry produced by `previewPowertrain` and updates `powertrain.state` to match `result.state`.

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
const pre = previewPowertrain(pt, { speed: 12, throttle: 0.7, gear: 1 }, 0.02);
const adv = advancePowertrain(pt, { speed: 12, throttle: 0.7, gear: 1 }, 0.02);
assert.deepEqual(adv, pre);
assert.equal(pt.state, adv.state);
assert.equal(Number(adv.state.shaftSpeed.toFixed(2)), 145.92);
console.log(adv.gear, Number(adv.state.shaftSpeed.toFixed(2)), pt.state === adv.state);
```
**Out[3]=**
```text
1 145.92 true
```

### Possible Issues

An invalid step leaves `powertrain.state` unchanged.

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
const before = pt.state;
let errName = '';
try {
  advancePowertrain(pt, { speed: 10, throttle: 0.5, gear: 99 }, 0.02);
} catch (e) {
  errName = e.name;
}
assert.equal(errName, 'RangeError');
assert.equal(pt.state, before);
console.log(errName, pt.state === before);
```
**Out[4]=**
```text
RangeError true
```

## See Also

See [`previewPowertrain`](previewPowertrain.md) for a non-mutating evaluation and [`setPowertrainState`](setPowertrainState.md) to restore saved states.

[`previewPowertrain`](previewPowertrain.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`setPowertrainState`](setPowertrainState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L454`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-powertrain.ts#L454)

<!-- END GENERATED -->
