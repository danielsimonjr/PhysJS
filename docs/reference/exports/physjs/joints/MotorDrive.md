[PhysJS Reference](../../index.md) / [Joints](index.md) / MotorDrive

# MotorDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/joints/settings.ts:236`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/settings.ts#L236)

**Usage**

```ts
type MotorDrive
```

Motor settings for a driven joint.

## Import

```ts
import type { MotorDrive } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type MotorDrive = Pick<
  JointDescriptor,
  'linearVelocity' | 'angularVelocity' | 'maxMotorForce' | 'maxMotorTorque'
>;
```

## See Also

[`JointSpring`](JointSpring.md) · [`SphericalDrive`](SphericalDrive.md) · [`SphericalLimits`](SphericalLimits.md) · [`SteeringDrive`](SteeringDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/settings.ts#L236`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/settings.ts#L236)

<!-- END GENERATED -->
