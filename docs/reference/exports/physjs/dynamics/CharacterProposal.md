[PhysJS Reference](../../index.md) / [Dynamics](index.md) / CharacterProposal

# CharacterProposal

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:79`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/controller.ts#L79)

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
- Source [`functions/src/dynamics/controller.ts#L79`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/controller.ts#L79)

<!-- END GENERATED -->
