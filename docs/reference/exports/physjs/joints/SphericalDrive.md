[PhysJS Reference](../../index.md) / [Joints](index.md) / SphericalDrive

# SphericalDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/joints/settings.ts:142`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/settings.ts#L142)

**Usage**

```ts
type SphericalDrive
```

Target controls for a spherical joint.

## Import

```ts
import type { SphericalDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SphericalDrive = Pick<
  JointDescriptor,
  'hertz' | 'dampingRatio' | 'targetRotation' | 'motorVelocity' | 'maxMotorTorque'
>;
```

## See Also

[`JointSpring`](JointSpring.md) · [`MotorDrive`](MotorDrive.md) · [`SphericalLimits`](SphericalLimits.md) · [`SteeringDrive`](SteeringDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/settings.ts#L142`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/settings.ts#L142)

<!-- END GENERATED -->
