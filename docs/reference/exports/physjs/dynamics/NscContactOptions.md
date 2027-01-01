[PhysJS Reference](../../index.md) / [Dynamics](index.md) / NscContactOptions

# NscContactOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/nsc.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/nsc.ts#L24)

**Usage**

```ts
interface NscContactOptions
```

Per-step settings for non-smooth contact. Supply the same settings after restoring a snapshot.

## Import

```ts
import type { NscContactOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface NscContactOptions
```

## Public Members

<a id="member-omega"></a>
- `readonly omega?: number` — Contact relaxation factor in (0, 2). Defaults to 1.
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — Pre-projection normal violation in m/s. Zero (default) requests all sweeps. A positive tolerance permits early stopping on islands with contacts alone.
<a id="member-maxrecoveryspeed"></a>
- `readonly maxRecoverySpeed?: number` — Limit on outward correction for penetration, m/s. Defaults to 0.6.
<a id="member-minbouncespeed"></a>
- `readonly minBounceSpeed?: number` — Threshold on outgoing rebound speed, m/s. Defaults to 0.15.
<a id="member-bouncephase"></a>
- `readonly bouncePhase?: "free" | "incoming"` — Measure the rebound target before external loads (default) or after the free velocity update.
<a id="member-spinprojection"></a>
- `readonly spinProjection?: "chrono10" | "bounded"` — Defaults to 'bounded'. The 'chrono10' diagnostic requires warmStart: false. WARNING: With rollingFriction > 0 and spinningFriction = 0, it applies an unbounded twist reaction even at separated, unloaded contact points.
<a id="member-boxplaneenvelope"></a>
- `readonly boxPlaneEnvelope?: number` — Per-body envelope in metres for box faces against 3D half-spaces. At most half the world contact margin. Zero by default.
<a id="member-boxcylindermargin"></a>
- `readonly boxCylinderMargin?: number` — Inside corner radius (metres) for solid box/cylinder pairs, with a single closest witness. Zero by default, preserving ordinary contact patches.
<a id="member-boxcylindersearch"></a>
- `readonly boxCylinderSearch?: "closest" | "chrono10"` — The optional Chrono 10 diagnostic uses a bounded finite-volume simplex criterion. Requires a positive boxCylinderMargin.
<a id="member-boxcylinderseed"></a>
- `readonly boxCylinderSeed?: readonly number[]` — Explicit unit seed from box toward cylinder, in world axes. Enables fixed-order radial arithmetic for the chrono10 search.
<a id="member-boxcylinderpersistence"></a>
- `readonly boxCylinderPersistence?: boolean` — Keep up to four local supports across rolling steps. Requires a positive contact margin and boxCylinderMargin. Disabled by recycling opt-outs.
<a id="member-joints"></a>
- `readonly joints?: ReadonlyMap<JointHandle, NscJointOptions>` — Selected hard links. Omitted handles retain their ordinary solve.

## See Also

[`NscJointOptions`](NscJointOptions.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`applyDrag`](applyDrag.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/nsc.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/nsc.ts#L24)

<!-- END GENERATED -->
