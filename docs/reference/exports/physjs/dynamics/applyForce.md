[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyForce

# applyForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/loads.ts#L54)

**Usage**

```ts
applyForce(world, handle, load)
```

Accumulates a world-frame force in newtons ([fx, fy] in 2-D or [fx, fy, fz] in 3-D) through a body's centre of mass for the next simulation step.

## Import

```ts
import { applyForce } from '@danielsimonjr/physjs';
```

## Details

- Only dynamic bodies accelerate under applied forces; static and kinematic bodies have infinite mass properties.
- Accumulated forces are cleared to zero after the next integration step.
- Calling applyForce automatically wakes a sleeping body.

### TypeScript signatures

```ts
function applyForce(world: World, handle: BodyHandle, load: NumericInput): void
```

## Examples

### Apply a Horizontal Force

Add a 10 N force along +x to a dynamic 2-D body and inspect the force accumulator.

**In[1]:=**
```ts
import { addBody, applyForce, createWorld } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, position: [0, 0] });
applyForce(world, body, [10, 0]);
Array.from(world.bodies.fields.force.slice(0, 2));
```
**Out[1]=**
```text
[10, 0]
```

## See Also

[`applyTorque`](applyTorque.md) · [`addBody`](../world/addBody.md) · [`createWorld`](../world/createWorld.md) · [`BODY_TYPES`](../core-catalog/BODY_TYPES.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/loads.ts#L54)

<!-- END GENERATED -->
