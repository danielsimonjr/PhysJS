[PhysJS Reference](../../index.md) / [Joints](index.md) / evaluateTorqueConverter

# evaluateTorqueConverter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:249`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/torque-converter.ts#L249)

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
- Source [`functions/src/joints/torque-converter.ts#L249`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/torque-converter.ts#L249)

<!-- END GENERATED -->
