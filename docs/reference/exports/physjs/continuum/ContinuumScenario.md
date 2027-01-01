[PhysJS Reference](../../index.md) / [Continuum](index.md) / ContinuumScenario

# ContinuumScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/index.ts:238`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/index.ts#L238)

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
      readonly type: 'sparse-thermoelastic';
      readonly options: ThermoelasticOptions;
    }
  | { readonly version: 1; readonly type: 'triangle-shell'; readonly options: TriangleShellOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-triangle-shell';
      readonly options: TriangleShellOptions;
    }
  | { readonly version: 1; readonly type: 'wagner-frame'; readonly options: WagnerFrameOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-wagner-frame';
      readonly options: WagnerFrameOptions;
    }
  | { readonly version: 1; readonly type: 'warping-frame'; readonly options: WarpingFrameInput }
  | {
      readonly version: 1;
      readonly type: 'sparse-warping-frame';
      readonly options: WarpingFrameInput;
    }
  | { readonly version: 1; readonly type: 'ancf-shell'; readonly options: AncfShellOptions }
  | { readonly version: 1; readonly type: 'sparse-ancf-shell'; readonly options: AncfShellOptions }
  | { readonly version: 1; readonly type: 'ancf-beam'; readonly options: AncfBeamInput }
  | { readonly version: 1; readonly type: 'sparse-ancf-beam'; readonly options: AncfBeamInput }
  | { readonly version: 1; readonly type: 'ancf-cable'; readonly options: AncfCableOptions }
  | { readonly version: 1; readonly type: 'sparse-ancf-cable'; readonly options: AncfCableOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-spatial-shell';
      readonly options: SpatialShellOptions;
    }
  | { readonly version: 1; readonly type: 'spatial-shell'; readonly options: SpatialShellOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-spatial-beam';
      readonly options: SpatialBeamInput;
    }
  | { readonly version: 1; readonly type: 'spatial-beam'; readonly options: SpatialBeamInput }
  | { readonly version: 1; readonly type: 'sparse-solid'; readonly options: SolidOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-planar-beam';
      readonly options: PlanarBeamOptions;
    }
  | { readonly version: 1; readonly type: 'planar-beam'; readonly options: PlanarBeamOptions }
  | { readonly version: 1; readonly type: 'finite-plastic'; readonly options: FinitePlasticOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-finite-plastic';
      readonly options: FinitePlasticOptions;
    }
  | { readonly version: 1; readonly type: 'plastic'; readonly options: PlasticOptions }
  | { readonly version: 1; readonly type: 'sparse-plastic'; readonly options: PlasticOptions }
  | { readonly version: 1; readonly type: 'sparse-structure'; readonly options: StructureOptions }
  | { readonly version: 1; readonly type: 'shell'; readonly options: ShellOptions }
  | { readonly version: 1; readonly type: 'peridynamics'; readonly options: PeridynamicsOptions }
  | { readonly version: 1; readonly type: 'frame'; readonly options: FrameInput }
  | { readonly version: 1; readonly type: 'solid'; readonly options: SolidOptions }
  | { readonly version: 1; readonly type: 'structure'; readonly options: StructureOptions }
  | { readonly version: 1; readonly type: 'granular'; readonly options: GranularOptions }
  | { readonly version: 1; readonly type: 'fluid'; readonly options: FluidOptions };
```

## See Also

[`Continuum`](Continuum.md) · [`createContinuum`](createContinuum.md) · [`loadContinuum`](loadContinuum.md) · [`serializeContinuum`](serializeContinuum.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/index.ts#L238`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/index.ts#L238)

<!-- END GENERATED -->
