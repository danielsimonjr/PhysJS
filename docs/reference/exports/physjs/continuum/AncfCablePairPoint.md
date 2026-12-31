[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCablePairPoint

# AncfCablePairPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-self.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-self.ts#L52)

**Usage**

```ts
interface AncfCablePairPoint
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCablePairPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCablePairPoint
```

## Public Members

<a id="member-pair"></a>
- `readonly pair: number` — Index of an explicit patch pair or of discovery.candidates.
<a id="member-referenceweight"></a>
- `readonly referenceWeight?: number` — Line mode only. Half-weight (m) of this source station on side A.
<a id="member-a"></a>
- `readonly a: AncfCableContactSide` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: AncfCableContactSide` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: V` — From A to B.
<a id="member-depth"></a>
- `readonly depth: number` — *Unverified: no doc comment*
<a id="member-normalforce"></a>
- `readonly normalForce: number` — *Unverified: no doc comment*
<a id="member-slipspeed"></a>
- `readonly slipSpeed: number` — *Unverified: no doc comment*
<a id="member-sliding"></a>
- `readonly sliding: boolean` — *Unverified: no doc comment*
<a id="member-pressureenergy"></a>
- `readonly pressureEnergy: number` — *Unverified: no doc comment*
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*
<a id="member-frictionpower"></a>
- `readonly frictionPower: number` — *Unverified: no doc comment*

## See Also

[`AncfCableContactMode`](AncfCableContactMode.md) · [`AncfCableContactSide`](AncfCableContactSide.md) · [`AncfCableLineContact`](AncfCableLineContact.md) · [`AncfCablePair`](AncfCablePair.md) · [`AncfCablePairReport`](AncfCablePairReport.md) · [`AncfCableSelfContact`](AncfCableSelfContact.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-self.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-self.ts#L52)

<!-- END GENERATED -->
