[PhysJS Reference](../../index.md) / [Tensors](index.md) / uptRotation

# uptRotation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tensor.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tensor.ts#L84)

**Usage**

```ts
uptRotation(world, body, origin?)
```

`uptRotation(world, body, origin?)` computes spin and orbital rotational observables of `body` in `world` about `origin` (default `[0, 0, 0]`) in SI units, returning structured `UptRotationObservation` rows together with world-space `spin`, `orbital`, `angularMomentum`, `torque`, and scalar `rotationalEnergy`.

## Import

```ts
import { uptRotation } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ rows, spin, orbital, angularMomentum, rotationalEnergy, torque }`. In 2-D, `rows` contains 4 entries for `axis = 2` (`+z`); in 3-D, `rows` contains 12 entries (4 per axis for `axis = 0, 1, 2`).
- For each active axis, four `UptRotationObservation` entries are emitted in order: `CE-rotational-kinetic-energy` (principal-axis spin energy `0.5 * I_i * omega_i^2`, `prefactor: 0.5`), `CE-moment-of-inertia` (parallel-axis point-mass term `m * radius^2`), `CE-angular-momentum` (world-axis orbital angular momentum `(r x p)_axis`), and `CE-torque` (world-axis moment of applied forces `(r x F)_axis`).
- Body angular velocity is transformed into body-local principal axes via `directionToLocal(pose, angularVelocity)` using the body's internal `[w, x, y, z]` unit quaternion (with angles in radians; in 2-D, angle about `+z` is `[cos(angle / 2), 0, 0, sin(angle / 2)]`), and the resulting local spin `I_local * omega_local` is rotated back to world coordinates as `spin`. `angularMomentum` is `orbital + spin`.
- Applied force and torque include both the one-step accumulators (`force`, `torque`) and any persistent load (`setPersistentLoad`) on `body`; gravity and solver impulses are excluded. Throws a `RangeError` if mass is non-positive/infinite, any measured principal inertia is non-positive/non-finite (a body given `mass` with no `inertia` or mass-bearing collider has none), or any observable overflows. A rotation lock (`setAxisLocks`) keeps the stored inertia, so a rotation-locked body does not throw for that reason.

### TypeScript signatures

```ts
function uptRotation(world: World, body: BodyHandle, origin?: NumericInput): { rows: UptRotationObservation[]; spin: number[]; orbital: number[]; angularMomentum: number[]; rotationalEnergy: number; torque: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, applyTorque, createWorld, uptRotation } from '@danielsimonjr/physjs';
```

### Basic Examples

Measure spin, orbital angular momentum, rotational kinetic energy, and force moment of a 2-D body orbiting and spinning about the origin.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  mass: 2,
  inertia: [3],
  position: [4, 0],
  linearVelocity: [0, 5],
  angularVelocity: [2],
});
applyForce(world, body, [0, 6]);
const obs = uptRotation(world, body);
assert.equal(obs.rows.length, 4);
assert.equal(obs.rows[0].axis, 2);
assert.deepEqual(obs.spin, [0, 0, 6]);
assert.deepEqual(obs.orbital, [0, 0, 40]);
assert.deepEqual(obs.angularMomentum, [0, 0, 46]);
assert.equal(obs.rotationalEnergy, 6);
assert.deepEqual(obs.torque, [0, 0, 24]);
console.log(obs.spin[2], obs.orbital[2], obs.angularMomentum[2], obs.rotationalEnergy, obs.torque[2]);
```
**Out[1]=**
```text
6 40 46 6 24
```

### Scope

Shift the reference `origin` in 3-D and include a direct body torque alongside a rotated body's principal spin.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  mass: 2,
  inertia: [1, 4, 2],
  position: [3, 1, 0],
  rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  linearVelocity: [0, 3, 0],
  angularVelocity: [0, 2, 0],
});
applyTorque(world, body, [0, 0, 5]);
const obs = uptRotation(world, body, [1, 1, 0]);
assert.equal(obs.rows.length, 12);
assert.ok(Math.abs(obs.spin[1] - 2) < 1e-12);
assert.ok(Math.abs(obs.orbital[2] - 12) < 1e-12);
assert.ok(Math.abs(obs.rotationalEnergy - 2) < 1e-12);
assert.deepEqual(obs.torque, [0, 0, 5]);
console.log(obs.rows.length, Number(obs.spin[1].toFixed(4)), obs.orbital[2], Number(obs.rotationalEnergy.toFixed(4)), obs.torque[2]);
```
**Out[2]=**
```text
12 2 12 2 5
```

### Properties and Relations

The total `angularMomentum` equals `orbital + spin`, and `rotationalEnergy` equals the sum of all `CE-rotational-kinetic-energy` row targets.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  mass: 1.5,
  inertia: [2, 3, 4],
  position: [1, 2, -1],
  linearVelocity: [2, -1, 3],
  angularVelocity: [1, -2, 0.5],
});
const obs = uptRotation(world, body);
for (let k = 0; k < 3; k++) {
  assert.ok(Math.abs(obs.angularMomentum[k] - (obs.orbital[k] + obs.spin[k])) < 1e-12);
}
const energySum = obs.rows
  .filter((r) => r.id === 'CE-rotational-kinetic-energy')
  .reduce((acc, r) => acc + r.target, 0);
assert.ok(Math.abs(obs.rotationalEnergy - energySum) < 1e-12);
assert.equal(obs.rotationalEnergy, 7.5);
assert.deepEqual(obs.angularMomentum, [9.5, -13.5, -5.5]);
console.log(obs.rotationalEnergy, obs.angularMomentum);
```
**Out[3]=**
```text
7.5 [9.5,-13.5,-5.5]
```

### Possible Issues

A static body (infinite mass) and a dynamic body with no principal inertia (`mass` alone, with no `inertia` or collider) are both rejected with a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
let threw = false;
try {
  uptRotation(world, wall);
} catch (err) {
  threw = err instanceof RangeError;
}
const point = addBody(world, { type: 'dynamic', mass: 1 });
let noInertia = false;
try {
  uptRotation(world, point);
} catch (err) {
  noInertia = err instanceof RangeError;
}
assert.equal(threw, true);
assert.equal(noInertia, true);
console.log(threw, noInertia);
```
**Out[4]=**
```text
true true
```

## See Also

See [`uptMechanics`](uptMechanics.md) for translational UPT observations, [`physlibLean`](physlibLean.md) for Lean 4 theorem generation, and [`UptRotationObservation`](UptRotationObservation.md).

[`uptMechanics`](uptMechanics.md) · [`physlibLean`](physlibLean.md) · [`UptRotationObservation`](UptRotationObservation.md)

## Reference

- [Public API index](../../../API.md)
- [Tensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tensor.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tensor.ts#L84)

<!-- END GENERATED -->
