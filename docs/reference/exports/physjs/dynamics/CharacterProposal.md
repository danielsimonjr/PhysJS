[PhysJS Reference](../../index.md) / [Dynamics](index.md) / CharacterProposal

# CharacterProposal

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/controller.ts#L77)

**Usage**

```ts
interface CharacterProposal
```

Proposed character displacement before the move commits.

## Import

```ts
import type { CharacterProposal } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CharacterProposal
```

## Public Members

<a id="member-supported"></a>
- `readonly supported: boolean` — An upward-facing surface supports the character, even if too steep to climb.
<a id="member-hits"></a>
- `readonly hits: CharacterHit[]` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: number[]` — *Unverified: no doc comment*
<a id="member-translation"></a>
- `readonly translation: number[]` — *Unverified: no doc comment*
<a id="member-grounded"></a>
- `readonly grounded: boolean` — *Unverified: no doc comment*

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterPush`](CharacterPush.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/dynamics/controller.ts#L77)

<!-- END GENERATED -->
