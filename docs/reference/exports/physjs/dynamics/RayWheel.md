[PhysJS Reference](../../index.md) / [Dynamics](index.md) / RayWheel

# RayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:476`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/controller.ts#L476)

**Usage**

```ts
interface RayWheel
```

Wheel modeled with a suspension ray.

## Import

```ts
import type { RayWheel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayWheel
```

## Public Members

<a id="member-anchor"></a>
- `readonly anchor: NumericInput` — Suspension top and unit axes in chassis coordinates.
<a id="member-direction"></a>
- `readonly direction: NumericInput` — *Unverified: no doc comment*
<a id="member-forward"></a>
- `readonly forward: NumericInput` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-restlength"></a>
- `readonly restLength: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — *Unverified: no doc comment*
<a id="member-cornering"></a>
- `readonly cornering: number` — Lateral viscous resistance, N s/m.
<a id="member-drive"></a>
- `readonly drive?: number` — Positive along forward, N.
<a id="member-brake"></a>
- `readonly brake?: number` — Resistance to rolling, N s/m.

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L476`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/controller.ts#L476)

<!-- END GENERATED -->
