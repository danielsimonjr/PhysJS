[PhysJS Reference](../../index.md) / [Multibody](index.md) / applyMultibodyImpulse

# applyMultibodyImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:307`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/dynamics.ts#L307)

**Usage**

```ts
applyMultibodyImpulse(model, id, impulse, point?, angularImpulse?)
```

`applyMultibodyImpulse(model, id, impulse, point?, angularImpulse?)` applies an instantaneous world-space linear `impulse` (N s) at `point` (default COM) and optional pure `angularImpulse` (N m s) to link `id`, updating `model.velocity` in place via `H(q)^-1 J^T` (respecting loop constraints, mimics without backlash and planetaries without a `mesh`).

## Import

```ts
import { applyMultibodyImpulse } from '@danielsimonjr/physjs';
```

## Details

- Computes generalized impulse `rhs = multibodyGeneralizedForce(model, id, impulse, point, angularImpulse)`, solves `delta = H^-1 rhs`, projects through `loopProjection(...).mobility` if constraints exist, and adds `delta` to `model.velocity`.
- Throws `RangeError` for unknown link `id` or non-finite impulse, and `TypeError` for invalid vector lengths.

### TypeScript signatures

```ts
function applyMultibodyImpulse(m: Multibody, id: string, impulse: NumericInput, point?: NumericInput, angularImpulse?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, applyMultibodyImpulse } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply a `+Y` linear impulse of `6 N s` at `[1, 0, 0]` to a link with effective inertia `3 kg m^2` (`delta_qdot = 6 / 3 = 2 rad/s`).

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
applyMultibodyImpulse(arm, 'link1', [0, 6, 0]);
assert.ok(Math.abs(arm.velocity[0] - 2) < 1e-12);
console.log(Number(arm.velocity[0].toFixed(4)));
```
**Out[1]=**
```text
2
```

### Scope

Supply an explicit contact `point` and optional pure `angularImpulse`.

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
applyMultibodyImpulse(arm, 'link1', [0, 3, 0], [2, 0, 0], [0, 0, 3]);
assert.ok(Math.abs(arm.velocity[0] - 3) < 1e-12);
console.log(Number(arm.velocity[0].toFixed(4)));
```
**Out[2]=**
```text
3
```

### Properties and Relations

Impulses accumulate additively on `model.velocity` and respect a mimic without backlash.

**In[3]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], mimic: { joint: 'a', multiplier: 2 } }
  ]
});
applyMultibodyImpulse(m, 'a', [0, 0, 0], undefined, [0, 0, 2.5]);
applyMultibodyImpulse(m, 'a', [0, 0, 0], undefined, [0, 0, 2.5]);
assert.ok(Math.abs(m.velocity[1] - 2 * m.velocity[0]) < 1e-12);
console.log(Number(m.velocity[0].toFixed(2)), Number(m.velocity[1].toFixed(2)));
```
**Out[3]=**
```text
1 2
```

### Possible Issues

An unknown link ID throws `RangeError`, and a malformed impulse vector throws `TypeError`.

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
  () => applyMultibodyImpulse(arm, 'missing', [0, 1, 0]),
  () => applyMultibodyImpulse(arm, 'link1', [0, 1])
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

See [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md), [`multibodyContactFeedback`](multibodyContactFeedback.md), and [`forwardDynamics`](forwardDynamics.md).

[`multibodyGeneralizedForce`](multibodyGeneralizedForce.md) · [`multibodyContactFeedback`](multibodyContactFeedback.md) · [`forwardDynamics`](forwardDynamics.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L307`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/dynamics.ts#L307)

<!-- END GENERATED -->
