[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioSoftSkin

# ScenarioSoftSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:256`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/scenario.ts#L256)

**Usage**

```ts
interface ScenarioSoftSkin
```

Surface binding saved with a soft body.

## Import

```ts
import type { ScenarioSoftSkin } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioSoftSkin
```

## Public Members

<a id="member-collision"></a>
- `readonly collision?: boolean` — Use this skin for scenario surface contacts unless a skin list overrides it.
<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: string` — *Unverified: no doc comment*
<a id="member-binding"></a>
- `readonly binding: DirectSkinOptions | SoftSkinOptions | { readonly mode: "refine"; readonly subdivisions?: number; }` — *Unverified: no doc comment*

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L256`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/scenario.ts#L256)

<!-- END GENERATED -->
