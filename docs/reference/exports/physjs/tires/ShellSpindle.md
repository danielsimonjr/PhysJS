[PhysJS Reference](../../index.md) / [Tires](index.md) / ShellSpindle

# ShellSpindle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:620`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/shell-tire.ts#L620)

**Usage**

```ts
interface ShellSpindle
```

One dynamic spindle and its shell. Positive torque acts about the rim's local +X.

## Import

```ts
import type { ShellSpindle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSpindle
```

## Public Members

<a id="member-tire"></a>
- `readonly tire: ShellTire` — *Unverified: no doc comment*
<a id="member-input"></a>
- `readonly input?: ShellTireInput` — *Unverified: no doc comment*
<a id="member-drivetorque"></a>
- `readonly driveTorque?: number` — Applied torque in N m. Positive about rim +X. Defaults to zero.
<a id="member-stator"></a>
- `readonly stator?: BodyHandle` — Optional body taking the opposite drive torque. Omission denotes an external drive.

## See Also

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md) · [`ShellTire`](ShellTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L620`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/shell-tire.ts#L620)

<!-- END GENERATED -->
