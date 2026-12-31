[PhysJS Reference](../../index.md) / [Dynamics](index.md) / CharacterAutostep

# CharacterAutostep

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/controller.ts#L29)

**Usage**

```ts
interface CharacterAutostep
```

Step climbing controls for a character.

## Import

```ts
import type { CharacterAutostep } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface CharacterAutostep
```

## Public Members

<a id="member-maxheight"></a>
- `readonly maxHeight: number` — Maximum rise and minimum unobstructed tread depth, in metres.
<a id="member-minwidth"></a>
- `readonly minWidth: number` — *Unverified: no doc comment*
<a id="member-includedynamicbodies"></a>
- `readonly includeDynamicBodies?: boolean` — Permit a movable obstacle to serve as a stair. Defaults to false.

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md) · [`CharacterPush`](CharacterPush.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/controller.ts#L29)

<!-- END GENERATED -->
