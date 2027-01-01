[PhysJS Reference](../../index.md) / [Tires](index.md) / ShellTire

# ShellTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:81`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/shell-tire.ts#L81)

**Usage**

```ts
interface ShellTire
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShellTire } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellTire
```

## Public Members

<a id="member-rim"></a>
- `readonly rim: BodyHandle` — *Unverified: no doc comment*
<a id="member-options"></a>
- `readonly options: ShellTireOptions` — *Unverified: no doc comment*
<a id="member-reference"></a>
- `readonly reference: SparseSpatialShell` — Reference mesh in rim coordinates. Keep its geometry and material data unchanged.
<a id="member-mass"></a>
- `readonly mass: number` — Carcass mass in kg, additional to the rim.
<a id="member-state"></a>
- `state: ShellTireState` — Current configuration. Use setShellTireState for validated replacement.

## See Also

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L81`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/shell-tire.ts#L81)

<!-- END GENERATED -->
