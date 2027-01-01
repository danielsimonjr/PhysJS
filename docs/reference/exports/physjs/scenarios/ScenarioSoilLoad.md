[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioSoilLoad

# ScenarioSoilLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:239`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/scenario.ts#L239)

**Usage**

```ts
type ScenarioSoilLoad
```

Select instance-local pads or a body's complete evolving collider set.

## Import

```ts
import type { ScenarioSoilLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ScenarioSoilLoad = { readonly body: string } & (
  | Omit<SoilFootprint, 'body'>
  | (Omit<SoilColliderFootprint, 'body' | 'colliders'> & { readonly colliders: 'all' })
);
```

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L239`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/scenario.ts#L239)

<!-- END GENERATED -->
