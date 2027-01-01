[PhysJS Reference](../../index.md) / [Multibody](index.md) / inverseKinematics

# inverseKinematics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/ik.ts:82`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/ik.ts#L82)

**Usage**

```ts
inverseKinematics(model, targets, options?)
```

`inverseKinematics(model, targets, options?)` solves a damped Gauss–Newton inverse kinematics problem over one or more simultaneous link pose/position `targets` keeping joint limits and spherical cone/twist bounds as hard limits and fitting loops, mimics and stabilized rigid planetaries as least-squares residuals, returning `{ position, converged, iterations, positionError, rotationError }` without mutating `model`.

## Import

```ts
import { inverseKinematics } from '@danielsimonjr/physjs';
```

## Details

- Each `MultibodyTarget` specifies `id`, desired world `position` (at link COM or local `offset`) and/or desired world scalar-first unit quaternion `rotation`, plus optional `positionWeight` and `rotationWeight` (default `1`).
- `options` supports `damping` (default `1e-3`), `maxIterations` (default `64`), `maxStep` (default `0.35` m or rad), `tolerance` (default `1e-6` m/rad), and boolean `lockBase` (default `false`, freezes floating-base DOFs).
- Never mutates `model.position`; assign `model.position.set(result.position)` to apply the solution.

### TypeScript signatures

```ts
function inverseKinematics(m: Multibody, targets: readonly MultibodyTarget[], options?: InverseKinematicsOptions): InverseKinematicsResult
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, forwardKinematics, inverseKinematics } from '@danielsimonjr/physjs';
```

### Basic Examples

Solve 2-link planar arm IK for a target end-effector position and verify the solved tip matches within tolerance.

**In[1]:=**
```ts
const arm2 = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'l1', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [0.1, 0.1, 0.1], coordinate: 0.2 },
    { id: 'l2', parent: 'l1', type: 'hinge', axis: [0, 0, 1], origin: [1, 0, 0], center: [0.5, 0, 0], mass: 1, inertia: [0.1, 0.1, 0.1], coordinate: 0.4 }
  ]
});
const sol = inverseKinematics(arm2, [{ id: 'l2', offset: [0.5, 0, 0], position: [1, 1, 0] }]);
assert.equal(sol.converged, true);
assert.ok(sol.positionError < 1e-5);
console.log(sol.converged, sol.positionError < 1e-5);
```
**Out[1]=**
```text
true true
```

### Scope

Solve pure orientation target using a scalar-first quaternion (`pi/2` about `+Z`).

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
const s = Math.SQRT1_2;
const sol = inverseKinematics(arm, [{ id: 'link1', rotation: [s, 0, 0, s] }]);
assert.equal(sol.converged, true);
assert.ok(Math.abs(sol.position[0] - Math.PI / 2) < 1e-5);
console.log(sol.converged, Number(sol.position[0].toFixed(4)));
```
**Out[2]=**
```text
true 1.5708
```

### Properties and Relations

`inverseKinematics` does not mutate `model.position` in place.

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
const before = arm.position[0];
const sol = inverseKinematics(arm, [{ id: 'link1', position: [0, 1, 0] }]);
assert.equal(arm.position[0], before);
arm.position.set(sol.position);
const [f] = forwardKinematics(arm);
assert.ok(Math.abs(f.position[1] - 1) < 1e-5);
console.log(before, Number(f.position[1].toFixed(4)));
```
**Out[3]=**
```text
0 1
```

### Possible Issues

Empty `targets`, unknown link ID, or non-positive `maxIterations` throws immediately.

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
for (const fn of [
  () => inverseKinematics(arm, []),
  () => inverseKinematics(arm, [{ id: 'missing', position: [0, 0, 0] }]),
  () => inverseKinematics(arm, [{ id: 'link1', position: [1, 0, 0] }], { maxIterations: 0 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError","RangeError"]
```

## See Also

See [`forwardKinematics`](forwardKinematics.md) and [`multibodyJacobian`](multibodyJacobian.md) for forward pose/Jacobian queries.

[`forwardKinematics`](forwardKinematics.md) · [`multibodyJacobian`](multibodyJacobian.md) · [`createMultibody`](createMultibody.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/ik.ts#L82`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/ik.ts#L82)

<!-- END GENERATED -->
