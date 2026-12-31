[PhysJS Reference](../../index.md) / [URDF](index.md) / parseUrdfObj

# parseUrdfObj

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-mesh.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-mesh.ts#L88)

**Usage**

```ts
parseUrdfObj(text)
```

Read a triangulated Wavefront OBJ string. Ignore visual, UV and normal data.

## Import

```ts
import { parseUrdfObj } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function parseUrdfObj(text: string): TriangleData
```

## See Also

[`parseUrdfStl`](parseUrdfStl.md) · [`UrdfMesh`](UrdfMesh.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-mesh.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-mesh.ts#L88)

<!-- END GENERATED -->
