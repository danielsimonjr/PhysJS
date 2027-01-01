[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyFrame

# MultibodyFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/dynamics.ts#L19)

**Usage**

```ts
interface MultibodyFrame
```

World-space motion of the principal frame at a link's centre of mass.

## Import

```ts
import type { MultibodyFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyFrame
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-origin"></a>
- `readonly origin: number[]` — *Unverified: no doc comment*
<a id="member-axis"></a>
- `readonly axis: number[]` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: number[]` — *Unverified: no doc comment*
<a id="member-linearvelocity"></a>
- `readonly linearVelocity: number[]` — *Unverified: no doc comment*
<a id="member-angularvelocity"></a>
- `readonly angularVelocity: number[]` — *Unverified: no doc comment*
<a id="member-linearacceleration"></a>
- `readonly linearAcceleration: number[]` — *Unverified: no doc comment*
<a id="member-angularacceleration"></a>
- `readonly angularAcceleration: number[]` — *Unverified: no doc comment*

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardDynamics`](forwardDynamics.md) · [`forwardKinematics`](forwardKinematics.md) · [`inverseDynamics`](inverseDynamics.md) · [`multibodyEnergy`](multibodyEnergy.md) · [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/dynamics.ts#L19)

<!-- END GENERATED -->
