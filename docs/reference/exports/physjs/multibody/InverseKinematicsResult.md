[PhysJS Reference](../../index.md) / [Multibody](index.md) / InverseKinematicsResult

# InverseKinematicsResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/ik.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/ik.ts#L41)

**Usage**

```ts
interface InverseKinematicsResult
```

Solution and status from inverse kinematics.

## Import

```ts
import type { InverseKinematicsResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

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
- Source [`functions/src/multibody/ik.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/ik.ts#L41)

<!-- END GENERATED -->
