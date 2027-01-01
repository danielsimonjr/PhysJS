[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellSphere

# ShellSphere

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-sphere.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-sphere.ts#L22)

**Usage**

```ts
interface ShellSphere
```

A sphere or capsule centered at a dedicated spatial node. The node supplies mass, support and loads. A sphere defaults to inertia 2mR²/5.

## Import

```ts
import type { ShellSphere } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSphere
```

## Public Members

<a id="member-node"></a>
- `readonly node: number` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-halfaxis"></a>
- `readonly halfAxis?: readonly number[]` — Optional capsule. Vector from center to one end of the cylindrical section in the node's local frame, in metres. Nonzero. Supply explicit scalar inertia for a massive capsule node or bind it to a World body.
<a id="member-exclude"></a>
- `readonly exclude?: readonly number[]` — Zero-based panel indices excluded from contact with this probe.

## See Also

[`ShellSphereContact`](ShellSphereContact.md) · [`ShellSpherePoint`](ShellSpherePoint.md) · [`ShellSphereResponse`](ShellSphereResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-sphere.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-sphere.ts#L22)

<!-- END GENERATED -->
