[PhysJS Reference](../../index.md) / [World](index.md) / setMaterialRules

# setMaterialRules

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1168`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1168)

**Usage**

```ts
setMaterialRules(world, handle, rules)
```

`setMaterialRules(world, handle, rules)` sets how a collider combines its material values with the values of the other collider in a contact. `rules` maps a material field to a rule name.

## Import

```ts
import { setMaterialRules } from '@danielsimonjr/physjs';
```

## Details

- The fields are `friction`, `restitution`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `youngModulus`, `poissonRatio` and `adhesion`.
- The rules are `geometricMean`, `average`, `min`, `multiply` and `max`.
- When the two colliders have different rules for a field, the later name in this list is used.
- Without a rule, `friction` uses `geometricMean`, `poissonRatio` uses `average`, and `youngModulus` and `adhesion` use `min`. The other fields use `max`.
- A rule for `adhesion` has an effect only in smooth contact (SMC), which needs a finite `youngModulus` on one or both colliders. The default `min` gives no adhesion when only one collider sets it. SMC calculates the stiffness of the pair from the two values of `youngModulus` and `poissonRatio`, so the call stores a rule for these two fields, but the solver does not use it.
- `userMaterialId` is not a material field and has no rule. For your own mixing, set the ID with `addCollider` or `setColliderMaterial`, read it in the `preSolve` hook of `step`, and return the coefficients for the contact.
- The call replaces all rules of the collider. A field that you omit returns to its default, and an empty object restores all defaults.
- A solid, enabled collider wakes its body and the bodies in contact with it. A sensor or a disabled collider wakes no body.
- An unknown field throws a `TypeError`. An unknown rule throws a `RangeError`.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function setMaterialRules(world: World, handle: ColliderHandle, rules: MaterialRules): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, getLinearVelocity, setMaterialRules, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball with restitution 1 hits a wall with restitution 0. The default rule `max` returns it at -5 m/s. The rule `min` stops it.

**In[1]:=**
```ts
const speedWith = (rules) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const wall = addBody(world, { type: 'static', position: [2, 0] });
  addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', linearVelocity: [5, 0] });
  const h = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1, restitution: 1 });
  setMaterialRules(world, h, rules);
  for (let i = 0; i < 30; i++) step(world, 1 / 60);
  return getLinearVelocity(world, ball)[0];
};
const speeds = [speedWith({}), speedWith({ restitution: 'min' })];
assert.ok(Math.abs(speeds[0] + 5) < 1e-9 && Math.abs(speeds[1]) < 1e-9);
console.log(speeds.map((v) => Math.round(v * 1e6) / 1e6 + 0));
```
**Out[1]=**
```text
[-5,0]
```

### Scope

Set 2 rules at the same time.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setMaterialRules(world, h, { friction: 'min', restitution: 'average' });
const { combine } = getCollider(world, h);
assert.deepEqual(combine, { friction: 'min', restitution: 'average' });
console.log(combine);
```
**Out[2]=**
```text
{"friction":"min","restitution":"average"}
```

Rules cannot use a material ID, but a `preSolve` hook can. The hook gives a restitution of 0 to each contact of the material 7, so the ball with restitution 1 stops: 0 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', linearVelocity: [5, 0] });
const h = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1, restitution: 1, userMaterialId: 7 });
setMaterialRules(world, h, { restitution: 'max' });
const preSolve = ({ colliderA, colliderB }) =>
  [colliderA, colliderB].some((c) => getCollider(world, c).userMaterialId === 7) ? { restitution: 0 } : undefined;
for (let i = 0; i < 30; i++) step(world, 1 / 60, { preSolve });
const speed = Math.abs(getLinearVelocity(world, ball)[0]);
assert.equal(getCollider(world, h).restitution, 1);
assert.ok(speed < 1e-9);
console.log(speed.toFixed(6));
```
**Out[3]=**
```text
0.000000
```

### Properties and Relations

`max` is later in the list than `min`, so it is used when the two colliders differ. The ball returns at -5 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const w = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', linearVelocity: [5, 0] });
const h = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1, restitution: 1 });
setMaterialRules(world, h, { restitution: 'min' });
setMaterialRules(world, w, { restitution: 'max' });
for (let i = 0; i < 30; i++) step(world, 1 / 60);
const speed = getLinearVelocity(world, ball)[0];
assert.ok(Math.abs(speed + 5) < 1e-9);
console.log(speed.toFixed(6));
```
**Out[4]=**
```text
-5.000000
```

Only one of two SMC circles has an adhesion of 500 N. With the default rule `min`, there is no pull, and the circle moves away (positive speed). With the rule `max`, the adhesion pulls it back (negative speed).

**In[5]:=**
```ts
const run = (rules) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const soft = { shape: { type: 'circle', radius: 1 }, density: 1, youngModulus: 1e5 };
  const h = addCollider(world, addBody(world, { type: 'static' }), soft);
  const body = addBody(world, { type: 'dynamic', position: [1.99, 0], linearVelocity: [0.05, 0] });
  const sticky = addCollider(world, body, { ...soft, adhesion: 500 });
  assert.equal(getCollider(world, sticky).adhesion, 500);
  setMaterialRules(world, h, rules);
  for (let i = 0; i < 5; i++) step(world, 0.001);
  return getLinearVelocity(world, body)[0];
};
const signs = [run({}), run({ adhesion: 'max' })].map(Math.sign);
assert.deepEqual(signs, [1, -1]);
console.log(signs);
```
**Out[5]=**
```text
[1,-1]
```

### Possible Issues

The call replaces the old rules. The friction rule is gone after the second call.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setMaterialRules(world, h, { friction: 'max' });
setMaterialRules(world, h, { restitution: 'max' });
const { combine } = getCollider(world, h);
assert.deepEqual(combine, { restitution: 'max' });
console.log(combine);
```
**Out[6]=**
```text
{"restitution":"max"}
```

`userMaterialId` is not a material field, and the call throws.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
let message = '';
try {
  setMaterialRules(world, h, { userMaterialId: 'max' });
} catch (error) {
  message = error.name + ': ' + error.message;
}
const text = message.split(';')[0];
assert.equal(text, 'TypeError: combine has no field "userMaterialId"');
console.log(text);
```
**Out[7]=**
```text
TypeError: combine has no field "userMaterialId"
```

A collider handle carries no world identity. A handle from world `a` changes the unrelated collider of world `b`.

**In[8]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setMaterialRules(b, ca, { friction: 'max' });
const rules = [getCollider(a, ca).combine, getCollider(b, cb).combine];
assert.deepEqual(rules, [undefined, { friction: 'max' }]);
console.log(String(rules[0]), rules[1]);
```
**Out[8]=**
```text
undefined {"friction":"max"}
```

## See Also

See [`setColliderMaterial`](setColliderMaterial.md) for the values, [`setSurfaceVelocity`](setSurfaceVelocity.md) for a conveyor, and [`setChainMaterial`](setChainMaterial.md) for a chain.

[`setColliderMaterial`](setColliderMaterial.md) · [`setSurfaceVelocity`](setSurfaceVelocity.md) · [`setChainMaterial`](setChainMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1168`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1168)

<!-- END GENERATED -->
