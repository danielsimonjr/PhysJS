[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableHingeReaction

# AncfCableHingeReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-hinges.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-hinges.ts#L18)

**Usage**

```ts
interface AncfCableHingeReaction
```

One link from a hinge's first node to another branch. Forces on the two branches are in N, in world axes.

## Import

```ts
import type { AncfCableHingeReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableHingeReaction
```

## Public Members

<a id="member-hinge"></a>
- `readonly hinge: number` — *Unverified: no doc comment*
<a id="member-primary"></a>
- `readonly primary: number` — *Unverified: no doc comment*
<a id="member-other"></a>
- `readonly other: number` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: number[]` — *Unverified: no doc comment*
<a id="member-forceonprimary"></a>
- `readonly forceOnPrimary: number[]` — *Unverified: no doc comment*
<a id="member-forceonother"></a>
- `readonly forceOnOther: number[]` — *Unverified: no doc comment*

## See Also

[`AncfCableHinge`](AncfCableHinge.md) · [`ancfCableHingeReactions`](ancfCableHingeReactions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-hinges.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-hinges.ts#L18)

<!-- END GENERATED -->
