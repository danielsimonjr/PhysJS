[PhysJS Reference](../../index.md) / [World](index.md) / wakeTouching

# wakeTouching

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/wake.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/wake.ts#L42)

**Usage**

```ts
wakeTouching(world, body, options)
```

Wakes sleeping dynamic bodies touching `body` through non-sensor contacts (and, unless `propagate: false`, any sleeping dynamic bodies transitively connected to them through contacts or non-filter joints). Returns the handles of sleeping dynamic bodies woken by this call, in slot order.

## Import

```ts
import { wakeTouching } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function wakeTouching(world: World, body: BodyHandle, options?: WakeTouchingOptions): BodyHandle[]
```

## See Also

[`WakeTouchingOptions`](WakeTouchingOptions.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/wake.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/wake.ts#L42)

<!-- END GENERATED -->
