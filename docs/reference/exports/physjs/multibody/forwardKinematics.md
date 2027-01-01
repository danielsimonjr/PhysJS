[PhysJS Reference](../../index.md) / [Multibody](index.md) / forwardKinematics

# forwardKinematics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/dynamics.ts#L47)

**Usage**

```ts
forwardKinematics(model, accelerations?)
```

`forwardKinematics(model, accelerations?)` recursively computes world-space COM `position`, scalar-first unit quaternion `rotation`, joint `origin` and `axis`, `linearVelocity`, `angularVelocity`, `linearAcceleration`, and `angularAcceleration` for every link in `model`.

## Import

```ts
import { forwardKinematics } from '@danielsimonjr/physjs';
```

## Details

- When `accelerations` is omitted, generalized joint accelerations default to zero (so `linearAcceleration` and `angularAcceleration` still include Coriolis and centripetal terms).
- Requires finite `model.position` and `model.velocity`. Floating and spherical quaternions are normalized when read (`checkedRotation`); a zero or non-finite quaternion, or a non-finite result, throws `RangeError`.

### TypeScript signatures

```ts
function forwardKinematics(m: Multibody, accelerations?: NumericInput): MultibodyFrame[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, forwardKinematics } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate COM position and velocity of a rotating pendulum link at `q = pi/2`, `qdot = 2 rad/s`.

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
arm.position[0] = Math.PI / 2;
arm.velocity[0] = 2;
const [f] = forwardKinematics(arm);
assert.ok(Math.abs(f.position[0]) < 1e-12 && Math.abs(f.position[1] - 1) < 1e-12);
assert.ok(Math.abs(f.linearVelocity[0] - (-2)) < 1e-12 && Math.abs(f.linearVelocity[1]) < 1e-12);
console.log(f.position.map((x) => Number(x.toFixed(2))).join(','), f.linearVelocity.map((x) => Number(x.toFixed(2))).join(','));
```
**Out[1]=**
```text
0,1,0 -2,0,0
```

### Scope

Passing generalized `accelerations` includes both tangential (`alpha x r`) and centripetal (`w x (w x r)`) accelerations.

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
arm.velocity[0] = 2;
const [f] = forwardKinematics(arm, [3]);
assert.ok(Math.abs(f.linearAcceleration[0] - (-4)) < 1e-12);
assert.ok(Math.abs(f.linearAcceleration[1] - 3) < 1e-12);
console.log(f.linearAcceleration.map((x) => Number(x.toFixed(2))).join(','));
```
**Out[2]=**
```text
-4,3,0
```

### Properties and Relations

At `q = pi/2` about `+Z`, `rotation` is the scalar-first quaternion `[cos(pi/4), 0, 0, sin(pi/4)]`.

**In[3]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
arm.position[0] = Math.PI / 2;
const [f] = forwardKinematics(arm);
const s = Math.SQRT1_2;
assert.ok(Math.abs(f.rotation[0] - s) < 1e-12 && Math.abs(f.rotation[3] - s) < 1e-12);
console.log(f.rotation.map((x) => Number(x.toFixed(4))).join(','));
```
**Out[3]=**
```text
0.7071,0,0,0.7071
```

### Possible Issues

Passing an `accelerations` vector of the wrong DOF length throws `TypeError`, and non-finite coordinates throw `RangeError`.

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
const errs = [];
try { forwardKinematics(arm, [1, 2]); } catch (e) { errs.push(e.name); }
arm.position[0] = NaN;
try { forwardKinematics(arm); } catch (e) { errs.push(e.name); }
assert.deepEqual(errs, ['TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError"]
```

## See Also

See [`inverseDynamics`](inverseDynamics.md), [`multibodyJacobian`](multibodyJacobian.md), and [`inverseKinematics`](inverseKinematics.md).

[`inverseDynamics`](inverseDynamics.md) · [`multibodyJacobian`](multibodyJacobian.md) · [`inverseKinematics`](inverseKinematics.md) · [`createMultibody`](createMultibody.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/dynamics.ts#L47)

<!-- END GENERATED -->
