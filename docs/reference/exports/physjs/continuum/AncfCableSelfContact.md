[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableSelfContact

# AncfCableSelfContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-self.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-self.ts#L35)

**Usage**

```ts
interface AncfCableSelfContact
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableSelfContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableSelfContact
```

## Public Members

<a id="member-pairs"></a>
- `readonly pairs: readonly AncfCablePair[]` — *Unverified: no doc comment*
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

[`AncfCableContactMode`](AncfCableContactMode.md) · [`AncfCableContactSide`](AncfCableContactSide.md) · [`AncfCableLineContact`](AncfCableLineContact.md) · [`AncfCablePair`](AncfCablePair.md) · [`AncfCablePairPoint`](AncfCablePairPoint.md) · [`AncfCablePairReport`](AncfCablePairReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-self.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-self.ts#L35)

<!-- END GENERATED -->
