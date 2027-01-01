[PhysJS Reference](../../index.md) / [URDF](index.md) / parseUrdfStl

# parseUrdfStl

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-mesh.ts:117`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-mesh.ts#L117)

**Usage**

```ts
parseUrdfStl(source)
```

Read one ASCII or binary STL mesh and weld exactly matching vertices. Binary detection uses the triangle count, even if the header begins with "solid".

## Import

```ts
import { parseUrdfStl } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function parseUrdfStl(source: string | Uint8Array | ArrayBuffer): TriangleData
```

## See Also

[`parseUrdfObj`](parseUrdfObj.md) · [`UrdfMesh`](UrdfMesh.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-mesh.ts#L117`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-mesh.ts#L117)

<!-- END GENERATED -->
