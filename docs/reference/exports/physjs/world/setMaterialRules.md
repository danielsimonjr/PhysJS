[PhysJS Reference](../../index.md) / [World](index.md) / setMaterialRules

# setMaterialRules

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1017`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1017)

**Usage**

```ts
setMaterialRules(world, handle, rules)
```

`setMaterialRules(world, handle, rules)` installs per-coefficient combination rules on one collider, replacing every rule it carried, so contacts mixing this collider's material coefficients with another collider's resolve under the higher-precedence rule of the two; an empty object restores the catalog defaults.

## Import

```ts
import { setMaterialRules } from '@danielsimonjr/physjs';
```

## Details

- `rules` keys are the five material fields (`friction`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `restitution`); values come from `COMBINE_RULES` in ascending precedence: `geometricMean`, `average`, `min`, `multiply`, `max`.
- At each solved contact the pair rule is the higher-precedence explicit entry of either collider (`COMBINE_RULES[Math.max(rank(a), rank(b))] ?? MATERIAL_FIELDS[name].combine`, functions/src/dynamics/solver.ts:617), so the resolution is symmetric and collider creation order is irrelevant. With no explicit entry on either side, the catalog defaults from `MATERIAL_FIELDS` apply: `geometricMean` for `friction`, `max` for `restitution` and the rolling and spinning fields.
- The combine functions are `geometricMean = sqrt(a*b)` (falling back to `sqrt(a)*sqrt(b)` when `a*b` overflows), `average` = `a/2 + b/2`, `min`, `multiply = min(Number.MAX_VALUE, a*b)` and `max` (functions/src/dynamics/solver.ts:79). The resolution takes the colliders' stored coefficients; a coefficient never authored falls back to the catalog initial value (0.5 for `friction`, 0 for the other fields).
- The write changes rules only, never coefficient values: `friction` and the rest stay as authored (`setColliderMaterial` writes those), and a per-step `preSolve` `ContactMaterial` override wins over any installed rule (functions/src/dynamics/solver.ts:620).
- The object replaces the collider's rule set wholesale, not per-coefficient: a later call drops earlier custom entries, and an empty `{}` records an empty set so every coefficient resolves under the catalog default rule.
- The new rules apply from the next solved contact with no geometry, mass or broadphase change, and the call wakes the edited collider's body plus the partner bodies of its touching pairs, so the change reaches sleeping contacts on the next step. Behavior is identical on the WASM stepper (checksum parity, functions/tests/materials.test.ts:41).
- For the rolling and spinning fields the coefficients combine before radius scaling (functions/tests/rolling-resistance.test.ts:103). The same rank resolution reads `combine.friction` for track and ray-cast-vehicle friction, where the vehicle's `frictionRule` step option and the road collider's entry resolve by precedence, and a raw vehicle friction is used when neither side carries a rule (functions/src/vehicle.ts:822, functions/src/tracks.ts:368). Multibody scenes resolve by the same rank (functions/src/multibody/contact.ts:78). A plain collider creation `combine` field routes through the same validation, and [`getCollider`](getCollider.md) reads the installed rules back from the record's `combine` property.
- Validation runs before the handle check and writes nothing on failure: a non-object throws `TypeError: combine must be an object; got ...`, an unknown key throws `TypeError` naming the first unknown key (e.g. `combine has no field "grip"; known fields: friction, rollingResistance, rollingFriction, spinningFriction, restitution`), and any value outside `COMBINE_RULES` throws `RangeError: invalid material combination rule`. A removed handle throws `RangeError: collider handle <n> is not live in this world`; a collider packed in a voxel grid throws `RangeError: edit the parent voxel grid instead of its packed collider`.

### TypeScript signatures

```ts
function setMaterialRules(world: World, handle: ColliderHandle, rules: MaterialRules): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, colliderAabb, createWorld, getCollider, getLinearVelocity, getMass, isSleeping, removeCollider, setAxisLocks, setColliderMaterial, setMaterialRules, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

An explicit restitution rule on one collider decides the pair: the bounce follows the installed rule, and getCollider reads the rules back.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const wallCollider = addCollider(world, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1, restitution: 0.75 });
const body = addBody(world, { type: 'dynamic', position: [0, 1], linearVelocity: [0, -4] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, restitution: 0.25 });
setMaterialRules(world, wallCollider, { restitution: 'average' });
step(world, 0.01);
console.log(getLinearVelocity(world, body)[1].toFixed(6));
console.log(JSON.stringify(getCollider(world, wallCollider).combine));
```
**Out[1]=**
```text
2.000000
{"restitution":"average"}
```

Coulomb friction on a belt: the pair friction resolves to min(1, 0.25) = 0.25, so the ball picks up 0.25 m/s along the belt instead of the catalog geometricMean's 0.5 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.5] });
setAxisLocks(world, body, { rotation: true });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 1 });
const floor = addBody(world, { type: 'static', position: [0, -1] });
const belt = addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 5] }, rotation: [Math.PI / 2], surfaceVelocity: [0, -2], density: 1, friction: 0.25 });
setMaterialRules(world, belt, { friction: 'min' });
step(world, 0.1);
console.log([getLinearVelocity(world, body)[0].toFixed(6), JSON.stringify(getCollider(world, belt).combine)].join(' '));
```
**Out[2]=**
```text
0.250000 {"friction":"min"}
```

### Scope

Precedence is decided per pair in either collider order: min outranks average, max outranks multiply, and reversing the creation order changes nothing.

**In[3]:=**
```ts
const bounce = (a, b, reverse) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const shape = { type: 'circle', radius: 0.5 };
  const wall = () => addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1, restitution: 0.75, combine: { restitution: b } });
  const ball = () => {
    const moving = addBody(world, { type: 'dynamic', position: [0, 1], linearVelocity: [0, -4] });
    addCollider(world, moving, { shape, density: 1, restitution: 0.25, combine: { restitution: a } });
    return moving;
  };
  if (reverse) wall();
  const moving = ball();
  if (!reverse) wall();
  step(world, 0.01);
  return getLinearVelocity(world, moving)[1].toFixed(6);
};
console.log([bounce('average', 'min', false), bounce('average', 'min', true), bounce('max', 'multiply', false)].join(' '));
```
**Out[3]=**
```text
1.000000 1.000000 3.000000
```

An empty rules object clears every explicit entry, and the contact falls back to the catalog default rule for restitution (max).

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const wallCollider = addCollider(world, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1, restitution: 0.75, combine: { restitution: 'average' } });
const body = addBody(world, { type: 'dynamic', position: [0, 1], linearVelocity: [0, -4] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, restitution: 0.25 });
setMaterialRules(world, wallCollider, {});
console.log(JSON.stringify(getCollider(world, wallCollider).combine));
step(world, 0.01);
console.log(getLinearVelocity(world, body)[1].toFixed(6));
```
**Out[4]=**
```text
{}
3.000000
```

### Properties and Relations

Rules and values are independent edits: setColliderMaterial writes the coefficient, setMaterialRules writes how it mixes, and the belt contact uses min(1, 0.4).

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.5] });
setAxisLocks(world, body, { rotation: true });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 1 });
const floor = addBody(world, { type: 'static', position: [0, -1] });
const belt = addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 5] }, rotation: [Math.PI / 2], surfaceVelocity: [0, -2], density: 1, friction: 0.25 });
setColliderMaterial(world, belt, { friction: 0.4 });
setMaterialRules(world, belt, { friction: 'min' });
const record = getCollider(world, belt);
console.log([String(record.friction), JSON.stringify(record.combine)].join(' '));
step(world, 0.1);
console.log(getLinearVelocity(world, body)[0].toFixed(6));
```
**Out[5]=**
```text
0.4 {"friction":"min"}
0.400000
```

The write wakes a sleeping contact partner so the next step sees the rule, while mass and geometric bounds stay untouched.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const slab = addCollider(world, addBody(world, { type: 'static', position: [0, -0.25] }), { shape: { type: 'rectangle', halfExtents: [1, 0.25] }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.25] });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
step(world, 0.01);
const mass = getMass(world, body);
const bounds = JSON.stringify(colliderAabb(world, getCollider(world, ball)));
sleepBody(world, body);
console.log(isSleeping(world, body));
setMaterialRules(world, slab, { friction: 'min' });
console.log(isSleeping(world, body));
console.log([mass === getMass(world, body), JSON.stringify(colliderAabb(world, getCollider(world, ball))) === bounds].join(' '));
```
**Out[6]=**
```text
true
false
true true
```

### Possible Issues

Every invalid rules object throws before anything is written, and the checksum is unchanged by the failed calls.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const saved = checksum(world);
const attempt = (rules) => {
  try {
    setMaterialRules(world, handle, rules);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt('min');
attempt(null);
attempt(['min']);
attempt({ grip: 'min' });
attempt({ friction: 'sum' });
attempt({ friction: 3 });
console.log(checksum(world) === saved);
```
**Out[7]=**
```text
TypeError: combine must be an object; got string
TypeError: combine must be an object; got null
TypeError: combine must be an object; got [min]
TypeError: combine has no field "grip"; known fields: friction, rollingResistance, rollingFriction, spinningFriction, restitution
RangeError: invalid material combination rule
RangeError: invalid material combination rule
true
```

Rules are validated before the handle: with an invalid object and a removed collider the rule error wins, and with a valid object the stale handle is reported.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
removeCollider(world, handle);
try {
  setMaterialRules(world, handle, { friction: 'sum' });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  setMaterialRules(world, handle, { friction: 'min' });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: invalid material combination rule
RangeError: collider handle 1 is not live in this world
```

## See Also

See [`setColliderMaterial`](setColliderMaterial.md) to write the coefficients themselves, [`addCollider`](addCollider.md) for the creator-side `combine` descriptor field, [`getCollider`](getCollider.md) to read the installed rules back, [`setSurfaceVelocity`](setSurfaceVelocity.md) for the belt motion the friction rule gates, and [`removeCollider`](removeCollider.md) for the stale-handle wall.

[`setColliderMaterial`](setColliderMaterial.md) · [`addCollider`](addCollider.md) · [`getCollider`](getCollider.md) · [`setSurfaceVelocity`](setSurfaceVelocity.md) · [`removeCollider`](removeCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1017`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1017)

<!-- END GENERATED -->
