[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDriveStep

# TrackDriveStep

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-ground.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/track-ground.ts#L55)

**Usage**

```ts
interface TrackDriveStep
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDriveStep } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDriveStep
```

## Public Members

<a id="member-terrain"></a>
- `readonly terrain: readonly BodyHandle[]` — Count terrain contacts on these fixed, moving or dynamic bodies.
<a id="member-drawbar"></a>
- `readonly drawbar?: { readonly point: NumericInput; readonly force: NumericInput; readonly attachment?: BodyHandle; }` — Optional force at a chassis-local drawbar point. The force is supplied in world axes in N. A dynamic attachment receives the opposite reaction.
<a id="member-advance"></a>
- `readonly advance?: (world: World, dt: number, hooks?: StepHooks) => void` — Defaults to step. A Wasm stepper accepts the same world and contact hooks.

## See Also

[`measureTrackDrive`](measureTrackDrive.md) · [`stepTrackDrive`](stepTrackDrive.md) · [`TrackDriveMotion`](TrackDriveMotion.md) · [`TrackGroundState`](TrackGroundState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-ground.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/track-ground.ts#L55)

<!-- END GENERATED -->
