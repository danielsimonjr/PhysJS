[PhysJS Reference](../../index.md) / [Tires](index.md) / getShellTireState

# getShellTireState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:294`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/shell-tire.ts#L294)

**Usage**

```ts
getShellTireState(tire)
```

`getShellTireState(tire)` returns a validated detached numeric checkpoint `{ time, positions, rotations, velocities }` of a `ShellTire`'s nodal state.

## Import

```ts
import { getShellTireState } from '@danielsimonjr/physjs';
```

## Details

- Copies `positions` (`3 * nodeCount`), `rotations` (`4 * nodeCount` scalar-first unit quaternions `[w, x, y, z]`), `velocities` (`6 * nodeCount` `[vx, vy, vz, wx, wy, wz]`), and non-negative `time` (s) into fresh arrays.
- Mutating the returned snapshot does not alter `tire.state`. Save the rigid world separately (or use `snapshotScenario`) when checkpointing a coupled simulation.

### TypeScript signatures

```ts
function getShellTireState(tire: ShellTire): ShellTireState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createShellTire, createWorld, getShellTireState } from '@danielsimonjr/physjs';
```

### Basic Examples

Capture a shell tire state snapshot and check array lengths relative to node count.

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
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
const snap = getShellTireState(tire);
const n = snap.positions.length / 3;
assert.equal(snap.time, 0);
assert.equal(n, 60);
assert.equal(snap.rotations.length, 4 * n);
assert.equal(snap.velocities.length, 6 * n);
console.log(n, snap.rotations.length, snap.velocities.length);
```
**Out[1]=**
```text
60 240 360
```

### Scope

Mutating the returned snapshot leaves `tire.state` untouched.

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
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
const snap = getShellTireState(tire);
const orig = snap.positions[0];
snap.positions[0] = 999;
assert.equal(snap.positions[0], 999);
assert.equal(getShellTireState(tire).positions[0], orig);
console.log(snap.positions[0], getShellTireState(tire).positions[0] === orig);
```
**Out[2]=**
```text
999 true
```

### Properties and Relations

Every 4-tuple in `rotations` is a unit quaternion (`|norm - 1| <= 1e-10`).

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
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
const snap = getShellTireState(tire);
const q = snap.rotations.slice(0, 4);
const norm = Math.hypot(...q);
for (let i = 0; i < snap.rotations.length; i += 4) {
  assert.ok(Math.abs(Math.hypot(...snap.rotations.slice(i, i + 4)) - 1) <= 1e-10);
}
assert.equal(Number(norm.toFixed(6)), 1);
console.log(Number(norm.toFixed(6)));
```
**Out[3]=**
```text
1
```

### Possible Issues

If a tire's internal state were externally corrupted with a non-unit quaternion, `getShellTireState` detects it and throws `RangeError`.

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
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
tire.state = { ...tire.state, rotations: tire.state.rotations.map(() => 0) };
let errName = '';
try { getShellTireState(tire); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setShellTireState`](setShellTireState.md) to restore a snapshot and [`createShellTire`](createShellTire.md) to initialize a shell tire.

[`setShellTireState`](setShellTireState.md) · [`createShellTire`](createShellTire.md) · [`applyShellTire`](applyShellTire.md) · [`stepShellTires`](stepShellTires.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L294`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/shell-tire.ts#L294)

<!-- END GENERATED -->
