[PhysJS Reference](../../index.md) / [Dynamics](index.md) / CharacterPush

# CharacterPush

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:646`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/controller.ts#L646)

**Usage**

```ts
interface CharacterPush
```

A single impulse applied to a dynamic obstacle, in world coordinates.

## Import

```ts
import type { CharacterPush } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CharacterPush
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly number[]` — *Unverified: no doc comment*
<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — *Unverified: no doc comment*

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L646`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/controller.ts#L646)

<!-- END GENERATED -->
