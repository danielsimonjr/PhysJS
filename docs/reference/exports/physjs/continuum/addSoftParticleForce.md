[PhysJS Reference](../../index.md) / [Continuum](index.md) / addSoftParticleForce

# addSoftParticleForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-particle-loads.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/continuum/soft-particle-loads.ts#L131)

**Usage**

```ts
addSoftParticleForce(s, index, force)
```

Add a persistent force in N to a free particle.

## Import

```ts
import { addSoftParticleForce } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addSoftParticleForce(s: SoftBody, index: number, force: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addSoftBody, addSoftParticleForce, createWorld, getLinearVelocity, resetSoftForces, stepSoftBodies } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply 8 N along x to particle 1, which has a mass of 2 kg. One step of 0.125 s after adding the force gives an x velocity of 0.5 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0]], masses: [1, 2] });
const dt = 0.125;

addSoftParticleForce(body, 1, [8, 0]);
stepSoftBodies(world, [body], dt);

const speeds = body.particles.map((handle) => getLinearVelocity(world, handle)[0]);

assert.deepEqual(speeds, [0, 0.5]);
console.log(JSON.stringify(speeds));
```
**Out[1]=**
```text
[0,0.5]
```

### Scope

The same force remains active for the next step.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0]], masses: [1, 2] });
const dt = 0.125;

addSoftParticleForce(body, 1, [8, 0]);
stepSoftBodies(world, [body], dt);
stepSoftBodies(world, [body], dt);

const speeds = body.particles.map((handle) => getLinearVelocity(world, handle)[0]);

assert.deepEqual(speeds, [0, 1]);
console.log(JSON.stringify(speeds));
```
**Out[2]=**
```text
[0,1]
```

### Properties and Relations

Reset the forces after one step. On the next step, particle 1 still has an x velocity of 0.5 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0]], masses: [1, 2] });
const dt = 0.125;

addSoftParticleForce(body, 1, [8, 0]);
stepSoftBodies(world, [body], dt);
resetSoftForces(body);
stepSoftBodies(world, [body], dt);

const speeds = body.particles.map((handle) => getLinearVelocity(world, handle)[0]);

assert.deepEqual(speeds, [0, 0.5]);
console.log(JSON.stringify(speeds));
```
**Out[3]=**
```text
[0,0.5]
```

## See Also

[`addSoftBodyForce`](addSoftBodyForce.md) · [`applySoftBodyImpulse`](applySoftBodyImpulse.md) · [`applySoftImpulseAtPoint`](applySoftImpulseAtPoint.md) · [`applySoftParticleImpulse`](applySoftParticleImpulse.md) · [`applySoftRadialImpulse`](applySoftRadialImpulse.md) · [`applySoftVelocityChange`](applySoftVelocityChange.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-particle-loads.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/continuum/soft-particle-loads.ts#L131)

<!-- END GENERATED -->
