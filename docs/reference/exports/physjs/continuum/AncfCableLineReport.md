[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableLineReport

# AncfCableLineReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-discovery.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-discovery.ts#L43)

**Usage**

```ts
interface AncfCableLineReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableLineReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableLineReport
```

## Public Members

<a id="member-stations"></a>
- `readonly stations: number` — Number of source stations visited (all target strands combined).
<a id="member-projections"></a>
- `readonly projections: number` — Number of station-to-span projections.
<a id="member-unresolved"></a>
- `readonly unresolved: readonly number[]` — Candidate indices with geometric overlap but no sampled contact in either direction between these spans and the opposite strand.
<a id="member-axis"></a>
- `readonly axis: number` — Sweep axis, 0 = x, 1 = y, 2 = z.
<a id="member-spans"></a>
- `readonly spans: number` — *Unverified: no doc comment*
<a id="member-tests"></a>
- `readonly tests: number` — Number of pairs overlapping along the sweep axis, before filtering.
<a id="member-candidates"></a>
- `readonly candidates: readonly AncfCableCandidate[]` — Conservative candidates, including swept bounds on a trial.

## See Also

[`AncfCableCandidate`](AncfCableCandidate.md) · [`AncfCableDiscovery`](AncfCableDiscovery.md) · [`AncfCableLineOptions`](AncfCableLineOptions.md) · [`discoverAncfCablePairs`](discoverAncfCablePairs.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-discovery.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-discovery.ts#L43)

<!-- END GENERATED -->
