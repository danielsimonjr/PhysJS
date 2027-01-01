[PhysJS Reference](../../index.md) / [World](index.md) / getDamping

# getDamping

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:311`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L311)

**Usage**

```ts
getDamping(world, body)
```

Read a live body's linear and angular damping coefficients in inverse seconds.

## Import

```ts
import { getDamping } from '@danielsimonjr/physjs';
```

## Details

- The return value has `linear` and `angular` properties read from the corresponding body fields.
- Each read constructs a fresh object.
- Use `setDamping` to change both coefficients. The setter checks both values before writing them.

### TypeScript signatures

```ts
function getDamping(world: World, body: BodyHandle): { linear: number; angular: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getDamping, createWorld, addBody, removeBody, setDamping } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the damping of a new body.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic' });
const damping = getDamping(world, body);
assert.deepEqual(damping, { linear: 0, angular: 0 });
console.log(damping.linear, damping.angular);
```
**Out[1]=**
```text
0 0
```

### Scope

Read independently configured linear and angular damping.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic', linearDamping: 2, angularDamping: 3 });
const damping = getDamping(world, body);
assert.deepEqual(damping, { linear: 2, angular: 3 });
console.log(damping.linear, damping.angular);
```
**Out[2]=**
```text
2 3
```

### Properties and Relations

The old read remains unchanged after setting new values.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic' });
const before = getDamping(world, body);
setDamping(world, body, 2, 3);
const after = getDamping(world, body);
assert.deepEqual(before, { linear: 0, angular: 0 });
assert.deepEqual(after, { linear: 2, angular: 3 });
console.log(before.linear, before.angular, after.linear, after.angular);
```
**Out[3]=**
```text
0 0 2 3
```

### Possible Issues

A removed handle cannot read a later body's damping.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic' });
removeBody(world, body);
addBody(world, { type: 'dynamic' });
assert.throws(() => getDamping(world, body), RangeError);
console.log('removed body rejected');
```
**Out[4]=**
```text
removed body rejected
```

## See Also

[`setDamping`](setDamping.md) · [`addBody`](addBody.md) · [`getGravityScale`](getGravityScale.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L311`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L311)

<!-- END GENERATED -->
