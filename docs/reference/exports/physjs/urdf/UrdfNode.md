[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfNode

# UrdfNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf.ts#L44)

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
- `readonly textContent?: string` — Required on leaf elements carrying transmission text.
<a id="member-childnodes"></a>
- `readonly childNodes: ArrayLike<UrdfNode>` — *Unverified: no doc comment*
<a id="member-getattribute"></a>
- `getAttribute(name: string): string | null` — *Unverified: no doc comment*

## See Also

[`importUrdf`](importUrdf.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md) · [`UrdfContactMaterial`](UrdfContactMaterial.md) · [`urdfLinkPose`](urdfLinkPose.md) · [`UrdfOptions`](UrdfOptions.md) · [`UrdfPose`](UrdfPose.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf.ts#L44)

<!-- END GENERATED -->
