[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepHydraulicActuator

# stepHydraulicActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:346`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L346)

**Usage**

```ts
stepHydraulicActuator(options, state, motion, dt)
```

`stepHydraulicActuator(options, state, motion, dt)` advances a single hydraulic cylinder's valve spool and chamber pressures by one implicit backward-Euler step `dt` (s) at prescribed `motion`, returning the start-of-step `hydraulicResponse` plus a fresh restart state `next`.

## Import

```ts
import { stepHydraulicActuator } from '@danielsimonjr/physjs';
```

## Details

- Advances `next.spool` first via first-order lag toward `clamp(command, -1, 1)` at rate `2 * pi * frequency`: `fraction = 1 / (1 + 1 / (dt * rate))` for default `spoolIntegration: 'implicit'`, or `-Math.expm1(-dt * rate)` for `'exact'`. The returned report fields (`force`, `flows`, `reliefFlows`, `pressureRates`, `spoolRate`) reflect the incoming `state`.
- Solves each chamber's implicit backward-Euler pressure balance analytically via `equilibrate`, incorporating swept piston/rod volume flows, the monotone square-root/linear orifice law at the updated spool, and any linear relief-valve venting above `tank + crackingPressure` without overshoot.
- When `options.throttle` is present, advances the third delivery-line pressure `next.pressures[2]` implicitly toward `next.pressures[0]` using the valve source flow and line compliance.
- Pure function returning fresh arrays (`next = { spool, pressures }`) with no aliasing to `state`. Validates `dt > 0`, `options`, `state`, and `motion` before solving.

### TypeScript signatures

```ts
function stepHydraulicActuator(options: HydraulicOptions, state: HydraulicState, motion: HydraulicMotion, dt: number): { force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; cavitating?: boolean[]; next: { spool: number; pressures: number[]; }; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { hydraulicResponse, stepHydraulicActuator } from '@danielsimonjr/physjs';
```

### Basic Examples

Step an open cylinder (`spool = 0.75`) for 1 ms and verify the start-of-step report matches `hydraulicResponse` while `next.pressures` advances.

**In[1]:=**
```ts
const options = { supply: 12e6, tank: 1e5 };
const state = { spool: 0.75, pressures: [3.3e6, 4.4e6] };
const motion = { stroke: 0, speed: 0, command: 0.75 };
const out = stepHydraulicActuator(options, state, motion, 0.001);
const now = hydraulicResponse(options, state, motion);
assert.equal(out.force, now.force);
assert.equal(out.next.spool, 0.75);
assert.ok(out.next.pressures[0] > state.pressures[0]);
assert.ok(out.next.pressures[1] < state.pressures[1]);
console.log(out.force.toFixed(2), out.next.pressures[0].toExponential(4), out.next.pressures[1].toExponential(4));
```
**Out[1]=**
```text
-1295.91 3.9029e+6 4.0805e+6
```

### Scope

Compare `'implicit'` and `'exact'` spool integration over 10 ms and verify implicit relief-valve decay on a closed cylinder.

**In[2]:=**
```ts
const pump = { supply: 12e6, tank: 1e5 };
const rate = 2 * Math.PI * 35;
const start = { spool: 0, pressures: [6e6, 6e6] };
const m = { stroke: 0, speed: 0, command: 0.75 };
const imp = stepHydraulicActuator(pump, start, m, 0.01);
const ex = stepHydraulicActuator({ ...pump, spoolIntegration: 'exact' }, start, m, 0.01);
const vented = stepHydraulicActuator({ ...pump, relief: { piston: { crackingPressure: 4.9e6, conductance: 2.5e-10 } } }, start, { stroke: 0, speed: 0, command: 0 }, 1);
assert.ok(Math.abs(imp.next.spool - 0.75 / (1 + 1 / (0.01 * rate))) < 1e-12);
assert.ok(Math.abs(ex.next.spool - 0.75 * -Math.expm1(-0.01 * rate)) < 1e-12);
assert.ok(vented.next.pressures[0] > 5e6 && vented.next.pressures[0] < 5.01e6);
assert.equal(vented.next.pressures[1], 6e6);
console.log(imp.next.spool.toFixed(4), ex.next.spool.toFixed(4), vented.next.pressures[0].toExponential(3));
```
**Out[2]=**
```text
0.5156 0.6668 5.003e+6
```

### Properties and Relations

For a 3-pressure throttle circuit, `next.pressures - state.pressures` equals `dt * hydraulicResponse(options, next, motion).pressureRates`.

**In[3]:=**
```ts
const options = { supply: 12e6, tank: 1e5, throttle: { volume: 4.71e-5 } };
const state = { spool: 0.4, pressures: [12.05e6, 99000, 4000] };
const motion = { stroke: 0.02, speed: 0, command: 0.4 };
const dt = 0.005;
const out = stepHydraulicActuator(options, state, motion, dt);
const rates = hydraulicResponse(options, out.next, motion).pressureRates;
const maxDrift = Math.max(...out.next.pressures.map((p, i) => Math.abs(p - state.pressures[i] - dt * rates[i])));
assert.equal(out.next.pressures.length, 3);
assert.ok(maxDrift < 1e-3);
console.log(out.next.pressures.length, maxDrift < 1e-3);
```
**Out[3]=**
```text
3 true
```

### Possible Issues

Non-positive `dt`, out-of-range spool, wrong pressure vector length, and unknown keys throw before solving.

**In[4]:=**
```ts
const opts = { supply: 12e6, tank: 1e5 };
const st = { spool: 0, pressures: [3.3e6, 4.4e6] };
const m = { stroke: 0, speed: 0, command: 0 };
const errs = [];
for (const fn of [
  () => stepHydraulicActuator(opts, st, m, 0),
  () => stepHydraulicActuator(opts, { spool: 1.1, pressures: [3.3e6, 4.4e6] }, m, 0.001),
  () => stepHydraulicActuator(opts, { spool: 0, pressures: [3.3e6] }, m, 0.001),
  () => stepHydraulicActuator(opts, st, { ...m, extra: 1 }, 0.001),
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError","TypeError"]
```

## See Also

See [`hydraulicResponse`](hydraulicResponse.md) for the instantaneous report without advancing state, [`applyHydraulicActuator`](applyHydraulicActuator.md) to sample body pins and queue loads, and [`stepHydraulicNetwork`](stepHydraulicNetwork.md) for multi-cylinder networks.

[`hydraulicResponse`](hydraulicResponse.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`stepHydraulicNetwork`](stepHydraulicNetwork.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L346`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L346)

<!-- END GENERATED -->
