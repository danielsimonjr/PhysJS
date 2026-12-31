[PhysJS Reference](../../index.md) / [World](index.md) / getChainMaterial

# getChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:272`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L272)

**Usage**

```ts
getChainMaterial(world, handle, index)
```

`getChainMaterial(world, handle, index)` returns the current material coefficients of one chain segment as a `Required<ChainMaterial>`: a fresh object with all five numeric fields, whatever the record omitted.

## Import

```ts
import { getChainMaterial } from '@danielsimonjr/physjs';
```

## Details

- `index` counts segments, not vertices: it indexes the edge out of body-local vertex `i`, in the same order as [`getChainSegments`](getChainSegments.md). The handle and index are required; there is no whole-chain read form.
- The returned object has exactly the fields `friction`, `restitution`, `rollingResistance`, `rollingFriction`, `spinningFriction`. A record that never stored an optional rolling field still reads back a finite number, so the five values are always numbers in SI-consistent, dimensionless coefficient form.
- Defaults of an unpatched segment: `friction` 0.5 (MATERIAL_FIELDS initial), `restitution` 0, and 0 for all three rolling fields.
- The copy is independent: mutating it does not touch the world. Patch coefficients with [`setChainMaterial`](setChainMaterial.md) (one segment by index, or every segment at once with no index) or with [`setColliderMaterial`](setColliderMaterial.md) on the segment handle from [`getChainSegments`](getChainSegments.md).
- The read is live: it follows [`spliceChainVertices`](spliceChainVertices.md) inheritance (insertions inherit the preceding segment's settings, the first segment's at index zero) and any direct collider edit. A no-index [`setChainMaterial`](setChainMaterial.md) patch lands on every segment, so it shows in every read.
- `rollingFriction` and `rollingResistance` are alternative rolling-coefficient forms; the record stores each form that was patched and reports an unpatched form as 0, per segment.
- Throws `RangeError` `invalid chain segment index` when `index` is not a safe integer, is negative, or is at least the segment count, and `RangeError` `chain handle N is not live in this world` for a stale, foreign or unknown chain handle.

### TypeScript signatures

```ts
function getChainMaterial(world: World, handle: ChainHandle, index: number): Required<ChainMaterial>
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, createWorld, getChainMaterial, getChainSegments, removeChain, setChainMaterial, setColliderMaterial, spliceChainVertices } from '@danielsimonjr/physjs';
```

### Basic Examples

Per-segment coefficient read: the default friction is 0.5 and patching one segment leaves the other at its current value.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
console.log(getChainMaterial(world, chain, 0).friction);
setChainMaterial(world, chain, { friction: 0.25 }, 1);
console.log(getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 0).friction);
```
**Out[1]=**
```text
0.5
0.25 0.5
```

The return always carries all five fields as numbers; the copy is independent of the live record.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]], {
  materials: [{ friction: 0.2 }, { friction: 0.7 }],
});
console.log(JSON.stringify(getChainMaterial(world, chain, 0)));
console.log(JSON.stringify(getChainMaterial(world, chain, 1)));
```
**Out[2]=**
```text
{"friction":0.2,"restitution":0,"rollingResistance":0,"rollingFriction":0,"spinningFriction":0}
{"friction":0.7,"restitution":0,"rollingResistance":0,"rollingFriction":0,"spinningFriction":0}
```

### Scope

A no-index patch stores its rolling-coefficient form on every segment; a follow-up index patch adds the other form on one segment only, and unpatched forms read 0.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
setChainMaterial(world, chain, { rollingResistance: 0.12 });
console.log(JSON.stringify(getChainMaterial(world, chain, 0)));
setChainMaterial(world, chain, { rollingFriction: 0.04 }, 1);
console.log(JSON.stringify(getChainMaterial(world, chain, 1)));
```
**Out[3]=**
```text
{"friction":0.5,"restitution":0,"rollingResistance":0.12,"rollingFriction":0,"spinningFriction":0}
{"friction":0.5,"restitution":0,"rollingResistance":0.12,"rollingFriction":0.04,"spinningFriction":0}
```

The read follows the live record, including edits made directly on the segment collider.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
setColliderMaterial(world, getChainSegments(world, chain)[1], { friction: 0.35 });
setChainMaterial(world, chain, { restitution: 0.6 });
console.log(getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 0).friction);
console.log(getChainMaterial(world, chain, 0).restitution, getChainMaterial(world, chain, 1).restitution);
```
**Out[4]=**
```text
0.35 0.5
0.6 0.6
```

### Properties and Relations

It reads the same record setChainMaterial writes: an untouched field keeps its value across a patch of another field.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]], { friction: 0.3 });
setChainMaterial(world, chain, { restitution: 0.5 }, 1);
console.log(getChainMaterial(world, chain, 1).restitution, getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 0).restitution);
```
**Out[5]=**
```text
0.5 0.3 0
```

Chain edits move coefficients with the segments: an insertion at the front inherits the first segment's settings, so the read after spliceChainVertices reports them twice.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]], {
  materials: [{ friction: 0.25 }, { friction: 0.5 }],
});
spliceChainVertices(world, chain, 0, 0, [[3, 0]]);
console.log(getChainSegments(world, chain).length);
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 2).friction);
```
**Out[6]=**
```text
3
0.25 0.25 0.5
```

### Possible Issues

The index must be a safe integer inside [0, segmentCount); a stale or unknown chain handle is rejected before the index is read.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
const check = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
check(() => getChainMaterial(world, chain, 2));
check(() => getChainMaterial(world, chain, -1));
check(() => getChainMaterial(world, chain, 0.5));
check(() => getChainMaterial(world, 7, 0));
```
**Out[7]=**
```text
RangeError: invalid chain segment index
RangeError: invalid chain segment index
RangeError: invalid chain segment index
RangeError: chain handle 7 is not live in this world
```

After removeChain the handle is dead and every read through it throws.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
removeChain(world, chain);
try {
  getChainMaterial(world, chain, 0);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: chain handle 1 is not live in this world
```

## See Also

See [`setChainMaterial`](setChainMaterial.md) to patch one segment or all segments at once, [`addChain`](addChain.md) to attach segments with per-segment `materials`, [`getChainSegments`](getChainSegments.md) for the segment handles and [`getCollider`](getCollider.md) for the full segment record, [`spliceChainVertices`](spliceChainVertices.md) for the inheritance the read follows, and [`removeChain`](removeChain.md) for the stale-handle wall.

[`setChainMaterial`](setChainMaterial.md) · [`addChain`](addChain.md) · [`getChainSegments`](getChainSegments.md) · [`getCollider`](getCollider.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`removeChain`](removeChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L272`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L272)

<!-- END GENERATED -->
