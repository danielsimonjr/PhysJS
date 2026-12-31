[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableSphere

# AncfCableSphere

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-contact.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-contact.ts#L18)

**Usage**

```ts
interface AncfCableSphere
```

One contact per sphere against its nearest selected span, including shared nodes.

## Import

```ts
import type { AncfCableSphere } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableSphere
```

## Public Members

<a id="member-enabled"></a>
- `readonly enabled?: boolean` — Disable this probe while retaining its prescribed motion.
<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — Prescribed linear and angular speed for dynamics, in m/s and rad/s.
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements?: readonly number[]` — Limit the search to specific zero-based element indices.

## See Also

[`AncfCableContact`](AncfCableContact.md) · [`AncfCableContactPoint`](AncfCableContactPoint.md) · [`AncfCableContactReport`](AncfCableContactReport.md) · [`closestAncfCable`](closestAncfCable.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-contact.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-contact.ts#L18)

<!-- END GENERATED -->
