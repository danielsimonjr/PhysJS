[PhysJS Reference](../../index.md) / [PID Control](index.md) / PidTarget

# PidTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/pid.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/pid.ts#L42)

**Usage**

```ts
interface PidTarget
```

Desired state for feedback control.

## Import

```ts
import type { PidTarget } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PidTarget
```

## Public Members

<a id="member-position"></a>
- `readonly position?: NumericInput` — *Unverified: no doc comment*
<a id="member-linearvelocity"></a>
- `readonly linearVelocity?: NumericInput` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: NumericInput` — *Unverified: no doc comment*

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/pid.ts#L42)

<!-- END GENERATED -->
