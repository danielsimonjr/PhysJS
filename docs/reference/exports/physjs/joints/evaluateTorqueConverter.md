[PhysJS Reference](../../index.md) / [Joints](index.md) / evaluateTorqueConverter

# evaluateTorqueConverter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:249`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/torque-converter.ts#L249)

**Usage**

```ts
evaluateTorqueConverter(map, speeds)
```

Evaluate a converter map without attaching shafts, in pump, turbine, stator order.

## Import

```ts
import { evaluateTorqueConverter } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function evaluateTorqueConverter(map: TorqueConverterMap, speeds: NumericInput): TorqueConverterFlow
```

## See Also

[`addTorqueConverter`](addTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`removeTorqueConverter`](removeTorqueConverter.md) · [`TorqueConverterDescriptor`](TorqueConverterDescriptor.md) · [`TorqueConverterFlow`](TorqueConverterFlow.md) · [`TorqueConverterMap`](TorqueConverterMap.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L249`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/torque-converter.ts#L249)

<!-- END GENERATED -->
