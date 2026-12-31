[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxSensorEvent

# BoxSensorEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-sensors.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-sensors.ts#L17)

**Usage**

```ts
interface BoxSensorEvent
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { BoxSensorEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxSensorEvent
```

## Public Members

<a id="member-frame"></a>
- `readonly frame: number` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "sensorBegin" | "sensorEnd"` — *Unverified: no doc comment*
<a id="member-sensorshapeid"></a>
- `readonly sensorShapeId: bigint` — Stored Box IDs with a one-based slot, world index and generation.
<a id="member-visitorshapeid"></a>
- `readonly visitorShapeId: bigint` — *Unverified: no doc comment*

## See Also

[`BoxSensorState`](BoxSensorState.md) · [`BoxSweepState`](BoxSweepState.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-sensors.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-sensors.ts#L17)

<!-- END GENERATED -->
