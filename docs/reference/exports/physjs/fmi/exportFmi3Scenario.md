[PhysJS Reference](../../index.md) / [FMI](index.md) / exportFmi3Scenario

# exportFmi3Scenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/export.ts:197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/fmi/export.ts#L197)

**Usage**

```ts
exportFmi3Scenario(scenario, options)
```

Compile a rigid or reduced scenario to a reusable FMI 3 co-simulation model. Each instance owns a world and supports serialized rollback between steps.

## Import

```ts
import { exportFmi3Scenario } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function exportFmi3Scenario(scenario: Scenario, options: Fmi3ExportOptions): { description: Fmi3Description; modelDescriptionXml: string; instantiate: (advance?: typeof step) => Fmi3Instance; }
```

## See Also

[`Fmi3ExportOptions`](Fmi3ExportOptions.md) · [`Fmi3ExportPort`](Fmi3ExportPort.md) · [`Fmi3LinkPort`](Fmi3LinkPort.md) · [`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export.ts#L197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/fmi/export.ts#L197)

<!-- END GENERATED -->
