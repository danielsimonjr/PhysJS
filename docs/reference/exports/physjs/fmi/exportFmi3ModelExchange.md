[PhysJS Reference](../../index.md) / [FMI](index.md) / exportFmi3ModelExchange

# exportFmi3ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/export-exchange.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/export-exchange.ts#L41)

**Usage**

```ts
exportFmi3ModelExchange(scenario, options)
```

Export smooth, rigid bodies and reduced mechanisms for a host-owned FMI 3 integrator. The continuous states use principal-frame poses and world velocities. Frame signals and point loads retain the authored body coordinates.

## Import

```ts
import { exportFmi3ModelExchange } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function exportFmi3ModelExchange(scenario: Scenario, options: Fmi3ExportOptions): { description: Fmi3ExchangeDescription; modelDescriptionXml: string; instantiate: () => Fmi3ModelExchange; }
```

## See Also

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`exportFmi3Scenario`](exportFmi3Scenario.md) · [`Fmi2Component`](Fmi2Component.md) · [`Fmi2Description`](Fmi2Description.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export-exchange.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/export-exchange.ts#L41)

<!-- END GENERATED -->
