[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / hydraulicMachineResponse

# hydraulicMachineResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-machine.ts:81`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-machine.ts#L81)

**Usage**

```ts
hydraulicMachineResponse(options, speed, pressureDrop)
```

`hydraulicMachineResponse(options, speed, pressureDrop)` computes the steady-state flow, internal leakage, shaft reaction torque, and power balance of an ideal reversible hydraulic pump/motor at relative shaft speed `speed` (rad/s) and local-port-minus-tank pressure `pressureDrop` (Pa).

## Import

```ts
import { hydraulicMachineResponse } from '@danielsimonjr/physjs';
```

## Details

- `options` takes strictly positive `displacement` (m^3/rad), optional `setting` in `[-1, 1]` (default `1`, scaling effective displacement `D = displacement * setting`), optional non-negative `leakage` (m^3/(s.Pa), default `0`), and optional non-negative `damping` (N.m.s/rad, default `0`). Unknown keys throw `TypeError`; `|setting| > 1` throws `RangeError('machine setting out of range')`.
- Computes `leakageFlow = leakage * pressureDrop`, net flow into the rail `flow = D * speed - leakageFlow` (m^3/s), and rotor reaction torque `torque = -D * pressureDrop - damping * speed` (N.m, along the hinge axis).
- Powers (W) are `shaftPower = -torque * speed`, `hydraulicPower = pressureDrop * flow`, `leakagePower = leakageFlow * pressureDrop`, and `dragPower = damping * speed^2`, satisfying `shaftPower = hydraulicPower + leakagePower + dragPower` identically.
- Pure function with no state mutation. Non-finite `speed`, `pressureDrop`, or overflowed output throws `RangeError` (`RangeError('nonfinite hydraulic machine response')`).

### TypeScript signatures

```ts
function hydraulicMachineResponse(options: HydraulicMachineOptions, speed: number, pressureDrop: number): HydraulicMachineReport
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { hydraulicMachineResponse } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate a pump at `100` rad/s against a `5e6` Pa pressure drop and verify flow, torque, and powers.

**In[1]:=**
```ts
const port = { displacement: 4e-6, leakage: 5e-12, damping: 0.02 };
const pump = hydraulicMachineResponse(port, 100, 5e6);
assert.ok(Math.abs(pump.flow - 0.000375) < 1e-12);
assert.ok(Math.abs(pump.leakageFlow - 0.000025) < 1e-12);
assert.ok(Math.abs(pump.torque - (-22)) < 1e-12);
assert.ok(Math.abs(pump.shaftPower - 2200) < 1e-9);
assert.ok(Math.abs(pump.hydraulicPower - 1875) < 1e-9);
console.log(pump.flow.toFixed(6), pump.torque, pump.shaftPower, pump.hydraulicPower);
```
**Out[1]=**
```text
0.000375 -22 2200 1874.9999999999998
```

### Scope

A negative `setting` reverses effective displacement, while `setting: 0` displaces zero oil leaving only leakage and viscous drag.

**In[2]:=**
```ts
const port = { displacement: 4e-6, leakage: 5e-12, damping: 0.02 };
const rev = hydraulicMachineResponse({ ...port, setting: -0.5 }, 100, 0);
const idle = hydraulicMachineResponse({ ...port, setting: 0 }, 100, 5e6);
assert.ok(Math.abs(rev.displacement - (-2e-6)) < 1e-15);
assert.ok(Math.abs(rev.flow - (-0.0002)) < 1e-12);
assert.equal(idle.displacement, 0);
assert.ok(Math.abs(idle.flow - (-0.000025)) < 1e-12);
assert.equal(idle.torque, -2);
console.log(rev.flow, idle.flow, idle.torque);
```
**Out[2]=**
```text
-0.00019999999999999998 -0.000024999999999999998 -2
```

### Properties and Relations

The energy balance `shaftPower === hydraulicPower + leakagePower + dragPower` holds across pumping and motoring quadrants.

**In[3]:=**
```ts
const port = { displacement: 4e-6, leakage: 5e-12, damping: 0.02 };
const diffs = [[100, 5e6], [-100, 5e6], [-100, -3e6]].map(([w, dp]) => {
  const m = hydraulicMachineResponse(port, w, dp);
  return Math.abs(m.shaftPower - (m.hydraulicPower + m.leakagePower + m.dragPower));
});
assert.equal(diffs.every((d) => d < 1e-9), true);
console.log(diffs.length, diffs.every((d) => d < 1e-9));
```
**Out[3]=**
```text
3 true
```

### Possible Issues

Unknown option keys, `|setting| > 1`, non-positive `displacement`, and non-finite inputs or overflows throw.

**In[4]:=**
```ts
const errs = [];
for (const fn of [
  () => hydraulicMachineResponse({ displacement: 4e-6, slip: 1 }, 100, 5e6),
  () => hydraulicMachineResponse({ displacement: 4e-6, setting: 1.1 }, 100, 5e6),
  () => hydraulicMachineResponse({ displacement: 0 }, 100, 5e6),
  () => hydraulicMachineResponse({ displacement: 1e300 }, 1e300, 0),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.equal(errs[0].startsWith('TypeError:'), true);
assert.equal(errs[1], 'RangeError: machine setting out of range');
assert.equal(errs[2].startsWith('RangeError:'), true);
assert.equal(errs[3], 'RangeError: nonfinite hydraulic machine response');
console.log(errs.length, errs[1], '|', errs[3]);
```
**Out[4]=**
```text
4 RangeError: machine setting out of range | RangeError: nonfinite hydraulic machine response
```

## See Also

See [`stepHydraulicNetwork`](stepHydraulicNetwork.md), [`stepHydraulicWorld`](stepHydraulicWorld.md), and [`stepScenarioHydraulics`](stepScenarioHydraulics.md) for stepping rotary machines coupled to a rail.

[`stepHydraulicNetwork`](stepHydraulicNetwork.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md) · [`stepScenarioHydraulics`](stepScenarioHydraulics.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-machine.ts#L81`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-machine.ts#L81)

<!-- END GENERATED -->
