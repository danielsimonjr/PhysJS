[PhysJS Reference](../../index.md) / [World](index.md) / getWorldSolverOptions

# getWorldSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:347`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L347)

**Usage**

```ts
getWorldSolverOptions(world)
```

Read a copy of the resolved settings for the world's solver.

## Import

```ts
import { getWorldSolverOptions } from '@danielsimonjr/physjs';
```

## Details

- World creation resolves the supplied solver options and stores the result on the world.
- The getter returns a fresh settings object.
- Use `setWorldSolverOptions` to apply changes. That function merges and validates a patch.

### TypeScript signatures

```ts
function getWorldSolverOptions(world: World): NonNullable<SolverState['options']>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getWorldSolverOptions, createWorld, setWorldSolverOptions } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a configured iteration count.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 8, sleeping: false } });
const settings = getWorldSolverOptions(world);
assert.equal(settings.iterations, 8);
console.log(settings.iterations);
```
**Out[1]=**
```text
8
```

### Scope

Read a sleep setting together with the resolved warm-start setting.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 8, sleeping: false } });
const settings = getWorldSolverOptions(world);
assert.equal(settings.sleeping, false);
assert.equal(settings.warmStart, true);
console.log(settings.sleeping, settings.warmStart);
```
**Out[2]=**
```text
false true
```

### Properties and Relations

A partial update changes the requested field and retains other settings.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 8, sleeping: false } });
setWorldSolverOptions(world, { iterations: 12 });
const settings = getWorldSolverOptions(world);
assert.equal(settings.iterations, 12);
assert.equal(settings.sleeping, false);
console.log(settings.iterations, settings.sleeping);
```
**Out[3]=**
```text
12 false
```

### Possible Issues

Mutating the settings object returned by the getter leaves the world unchanged.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, solver: { iterations: 8, sleeping: false } });
const copy = getWorldSolverOptions(world);
copy.iterations = 20;
const settings = getWorldSolverOptions(world);
assert.equal(settings.iterations, 8);
console.log(settings.iterations);
```
**Out[4]=**
```text
8
```

## See Also

[`createWorld`](createWorld.md) · [`setWorldSolverOptions`](setWorldSolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L347`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/mobility.ts#L347)

<!-- END GENERATED -->
