[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / ScenarioSoftMesh

# ScenarioSoftMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/soft-scenario.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soft-scenario.ts#L43)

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
  | {
      readonly type: 'rope';
      readonly start: NumericInput;
      readonly end: NumericInput;
      readonly particles: number;
    }
  | {
      readonly type: 'grid';
      readonly center: NumericInput;
      readonly halfExtents: NumericInput;
      readonly counts: NumericInput;
    }
  | {
      readonly type: 'clothAnisotropic';
      readonly origin: NumericInput;
      readonly du: NumericInput;
      readonly dv: NumericInput;
      readonly nu: number;
      readonly nv: number;
      readonly warp: SoftSpring;
      readonly weft: SoftSpring;
      readonly shear: SoftSpring;
    }
  | {
      readonly type: 'cloth';
      readonly origin: NumericInput;
      readonly du: NumericInput;
      readonly dv: NumericInput;
      readonly nu: number;
      readonly nv: number;
    }
  | {
      readonly type: 'disk';
      readonly center: NumericInput;
      readonly radius: number;
      readonly particles: number;
    }
  | ({ readonly type: 'mesh'; readonly shapeMatching?: SoftSpring | false } & SoftMesh);
```

## See Also

[`ScenarioSoftBody`](ScenarioSoftBody.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md) · [`ScenarioSoftCluster`](ScenarioSoftCluster.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soft-scenario.ts#L43)

<!-- END GENERATED -->
