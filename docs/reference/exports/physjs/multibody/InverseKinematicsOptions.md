[PhysJS Reference](../../index.md) / [Multibody](index.md) / InverseKinematicsOptions

# InverseKinematicsOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/ik.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/ik.ts#L30)

**Usage**

```ts
interface InverseKinematicsOptions
```

Controls for the inverse kinematics iteration.

## Import

```ts
import type { InverseKinematicsOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface InverseKinematicsOptions
```

## Public Members

<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — *Unverified: no doc comment*
<a id="member-maxstep"></a>
- `readonly maxStep?: number` — Bound on a single change of any coordinate, in metres or radians.
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — Maximum per-target error in metres or radians.
<a id="member-lockbase"></a>
- `readonly lockBase?: boolean` — *Unverified: no doc comment*

## See Also

[`inverseKinematics`](inverseKinematics.md) · [`InverseKinematicsResult`](InverseKinematicsResult.md) · [`MultibodyTarget`](MultibodyTarget.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/ik.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/ik.ts#L30)

<!-- END GENERATED -->
