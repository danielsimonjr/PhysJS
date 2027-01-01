[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyContactFeedback

# multibodyContactFeedback

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:153`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/integration.ts#L153)

**Usage**

```ts
multibodyContactFeedback(model, bodies)
```

`multibodyContactFeedback(model, bodies)` returns a `postSolve` callback `(result: SolvedContact) => void` that feeds solved rigid-world contact impulses on proxy `bodies` back into `model.velocity` via `applyMultibodyImpulse` for the next multibody step.

## Import

```ts
import { multibodyContactFeedback } from '@danielsimonjr/physjs';
```

## Details

- Validates `bodies` upfront via `validateMapping(model, bodies)`.
- Applies `-impulse` to a mapped `bodyA` and `+impulse` to a mapped `bodyB` at `result.position`. Unmapped bodies are ignored.

### TypeScript signatures

```ts
function multibodyContactFeedback(m: Multibody, bodies: ReadonlyMap<string, BodyHandle>): (result: SolvedContact) => void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createMultibody, createWorld, multibodyContactFeedback } from '@danielsimonjr/physjs';
```

### Basic Examples

Invoke the returned `postSolve` hook with a solved contact impulse on `bodyB` and observe velocity change on the link.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static' });
const proxy = addBody(world, { type: 'kinematic-position' });
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'arm', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 2, inertia: [0.5, 0.5, 1] }]
});
const hook = multibodyContactFeedback(m, new Map([['arm', proxy]]));
hook({ contact: { bodyA: ground, bodyB: proxy }, position: [1, 0, 0], impulse: [0, 6, 0] });
assert.ok(Math.abs(m.velocity[0] - 2) < 1e-12);
console.log(Number(m.velocity[0].toFixed(2)));
```
**Out[1]=**
```text
2
```

### Scope

When the proxy is `bodyA`, the hook applies `-impulse` consistently with Newton's third law.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const wall = addBody(world, { type: 'static' });
const proxy = addBody(world, { type: 'kinematic-position' });
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'arm', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 2, inertia: [0.5, 0.5, 1] }]
});
const hook = multibodyContactFeedback(m, new Map([['arm', proxy]]));
hook({ contact: { bodyA: proxy, bodyB: wall }, position: [1, 0, 0], impulse: [0, 6, 0] });
assert.ok(Math.abs(m.velocity[0] - (-2)) < 1e-12);
console.log(Number(m.velocity[0].toFixed(2)));
```
**Out[2]=**
```text
-2
```

### Properties and Relations

Contacts involving only unmapped bodies leave `model.velocity` untouched.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'static' });
const proxy = addBody(world, { type: 'kinematic-position' });
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'arm', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 2, inertia: [0.5, 0.5, 1] }]
});
const hook = multibodyContactFeedback(m, new Map([['arm', proxy]]));
hook({ contact: { bodyA: a, bodyB: b }, position: [0, 0, 0], impulse: [10, 10, 0] });
assert.equal(m.velocity[0], 0);
console.log(m.velocity[0]);
```
**Out[3]=**
```text
0
```

### Possible Issues

Unknown link IDs or duplicate body handles throw `RangeError` immediately when building the hook.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const proxy = addBody(world, { type: 'kinematic-position' });
const m = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
let errName = '';
try { multibodyContactFeedback(m, new Map([['missing', proxy]])); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setMultibodyTargets`](setMultibodyTargets.md) and [`applyMultibodyImpulse`](applyMultibodyImpulse.md).

[`setMultibodyTargets`](setMultibodyTargets.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`stepMultibodyScene`](stepMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L153`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/integration.ts#L153)

<!-- END GENERATED -->
