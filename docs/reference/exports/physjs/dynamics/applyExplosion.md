[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyExplosion

# applyExplosion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/explosion.ts:221`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/explosion.ts#L221)

**Usage**

```ts
applyExplosion(world, options)
```

Applies surface-proximity, projected-cross-section blast impulses to dynamic colliders within `radius + falloff` of `position`, imparting realistic spin when the nearest surface witness is offset from the centre of mass.

## Import

```ts
import { applyExplosion } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyExplosion(world: World, options: ExplosionOptions): ExplosionHit[]
```

## See Also

[`ExplosionHit`](ExplosionHit.md) · [`ExplosionOptions`](ExplosionOptions.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/explosion.ts#L221`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/explosion.ts#L221)

<!-- END GENERATED -->
