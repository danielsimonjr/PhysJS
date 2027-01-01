[PhysJS Reference](../../index.md) / [Joints](index.md) / MotorDrive

# MotorDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/joints/settings.ts:253`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/settings.ts#L253)

**Usage**

```ts
type MotorDrive
```

Motor settings for a driven joint.

## Import

```ts
import type { MotorDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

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
- Source [`functions/src/joints/settings.ts#L253`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/settings.ts#L253)

<!-- END GENERATED -->
