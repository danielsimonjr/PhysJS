[PhysJS Reference](../../index.md) / [Tires](index.md) / ShellSpindleOptions

# ShellSpindleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:630`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/shell-tire.ts#L630)

**Usage**

```ts
interface ShellSpindleOptions
```

End-pose coupling controls. The shell and rigid solver keep their own tolerances.

## Import

```ts
import type { ShellSpindleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSpindleOptions
```

## Public Members

<a id="member-tolerance"></a>
- `readonly tolerance?: number` — Maximum end-pose discrepancy in metres, including bead motion due to spin.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Number of trial rigid and shell steps before failing atomically. Default 16.
<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Synchronous rigid advance, e.g. createWasmStepper(). Runs on private trial worlds.

## See Also

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellTire`](ShellTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L630`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/shell-tire.ts#L630)

<!-- END GENERATED -->
