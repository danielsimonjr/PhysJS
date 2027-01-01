[PhysJS Reference](../../index.md) / [Dynamics](index.md) / ContactResponse

# ContactResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/contact-response.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/contact-response.ts#L6)

**Usage**

```ts
interface ContactResponse
```

Solver controls for contact stiffness, damping and restitution.

## Import

```ts
import type { ContactResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContactResponse
```

## Public Members

<a id="member-hertz"></a>
- `readonly hertz: number` — *Unverified: no doc comment*
<a id="member-dampingratio"></a>
- `readonly dampingRatio: number` — *Unverified: no doc comment*
<a id="member-maxspeed"></a>
- `readonly maxSpeed: number` — *Unverified: no doc comment*
<a id="member-restitutioniterations"></a>
- `readonly restitutionIterations: number` — *Unverified: no doc comment*
<a id="member-propagate"></a>
- `readonly propagate: boolean` — *Unverified: no doc comment*
<a id="member-frictionaftermotion"></a>
- `readonly frictionAfterMotion?: boolean` — Solve sequential tangent rows after motion and normal relaxation, before restitution.

## See Also

[`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md) · [`applyExplosion`](applyExplosion.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/contact-response.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/contact-response.ts#L6)

<!-- END GENERATED -->
