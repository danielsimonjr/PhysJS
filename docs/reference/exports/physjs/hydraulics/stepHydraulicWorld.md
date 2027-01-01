[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepHydraulicWorld

# stepHydraulicWorld

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-step.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-step.ts#L62)

**Usage**

```ts
stepHydraulicWorld(world, drives, dt, options?)
```

`stepHydraulicWorld(world, drives, dt, options?)` advances hydraulic cylinders, optional passive links, optional common supply rail, optional reversible rotary machines, and the rigid `world` together in one coupled implicit Newton step, publishing only the converged trial.

## Import

```ts
import { stepHydraulicWorld } from '@danielsimonjr/physjs';
```

## Details

- Freezes each cylinder's start-of-step pin points and bore axis (`getHydraulicMotion`) and each rotary machine's hinge axis (`bindMachine`). Each trial clones `world`, queues equal-and-opposite pin forces (`±axis * f`) and shaft torques (`±axis * tau`) on `'dynamic'` bodies only, advances the trial once by `dt` via `options.advance` (default `step`), samples end kinematics, and evaluates `stepHydraulicNetwork`.
- Damped finite-difference Newton iterates up to `maxIterations` (default `16`) until axial force mismatch is `<= forceTolerance` (default `1e-7` N) and shaft torque mismatch is `<= torqueTolerance` (default `1e-9` N.m), backtracking line search down to `2^-20`. Failed or rejected solves never mutate `world` or consume pending loads, targets, or fluid states.
- Rejects non-synchronous custom steppers (`RangeError('expected one synchronous rigid step')`), overtravelled chambers including swept closest-approach through full compression (`RangeError('hydraulic chamber travel exceeded')`), rotary shaft travel `>= pi` rad in one step (`RangeError('hydraulic shaft travel must stay below half a turn per step')`), disabled bodies, and machines without a rail.
- Returns `{ iterations, evaluations, residual, results, links, rail?, machines?, torqueResidual? }`. Each `results[i]` extends the network report with `stroke`, `speed` (pin travel / `dt`), `terminalSpeed`, and `forceOnB`; input `drive.state` objects are never mutated, so retain `results[i].next` (and `rail.next`) for subsequent steps.

### TypeScript signatures

```ts
function stepHydraulicWorld(world: World, drives: readonly HydraulicDrive[], dt: number, options?: HydraulicSolveOptions): { iterations: number; evaluations: number; residual: number; machines?: { speed: number; displacement: number; pressureDrop: number; flow: number; leakageFlow: number; torque: number; shaftPower: number; hydraulicPower: number; leakagePower: number; dragPower: number; appliedTorque: number; torqueOnB: number[]; terminalSpeed: number; }[]; torqueResidual?: number; results: { force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; cavitating?: boolean[]; linkInflows: number[]; next: { spool: number; pressures: number[]; }; stroke: number; speed: number; terminalSpeed: number; forceOnB: number[]; }[]; links: HydraulicLinkReport[]; rail?: HydraulicRailReport; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, applyForce, checksum, createWorld, getAngularVelocity, getLinearVelocity, setKinematicTarget, stepHydraulicWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Couple two stiff cylinders pushing a shared 10 kg carriage with a 500 N external load and verify impulse balance and convergence within `1e-7` N.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(w, { type: 'static' });
const carriage = addBody(w, { type: 'dynamic', mass: 10, inertia: [1], position: [0.5, 0], linearVelocity: [0.1, 0] });
applyForce(w, carriage, [500, 0]);
const pins = { bodyA: base, bodyB: carriage, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5 };
const drives = [6e6, 7e6].map((p) => ({
  attachment: pins,
  options: { supply: 12e6, tank: 1e5, rod: 0, damping: 1e5, relief: { piston: { crackingPressure: 4.9e6, conductance: 1e-10 } } },
  state: { spool: 0, pressures: [p, 3e6] },
  command: 0,
}));
const out = stepHydraulicWorld(w, drives, 0.01);
const v = getLinearVelocity(w, carriage)[0];
const impulseErr = Math.abs(10 * (v - 0.1) - 0.01 * (500 + out.results[0].force + out.results[1].force));
assert.ok(out.residual <= 1e-7);
assert.ok(impulseErr < 1e-6);
assert.equal(w.steps, 1);
console.log(out.iterations, out.residual < 1e-7, w.steps);
```
**Out[1]=**
```text
4 true 1
```

### Scope

Couple a reversible 3-D rotary machine on a continuous hinge sharing a pressure rail (no cylinders) and verify angular momentum conservation.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const housing = addBody(w, { type: 'dynamic', mass: 1, inertia: [0.4, 0.4, 0.4], angularVelocity: [0, 10, 0] });
const rotor = addBody(w, { type: 'dynamic', mass: 1, inertia: [0.1, 0.1, 0.1], angularVelocity: [0, 100, 0] });
const shaft = addJoint(w, { bodyA: housing, bodyB: rotor, type: 'hinge', anchorA: [0, 0, 0], axis: [0, 1, 0], continuousAngle: true });
const rail = { options: { supply: 12e6, tank: 1e5, volume: 4e-4, bulk: 2.5e8 }, state: { spool: 0, pressure: 5.1e6 }, command: 0 };
const out = stepHydraulicWorld(w, [], 0.001, { rail, machines: [{ shaft, options: { displacement: 4e-6, leakage: 5e-12, damping: 0.02 } }] });
const L = 0.4 * getAngularVelocity(w, housing)[1] + 0.1 * getAngularVelocity(w, rotor)[1];
assert.ok(Math.abs(L - 14) < 1e-6);
assert.ok(out.torqueResidual <= 1e-9);
assert.ok(out.rail.next.pressure > 5.1e6);
console.log(L.toFixed(6), out.rail.next.pressure.toFixed(0));
```
**Out[2]=**
```text
14.000000 5308018
```

### Properties and Relations

A prescribed kinematic target drives swept pin volume using actual travel (`stroke / dt`) even when `terminalSpeed` is zero, and input `drive.state` stays immutable.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(w, { type: 'static' });
const ram = addBody(w, { type: 'kinematic-position', position: [0.5, 0] });
const drive = { attachment: { bodyA: base, bodyB: ram, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5 }, options: { supply: 12e6, tank: 1e5 }, state: { spool: 0, pressures: [3.3e6, 4.4e6] }, command: 0 };
setKinematicTarget(w, ram, [0.5001, 0]);
const out = stepHydraulicWorld(w, [drive], 0.01);
const r = out.results[0];
assert.ok(Math.abs(r.speed - 0.01) < 1e-9);
assert.equal(r.terminalSpeed, 0);
assert.equal(drive.state.pressures[0], 3.3e6);
console.log(r.speed.toFixed(4), r.terminalSpeed, drive.state.pressures[0]);
```
**Out[3]=**
```text
0.0100 0 3300000
```

### Possible Issues

Overtravelled chamber motion rejects the step atomically, preserving `checksum(world)`.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(w, { type: 'static' });
const ram = addBody(w, { type: 'kinematic-position', position: [0.5, 0] });
const drive = { attachment: { bodyA: base, bodyB: ram, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5 }, options: { supply: 12e6, tank: 1e5 }, state: { spool: 0, pressures: [3.3e6, 4.4e6] }, command: 0 };
setKinematicTarget(w, ram, [0.8, 0]);
const before = checksum(w);
let msg = '';
try { stepHydraulicWorld(w, [drive], 0.01); } catch (e) { msg = e.name + ': ' + e.message; }
assert.equal(msg, 'RangeError: hydraulic chamber travel exceeded');
assert.equal(checksum(w), before);
console.log(msg, '|', checksum(w) === before);
```
**Out[4]=**
```text
RangeError: hydraulic chamber travel exceeded | true
```

## See Also

See [`stepScenarioHydraulics`](stepScenarioHydraulics.md) for scenario-level named hydraulics, [`stepHydraulicNetwork`](stepHydraulicNetwork.md) for the fluid network solve, [`applyHydraulicActuator`](applyHydraulicActuator.md) for explicit start-of-step load queuing, and [`getHydraulicMotion`](getHydraulicMotion.md) for pin kinematics.

[`stepScenarioHydraulics`](stepScenarioHydraulics.md) · [`stepHydraulicNetwork`](stepHydraulicNetwork.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-step.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-step.ts#L62)

<!-- END GENERATED -->
