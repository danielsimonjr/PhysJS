[PhysJS Reference](../../index.md) / [World](index.md) / step

# step

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/step.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/step.ts#L94)

**Usage**

```ts
step(world, dt, hooks)
```

Advances the world by `dt` seconds:

## Import

```ts
import { step } from '@danielsimonjr/physjs';
```

## Details

- 1. the velocity phase of the world's integrator, for every awake body that integrates; 2. `findContacts` (margin `SOLVER_DEFAULTS.contactMargin`), waking sleepers    touched by moving bodies and queueing `contactBegin` / `contactEnd`; 3. the constraint solver: contacts (PGS with friction, restitution and warm    start) and joint rows; spring joints act as loads before step 1; 4. the position phase, then (2-D only) every body projected back onto the plane; 5. sleep timers, then one-step force and torque accumulators are reset.
- The result depends only on the world state and `dt`.

### TypeScript signatures

```ts
function step(world: World, dt: number, hooks?: StepHooks): void
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/step.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/step.ts#L94)

<!-- END GENERATED -->
