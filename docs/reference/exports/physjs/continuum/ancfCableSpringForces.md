[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableSpringForces

# ancfCableSpringForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-spring.ts:190`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-spring.ts#L190)

**Usage**

```ts
ancfCableSpringForces(c)
```

Evaluate just the spring loads and energy at the current position and velocity, without mutating the cable.

## Import

```ts
import { ancfCableSpringForces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCableSpringForces(c: Cable): AncfCableSpringResult[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfCableSpringForces, createAncfCable, createSparseAncfCable } from '@danielsimonjr/physjs';
```

### Basic Examples

Read tension, endpoint forces, and stored energy for a spring extended by 1 m.

**In[1]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
  springs: [{ a: { position: [0, 0, 0] }, b: { node: 1 }, stiffness: 8, restLength: 1 }],
});

const [spring] = ancfCableSpringForces(cable);
assert.equal(spring!.extension, 1);
assert.equal(spring!.tension, 8);
assert.equal(spring!.forceOnA[0], 8);
assert.equal(spring!.forceOnB[0], -8);
assert.equal(spring!.energy, 4);
console.log(spring!.extension, spring!.tension, spring!.energy);
```
**Out[1]=**
```text
1 8 4
```

### Scope

At the default neutral length, separating the endpoints produces dashpot tension and dissipates power.

**In[2]:=**
```ts
const cable = createSparseAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
  springs: [{ a: { position: [0, 0, 0] }, b: { node: 1 }, stiffness: 8, damping: 3 }],
});

cable.velocity[6] = 2;
const [spring] = ancfCableSpringForces(cable);
assert.equal(spring!.extension, 0);
assert.equal(spring!.speed, 2);
assert.equal(spring!.tension, 6);
assert.equal(spring!.dampingPower, 12);
console.log(spring!.speed, spring!.tension, spring!.dampingPower);
```
**Out[2]=**
```text
2 6 12
```

### Properties and Relations

A compressed spring pushes its endpoints apart. Reading its force leaves the load vector unchanged.

**In[3]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
  springs: [{ a: { position: [0, 0, 0] }, b: { node: 1 }, stiffness: 8, restLength: 3 }],
});

const before = cable.load.slice();
const [spring] = ancfCableSpringForces(cable);
assert.equal(spring!.tension, -8);
assert.equal(spring!.forceOnA[0], -8);
assert.equal(spring!.forceOnB[0], 8);
assert.deepEqual(cable.load, before);
console.log(spring!.tension, spring!.forceOnA[0], spring!.forceOnB[0]);
```
**Out[3]=**
```text
-8 -8 8
```

## See Also

[`AncfCableSpring`](AncfCableSpring.md) · [`AncfCableSpringPoint`](AncfCableSpringPoint.md) · [`AncfCableSpringResult`](AncfCableSpringResult.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-spring.ts#L190`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-spring.ts#L190)

<!-- END GENERATED -->
