[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepHydraulicNetwork

# stepHydraulicNetwork

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:471`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulics.ts#L471)

**Usage**

```ts
stepHydraulicNetwork(cylinders, links, dt, rail?, machines?)
```

`stepHydraulicNetwork(cylinders, links, dt, rail?, machines?)` solves a simultaneous implicit backward-Euler step over a network of hydraulic cylinders, passive chamber-to-chamber links, an optional common supply rail (with optional distributed hose), and optional rotary machines at prescribed motions.

## Import

```ts
import { stepHydraulicNetwork } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ results, links, rail? }`. Each `results[i]` re-evaluates `hydraulicResponse` at the converged end pressures (using the converged rail pressure as supply head when `rail` is present), adds `linkInflows` (2-element signed volume rates positive INTO each chamber, piston first, excluding internal rail valve deliveries) folded into `pressureRates`, and provides restart state `next = { spool, pressures }`.
- Passive `links` connect chambers addressed by zero-based drive index (`driveA`/`driveB`) and `'piston'`/`'rod'` (`chamberA`/`chamberB`) through an orifice scaled by `opening` in `[0, 1]`. Guarded Newton in `solveLinks` (up to 32 iterations) converges all coupled chamber and rail pressures simultaneously; each `links[k]` reports `{ pressureDrop, flow, power }` at the final pressures.
- When `rail` is provided, every cylinder's supply port connects to the rail node (reported in `rail.demandFlows` and `rail.demand`, not `linkInflows`), and all cylinders must agree on `supply` and `tank` pressures (`RangeError('all hydraulic rail cylinders must share supply and tank pressures')`). Retain `rail.next` with each `results[i].next`.
- Prescribed rotary `machines` (5th argument; requires `rail`, else `RangeError('hydraulic machines require a rail')`) inject their implicit linear-leakage inflow into the rail (or hose inlet when `port === 'inlet'`) and are reported in `rail.machines` and `rail.machineFlow`. An empty `cylinders` array is valid when `machines` or `rail.options.hose` is present and the rail specifies `supply` and `tank`.
- With no links and no rail, `results[i].next` matches `stepHydraulicActuator` identically. The other report fields differ: this function evaluates them at the end state, and `stepHydraulicActuator` evaluates them at the incoming state.

### TypeScript signatures

```ts
function stepHydraulicNetwork(cylinders: readonly HydraulicCircuit[], links: readonly HydraulicLink[], dt: number, rail?: HydraulicRailDrive, machines?: readonly HydraulicMachineMotion[]): { results: { force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; cavitating?: boolean[]; linkInflows: number[]; next: { spool: number; pressures: number[]; }; }[]; links: HydraulicLinkReport[]; rail?: HydraulicRailReport; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepHydraulicActuator, stepHydraulicNetwork } from '@danielsimonjr/physjs';
```

### Basic Examples

Link two charged piston chambers with shut directional valves and verify oil conservation and orifice flow balance.

**In[1]:=**
```ts
const pump = { supply: 12e6, tank: 1e5 };
const still = { stroke: 0, speed: 0, command: 0 };
const c = (p) => ({ options: pump, state: { spool: 0, pressures: [p, 8e6] }, motion: still });
const net = stepHydraulicNetwork([c(6.15e6), c(5.85e6)], [{ driveA: 0, chamberA: 'piston', driveB: 1, chamberB: 'piston' }], 0.005);
assert.ok(net.results[0].next.pressures[0] < 6.15e6 && net.results[1].next.pressures[0] > 5.85e6);
assert.equal(net.results[0].next.pressures[1], 8e6);
assert.ok(Math.abs(net.results[0].linkInflows[0] + net.results[1].linkInflows[0]) < 1e-15);
assert.ok(net.links[0].power > 0);
console.log(net.results[0].next.pressures[0].toFixed(0), net.results[1].next.pressures[0].toFixed(0), net.links[0].power.toFixed(2));
```
**Out[1]=**
```text
6004489 5995511 0.20
```

### Scope

Step a machine-only rail (empty `cylinders`) driven by a 2e-6 m^3/rad pump at 100 rad/s and verify exact rail pressure rise.

**In[2]:=**
```ts
const rail = { options: { supply: 12e6, tank: 1e5, volume: 4e-4, bulk: 2.5e8 }, state: { spool: 0, pressure: 8e6 }, command: 0 };
const net = stepHydraulicNetwork([], [], 0.002, rail, [{ options: { displacement: 2e-6 }, speed: 100 }]);
assert.ok(Math.abs(net.rail.next.pressure - 8.25e6) < 1e-6);
assert.ok(Math.abs(net.rail.machineFlow - 2e-4) < 1e-12);
assert.ok(Math.abs(net.rail.machines[0].torque - (-16.3)) < 1e-9);
console.log(net.rail.next.pressure, net.rail.machineFlow, net.rail.machines[0].torque.toFixed(1));
```
**Out[2]=**
```text
8250000 0.00019999999999999998 -16.3
```

### Properties and Relations

With no links and no rail, a single-cylinder network reproduces `stepHydraulicActuator` identically, including a 3-pressure `throttle` hose.

**In[3]:=**
```ts
const options = { supply: 12e6, tank: 1e5, throttle: { volume: 4.71e-5 } };
const state = { spool: 0.2, pressures: [9e6, 99e3, 5e6] };
const motion = { stroke: 0.02, speed: 0.01, command: -0.4 };
const net = stepHydraulicNetwork([{ options, state, motion }], [], 0.002);
const single = stepHydraulicActuator(options, state, motion, 0.002);
assert.deepEqual(net.results[0].next, single.next);
assert.deepEqual(net.results[0].linkInflows, [0, 0]);
assert.equal('rail' in net, false);
console.log(net.results[0].next.pressures.length, 'rail' in net);
```
**Out[3]=**
```text
3 false
```

### Possible Issues

Passing machines without a rail, an empty network without machines/hose, a link that joins a chamber to itself, or mismatched cylinder supply pressures throws.

**In[4]:=**
```ts
const good = { options: { supply: 12e6, tank: 1e5 }, state: { spool: 0, pressures: [6e6, 6e6] }, motion: { stroke: 0, speed: 0, command: 0 } };
const errs = [];
for (const fn of [
  () => stepHydraulicNetwork([good], [], 0.001, undefined, [{}]),
  () => stepHydraulicNetwork([], [], 0.001),
  () => stepHydraulicNetwork([good], [{ driveA: 0, chamberA: 'piston', driveB: 0, chamberB: 'piston' }], 0.001),
  () => stepHydraulicNetwork([good, { ...good, options: { supply: 11e6, tank: 1e5 } }], [], 0.001, { options: { volume: 4e-4 }, state: { spool: 0, pressure: 8e6 }, command: 0 }),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'RangeError: hydraulic machines require a rail',
  'RangeError: expected hydraulic cylinders',
  'RangeError: hydraulic link needs distinct chambers',
  'RangeError: all hydraulic rail cylinders must share supply and tank pressures',
]);
console.log(errs.length, errs[3]);
```
**Out[4]=**
```text
4 RangeError: all hydraulic rail cylinders must share supply and tank pressures
```

## See Also

See [`stepHydraulicActuator`](stepHydraulicActuator.md) for a single isolated cylinder, [`stepHydraulicWorld`](stepHydraulicWorld.md) for rigid-body coupling, [`hydraulicMachineResponse`](hydraulicMachineResponse.md) for rotary machines, and [`hydraulicHoseProperties`](hydraulicHoseProperties.md) for distributed rail hoses.

[`stepHydraulicActuator`](stepHydraulicActuator.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md) · [`hydraulicHoseProperties`](hydraulicHoseProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L471`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulics.ts#L471)

<!-- END GENERATED -->
