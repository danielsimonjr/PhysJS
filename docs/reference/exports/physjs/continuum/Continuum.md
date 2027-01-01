[PhysJS Reference](../../index.md) / [Continuum](index.md) / Continuum

# Continuum

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/index.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/index.ts#L198)

**Usage**

```ts
type Continuum
```

Supported continuum model instances.

## Import

```ts
import type { Continuum } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type Continuum =
  | Electrostatic
  | SparseElectrostatic
  | Thermal
  | SparseThermal
  | Thermoelastic
  | SparseThermoelastic
  | TriangleShell
  | SparseTriangleShell
  | AncfShell
  | SparseAncfShell
  | AncfBeam
  | SparseAncfBeam
  | AncfCable
  | SparseAncfCable
  | Structure
  | SparseStructure
  | Solid
  | SparseSolid
  | Frame
  | WarpingFrame
  | SparseWarpingFrame
  | WagnerFrame
  | SparseWagnerFrame
  | Fluid
  | Granular
  | Peridynamics
  | Shell
  | Plastic
  | SparsePlastic
  | FinitePlastic
  | SparseFinitePlastic
  | SpatialShell
  | SparseSpatialShell
  | SpatialBeam
  | SparseSpatialBeam
  | PlanarBeam
  | SparsePlanarBeam;
```

## See Also

[`ContinuumScenario`](ContinuumScenario.md) · [`createContinuum`](createContinuum.md) · [`loadContinuum`](loadContinuum.md) · [`serializeContinuum`](serializeContinuum.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/index.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/index.ts#L198)

<!-- END GENERATED -->
