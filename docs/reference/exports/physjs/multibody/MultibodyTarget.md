[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyTarget

# MultibodyTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/ik.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/ik.ts#L17)

**Usage**

```ts
interface MultibodyTarget
```

Target for the inverse kinematics solve.

## Import

```ts
import type { MultibodyTarget } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyTarget
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: NumericInput` — Desired world position of a material point, by default the COM.
<a id="member-offset"></a>
- `readonly offset?: NumericInput` — Point measured from the COM in link principal axes.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Desired world orientation of the principal axes.
<a id="member-positionweight"></a>
- `readonly positionWeight?: number` — *Unverified: no doc comment*
<a id="member-rotationweight"></a>
- `readonly rotationWeight?: number` — *Unverified: no doc comment*

## See Also

[`inverseKinematics`](inverseKinematics.md) · [`InverseKinematicsOptions`](InverseKinematicsOptions.md) · [`InverseKinematicsResult`](InverseKinematicsResult.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/ik.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/ik.ts#L17)

<!-- END GENERATED -->
