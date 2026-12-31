[PhysJS Reference](../../index.md) / [Joints](index.md) / setPogoSpring

# setPogoSpring

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:674`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L674)

**Usage**

```ts
setPogoSpring(world, handle, restLength, hertz, dampingRatio)
```

Retune a pogo without discarding its internal velocity or impulse.

## Import

```ts
import { setPogoSpring } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setPogoSpring(world: World, handle: JointHandle, restLength: number, hertz: number, dampingRatio: number): void
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L674`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L674)

<!-- END GENERATED -->
