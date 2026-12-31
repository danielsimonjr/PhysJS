[PhysJS Reference](../../index.md) / [Joints](index.md) / MotorDrive

# MotorDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/joints/settings.ts:236`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/settings.ts#L236)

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
- Source [`functions/src/joints/settings.ts#L236`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/settings.ts#L236)

<!-- END GENERATED -->
