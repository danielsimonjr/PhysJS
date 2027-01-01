[PhysJS Reference](../../index.md) / [Tires](index.md) / applyShellTire

# applyShellTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:608`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/shell-tire.ts#L608)

**Usage**

```ts
applyShellTire(world, tire, dt, input?)
```

`applyShellTire(world, tire, dt, input?)` advances a `ShellTire` carcass by one step `dt`, queues the carcass reaction force/torque onto a dynamic `tire.rim` (and contact reactions onto dynamic road bodies), commits `tire.state`, and returns a report. It does not step the rigid world: call `step(world, dt)` afterwards.

## Import

```ts
import { applyShellTire } from '@danielsimonjr/physjs';
```

## Details

- Advances the sparse spatial Reissner shell with moving bead boundary conditions taken from `tire.rim`'s current pose and velocity (or kinematic target when present) and evaluates optional nodal/area tread contact against world colliders.
- Returns `{ force, torque, contacts, kinetic, iterations, residual }` where `force` (N) and `torque` (N m) are world-space carcass reactions on the rim, `contacts` lists active tread contacts, and `kinetic` is carcass kinetic energy (J).
- For implicit end-pose coupling between dynamic rims, joints, and multiple shell tires, prefer `stepShellTires`.

### TypeScript signatures

```ts
function applyShellTire(world: World, tire: ShellTire, dt: number, input?: ShellTireInput): { force: number[]; torque: number[]; contacts: ShellTireContact[]; kinetic: number; iterations: number; residual: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyShellTire, createShellTire, createWorld, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance a free pressurized shell tire for one short step and inspect solver convergence and time advance.

**In[1]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'kinematic-velocity', position: [0, 0.5, 0] });
const tire = createShellTire(world, rim, { ...shellOpts, segments: 8, widthSegments: 2 });
const rep = applyShellTire(world, tire, 0.001);
step(world, 0.001);
assert.equal(tire.state.time, 0.001);
assert.equal(rep.force.length, 3);
assert.equal(rep.torque.length, 3);
assert.equal(rep.contacts.length, 0);
assert.ok(rep.iterations >= 1 && Number.isFinite(rep.residual));
console.log(tire.state.time, rep.contacts.length, rep.iterations >= 1);
```
**Out[1]=**
```text
0.001 0 true
```

### Scope

When lowered onto a static road collider, `applyShellTire` reports active tread `contacts` and upward support `force[1]`.

**In[2]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const rim = addBody(world, { type: 'kinematic-velocity', position: [0, 0.285, 0] });
const tire = createShellTire(world, rim, { ...shellOpts, segments: 8, widthSegments: 2 });
const rep = applyShellTire(world, tire, 0.001);
assert.ok(rep.contacts.length > 0 && rep.force[1] > 0);
console.log(rep.contacts.length > 0, rep.force[1] > 0);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

A shell created on a spinning rim starts with the rim's motion, so its carcass carries kinetic energy (`rep.kinetic > 0`).

**In[3]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'kinematic-velocity', position: [0, 0.5, 0], angularVelocity: [5, 0, 0] });
const tire = createShellTire(world, rim, { ...shellOpts, segments: 8, widthSegments: 2 });
const rep = applyShellTire(world, tire, 0.001);
assert.ok(rep.kinetic > 0);
console.log(rep.kinetic > 0);
```
**Out[3]=**
```text
true
```

### Possible Issues

Non-positive `dt` throws `RangeError` without advancing `tire.state.time`.

**In[4]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'kinematic-velocity', position: [0, 0.5, 0] });
const tire = createShellTire(world, rim, { ...shellOpts, segments: 8, widthSegments: 2 });
let errName = '';
try { applyShellTire(world, tire, 0); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
assert.equal(tire.state.time, 0);
console.log(errName, tire.state.time);
```
**Out[4]=**
```text
RangeError 0
```

## See Also

See [`stepShellTires`](stepShellTires.md) for coupled multi-spindle stepping and [`createShellTire`](createShellTire.md) to construct shell tires.

[`stepShellTires`](stepShellTires.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L608`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/shell-tire.ts#L608)

<!-- END GENERATED -->
