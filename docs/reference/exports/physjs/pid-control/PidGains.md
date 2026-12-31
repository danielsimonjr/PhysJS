[PhysJS Reference](../../index.md) / [PID Control](index.md) / PidGains

# PidGains

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/pid.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/pid.ts#L25)

**Usage**

```ts
interface PidGains
```

Proportional, integral and derivative gains.

## Import

```ts
import type { PidGains } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface PidGains
```

## Public Members

<a id="member-kp"></a>
- `readonly kp: number` — *Unverified: no doc comment*
<a id="member-ki"></a>
- `readonly ki: number` — *Unverified: no doc comment*
<a id="member-kd"></a>
- `readonly kd: number` — *Unverified: no doc comment*
<a id="member-integrallimit"></a>
- `readonly integralLimit?: number` — Symmetric cap on the integrated pose error. Omit for no cap.
<a id="member-maxcorrection"></a>
- `readonly maxCorrection?: number` — Symmetric per-sample change in velocity. Omit for no cap.

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidOptions`](PidOptions.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/pid.ts#L25)

<!-- END GENERATED -->
