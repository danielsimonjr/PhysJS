[PhysJS Reference](../../index.md) / [FMI](index.md) / stepFmiWorld

# stepFmiWorld

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:140`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/coupling.ts#L140)

**Usage**

```ts
stepFmiWorld(world, dt, links, advance?)
```

`stepFmiWorld(world, dt, links, advance?)` is the FMI-version-neutral export alias of `stepFmi3World`, advancing coupled FMI 2.0 or FMI 3.0 sessions and stepping `world` atomically over one communication interval `dt`.

## Import

```ts
import { stepFmiWorld } from '@danielsimonjr/physjs';
```

## Details

- `stepFmiWorld === stepFmi3World` (re-exported from `functions/src/fmi/coupling.ts`). All validation rules, port mappings, rollback semantics, and return shapes are identical.
- Accepts sessions produced by `startFmi3`, `startFmi2`, `startFmi3ModelExchange`, and `startFmi2ModelExchange`, provided every session has `canRestore === true` and `session.time` matches `world.time` within floating-point rounding.
- Each `Fmi3BodyPort` can expose `position`, `rotation` (scalar-first `[w, x, y, z]` unit quaternion in 3-D, `[angle]` in radians in 2-D), `linearVelocity`, `angularVelocity`, or `chronoFrame`, and apply `force` (N) and `torque` (N.m) to enabled `'dynamic'` bodies.
- All stepping runs on a clone of `world` after snapshotting every session; any FMU or stepper error restores every already-advanced session and leaves `world` untouched.

### TypeScript signatures

```ts
function stepFmiWorld(world: World, dt: number, links: readonly Fmi3Coupling[], advance?: typeof step): { time: number; steps: number; terminateSimulation: boolean; loads: { body: BodyHandle; force: number[] | undefined; torque: number[] | undefined; }[]; }[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, checksum, createWorld, getLinearVelocity, parseFmi2Description, parseFmi3Description, startFmi2, startFmi3, stepFmi3World, stepFmiWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a coupled FMI 3.0 damping loop with `stepFmiWorld` and verify the force report and updated body velocity.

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
const [rep] = stepFmiWorld(world, 0.25, [{ session, bodies: [{ body, linearVelocity: ['u', null], force: ['f', null] }] }]);
assert.equal(rep.loads[0].force[0], -2);
assert.equal(getLinearVelocity(world, body)[0], 0.75);
assert.equal(world.time, 0.25);
console.log(rep.loads[0].force[0], getLinearVelocity(world, body)[0], world.time);
```
**Out[1]=**
```text
-2 0.75 0.25
```

### Scope

Couple an FMI 2.0 session through `stepFmiWorld` without any FMI-3-specific wrapper.

**In[2]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const desc = parseFmi2Description(nod('fmiModelDescription', { fmiVersion: '2.0', guid: 'g', modelName: 'Force', numberOfEventIndicators: '0' }, [
  nod('CoSimulation', { modelIdentifier: 'Force', canHandleVariableCommunicationStepSize: 'true', canGetAndSetFMUstate: 'true', canSerializeFMUstate: '1' }),
  nod('ModelVariables', {}, [
    nod('ScalarVariable', { name: 'force', valueReference: '50', causality: 'input' }, [nod('Real')]),
    nod('ScalarVariable', { name: 'load', valueReference: '50', causality: 'output' }, [nod('Real')]),
  ]),
]));
let load = 0;
const ok = () => 'ok';
const unit = { setupExperiment: ok, enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getReal: () => Float64Array.of(load), setReal: (_r, v) => { load = v[0]; return 'ok'; }, doStep: ok, getFmuState: () => new Uint8Array(Float64Array.of(load).buffer), setFmuState: (b) => { load = new Float64Array(b.slice().buffer)[0]; return 'ok'; } };
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
const session = startFmi2(desc, unit);
stepFmiWorld(world, 0.1, [{ session, inputs: { force: 4 }, bodies: [{ body, force: ['load', null] }] }]);
const vx = getLinearVelocity(world, body)[0];
assert.ok(Math.abs(vx - 0.2) < 1e-12);
console.log(vx.toFixed(2), session.time);
```
**Out[2]=**
```text
0.20 0.1
```

### Properties and Relations

`stepFmiWorld` is strictly identical (`===`) to `stepFmi3World`.

**In[3]:=**
```ts
const identical = stepFmiWorld === stepFmi3World;
assert.equal(identical, true);
console.log(identical);
```
**Out[3]=**
```text
true
```

### Possible Issues

Invalid `dt`, duplicate sessions, or a session without `canRestore` throw before mutating `world`.

**In[4]:=**
```ts
const nod = (n, a = {}, c = []) => ({ nodeName: n, nodeType: 1, childNodes: c, getAttribute: (k) => a[k] ?? null });
const desc = parseFmi3Description(nod('fmiModelDescription', { fmiVersion: '3.0', modelName: 'NoSave', instantiationToken: 't' }, [
  nod('CoSimulation', { modelIdentifier: 'NoSave', canHandleVariableCommunicationStepSize: 'true' }),
  nod('ModelVariables', {}, []),
]));
const ok = () => 'ok';
const session = startFmi3(desc, { enterInitializationMode: ok, exitInitializationMode: ok, terminate: ok, reset: ok, getFloat64: () => new Float64Array(0), setFloat64: ok, doStep: (t, h) => ({ lastSuccessfulTime: t + h, eventHandlingNeeded: false, terminateSimulation: false, earlyReturn: false }) });
const world = createWorld({ dims: 2, gravity: [0, 0] });
const before = checksum(world);
const errs = [];
for (const fn of [
  () => stepFmiWorld(world, 0, [{ session, bodies: [] }]),
  () => stepFmiWorld(world, 0.1, [{ session, bodies: [] }]),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'RangeError: invalid communication step',
  'Error: coupled stepping requires serialized FMU state',
]);
assert.equal(checksum(world), before);
console.log(errs.length, errs[1]);
```
**Out[4]=**
```text
2 Error: coupled stepping requires serialized FMU state
```

## See Also

See [`stepFmi3World`](stepFmi3World.md) for the primary entry point, [`startFmi3`](startFmi3.md) and [`startFmi2`](startFmi2.md) for session creation, and [`fmiBodyFrame`](fmiBodyFrame.md) for marker-frame coupling.

[`stepFmi3World`](stepFmi3World.md) · [`startFmi3`](startFmi3.md) · [`startFmi2`](startFmi2.md) · [`fmiBodyFrame`](fmiBodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L140`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/coupling.ts#L140)

<!-- END GENERATED -->
