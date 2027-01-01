[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftDeformableContact

# SoftDeformableContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-deformable.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-deformable.ts#L26)

**Usage**

```ts
interface SoftDeformableContact
```

Contact geometry and impulse for a pair of deformable surfaces.

## Import

```ts
import type { SoftDeformableContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftDeformableContact
```

## Public Members

<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — Impulse applied to side b in N s. Side a receives the opposite impulse.
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — *Unverified: no doc comment*
<a id="member-a"></a>
- `readonly a: SoftSurfaceLocation` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: SoftSurfaceLocation` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — Unit direction from a to b.
<a id="member-fraction"></a>
- `readonly fraction: number` — Fraction of the step at first contact, zero for contacts in the starting margin.
<a id="member-depth"></a>
- `readonly depth: number` — Signed penetration including both stand-offs.

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-deformable.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-deformable.ts#L26)

<!-- END GENERATED -->
