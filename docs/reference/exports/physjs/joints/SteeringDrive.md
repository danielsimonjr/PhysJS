[PhysJS Reference](../../index.md) / [Joints](index.md) / SteeringDrive

# SteeringDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/joints/settings.ts:151`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/settings.ts#L151)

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
- Source [`functions/src/joints/settings.ts#L151`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/settings.ts#L151)

<!-- END GENERATED -->
