[PhysJS Reference](../../index.md) / [Collision](index.md) / ContactOptions

# ContactOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/contacts.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/contacts.ts#L47)

**Usage**

```ts
interface ContactOptions
```

What `findContacts` takes.

## Import

```ts
import type { ContactOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContactOptions
```

## Public Members

<a id="member-margin"></a>
- `readonly margin?: number` — Report pairs within this additional distance beyond their contact skins, metres, >= 0.
<a id="member-boxplaneenvelope"></a>
- `readonly boxPlaneEnvelope?: number` — Per-body box envelope for 3D half-space contacts in metres. At most half of margin. Zero by default.
<a id="member-boxcylindermargin"></a>
- `readonly boxCylinderMargin?: number` — Inward rounding in metres for one closest witness per solid box/cylinder pair. Zero (default) keeps ordinary manifold clipping.
<a id="member-boxcylindersearch"></a>
- `readonly boxCylinderSearch?: "chrono10" | "closest"` — Bounded finite-volume GJK stopping for the Chrono 10 diagnostic. Requires positive boxCylinderMargin. Defaults to the closest pair.
<a id="member-boxcylinderseed"></a>
- `readonly boxCylinderSeed?: readonly number[]` — Explicit unit seed from box toward cylinder, in world axes. Enables fixed-order radial arithmetic for the chrono10 search.
<a id="member-boxcylinderpersistence"></a>
- `readonly boxCylinderPersistence?: boolean` — Preview the retained rolling supports for the selected geometry without advancing their age. Requires positive margin and inward radius.
<a id="member-simplexcache"></a>
- `readonly simplexCache?: ContactSimplexCache` — Optional independent search hints. Leaves the stepper cache unchanged.

## See Also

[`findContacts`](findContacts.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contacts.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/contacts.ts#L47)

<!-- END GENERATED -->
