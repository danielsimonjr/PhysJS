[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / WindOptions

# WindOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-wind.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-wind.ts#L20)

**Usage**

```ts
interface WindOptions
```

Controls for the wind load on a moving surface.

## Import

```ts
import type { WindOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WindOptions
```

## Public Members

<a id="member-drag"></a>
- `readonly drag?: number` — Multiplier of the surface velocity in the relative flow. Defaults to 1.
<a id="member-lift"></a>
- `readonly lift?: number` — Multiplier of the component perpendicular to the flow. Defaults to 0.
<a id="member-maxspeed"></a>
- `readonly maxSpeed?: number` — Maximum relative speed in metres per second. Defaults to unbounded.
<a id="member-density"></a>
- `readonly density?: number` — Fluid density in kg/m³. Default 1.225.
<a id="member-wake"></a>
- `readonly wake?: boolean` — Apply even to sleeping bodies, waking them. Defaults to true.

## See Also

[`applyWind`](applyWind.md) · [`WindLoad`](WindLoad.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-wind.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-wind.ts#L20)

<!-- END GENERATED -->
