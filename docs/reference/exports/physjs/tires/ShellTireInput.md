[PhysJS Reference](../../index.md) / [Tires](index.md) / ShellTireInput

# ShellTireInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/shell-tire.ts#L92)

**Usage**

```ts
interface ShellTireInput
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShellTireInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellTireInput
```

## Public Members

<a id="member-pressure"></a>
- `readonly pressure?: number` — Override the configured pressure for this step in Pa.
<a id="member-loads"></a>
- `readonly loads?: readonly { readonly node: number; readonly force: readonly number[]; readonly torque?: readonly number[]; }[]` — Additional external forces in N and couples in N m, world coordinates.
<a id="member-terrain"></a>
- `readonly terrain?: readonly BodyHandle[]` — Restrict surface queries to these body handles. Rim and sensors are always excluded.
<a id="member-solver"></a>
- `readonly solver?: SparseSpatialSolverOptions` — *Unverified: no doc comment*

## See Also

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/shell-tire.ts#L92)

<!-- END GENERATED -->
