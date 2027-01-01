[PhysJS Reference](../../index.md) / [URDF](index.md) / parseUrdfObj

# parseUrdfObj

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-mesh.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-mesh.ts#L88)

**Usage**

```ts
parseUrdfObj(text)
```

Read a triangulated Wavefront OBJ string. Ignore visual, UV and normal data.

## Import

```ts
import { parseUrdfObj } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function parseUrdfObj(text: string): TriangleData
```

## See Also

[`parseUrdfStl`](parseUrdfStl.md) · [`UrdfMesh`](UrdfMesh.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-mesh.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-mesh.ts#L88)

<!-- END GENERATED -->
