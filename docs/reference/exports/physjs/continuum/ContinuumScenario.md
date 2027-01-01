[PhysJS Reference](../../index.md) / [Continuum](index.md) / ContinuumScenario

# ContinuumScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/index.ts:238`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/index.ts#L238)

**Usage**

```ts
type ContinuumScenario
```

Input description for a continuum model.

## Import

```ts
import type { ContinuumScenario } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ContinuumScenario =
  | { readonly version: 1; readonly type: 'electrostatic'; readonly options: ElectrostaticOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-electrostatic';
      readonly options: ElectrostaticOptions;
    }
  | { readonly version: 1; readonly type: 'thermal'; readonly options: ThermalOptions }
  | { readonly version: 1; readonly type: 'sparse-thermal'; readonly options: ThermalOptions }
  | { readonly version: 1; readonly type: 'thermoelastic'; readonly options: ThermoelasticOptions }
  | {
      readonly version: 1;
      readonly type: 'spar...
```

## See Also

[`Continuum`](Continuum.md) · [`createContinuum`](createContinuum.md) · [`loadContinuum`](loadContinuum.md) · [`serializeContinuum`](serializeContinuum.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/index.ts#L238`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/index.ts#L238)

<!-- END GENERATED -->
