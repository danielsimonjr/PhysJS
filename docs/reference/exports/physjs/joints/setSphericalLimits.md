[PhysJS Reference](../../index.md) / [Joints](index.md) / setSphericalLimits

# setSphericalLimits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1101`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1101)

**Usage**

```ts
setSphericalLimits(world, handle, limits?)
```

`setSphericalLimits(world, handle, limits?)` sets or replaces the swing `coneAngle` (rad) and/or `twistLimits` (`[min, max]` rad) on a 3-D `spherical` joint, or releases both stops when `limits` is omitted.

## Import

```ts
import { setSphericalLimits } from '@danielsimonjr/physjs';
```

## Details

- Requires a live 3-D `spherical` joint (`RangeError` otherwise). Allowed keys are `coneAngle` and `twistLimits`; unknown keys throw `TypeError`.
- Swing cone angle and twist limits are measured in radians from the joint's reference orientation. `coneAngle` lies in `[0, pi]`; `twistLimits` are ordered and lie within `±0.99 pi`.

### TypeScript signatures

```ts
function setSphericalLimits(world: World, handle: JointHandle, limits?: SphericalLimits): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setSphericalLimits } from '@danielsimonjr/physjs';
```

### Basic Examples

Configure a 45-degree (`pi/4` rad) swing cone and symmetric twist stops on a 3-D spherical joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
setSphericalLimits(world, j, { coneAngle: Math.PI / 4, twistLimits: [-0.5, 0.5] });
const rec = getJoint(world, j);
assert.ok(Math.abs(rec.coneAngle - Math.PI / 4) < 1e-12);
assert.deepEqual(rec.twistLimits, [-0.5, 0.5]);
console.log(Number(rec.coneAngle.toFixed(4)), JSON.stringify(rec.twistLimits));
```
**Out[1]=**
```text
0.7854 [-0.5,0.5]
```

### Scope

Omitting `limits` removes both `coneAngle` and `twistLimits`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0], coneAngle: 0.5 });
setSphericalLimits(world, j);
const rec = getJoint(world, j);
assert.equal(rec.coneAngle, undefined);
assert.equal(rec.twistLimits, undefined);
console.log(rec.coneAngle, rec.twistLimits);
```
**Out[2]=**
```text
undefined undefined
```

### Properties and Relations

Can set only `coneAngle` while leaving twist unconstrained.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
setSphericalLimits(world, j, { coneAngle: 0.6 });
const rec = getJoint(world, j);
assert.equal(rec.coneAngle, 0.6);
assert.equal(rec.twistLimits, undefined);
console.log(rec.coneAngle, rec.twistLimits);
```
**Out[3]=**
```text
0.6 undefined
```

### Possible Issues

Negative `coneAngle` throws `RangeError`, and unknown keys throw `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => setSphericalLimits(world, j, { coneAngle: -0.1 }),
  () => setSphericalLimits(world, j, { maxCone: 0.5 })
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

See [`getSphericalAngles`](getSphericalAngles.md) to measure current swing and twist and [`setSphericalDrive`](setSphericalDrive.md) to drive the joint.

[`getSphericalAngles`](getSphericalAngles.md) · [`setSphericalDrive`](setSphericalDrive.md) · [`addJoint`](addJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1101`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1101)

<!-- END GENERATED -->
