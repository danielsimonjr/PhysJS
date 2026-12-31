[PhysJS Reference](../../index.md) / [PID Control](index.md) / PidOptions

# PidOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/pid.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/pid.ts#L35)

**Usage**

```ts
interface PidOptions
```

Configuration of the PID controller.

## Import

```ts
import type { PidOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PidOptions
```

## Public Members

<a id="member-rotationpath"></a>
- `readonly rotationPath?: "quaternion" | "shortest"` — In 3D, follow the target quaternion sign up to one full revolution. Default shortest.
<a id="member-axes"></a>
- `readonly axes?: readonly PidAxis[]` — Enabled axes. Defaults to all axes in this dimension.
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

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/pid.ts#L35)

<!-- END GENERATED -->
