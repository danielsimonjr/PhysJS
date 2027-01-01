[PhysJS Reference](../../index.md) / [Joints](index.md) / SphericalDrive

# SphericalDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/joints/settings.ts:144`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/joints/settings.ts#L144)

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
- Source [`functions/src/joints/settings.ts#L144`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/joints/settings.ts#L144)

<!-- END GENERATED -->
