[PhysJS Reference](../../index.md) / [Dynamics](index.md) / ExplosionHit

# ExplosionHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/explosion.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/explosion.ts#L50)

**Usage**

```ts
interface ExplosionHit
```

One shape impulse applied by {@link applyExplosion}.

## Import

```ts
import type { ExplosionHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ExplosionHit
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: number[]` — World point where the impulse was applied (nearest surface witness or shape centre).
<a id="member-impulse"></a>
- `readonly impulse: number[]` — Applied world linear impulse vector, N s.
<a id="member-crosssection"></a>
- `readonly crossSection: number` — Projected cross-section in metres (2D) or square metres (3D).
<a id="member-attenuation"></a>
- `readonly attenuation: number` — Attenuation factor in `(0, 1]`.

## See Also

[`applyExplosion`](applyExplosion.md) · [`ExplosionOptions`](ExplosionOptions.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/explosion.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/explosion.ts#L50)

<!-- END GENERATED -->
