[PhysJS Reference](../../index.md) / [Core Types](index.md) / BodyDescriptor

# BodyDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/body.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/body.ts#L14)

**Usage**

```ts
interface BodyDescriptor
```

What `addBody` takes. Every field but `type` is optional.

## Import

```ts
import type { BodyDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyDescriptor
```

## Public Members

<a id="member-enabled"></a>
- `enabled?: boolean` — Participate in stepping, collision detection and live queries. Default true.
<a id="member-massframe"></a>
- `massFrame?: "principal" | "automatic"` — Fit a centre and principal axes automatically when collider masses change. Collider transforms then remain relative to the original authored frame.
<a id="member-type"></a>
- `type: "static" | "dynamic" | "kinematic-position" | "kinematic-velocity"` — Simulation model of the body.
<a id="member-position"></a>
- `position?: NumericInput` — World position of the centre of mass, metres.
<a id="member-rotation"></a>
- `rotation?: NumericInput` — Orientation, a quaternion `[w, x, y, z]`; normalized on input.
<a id="member-linearvelocity"></a>
- `linearVelocity?: NumericInput` — World linear velocity, m/s. Must be zero on a static or kinematic-position body.
<a id="member-angularvelocity"></a>
- `angularVelocity?: NumericInput` — World angular velocity, rad/s. Must be zero on a static or kinematic-position body.
<a id="member-mass"></a>
- `mass?: number` — Mass, kg. Required on a dynamic body and ignored on the others.
<a id="member-inertia"></a>
- `inertia?: NumericInput` — Principal moments of inertia about the centre of mass, kg m^2, along the body axes. Omitted means infinite: torques do not turn the body. Infinity in one component locks that axis. Ignored on a body that is not dynamic.
<a id="member-inertiatensor"></a>
- `inertiaTensor?: NumericInput` — Full symmetric positive-semidefinite 3x3 inertia tensor (9 row-major entries, kg m^2) about the centre of mass in the authored body frame (3D only, mutually exclusive with `inertia`). Diagonalized into principal moments and mass frame. Zero or rank-deficient modes lock rotation along the null eigendirections.
<a id="member-lineardamping"></a>
- `linearDamping?: number` — Linear damping coefficient, 1/s, at least 0.
<a id="member-angulardamping"></a>
- `angularDamping?: number` — Angular damping coefficient, 1/s, at least 0.
<a id="member-gravityscale"></a>
- `gravityScale?: number` — Multiplier on world gravity for this body. 0 is weightless; negative inverts.
<a id="member-userdata"></a>
- `userData?: unknown` — Optional application metadata associated with this body.

## See Also

[`BodyHandle`](BodyHandle.md) · [`Aabb`](Aabb.md) · [`BodyEvent`](BodyEvent.md) · [`BodySolverOptions`](BodySolverOptions.md) · [`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/body.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/body.ts#L14)

<!-- END GENERATED -->
