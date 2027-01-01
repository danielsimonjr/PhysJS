[PhysJS Reference](../../index.md) / [PID Control](index.md) / PidController

# PidController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/pid.ts:49`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/pid.ts#L49)

**Usage**

```ts
interface PidController
```

Controller state including accumulated errors.

## Import

```ts
import type { PidController } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PidController
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-rotationpath"></a>
- `readonly rotationPath: "quaternion" | "shortest"` — *Unverified: no doc comment*
<a id="member-dims"></a>
- `readonly dims: 2 | 3` — *Unverified: no doc comment*
<a id="member-axes"></a>
- `axes: readonly PidAxis[]` — *Unverified: no doc comment*
<a id="member-gains"></a>
- `readonly gains: PidGains[]` — *Unverified: no doc comment*
<a id="member-integral"></a>
- `readonly integral: number[]` — *Unverified: no doc comment*

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md) · [`PidOptions`](PidOptions.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L49`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/pid.ts#L49)

<!-- END GENERATED -->
