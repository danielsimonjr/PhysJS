[PhysJS Reference](../../index.md) / [Tires](index.md) / TireSinglePointContact

# TireSinglePointContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tire-single-point.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tire-single-point.ts#L16)

**Usage**

```ts
interface TireSinglePointContact
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TireSinglePointContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireSinglePointContact
```

## Public Members

<a id="member-center"></a>
- `readonly center: Vec` — Solved hub centre and orthonormal rolling frame in world coordinates.
<a id="member-forward"></a>
- `readonly forward: Vec` — *Unverified: no doc comment*
<a id="member-lateral"></a>
- `readonly lateral: Vec` — *Unverified: no doc comment*
<a id="member-camber"></a>
- `readonly camber: number` — *Unverified: no doc comment*
<a id="member-depth"></a>
- `readonly depth: number` — Radial overlap in the wheel plane (m).
<a id="member-foot"></a>
- `readonly foot: RayHit` — Vertical projection of the unloaded disc bottom. Defines the local grade.
<a id="member-hit"></a>
- `readonly hit: RayHit` — Projected support carrying the entire load, including at a change of grade.

## See Also

[`sampleTireSinglePoint`](sampleTireSinglePoint.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`estimateTMsimpleTire`](estimateTMsimpleTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-single-point.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tire-single-point.ts#L16)

<!-- END GENERATED -->
