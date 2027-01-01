[PhysJS Reference](../../index.md) / [Dynamics](index.md) / ExplosionOptions

# ExplosionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/explosion.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/explosion.ts#L29)

**Usage**

```ts
interface ExplosionOptions
```

Options for {@link applyExplosion}.

## Import

```ts
import type { ExplosionOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ExplosionOptions
```

## Public Members

<a id="member-position"></a>
- `readonly position: NumericInput` — Blast centre in world coordinates, metres.
<a id="member-radius"></a>
- `readonly radius: number` — Full-strength inner radius from `position` to each shape's surface, metres (>= 0).
<a id="member-falloff"></a>
- `readonly falloff?: number` — Linear attenuation distance beyond `radius`, metres (>= 0). Defaults to 0.
<a id="member-impulseperlength"></a>
- `readonly impulsePerLength: number` — Impulse per unit projected cross-section: N s / m in 2D or N s / m² in 3D. Positive values push outward; negative values pull inward.
<a id="member-filter"></a>
- `readonly filter?: QueryFilter` — Optional query filter (collision groups, excludeBody, excludeCollider, predicate, flags).
<a id="member-occlusion"></a>
- `readonly occlusion?: boolean` — Cast an occlusion ray against solid static bodies before applying each impulse. Default false.
<a id="member-wake"></a>
- `readonly wake?: boolean` — Wake sleeping dynamic bodies hit by the blast. Default true.

## See Also

[`applyExplosion`](applyExplosion.md) · [`ExplosionHit`](ExplosionHit.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/explosion.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/explosion.ts#L29)

<!-- END GENERATED -->
