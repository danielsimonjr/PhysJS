[PhysJS Reference](../../index.md) / [Core Types](index.md) / BodySolverOptions

# BodySolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/solver.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/solver.ts#L88)

**Usage**

```ts
interface BodySolverOptions
```

Contact response and constraint solver work requested by a dynamic body.

## Import

```ts
import type { BodySolverOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodySolverOptions
```

## Public Members

<a id="member-dominancegroup"></a>
- `readonly dominanceGroup?: number` — Higher groups impose one-way contact on lower groups. Integer in [-127, 127].
<a id="member-dominancemotion"></a>
- `readonly dominanceMotion?: "moving" | "stationary"` — Velocity of this body seen by lower groups. Defaults to the current point velocity.
<a id="member-additionalpgsiterations"></a>
- `readonly additionalPgsIterations?: number` — Additional projected Gauss-Seidel sweeps. The highest request in a connected island wins.
<a id="member-additionalsolveriterations"></a>
- `readonly additionalSolverIterations?: number` — Extra integration and constraint substeps for this body's rigid island. The maximum connected request is added to the default one substep.
<a id="member-ccdenabled"></a>
- `readonly ccdEnabled?: boolean` — Include this body in selective time-of-impact sweeps. Default false.
<a id="member-softccdprediction"></a>
- `readonly softCcdPrediction?: number` — Speculative contact range in metres, in addition to the usual skin. Default zero.
<a id="member-cansleep"></a>
- `readonly canSleep?: boolean` — Allow automatic sleep whenever the world also permits it.
<a id="member-sleeplinearspeed"></a>
- `readonly sleepLinearSpeed?: number` — Per-body rest thresholds in m/s, rad/s and seconds. Default to the world values.
<a id="member-sleepangularspeed"></a>
- `readonly sleepAngularSpeed?: number` — *Unverified: no doc comment*
<a id="member-sleeptime"></a>
- `readonly sleepTime?: number` — *Unverified: no doc comment*

## See Also

[`Aabb`](Aabb.md) · [`BodyDescriptor`](BodyDescriptor.md) · [`BodyEvent`](BodyEvent.md) · [`BodyHandle`](BodyHandle.md) · [`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/solver.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/solver.ts#L88)

<!-- END GENERATED -->
