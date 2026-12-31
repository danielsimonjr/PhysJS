[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackArmState

# TrackArmState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-arm.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/track-arm.ts#L48)

**Usage**

```ts
interface TrackArmState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackArmState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackArmState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Rotation about chassis +X relative to the assembled arm, rad and rad/s.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number[]` — Previous step's hinge reaction on the arm in world axes, N and N m.
<a id="member-torque"></a>
- `readonly torque: number[]` — *Unverified: no doc comment*
<a id="member-preload"></a>
- `readonly preload: number` — Entered preload and last applied bar and stop torques (N m).
<a id="member-springtorque"></a>
- `readonly springTorque: number` — *Unverified: no doc comment*
<a id="member-stoptorque"></a>
- `readonly stopTorque: number` — *Unverified: no doc comment*
<a id="member-elasticenergy"></a>
- `readonly elasticEnergy: number` — Current bar strain energy (J) and rotational damping dissipation rate (W).
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*
<a id="member-shock"></a>
- `readonly shock?: { readonly length: number; readonly speed: number; readonly lever: number; readonly force: number; readonly torque: number; readonly dampingPower: number; readonly reaction: number[]; }` — *Unverified: no doc comment*

## See Also

[`getTrackArmState`](getTrackArmState.md) · [`setTrackArmPreload`](setTrackArmPreload.md) · [`TrackArm`](TrackArm.md) · [`TrackArmOptions`](TrackArmOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-arm.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/track-arm.ts#L48)

<!-- END GENERATED -->
