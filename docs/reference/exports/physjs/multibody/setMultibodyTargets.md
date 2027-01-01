[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyTargets

# setMultibodyTargets

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:117`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/integration.ts#L117)

**Usage**

```ts
setMultibodyTargets(world, model, bodies)
```

`setMultibodyTargets(world, model, bodies)` validates the link-to-body map and queues `setKinematicTarget` on each mapped `kinematic-position` proxy body from `forwardKinematics(model)` for the next `step(world, dt)`.

## Import

```ts
import { setMultibodyTargets } from '@danielsimonjr/physjs';
```

## Details

- Validates that every key in `bodies` is a known link ID in `model`, every `BodyHandle` is unique and of type `"kinematic-position"`, and in 2-D worlds every mapped pose lies in the XY plane (`|z| <= 1e-10` and rotation purely about `+Z`).
- Useful for one-way or custom `postSolve` coupling (`multibodyContactFeedback`) when stepping `world` manually instead of calling `stepMultibodyScene`.

### TypeScript signatures

```ts
function setMultibodyTargets(world: World, m: Multibody, bodies: ReadonlyMap<string, BodyHandle>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createMultibody, createWorld, getPosition, setMultibodyTargets, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Queue a kinematic target from a multibody link and verify the proxy body moves after `step(world, dt)`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const proxy = addBody(world, { type: 'kinematic-position', position: [1, 0, 0] });
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'arm', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 1, inertia: [1, 1, 1], coordinate: Math.PI / 2 }]
});
setMultibodyTargets(world, m, new Map([['arm', proxy]]));
step(world, 0.1);
const p = getPosition(world, proxy);
assert.ok(Math.abs(p[0]) < 1e-12 && Math.abs(p[1] - 1) < 1e-12);
console.log(p.map((x) => Number(x.toFixed(2))).join(','));
```
**Out[1]=**
```text
0,1,0
```

### Scope

Projects 3-D planar XY multibody poses automatically when `world.dims === 2`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const proxy = addBody(world, { type: 'kinematic-position', position: [0, 0] });
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'arm', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 1, inertia: [1, 1, 1] }]
});
setMultibodyTargets(world, m, new Map([['arm', proxy]]));
step(world, 0.1);
const p = getPosition(world, proxy);
assert.deepEqual(p, [1, 0]);
console.log(JSON.stringify(p));
```
**Out[2]=**
```text
[1,0]
```

### Properties and Relations

Accepts a partial map covering only the links that need world proxy bodies.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const proxy = addBody(world, { type: 'kinematic-position' });
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', parent: 'a', type: 'hinge', axis: [0, 0, 1], origin: [1, 0, 0], mass: 1, inertia: [1, 1, 1] }
  ]
});
setMultibodyTargets(world, m, new Map([['b', proxy]]));
step(world, 0.1);
assert.deepEqual(getPosition(world, proxy), [1, 0, 0]);
console.log(JSON.stringify(getPosition(world, proxy)));
```
**Out[3]=**
```text
[1,0,0]
```

### Possible Issues

Mapping an unknown link, a dynamic body, or duplicate body handles throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const dyn = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const kin = addBody(world, { type: 'kinematic-position' });
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }
  ]
});
const errs = [];
for (const map of [new Map([['missing', kin]]), new Map([['a', dyn]]), new Map([['a', kin], ['b', kin]])]) {
  try { setMultibodyTargets(world, m, map); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`multibodyContactFeedback`](multibodyContactFeedback.md) for manual two-way coupling and [`stepMultibodyScene`](stepMultibodyScene.md) for built-in coupled stepping.

[`multibodyContactFeedback`](multibodyContactFeedback.md) · [`stepMultibodyScene`](stepMultibodyScene.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L117`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/integration.ts#L117)

<!-- END GENERATED -->
