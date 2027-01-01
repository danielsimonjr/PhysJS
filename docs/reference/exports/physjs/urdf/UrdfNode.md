[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfNode

# UrdfNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf.ts#L45)

**Usage**

```ts
interface UrdfNode
```

Node in the parsed robot description.

## Import

```ts
import type { UrdfNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UrdfNode
```

## Public Members

<a id="member-nodename"></a>
- `readonly nodeName: string` — *Unverified: no doc comment*
<a id="member-nodetype"></a>
- `readonly nodeType: number` — *Unverified: no doc comment*
<a id="member-textcontent"></a>
- `readonly textContent?: string | null` — Required on leaf elements carrying transmission text.
<a id="member-childnodes"></a>
- `readonly childNodes: ArrayLike<UrdfNode>` — *Unverified: no doc comment*
<a id="member-getattribute"></a>
- `getAttribute?(name: string): string | null` — *Unverified: no doc comment*

## See Also

[`importUrdf`](importUrdf.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md) · [`UrdfContactMaterial`](UrdfContactMaterial.md) · [`urdfLinkPose`](urdfLinkPose.md) · [`UrdfOptions`](UrdfOptions.md) · [`UrdfPose`](UrdfPose.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf.ts#L45)

<!-- END GENERATED -->
