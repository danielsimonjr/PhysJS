[PhysJS Reference](../../index.md) / [Continuum](index.md) / CohesiveLaw

# CohesiveLaw

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cohesive.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/cohesive.ts#L33)

**Usage**

```ts
interface CohesiveLaw
```

Resolved tensile envelope. Derived openings are in metres.

## Import

```ts
import type { CohesiveLaw } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CohesiveLaw
```

## Public Members

<a id="member-onset"></a>
- `readonly onset: number` — *Unverified: no doc comment*
<a id="member-failure"></a>
- `readonly failure: number` — *Unverified: no doc comment*
<a id="member-lower"></a>
- `readonly lower: number` — Zero-based panel indices. The four corner pairs must coincide at the interface.
<a id="member-upper"></a>
- `readonly upper: number` — *Unverified: no doc comment*
<a id="member-normalstiffness"></a>
- `readonly normalStiffness: number` — Initial traction per metre of opening and of tangential slip (Pa/m).
<a id="member-shearstiffness"></a>
- `readonly shearStiffness: number` — *Unverified: no doc comment*
<a id="member-strength"></a>
- `readonly strength: number` — Peak tensile traction in Pa.
<a id="member-fractureenergy"></a>
- `readonly fractureEnergy: number` — Work per reference area for complete separation in J/m².
<a id="member-initialdamage"></a>
- `readonly initialDamage?: number` — Fraction of tensile and shear stiffness already lost, in [0, 1].
<a id="member-sliding"></a>
- `readonly sliding?: ShellSliding` — Switch to finite sliding and dry friction at complete local failure.

## See Also

[`CohesiveInterface`](CohesiveInterface.md) · [`CohesivePoint`](CohesivePoint.md) · [`CohesiveResponse`](CohesiveResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cohesive.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/cohesive.ts#L33)

<!-- END GENERATED -->
