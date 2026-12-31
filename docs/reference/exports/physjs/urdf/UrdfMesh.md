[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfMesh

# UrdfMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf-mesh.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-mesh.ts#L10)

**Usage**

```ts
interface UrdfMesh
```

Vertex and face data for a mesh in a robot description.

## Import

```ts
import type { UrdfMesh } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface UrdfMesh
```

## Public Members

<a id="member-vertices"></a>
- `readonly vertices: readonly NumericInput[]` — *Unverified: no doc comment*
<a id="member-indices"></a>
- `readonly indices?: NumericInput` — Flat zero-based triples. Required for triangles and decomposition.
<a id="member-mode"></a>
- `readonly mode?: "triangles" | "points" | "convexHull" | "decompose"` — Surface triangle soup (default), solid hull, closed solid partition or sphere cloud.
<a id="member-pointradius"></a>
- `readonly pointRadius?: number` — Sphere radius after mesh scaling in metres. Only for points. Default 0.002.

## See Also

[`parseUrdfObj`](parseUrdfObj.md) · [`parseUrdfStl`](parseUrdfStl.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-mesh.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/urdf-mesh.ts#L10)

<!-- END GENERATED -->
