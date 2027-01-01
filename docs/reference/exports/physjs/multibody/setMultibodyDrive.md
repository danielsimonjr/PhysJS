[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyDrive

# setMultibodyDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:700`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L700)

**Usage**

```ts
setMultibodyDrive(model, id, drive?)
```

`setMultibodyDrive(model, id, drive?)` sets or replaces the joint-space PD servo (`{ target, speed?, stiffness, damping, maxEffort }`) on a scalar movable link `id` (`hinge`, `revolute`, or `prismatic`), or disconnects it when `drive` is omitted.

## Import

```ts
import { setMultibodyDrive } from '@danielsimonjr/physjs';
```

## Details

- Requires a movable 1-DOF link (`node.dof >= 0 && !node.floating && !node.spherical`; throws `RangeError` for fixed, floating, spherical, or unknown links).
- `target` and optional `speed` are in radians / rad/s (angular) or metres / m/s (prismatic); `stiffness`, `damping`, and `maxEffort` are validated via `driveParameters`.

### TypeScript signatures

```ts
function setMultibodyDrive(m: Multibody, id: string, drive?: MultibodyDrive): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, setMultibodyDrive, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Install a PD servo targeting `0.5 rad` on a hinge link and step toward the target.

**In[1]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
setMultibodyDrive(arm, 'link1', { target: 0.5, stiffness: 80, damping: 16, maxEffort: 100 });
for (let i = 0; i < 30; i++) stepMultibody(arm, 0.02);
assert.ok(Math.abs(arm.position[0] - 0.5) < 0.3);
assert.ok(arm.motorEffort[0] > 0);
console.log(arm.position[0] > 0.2, arm.motorEffort[0] > 0);
```
**Out[1]=**
```text
true true
```

### Scope

Omitting `drive` turns the joint servo off.

**In[2]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
setMultibodyDrive(arm, 'link1', { target: 1, stiffness: 50, damping: 5, maxEffort: 40 });
setMultibodyDrive(arm, 'link1');
assert.equal(arm.links[0].drive, undefined);
console.log(arm.links[0].drive);
```
**Out[2]=**
```text
undefined
```

### Properties and Relations

Works on `prismatic` links with targets in metres and force bounds in newtons.

**In[3]:=**
```ts
const slider = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 's', type: 'prismatic', axis: [1, 0, 0], mass: 2, inertia: [1, 1, 1] }]
});
setMultibodyDrive(slider, 's', { target: 1, stiffness: 40, damping: 12, maxEffort: 100 });
for (let i = 0; i < 20; i++) stepMultibody(slider, 0.05);
assert.ok(Math.abs(slider.position[0] - 1) < 0.1);
console.log(Math.abs(slider.position[0] - 1) < 0.1);
```
**Out[3]=**
```text
true
```

### Possible Issues

Calling `setMultibodyDrive` on a fixed link, a spherical link, or an unknown link throws `RangeError`.

**In[4]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'fix', type: 'fixed', mass: 1, inertia: [1, 1, 1] },
    { id: 'sph', type: 'spherical', mass: 1, inertia: [1, 1, 1] }
  ]
});
const d = { target: 0, stiffness: 10, damping: 1, maxEffort: 10 };
const errs = [];
for (const id of ['fix', 'sph', 'missing']) {
  try { setMultibodyDrive(m, id, d); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`setMultibodySphericalDrive`](setMultibodySphericalDrive.md) for spherical joints and [`stepMultibody`](stepMultibody.md) to advance.

[`setMultibodySphericalDrive`](setMultibodySphericalDrive.md) · [`stepMultibody`](stepMultibody.md) · [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L700`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L700)

<!-- END GENERATED -->
