[PhysJS Reference](../../index.md) / [Joints](index.md) / SteeringDrive

# SteeringDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/joints/settings.ts:149`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/settings.ts#L149)

**Usage**

```ts
type SteeringDrive
```

Controls for a steering joint.

## Import

```ts
import type { SteeringDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SteeringDrive = Pick<
  JointDescriptor,
  'steeringHertz' | 'steeringDampingRatio' | 'maxSteeringTorque'
>;
```

## See Also

[`JointSpring`](JointSpring.md) · [`MotorDrive`](MotorDrive.md) · [`SphericalDrive`](SphericalDrive.md) · [`SphericalLimits`](SphericalLimits.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/settings.ts#L149`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/settings.ts#L149)

<!-- END GENERATED -->
