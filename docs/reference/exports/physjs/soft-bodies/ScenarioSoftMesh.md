[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftMesh

# ScenarioSoftMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/soft-scenario.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-scenario.ts#L43)

**Usage**

```ts
type ScenarioSoftMesh
```

Serialized geometry of a soft mesh.

## Import

```ts
import type { ScenarioSoftMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ScenarioSoftMesh =
  | {
      readonly type: 'sphere';
      readonly center: NumericInput;
      readonly radius: number;
      readonly subdivisions: number;
    }
  | {
      readonly type: 'clothTube';
      readonly origin: NumericInput;
      readonly axis: NumericInput;
      readonly radiusStart: number;
      readonly radiusEnd: number;
      readonly numAround: number;
      readonly numAlong: number;
    }
  | {
      readonly type: 'trimesh';
      readonly vertices: readonly NumericInput[];
      readonly triangles: readonly NumericInput[];
    }
  | ...
```

## See Also

[`ScenarioSoftBody`](ScenarioSoftBody.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md) · [`ScenarioSoftCluster`](ScenarioSoftCluster.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-scenario.ts#L43)

<!-- END GENERATED -->
