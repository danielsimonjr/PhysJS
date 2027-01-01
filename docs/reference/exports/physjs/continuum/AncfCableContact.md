[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableContact

# AncfCableContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-contact.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-contact.ts#L31)

**Usage**

```ts
interface AncfCableContact
```

Penalty parameters for a cable with a circular collision envelope.

## Import

```ts
import type { AncfCableContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableContact
```

## Public Members

<a id="member-cableradius"></a>
- `readonly cableRadius: number` — *Unverified: no doc comment*
<a id="member-spheres"></a>
- `readonly spheres: readonly AncfCableSphere[]` — *Unverified: no doc comment*
<a id="member-law"></a>
- `readonly law?: "hertz" | "hooke"` — *Unverified: no doc comment*
<a id="member-normalstiffness"></a>
- `readonly normalStiffness: number` — *Unverified: no doc comment*
<a id="member-normaldamping"></a>
- `readonly normalDamping?: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction?: number` — *Unverified: no doc comment*
<a id="member-sheardamping"></a>
- `readonly shearDamping?: number` — *Unverified: no doc comment*
<a id="member-shearstiffness"></a>
- `readonly shearStiffness?: number` — One-step tangential stiffness. Its force is proportional to step size.
<a id="member-maxpenetrationfraction"></a>
- `readonly maxPenetrationFraction?: number` — Sweep and endpoint overlap limit relative to the sum of the radii. Default 0.9.

## See Also

[`AncfCableContactPoint`](AncfCableContactPoint.md) · [`AncfCableContactReport`](AncfCableContactReport.md) · [`AncfCableSphere`](AncfCableSphere.md) · [`closestAncfCable`](closestAncfCable.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-contact.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-contact.ts#L31)

<!-- END GENERATED -->
