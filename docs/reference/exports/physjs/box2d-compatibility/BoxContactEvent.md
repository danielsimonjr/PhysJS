[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxContactEvent

# BoxContactEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-transitions.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-transitions.ts#L18)

**Usage**

```ts
type BoxContactEvent
```

Ordered replay transition. Handles and shape IDs refer to the original endpoints, which can have been destroyed by the time an end is delivered.

## Import

```ts
import type { BoxContactEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type BoxContactEvent = ActiveContact & { readonly frame: number } & (
    | { readonly type: 'contactBegin' }
    | {
        readonly type: 'contactEnd';
        /** The same broadphase allocation survived the frame. */
        readonly retained: boolean;
      }
  );
```

## See Also

[`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-transitions.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-transitions.ts#L18)

<!-- END GENERATED -->
