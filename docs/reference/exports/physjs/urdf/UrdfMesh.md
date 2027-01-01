[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfMesh

# UrdfMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf-mesh.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-mesh.ts#L10)

**Usage**

```ts
interface UrdfMesh
```

Vertex and face data for a mesh in a robot description.

## Import

```ts
import type { UrdfMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UrdfMesh
```

## Public Members

<a id="member-vertices"></a>
- `readonly vertices: readonly NumericInput[]` — *Unverified: no doc comment*
<a id="member-indices"></a>
- `readonly indices?: NumericInput` — Flat zero-based triples. Required for triangles and decomposition.
<a id="member-mode"></a>
- `readonly mode?: "convexHull" | "decompose" | "points" | "triangles"` — Surface triangle soup (default), solid hull, closed solid partition or sphere cloud.
<a id="member-pointradius"></a>
- `readonly pointRadius?: number` — Sphere radius after mesh scaling in metres. Only for points. Default 0.002.

## See Also

[`parseUrdfObj`](parseUrdfObj.md) · [`parseUrdfStl`](parseUrdfStl.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-mesh.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-mesh.ts#L10)

<!-- END GENERATED -->
