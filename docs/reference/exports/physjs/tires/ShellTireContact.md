[PhysJS Reference](../../index.md) / [Tires](index.md) / ShellTireContact

# ShellTireContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/shell-tire.ts#L106)

**Usage**

```ts
interface ShellTireContact
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShellTireContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellTireContact
```

## Public Members

<a id="member-node"></a>
- `readonly node: number` — First node of the sampled arc and interpolation fraction towards nextNode.
<a id="member-nextnode"></a>
- `readonly nextNode: number` — *Unverified: no doc comment*
<a id="member-fraction"></a>
- `readonly fraction: number` — *Unverified: no doc comment*
<a id="member-widthfraction"></a>
- `readonly widthFraction?: number` — Area integration also uses node+1 and nextNode+1 across the panel.
<a id="member-area"></a>
- `readonly area?: number` — Undeformed tread area in m² represented by this sample, for area integration.
<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly number[]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — *Unverified: no doc comment*
<a id="member-depth"></a>
- `readonly depth: number` — Positive penetration in m and force on the tire in N.
<a id="member-normalforce"></a>
- `readonly normalForce: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: readonly number[]` — *Unverified: no doc comment*
<a id="member-slip"></a>
- `readonly slip: readonly number[]` — Relative tire surface velocity in the tangent plane, m/s.
<a id="member-slippower"></a>
- `readonly slipPower: number` — Nonnegative frictional power loss in W.

## See Also

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/shell-tire.ts#L106)

<!-- END GENERATED -->
