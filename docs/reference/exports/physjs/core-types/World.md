[PhysJS Reference](../../index.md) / [Core Types](index.md) / World

# World

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/world.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/world.ts#L64)

**Usage**

```ts
interface World
```

A simulation world. Create with `createWorld`; change through PhysJS functions.

## Import

```ts
import type { World } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface World
```

## Public Members

<a id="member-dims"></a>
- `readonly dims: 2 | 3` — World dimension.
<a id="member-gravity"></a>
- `readonly gravity: Float64Array<ArrayBufferLike>` — Gravity, m/s^2.
<a id="member-integrator"></a>
- `readonly integrator: "semi-implicit-euler" | "angular-momentum" | "gyroscopic-euler"` — Integrator used by `step`.
<a id="member-time"></a>
- `time: number` — Simulated time, seconds.
<a id="member-steps"></a>
- `steps: number` — Steps taken.
<a id="member-bodies"></a>
- `readonly bodies: BodyStore` — Body storage.
<a id="member-locks"></a>
- `locks?: Map<BodyHandle, { translation: boolean[]; rotation: boolean | boolean[]; }>` — World-axis locks. Partial angular constraints store three flags in x, y, z order.
<a id="member-targets"></a>
- `targets?: Map<BodyHandle, { position: number[]; rotation: number[]; angularStepLimit?: number; }>` — One-step prescribed motion, keyed by live kinematic-position handles.
<a id="member-colliders"></a>
- `readonly colliders: ColliderStore` — Colliders, keyed by handle.
<a id="member-broadphase"></a>
- `readonly broadphase: BroadphaseState` — Sweep-and-prune order kept between `findContacts` calls.
<a id="member-joints"></a>
- `readonly joints: JointStore` — Joints, keyed by handle.
<a id="member-solver"></a>
- `readonly solver: SolverState` — Contact solver state carried between steps.
<a id="member-events"></a>
- `readonly events: PhysicsEvent[]` — Events queued by `step`, oldest first; read them with `drainEvents`.

## See Also

[`WorldOptions`](WorldOptions.md) · [`Aabb`](Aabb.md) · [`BodyDescriptor`](BodyDescriptor.md) · [`BodyEvent`](BodyEvent.md) · [`BodyHandle`](BodyHandle.md) · [`BodySolverOptions`](BodySolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/world.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/world.ts#L64)

<!-- END GENERATED -->
