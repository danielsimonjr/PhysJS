[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxSleepEvent

# BoxSleepEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-islands.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-islands.ts#L54)

**Usage**

```ts
interface BoxSleepEvent
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { BoxSleepEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxSleepEvent
```

## Public Members

<a id="member-frame"></a>
- `readonly frame: number` — Frame containing the step or following the command.
<a id="member-bodyid"></a>
- `readonly bodyId: bigint` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "sleep" | "wake"` — *Unverified: no doc comment*
<a id="member-source"></a>
- `readonly source: "command" | "step"` — *Unverified: no doc comment*

## See Also

[`BoxBodyEvent`](BoxBodyEvent.md) · [`BoxIslandState`](BoxIslandState.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-islands.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-islands.ts#L54)

<!-- END GENERATED -->
