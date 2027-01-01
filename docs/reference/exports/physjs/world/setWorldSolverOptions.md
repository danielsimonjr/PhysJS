[PhysJS Reference](../../index.md) / [World](index.md) / setWorldSolverOptions

# setWorldSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:358`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L358)

**Usage**

```ts
setWorldSolverOptions(world, patch)
```

Apply a partial update to world-level solver and sleep settings.

## Import

```ts
import { setWorldSolverOptions } from '@danielsimonjr/physjs';
```

## Details

- The setter merges the patch into the resolved settings and validates the merged result before replacing the settings.
- Turning off warm starting clears the impulse cache. Turning off sleeping wakes sleeping bodies immediately.
- The iteration count must be a positive safe integer. An invalid value fails before the new settings take effect.

### TypeScript signatures

```ts
function setWorldSolverOptions(world: World, patch: Partial<NonNullable<WorldOptions['solver']>>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { setWorldSolverOptions, createWorld, getWorldSolverOptions, addBody, isSleeping, sleepBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Change the number of solver iterations.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 8, sleeping: false } });
setWorldSolverOptions(world, { iterations: 12 });
const settings = getWorldSolverOptions(world);
assert.equal(settings.iterations, 12);
console.log(settings.iterations);
```
**Out[1]=**
```text
12
```

### Scope

Turn sleeping off after a body has gone to sleep.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -8] });
const body = addBody(world, { type: 'dynamic' });
sleepBody(world, body);
assert.equal(isSleeping(world, body), true);
setWorldSolverOptions(world, { sleeping: false });
const sleeping = isSleeping(world, body);
assert.equal(sleeping, false);
console.log(sleeping);
```
**Out[2]=**
```text
false
```

### Properties and Relations

Change the broadphase and preserve the configured iteration count.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 8, sleeping: false } });
setWorldSolverOptions(world, { broadphase: 'tree' });
const settings = getWorldSolverOptions(world);
assert.equal(settings.broadphase, 'tree');
assert.equal(settings.iterations, 8);
console.log(settings.broadphase, settings.iterations);
```
**Out[3]=**
```text
tree 8
```

### Possible Issues

Check that a rejected patch leaves both settings intact.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 8, sleeping: false } });
const before = getWorldSolverOptions(world);
assert.throws(() => setWorldSolverOptions(world, { iterations: 0, sleeping: true }), RangeError);
const after = getWorldSolverOptions(world);
assert.deepEqual(after, before);
assert.equal(after.iterations, 8);
assert.equal(after.sleeping, false);
console.log(after.iterations, after.sleeping);
```
**Out[4]=**
```text
8 false
```

## See Also

[`getWorldSolverOptions`](getWorldSolverOptions.md) · [`sleepBody`](sleepBody.md) · [`createWorld`](createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L358`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mobility.ts#L358)

<!-- END GENERATED -->
