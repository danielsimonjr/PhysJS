[PhysJS Reference](../../index.md) / [Tires](index.md) / createShellTire

# createShellTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:256`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/shell-tire.ts#L256)

**Usage**

```ts
createShellTire(world, rim, options)
```

`createShellTire(world, rim, options)` builds a pressurized Reissner toroidal flexible shell tire (`ShellTire`) mounted on a 3-D `rim` body (local `+X` is the spin axle), initializing all nodal positions, scalar-first unit quaternions, and velocities from the rim's current pose and motion.

## Import

```ts
import { createShellTire } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`) and a valid `rim` body handle. `options` defines toroidal geometry (`rimRadius`, section `height`, circumferential `segments`, `widthSegments`), isotropic shell material (`thickness`, `young`, `poisson`, `density`), optional constant gauge `pressure` (Pa, default `0`), `pressureDistribution` (`"consistent"` default or `"equal"`), and optional `contact` pad/area tread parameters.
- Generates a `SparseSpatialShell` reference mesh in rim coordinates and transforms every node into world coordinates using `rim`'s current pose (`pointToWorld`, scalar-first `[w, x, y, z]` `pose.rotation`, `velocityAtPoint`, and `getAngularVelocity`).
- Returns `{ rim, options, reference, mass, state }` where `mass` is the carcass mass (kg, additional to `rim`) and `state` holds `{ time: 0, positions, rotations, velocities }`. Throws `RangeError` for a 2-D world or invalid geometry/material values and `TypeError` for unknown keys.

### TypeScript signatures

```ts
function createShellTire(world: World, rim: BodyHandle, input: ShellTireOptions): ShellTire
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createShellTire, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a pressurized toroidal shell tire mounted on a dynamic 3-D rim body.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
assert.equal(tire.rim, rim);
assert.ok(tire.mass > 0);
assert.equal(tire.state.time, 0);
assert.equal(tire.state.positions.length / 3, 60);
assert.equal(tire.state.rotations.length, (tire.state.positions.length / 3) * 4);
console.log(tire.mass > 0, tire.state.positions.length / 3, tire.state.time);
```
**Out[1]=**
```text
true 60 0
```

### Scope

When the rim is already spinning or translating, nodal velocities inherit `v_rim + omega x r` and `omega`.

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
const rim = addBody(world, {
  type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3],
  position: [0, 0.4, 0], linearVelocity: [0, 0, 5], angularVelocity: [10, 0, 0]
});
const tire = createShellTire(world, rim, shellOpts);
assert.equal(tire.state.velocities[3], 10);
assert.equal(tire.state.velocities[4], 0);
// Node 0 sits 0.2 m along +Z from the rim centre.
assert.ok(Math.abs(tire.state.velocities[1] + 2) < 1e-9);
assert.ok(Math.abs(tire.state.velocities[2] - 5) < 1e-9);
console.log(tire.state.velocities[3], tire.state.velocities[4]);
```
**Out[2]=**
```text
10 0
```

### Properties and Relations

Every node orientation in `tire.state.rotations` is initialized as a scalar-first unit quaternion `[w, x, y, z]` matching the rim pose.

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
const s = Math.SQRT1_2;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, {
  type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3],
  position: [0, 0.4, 0], rotation: [s, 0, s, 0]
});
const tire = createShellTire(world, rim, shellOpts);
const q0 = tire.state.rotations.slice(0, 4);
assert.ok(Math.abs(q0[0] - s) < 1e-12 && Math.abs(q0[2] - s) < 1e-12);
const text = q0.map((x) => Number(x.toFixed(4))).join(',');
assert.equal(text, '0.7071,0,0.7071,0');
for (let i = 0; i < tire.state.rotations.length; i += 4) {
  assert.deepEqual(tire.state.rotations.slice(i, i + 4), q0);
}
console.log(text);
```
**Out[3]=**
```text
0.7071,0,0.7071,0
```

### Possible Issues

Creating a shell tire in a 2-D world or with unknown option keys throws immediately.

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
const w2 = createWorld({ dims: 2, gravity: [0, -9.81] });
const r2 = addBody(w2, { type: 'dynamic', mass: 10, inertia: [1] });
const w3 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const r3 = addBody(w3, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const errs = [];
for (const fn of [
  () => createShellTire(w2, r2, shellOpts),
  () => createShellTire(w3, r3, { ...shellOpts, extra: true })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`getShellTireState`](getShellTireState.md) and [`setShellTireState`](setShellTireState.md) for checkpoints, and [`applyShellTire`](applyShellTire.md) / [`stepShellTires`](stepShellTires.md) to simulate the carcass.

[`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`applyShellTire`](applyShellTire.md) · [`stepShellTires`](stepShellTires.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L256`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/shell-tire.ts#L256)

<!-- END GENERATED -->
