[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableLineContact

# AncfCableLineContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-self.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-self.ts#L40)

**Usage**

```ts
interface AncfCableLineContact
```

Distributed line contact. Stiffness and damping are per metre of unstretched length. Explicit pairs use point coefficients.

## Import

```ts
import type { AncfCableLineContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableLineContact
```

## Public Members

<a id="member-automatic"></a>
- `readonly automatic: AncfCableLineOptions` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction?: number` — *Unverified: no doc comment*
<a id="member-cableradius"></a>
- `readonly cableRadius: number` — *Unverified: no doc comment*
<a id="member-law"></a>
- `readonly law?: "hertz" | "hooke"` — *Unverified: no doc comment*
<a id="member-normalstiffness"></a>
- `readonly normalStiffness: number` — *Unverified: no doc comment*
<a id="member-normaldamping"></a>
- `readonly normalDamping?: number` — *Unverified: no doc comment*
<a id="member-sheardamping"></a>
- `readonly shearDamping?: number` — *Unverified: no doc comment*
<a id="member-shearstiffness"></a>
- `readonly shearStiffness?: number` — One-step tangential stiffness. Its force is proportional to step size.
<a id="member-maxpenetrationfraction"></a>
- `readonly maxPenetrationFraction?: number` — Sweep and endpoint overlap limit relative to the sum of the radii. Default 0.9.

## See Also

[`AncfCableContactMode`](AncfCableContactMode.md) · [`AncfCableContactSide`](AncfCableContactSide.md) · [`AncfCablePair`](AncfCablePair.md) · [`AncfCablePairPoint`](AncfCablePairPoint.md) · [`AncfCablePairReport`](AncfCablePairReport.md) · [`AncfCableSelfContact`](AncfCableSelfContact.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-self.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-self.ts#L40)

<!-- END GENERATED -->
