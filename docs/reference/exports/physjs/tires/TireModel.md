[PhysJS Reference](../../index.md) / [Tires](index.md) / TireModel

# TireModel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/tires.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tires.ts#L28)

**Usage**

```ts
type TireModel
```

Model parameters for tire response.

## Import

```ts
import type { TireModel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type TireModel =
  | TreadModel
  | (TireParameters &
      (
        | {
            readonly model: 'fiala';
            /** Contact width in metres for the aligning moment. Defaults to zero. */
            readonly width?: number;
            /** Sliding grip as a fraction of static grip. Defaults to one. */
            readonly slidingFraction?: number;
          }
        | {
            readonly model: 'pacejka';
            /** Magic Formula C and E factors for the two pure-slip curves. */
            readonly longitudinalShape?: number;
            readonly longitudinalCurvature?: number;
            readonly lateralShape?: number;
            readonly lateralCurvature?: number;
            /** Small-slip pneumatic trail in metres, default zero. */
            readonly trail?: number;
          }
      ));
```

## See Also

[`evaluateTire`](evaluateTire.md) · [`stepPac02Tire`](stepPac02Tire.md) · [`stepPac89Tire`](stepPac89Tire.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`TireForces`](TireForces.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tires.ts#L28)

<!-- END GENERATED -->
