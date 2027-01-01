[PhysJS Reference](../../index.md) / [Continuum](index.md) / sampleAncfCablePairs

# sampleAncfCablePairs

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-self.ts:445`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-self.ts#L445)

**Usage**

```ts
sampleAncfCablePairs(m, contactStep?)
```

Inspect both sides of active cable contact without assembling structural terms, a tangent or a sweep. A positive contactStep enables instantaneous damping and one-step friction.

## Import

```ts
import { sampleAncfCablePairs } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sampleAncfCablePairs(m: Model, contactStep?: number): AncfCablePairReport
```

## See Also

[`AncfCableContactMode`](AncfCableContactMode.md) · [`AncfCableContactSide`](AncfCableContactSide.md) · [`AncfCableLineContact`](AncfCableLineContact.md) · [`AncfCablePair`](AncfCablePair.md) · [`AncfCablePairPoint`](AncfCablePairPoint.md) · [`AncfCablePairReport`](AncfCablePairReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-self.ts#L445`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-self.ts#L445)

<!-- END GENERATED -->
