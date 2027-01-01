[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodySphericalDrive

# setMultibodySphericalDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:709`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L709)

**Usage**

```ts
setMultibodySphericalDrive(model, id, drive?)
```

`setMultibodySphericalDrive(model, id, drive?)` sets or replaces the quaternion PD servo (`{ target, speed?, stiffness, damping, maxEffort }`) on a `spherical` link `id`, or disables it when `drive` is omitted.

## Import

```ts
import { setMultibodySphericalDrive } from '@danielsimonjr/physjs';
```

## Details

- Requires a `spherical` link (`RangeError("expected a spherical joint")` otherwise).
- `target` is a scalar-first `[w, x, y, z]` quaternion relative to the rest pose (normalized on input), optional `speed` is a 3-component angular velocity in parent axes (rad/s), and `maxEffort` bounds torque per component (N m).

### TypeScript signatures

```ts
function setMultibodySphericalDrive(m: Multibody, id: string, drive?: MultibodySphericalDrive): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, setMultibodySphericalDrive, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Drive a spherical link toward a 90-degree (`pi/2` rad) rotation about `+Z` (`[cos(pi/4), 0, 0, sin(pi/4)]`).

**In[1]:=**
```ts
const s = Math.SQRT1_2;
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'ball', type: 'spherical', mass: 1, inertia: [1, 1, 1] }]
});
setMultibodySphericalDrive(m, 'ball', { target: [s, 0, 0, s], stiffness: 40, damping: 12, maxEffort: 50 });
for (let i = 0; i < 30; i++) stepMultibody(m, 0.02);
assert.ok(m.position[3] > 0.5);
const scalar = Number(m.position[0].toFixed(2));
assert.equal(scalar, 0.76);
console.log(m.position[3] > 0.5, scalar);
```
**Out[1]=**
```text
true 0.76
```

### Scope

Omitting `drive` disconnects the spherical servo.

**In[2]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'ball', type: 'spherical', mass: 1, inertia: [1, 1, 1] }]
});
setMultibodySphericalDrive(m, 'ball', { target: [1, 0, 0, 0], stiffness: 20, damping: 4, maxEffort: 20 });
setMultibodySphericalDrive(m, 'ball');
assert.equal(m.links[0].spherical.drive, undefined);
console.log(m.links[0].spherical.drive);
```
**Out[2]=**
```text
undefined
```

### Properties and Relations

Supports an optional 3-component `speed` target (rad/s) for velocity tracking.

**In[3]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'ball', type: 'spherical', mass: 1, inertia: [1, 1, 1] }]
});
setMultibodySphericalDrive(m, 'ball', { target: [1, 0, 0, 0], speed: [0, 2, 0], stiffness: 0, damping: 10, maxEffort: 50 });
stepMultibody(m, 0.05);
assert.ok(m.velocity[1] > 0);
console.log(m.velocity[1] > 0);
```
**Out[3]=**
```text
true
```

### Possible Issues

Calling on a hinge link or with a zero quaternion target throws `RangeError`.

**In[4]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
const m = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'ball', type: 'spherical', mass: 1, inertia: [1, 1, 1] }] });
const errs = [];
for (const fn of [
  () => setMultibodySphericalDrive(arm, 'link1', { target: [1, 0, 0, 0], stiffness: 10, damping: 1, maxEffort: 10 }),
  () => setMultibodySphericalDrive(m, 'ball', { target: [0, 0, 0, 0], stiffness: 10, damping: 1, maxEffort: 10 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`setMultibodyDrive`](setMultibodyDrive.md) for 1-DOF joints and [`stepMultibody`](stepMultibody.md) to integrate.

[`setMultibodyDrive`](setMultibodyDrive.md) · [`stepMultibody`](stepMultibody.md) · [`createMultibody`](createMultibody.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L709`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L709)

<!-- END GENERATED -->
