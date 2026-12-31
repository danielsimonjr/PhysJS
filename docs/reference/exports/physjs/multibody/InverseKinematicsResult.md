[PhysJS Reference](../../index.md) / [Multibody](index.md) / InverseKinematicsResult

# InverseKinematicsResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/ik.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/ik.ts#L41)

**Usage**

```ts
interface InverseKinematicsResult
```

Solution and status from inverse kinematics.

## Import

```ts
import type { InverseKinematicsResult } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface InverseKinematicsResult
```

## Public Members

<a id="member-position"></a>
- `readonly position: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-converged"></a>
- `readonly converged: boolean` — *Unverified: no doc comment*
<a id="member-iterations"></a>
- `readonly iterations: number` — *Unverified: no doc comment*
<a id="member-positionerror"></a>
- `readonly positionError: number` — *Unverified: no doc comment*
<a id="member-rotationerror"></a>
- `readonly rotationError: number` — *Unverified: no doc comment*

## See Also

[`inverseKinematics`](inverseKinematics.md) · [`InverseKinematicsOptions`](InverseKinematicsOptions.md) · [`MultibodyTarget`](MultibodyTarget.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/ik.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/ik.ts#L41)

<!-- END GENERATED -->
