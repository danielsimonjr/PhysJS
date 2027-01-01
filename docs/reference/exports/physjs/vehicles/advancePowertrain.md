[PhysJS Reference](../../index.md) / [Vehicles](index.md) / advancePowertrain

# advancePowertrain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:454`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/vehicle-powertrain.ts#L454)

**Usage**

```ts
advancePowertrain(p, input, dt)
```

Advance a standalone transmission, for example at a tracked vehicle's carrier.

## Import

```ts
import { advancePowertrain } from '@danielsimonjr/physjs';
```

## Details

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

Advance the mapped drive in first gear and read the new engine torque.

**In[1]:=**
```ts
const drive = createMappedPowertrain({
  torqueCurve: [[0, 100], [1000, 100]],
  gears: [4],
  reverseRatio: 3,
  finalDrive: 1,
  efficiency: 1,
  automatic: { closedThrottle: [[0, 0], [1000, 0]], shiftBands: [[0, 800]], maxRpm: 1000 },
});

const before = drive.state;
const report = advancePowertrain(drive, { speed: 0, throttle: 1, gear: 1 }, 0.01);
assert.notEqual(drive.state, before);
assert.equal(drive.state, report.state);
const result = { gear: report.gear, engineTorque: report.engineTorque };
assert.deepEqual(result, { gear: 1, engineTorque: 100 });
console.log(JSON.stringify(result));
```
**Out[1]=**
```text
{"gear":1,"engineTorque":100}
```

### Scope

Select neutral and check the output torque.

**In[2]:=**
```ts
const drive = createMappedPowertrain({
  torqueCurve: [[0, 100], [1000, 100]],
  gears: [4],
  reverseRatio: 3,
  finalDrive: 1,
  efficiency: 1,
  automatic: { closedThrottle: [[0, 0], [1000, 0]], shiftBands: [[0, 800]], maxRpm: 1000 },
});

advancePowertrain(drive, { speed: 0, throttle: 1, gear: 1 }, 0.01);
const neutral = advancePowertrain(drive, { speed: 0, throttle: 1, gear: 0 }, 0.01);
const result = { gear: neutral.gear, outputTorque: neutral.outputTorque };
assert.deepEqual(result, { gear: 0, outputTorque: 0 });
console.log(JSON.stringify(result));
```
**Out[2]=**
```text
{"gear":0,"outputTorque":0}
```

### Properties and Relations

Reduce the throttle by half and preview the advance. The output torque still uses the preceding engine torque and the gear ratio of 4.

**In[3]:=**
```ts
const drive = createMappedPowertrain({
  torqueCurve: [[0, 100], [1000, 100]],
  gears: [4],
  reverseRatio: 3,
  finalDrive: 1,
  efficiency: 1,
  automatic: { closedThrottle: [[0, 0], [1000, 0]], shiftBands: [[0, 800]], maxRpm: 1000 },
});

advancePowertrain(drive, { speed: 0, throttle: 1, gear: 1 }, 0.01);
const before = drive.state;
assert.equal(before.engineTorque, 100);
const input = { speed: 0, throttle: 0.5, gear: 1 };
const preview = previewPowertrain(drive, input, 0.01);
assert.equal(drive.state, before);
const actual = advancePowertrain(drive, input, 0.01);
assert.deepEqual(actual, preview);
assert.equal(drive.state, actual.state);
const torques = { engine: actual.engineTorque, output: actual.outputTorque };
assert.deepEqual(torques, { engine: 50, output: 400 });
console.log(JSON.stringify(torques));
```
**Out[3]=**
```text
{"engine":50,"output":400}
```

## See Also

[`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTState`](CVTState.md) · [`CVTTransmissionOptions`](CVTTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L454`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/vehicle-powertrain.ts#L454)

<!-- END GENERATED -->
