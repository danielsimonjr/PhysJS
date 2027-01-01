[PhysJS Reference](../../index.md) / [FMI](index.md) / stepFmi3World

# stepFmi3World

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:140`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/coupling.ts#L140)

**Usage**

```ts
stepFmi3World(world, dt, links, advance?)
```

`stepFmi3World(world, dt, links, advance?)` advances one or more coupled FMI sessions by `dt`, applies their reported forces and torques to rigid bodies, and steps `world` by one synchronized step with atomic rollback on failure.

## Import

```ts
import { stepFmi3World } from '@danielsimonjr/physjs';
```

## Details

- `dt` must be finite and positive (`RangeError('invalid communication step')`), and `links` must be non-empty with each `Fmi3Session` appearing at most once (`RangeError('each FMU must have a single coupling')`).
- Every coupled session must support serialized rollback (`session.canRestore === true`, else `Error('coupled stepping requires serialized FMU state')`) and have `session.time` matching `world.time` within `8 * Number.EPSILON * max(1, |world.time|) * max(1, world.steps)` (`RangeError('FMI and rigid times differ')`). Sessions from `startFmi3`, `startFmi2`, `startFmi3ModelExchange`, and `startFmi2ModelExchange` are accepted.
- Each `Fmi3BodyPort` maps enabled body state (`position`, `rotation`, `linearVelocity`, `angularVelocity`, or `chronoFrame`) to FMU inputs and maps FMU outputs to `force` (N, `world.dims` components) and `torque` (N.m, 1 component about `+z` in 2-D, 3 components in 3-D) on `'dynamic'` bodies (`RangeError('disabled FMI body')`, `TypeError('FMI loads require a dynamic body')`). Axis entries accept `null`, a variable name, or `{ name, scale?, offset? }` (`y = scale * x + offset`); `{ array, scale?, offset? }` binds a rank-1 `Float32`/`Float64` vector port. With `chronoFrame`, `force` is applied at the marker point via `applyForceAtPoint` and `rotation` uses PhysJS's scalar-first `[w, x, y, z]` unit quaternion (radians).
- Execution runs on a `structuredClone(world)` after snapshotting every session. `advance` (default `step`) must advance `work.time` to `world.time + dt` and `work.steps` to `world.steps + 1` (`Error('expected one synchronous rigid step')`). On any error, all already-advanced sessions are restored (escalating to `AggregateError('FMI rollback failed')` if a restore throws) and `world` remains unchanged.
- Returns one report per link: `{ time, steps, terminateSimulation, loads: { body, force, torque }[] }`. Exported identically as `stepFmiWorld`.

### TypeScript signatures

```ts
function stepFmi3World(world: World, dt: number, links: readonly Fmi3Coupling[], advance?: typeof step): { time: number; steps: number; terminateSimulation: boolean; loads: { body: BodyHandle; force: number[] | undefined; torque: number[] | undefined; }[]; }[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, checksum, createWorld, getAngularVelocity, getLinearVelocity, getPosition, parseFmi3Description, startFmi3, step, stepFmi3World, stepFmiWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Couple a viscous-damping FMU (`f = -2 * u`) to a 2 kg body moving at 1 m/s and advance four 0.25 s steps.

**In[1]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const desc = parseFmi3Description(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Damp', instantiationToken: 't' }, [
  nod('CoSimulation', { modelIdentifier: 'Damp', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'f', causality: 'output', valueReference: '1' }),
    nod('Float64', { name: 'u', causality: 'input', valueReference: '2' }),
  ]),
]));
const d = Float64Array.of(0, 0);
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: (r) => Float64Array.of(d[r[0] - 1]), setFloat64: (r, x) => { d[r[0] - 1] = x[0]; return 'ok'; }, getFmuState: () => new Uint8Array(d.slice().buffer), setFmuState: (b) => { d.set(new Float64Array(b.slice().buffer)); return 'ok'; }, doStep: (t, h) => { d[0] = -2 * d[1]; return { lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }; } };
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], linearVelocity: [1, 0] });
const session = startFmi3(desc, unit);
const link = { session, bodies: [{ body, linearVelocity: ['u', null], force: ['f', null] }] };
const [r1] = stepFmi3World(world, 0.25, [link]);
for (let i = 0; i < 3; i++) stepFmi3World(world, 0.25, [link]);
assert.equal(r1.loads[0].force[0], -2);
assert.equal(getLinearVelocity(world, body)[0], 0.31640625);
assert.equal(world.time, 1);
assert.equal(session.time, 1);
console.log(r1.loads[0].force[0], getLinearVelocity(world, body)[0], world.time);
```
**Out[1]=**
```text
-2 0.31640625 1
```

### Scope

Transform a body port with `{ name, scale, offset }` and apply both force and 2-D torque outputs.

**In[2]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const desc = parseFmi3Description(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Port', instantiationToken: 't' }, [
  nod('CoSimulation', { modelIdentifier: 'Port', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'f', causality: 'output', valueReference: '1' }),
    nod('Float64', { name: 'p', causality: 'input', valueReference: '2' }),
    nod('Float64', { name: 'tau', causality: 'output', valueReference: '3' }),
  ]),
]));
const d = Float64Array.of(0, 0, 0);
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: (r) => Float64Array.of(d[r[0] - 1]), setFloat64: (r, x) => { d[r[0] - 1] = x[0]; return 'ok'; }, getFmuState: () => new Uint8Array(d.slice().buffer), setFmuState: (b) => { d.set(new Float64Array(b.slice().buffer)); return 'ok'; }, doStep: (t, h) => { d[0] = d[1] - 4; d[2] = 2; return { lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }; } };
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const session = startFmi3(desc, unit);
const [rep] = stepFmi3World(world, 0.25, [{ session, bodies: [{ body, position: [{ name: 'p', scale: 2, offset: 5 }, null], force: ['f', null], torque: ['tau'] }] }]);
assert.equal(session.real('p'), 5);
assert.deepEqual(rep.loads[0].force, [1, 0]);
assert.deepEqual(rep.loads[0].torque, [2]);
assert.equal(getAngularVelocity(world, body)[0], 0.5);
assert.equal(getPosition(world, body)[0], 0.0625);
console.log(session.real('p'), getAngularVelocity(world, body)[0], getPosition(world, body)[0]);
```
**Out[2]=**
```text
5 0.5 0.0625
```

### Properties and Relations

`stepFmi3World` and `stepFmiWorld` are the same function object and match manual `session.advance` + `applyForce` + `step`.

**In[3]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const desc = parseFmi3Description(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Eq', instantiationToken: 't' }, [
  nod('CoSimulation', { modelIdentifier: 'Eq', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'f', causality: 'output', valueReference: '1' }),
    nod('Float64', { name: 'u', causality: 'input', valueReference: '2' }),
  ]),
]));
const mkUnit = () => { const d = Float64Array.of(0, 0); const ok = () => 'ok'; return { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: (r) => Float64Array.of(d[r[0] - 1]), setFloat64: (r, x) => { d[r[0] - 1] = x[0]; return 'ok'; }, getFmuState: () => new Uint8Array(d.slice().buffer), setFmuState: (b) => { d.set(new Float64Array(b.slice().buffer)); return 'ok'; }, doStep: (t, h) => { d[0] = -2 * d[1]; return { lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }; } }; };
const wA = createWorld({ dims: 2, gravity: [0, 0] });
const bA = addBody(wA, { type: 'dynamic', mass: 2, inertia: [1], linearVelocity: [1, 0] });
const wB = createWorld({ dims: 2, gravity: [0, 0] });
const bB = addBody(wB, { type: 'dynamic', mass: 2, inertia: [1], linearVelocity: [1, 0] });
const sA = startFmi3(desc, mkUnit());
const sB = startFmi3(desc, mkUnit());
stepFmi3World(wA, 0.25, [{ session: sA, bodies: [{ body: bA, linearVelocity: ['u', null], force: ['f', null] }] }]);
sB.advance(0.25, { u: getLinearVelocity(wB, bB)[0] });
applyForce(wB, bB, [sB.real('f'), 0]);
step(wB, 0.25);
assert.equal(stepFmi3World === stepFmiWorld, true);
assert.equal(getLinearVelocity(wA, bA)[0], getLinearVelocity(wB, bB)[0]);
assert.equal(getPosition(wA, bA)[0], getPosition(wB, bB)[0]);
console.log(stepFmi3World === stepFmiWorld, getLinearVelocity(wA, bA)[0]);
```
**Out[3]=**
```text
true 0.75
```

### Possible Issues

A failing custom stepper or FMU rolls every coupled session back and leaves `world` checksum-identical.

**In[4]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const desc = parseFmi3Description(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'Roll', instantiationToken: 't' }, [
  nod('CoSimulation', { modelIdentifier: 'Roll', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUState: 'true', canSerializeFMUState: 'true' }),
  nod('ModelVariables', {}, [
    nod('Float64', { name: 'f', causality: 'output', valueReference: '1' }),
    nod('Float64', { name: 'u', causality: 'input', valueReference: '2' }),
  ]),
]));
const d = Float64Array.of(0, 0);
const ok = () => 'ok';
const unit = { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: (r) => Float64Array.of(d[r[0] - 1]), setFloat64: (r, x) => { d[r[0] - 1] = x[0]; return 'ok'; }, getFmuState: () => new Uint8Array(d.slice().buffer), setFmuState: (b) => { d.set(new Float64Array(b.slice().buffer)); return 'ok'; }, doStep: (t, h) => { d[0] = -4; return { lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }; } };
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], linearVelocity: [1, 0] });
const session = startFmi3(desc, unit);
const before = checksum(world);
let msg = '';
try { stepFmi3World(world, 0.25, [{ session, bodies: [{ body, force: ['f', null] }] }], () => {}); } catch (e) { msg = e.message; }
assert.equal(msg, 'expected one synchronous rigid step');
assert.equal(checksum(world), before);
assert.equal(session.time, 0);
console.log(msg, '|', session.time);
```
**Out[4]=**
```text
expected one synchronous rigid step | 0
```

## See Also

See [`stepFmiWorld`](stepFmiWorld.md) for the FMI-version-neutral alias, [`startFmi3`](startFmi3.md) and [`startFmi2`](startFmi2.md) for creating coupled sessions, and [`fmiBodyFrame`](fmiBodyFrame.md) for `chronoFrame` marker ports.

[`stepFmiWorld`](stepFmiWorld.md) · [`startFmi3`](startFmi3.md) · [`startFmi2`](startFmi2.md) · [`fmiBodyFrame`](fmiBodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L140`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/coupling.ts#L140)

<!-- END GENERATED -->
