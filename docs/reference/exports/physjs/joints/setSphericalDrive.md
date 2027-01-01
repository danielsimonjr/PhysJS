[PhysJS Reference](../../index.md) / [Joints](index.md) / setSphericalDrive

# setSphericalDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1085`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1085)

**Usage**

```ts
setSphericalDrive(world, handle, drive?)
```

`setSphericalDrive(world, handle, drive?)` replaces the 3-D rotation spring (`hertz`, `dampingRatio`, `targetRotation`) and/or angular velocity motor (`motorVelocity`, `maxMotorTorque`) on a 3-D `spherical` joint, or disengages both when `drive` is omitted.

## Import

```ts
import { setSphericalDrive } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `spherical` joint in a 3-D world (`RangeError("expected a 3D spherical joint")` otherwise).
- Allowed keys are `hertz`, `dampingRatio`, `targetRotation` (scalar-first `[w, x, y, z]` non-zero quaternion, normalized on input, requires `hertz`), `motorVelocity` (`[wx, wy, wz]` in rad/s), and `maxMotorTorque` (N m); unknown keys throw `TypeError`.

### TypeScript signatures

```ts
function setSphericalDrive(world: World, handle: JointHandle, drive?: SphericalDrive): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getAngularVelocity, getJoint, setSphericalDrive, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Drive a 3-D spherical joint at an angular velocity of `[0, 2, 0] rad/s`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
setSphericalDrive(world, j, { motorVelocity: [0, 2, 0], maxMotorTorque: 25 });
step(world, 0.1);
const w = getAngularVelocity(world, b);
assert.ok(w.every((value, i) => Math.abs(value - [0, 2, 0][i]) < 1e-6));
console.log(Number(w[1].toFixed(4)));
```
**Out[1]=**
```text
2
```

### Scope

Attach a rotation spring targeting a 90-degree (`pi/2` rad) rotation about `+Z` (`[cos(pi/4), 0, 0, sin(pi/4)]`), then disengage it.

**In[2]:=**
```ts
const s = Math.SQRT1_2;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
setSphericalDrive(world, j, { hertz: 3, dampingRatio: 0.7, targetRotation: [s, 0, 0, s] });
const { hertz: hz, target } = getJoint(world, j).rotationSpring;
assert.ok(target.every((value, i) => Math.abs(value - [s, 0, 0, s][i]) < 1e-12));
setSphericalDrive(world, j);
assert.equal(hz, 3);
assert.equal(getJoint(world, j).rotationSpring, undefined);
console.log(hz, getJoint(world, j).rotationSpring);
```
**Out[2]=**
```text
3 undefined
```

### Properties and Relations

Omitting `drive` clears both `angularDrive` and `rotationSpring` simultaneously.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
setSphericalDrive(world, j, { motorVelocity: [1, 0, 0], maxMotorTorque: 10, hertz: 2 });
assert.ok(getJoint(world, j).angularDrive && getJoint(world, j).rotationSpring);
setSphericalDrive(world, j);
const { angularDrive, rotationSpring } = getJoint(world, j);
assert.equal(angularDrive, undefined);
assert.equal(rotationSpring, undefined);
console.log(angularDrive, rotationSpring);
```
**Out[3]=**
```text
undefined undefined
```

### Possible Issues

Using a non-spherical joint throws `RangeError`, and unknown keys throw `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const sph = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
const errs = [];
for (const fn of [
  () => setSphericalDrive(world, h, {}),
  () => setSphericalDrive(world, sph, { speed: 1 })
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

See [`setSphericalLimits`](setSphericalLimits.md) and [`getSphericalAngles`](getSphericalAngles.md) for spherical joints.

[`setSphericalLimits`](setSphericalLimits.md) · [`getSphericalAngles`](getSphericalAngles.md) · [`setJointAxisMotor`](setJointAxisMotor.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1085`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1085)

<!-- END GENERATED -->
