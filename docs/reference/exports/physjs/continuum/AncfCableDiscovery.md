[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableDiscovery

# AncfCableDiscovery

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-discovery.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-discovery.ts#L34)

**Usage**

```ts
interface AncfCableDiscovery
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableDiscovery } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableDiscovery
```

## Public Members

<a id="member-axis"></a>
- `readonly axis: number` — Sweep axis, 0 = x, 1 = y, 2 = z.
<a id="member-spans"></a>
- `readonly spans: number` — *Unverified: no doc comment*
<a id="member-tests"></a>
- `readonly tests: number` — Number of pairs overlapping along the sweep axis, before filtering.
<a id="member-candidates"></a>
- `readonly candidates: readonly AncfCableCandidate[]` — Conservative candidates, including swept bounds on a trial.

## See Also

[`AncfCableCandidate`](AncfCableCandidate.md) · [`AncfCableLineOptions`](AncfCableLineOptions.md) · [`AncfCableLineReport`](AncfCableLineReport.md) · [`discoverAncfCablePairs`](discoverAncfCablePairs.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-discovery.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-discovery.ts#L34)

<!-- END GENERATED -->
