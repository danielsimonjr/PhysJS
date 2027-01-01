[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / hydraulicResponse

# hydraulicResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:336`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L336)

**Usage**

```ts
hydraulicResponse(options, state, motion)
```

`hydraulicResponse(options, state, motion)` evaluates the instantaneous axial force, cushion force, valve flows, chamber pressure rates, relief discharges, relief power, and spool rate of a double-acting differential hydraulic cylinder.

## Import

```ts
import { hydraulicResponse } from '@danielsimonjr/physjs';
```

## Details

- Pure function over plain `{ options, state, motion }`. Force (N) is `area_p * p[0] - area_r * p[1] - damping * speed + cushion`, where `area_p = pi * bore^2 / 4` and `area_r = pi * (bore^2 - rod^2) / 4` (defaults: `bore = 0.08` m, `rod = 0.035` m, `damping = 1e5` N.s/m). Positive force extends the cylinder.
- Chamber depths are `lengths[0] + stroke` (piston) and `lengths[1] - stroke` (rod) (default `[0.15, 0.15]` m). When either depth is at or below `cushion[0]` (default `0.008` m), the end cushion adds `±cushion[1] * (clearance - depth) - cushion[2] * speed` (defaults `1e7` N/m, `5e3` N.s/m). `2 * clearance >= lengths[0] + lengths[1]` throws `RangeError('overlapping hydraulic cushions')`.
- Valve flows (m^3/s) follow `flow(dp) = k * dp / sqrt(max(|dp|, transition))` where `k = 0` inside `|spool| < deadZone` (default `1e-6`) and `k = (ratedFlow / sqrt(ratedPressure)) * |spool|` otherwise (defaults: `ratedFlow = 4e-4` m^3/s, `ratedPressure = 3.5e6` Pa, `transition = 2e5` Pa, `frequency = 35` Hz). `spool >= 0` connects supply to piston and tank to rod; `spool < 0` swaps them. With `options.throttle`, `state.pressures` has 3 entries and a third line flow and rate are appended.
- Chamber pressure rates (Pa/s) are `(flows[0] - area_p * speed - reliefFlows[0]) / compliance[0]` and `(-flows[1] + area_r * speed - reliefFlows[1]) / compliance[1]`, where `compliance[i] = depth[i] * area[i] * (1/oil + 1/wall) + hoses[i] * (1/oil + 1/hose)` (default `bulk = [1.5e9, 1.5e8, 3.15e10]` Pa, `hoses = [3.14e-5, 7.85e-5]` m^3). `spoolRate = (clamp(command, -1, 1) - spool) * 2 * pi * frequency`.
- Validation rejects unknown keys (`TypeError`), `supply <= tank` or `rod >= bore` (`RangeError`), `|spool| > 1` (`RangeError('valve spool out of range')`), wrong `pressures` length (2, or 3 with `throttle`), and non-positive chamber volume.

### TypeScript signatures

```ts
function hydraulicResponse(options: HydraulicOptions, state: HydraulicState, motion: HydraulicMotion): { force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; cavitating?: boolean[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { hydraulicResponse, stepHydraulicActuator } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate half-open metering (`spool = 0.5`), verifying the orifice flow law, the spool rate, and a zero cushion force.

**In[1]:=**
```ts
const pump = { supply: 12e6, tank: 1e5 };
const r = hydraulicResponse(pump, { spool: 0.5, pressures: [3.3e6, 4.4e6] }, { stroke: 0.02, speed: 0.05, command: 0.75 });
const k = (0.0004 / Math.sqrt(3.5e6)) * 0.5;
const expectedQ0 = (k * (12e6 - 3.3e6)) / Math.sqrt(Math.max(12e6 - 3.3e6, 2e5));
const expectedSpoolRate = (0.75 - 0.5) * 2 * Math.PI * 35;
assert.ok(Math.abs(r.flows[0] - expectedQ0) < 1e-12);
assert.ok(Math.abs(r.spoolRate - expectedSpoolRate) < 1e-9);
assert.equal(r.cushion, 0);
console.log(r.force.toFixed(2), r.flows[0].toFixed(6), r.spoolRate.toFixed(4));
```
**Out[1]=**
```text
-6295.91 0.000315 54.9779
```

### Scope

Evaluate independent relief valves and a third `throttle` line pressure.

**In[2]:=**
```ts
const rRelief = hydraulicResponse(
  { supply: 12e6, tank: 1e5, relief: { piston: { crackingPressure: 4.9e6, conductance: 2.5e-10 }, rod: { crackingPressure: 5.9e6, conductance: 2.5e-10 } } },
  { spool: 0, pressures: [6e6, 7e6] },
  { stroke: 0, speed: 0, command: 0 }
);
const rThree = hydraulicResponse(
  { supply: 12e6, tank: 1e5, throttle: { volume: 4.71e-5 } },
  { spool: 0.75, pressures: [9e6, 99000, 6e6] },
  { stroke: 0, speed: 0, command: 0.75 }
);
assert.ok(Math.abs(rRelief.reliefPower - 3200) < 1e-9);
assert.equal(rThree.flows.length, 3);
assert.equal(rThree.pressureRates.length, 3);
console.log(rRelief.reliefPower, rThree.flows.length, rThree.pressureRates.length);
```
**Out[2]=**
```text
3200 3 3
```

### Properties and Relations

Over a small timestep, `stepHydraulicActuator` satisfies the backward-Euler relation `next.pressures - state.pressures ≈ dt * hydraulicResponse(options, next, motion).pressureRates`.

**In[3]:=**
```ts
const options = { supply: 12e6, tank: 1e5, throttle: { volume: 4.71e-5 } };
const state = { spool: 0.4, pressures: [12.05e6, 99000, 4000] };
const motion = { stroke: 0.02, speed: 0, command: 0.4 };
const { next } = stepHydraulicActuator(options, state, motion, 1e-5);
const { pressureRates } = hydraulicResponse(options, next, motion);
const maxErr = Math.max(...next.pressures.map((p, i) => Math.abs(p - state.pressures[i] - 1e-5 * pressureRates[i])));
assert.ok(maxErr < 1e-3);
console.log(maxErr < 1e-3, next.pressures.length);
```
**Out[3]=**
```text
true 3
```

### Possible Issues

Invalid reservoir ordering, out-of-range spool, overlapping cushions, and collapsed chamber depths throw `RangeError`.

**In[4]:=**
```ts
const pump = { supply: 12e6, tank: 1e5 };
const errs = [];
for (const fn of [
  () => hydraulicResponse({ supply: 1e5, tank: 1e5 }, { spool: 0, pressures: [1e6, 1e6] }, { stroke: 0, speed: 0, command: 0 }),
  () => hydraulicResponse(pump, { spool: 2, pressures: [1e6, 1e6] }, { stroke: 0, speed: 0, command: 0 }),
  () => hydraulicResponse({ ...pump, cushion: [0.15, 0, 0] }, { spool: 0, pressures: [1e6, 1e6] }, { stroke: 0, speed: 0, command: 0 }),
  () => hydraulicResponse(pump, { spool: 0, pressures: [1e6, 1e6] }, { stroke: -0.15, speed: 0, command: 0 }),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.equal(errs[0], 'RangeError: expected supply above tank and rod smaller than bore');
assert.equal(errs[1], 'RangeError: valve spool out of range');
assert.equal(errs[2], 'RangeError: overlapping hydraulic cushions');
assert.equal(errs[3].startsWith('RangeError: chamber volume'), true);
console.log(errs.length, errs[2]);
```
**Out[4]=**
```text
4 RangeError: overlapping hydraulic cushions
```

## See Also

See [`stepHydraulicActuator`](stepHydraulicActuator.md) and [`applyHydraulicActuator`](applyHydraulicActuator.md) for backward-Euler stepping, [`stepHydraulicNetwork`](stepHydraulicNetwork.md) for multi-cylinder networks, and [`getHydraulicMotion`](getHydraulicMotion.md) for sampling pin kinematics.

[`stepHydraulicActuator`](stepHydraulicActuator.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`stepHydraulicNetwork`](stepHydraulicNetwork.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L336`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L336)

<!-- END GENERATED -->
