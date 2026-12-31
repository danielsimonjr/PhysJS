[PhysJS Reference](../../index.md) / [World](index.md) / setChainMaterial

# setChainMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/chains.ts:288`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L288)

**Usage**

```ts
setChainMaterial(world, handle, material, index?)
```

`setChainMaterial(world, handle, material, index?)` patches material coefficients on one chain segment by `index`, or on every segment of the chain when `index` is omitted.

## Import

```ts
import { setChainMaterial } from '@danielsimonjr/physjs';
```

## Details

- `material` is a `ChainMaterial` (`Partial<Record<MaterialFieldName, number>>`), so only the keys present change: a field omitted from the patch keeps its current value on each segment. The five known fields are `friction`, `restitution`, `rollingResistance`, `rollingFriction` and `spinningFriction`.
- Rules per field: `friction`, `rollingResistance`, `rollingFriction` and `spinningFriction` must be finite numbers >= 0; `restitution` must be a number from 0 to 1 (0 perfectly inelastic, 1 perfectly elastic). A rule violation throws `RangeError`, e.g. `friction must be a finite number >= 0; got -1` or `restitution must be a number from 0 to 1; got 2`.
- Type errors: a non-object `material` throws `TypeError` `material must be an object; got ...`, a non-number value throws `TypeError` (e.g. `friction must be a number; got string`), and an unknown key throws `TypeError` `material has no field "<key>"; known fields: friction, rollingResistance, rollingFriction, spinningFriction, restitution`.
- Validation order: chain liveness first (`RangeError` `chain handle N is not live in this world`), then `index` (a 0-based segment index; `RangeError` `invalid chain segment index` when not a safe integer in `[0, segmentCount)`), then the material patch. Omitting `index` selects every segment handle in order.
- The patch is atomic: the whole `material` object is validated and copied before any segment is written, so a rejected patch leaves every segment unchanged.
- At contact, a segment's coefficients combine with the other collider's row by `COMBINE_RULES`: `friction` as the geometric mean; `restitution`, `rollingResistance`, `rollingFriction` and `spinningFriction` as the max. The rolling fields act through the contact's larger radius, so the values are dimensionless.
- `rollingFriction` and `rollingResistance` are alternative rolling-coefficient forms: both are stored per segment, each patch writes only the form given, and an unpatched form reads 0 through [`getChainMaterial`](getChainMaterial.md).
- Every written segment wakes its owning body and any touching non-sensor bodies before the write, so a patch takes effect from the next [`step`](step.md) even on a resting pair.
- The write is live with the same record [`getChainMaterial`](getChainMaterial.md) reads, [`setColliderMaterial`](setColliderMaterial.md) writes per segment handle, and per-segment `materials` from [`addChain`](addChain.md) seeds; a later [`spliceChainVertices`](spliceChainVertices.md) insertion inherits the preceding segment's settings.

### TypeScript signatures

```ts
function setChainMaterial(world: World, handle: ChainHandle, material: ChainMaterial, index?: number): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addChain, addCollider, createWorld, getAngularVelocity, getChainMaterial, getChainSegments, getCollider, removeChain, setChainMaterial, spliceChainVertices, step } from '@danielsimonjr/physjs';
```

### Basic Examples

One segment by index: the patch touches segment 1 and leaves segment 0 at its current value.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]]);
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction);
setChainMaterial(world, chain, { friction: 0.25 }, 1);
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction);
```
**Out[1]=**
```text
0.5 0.5
0.5 0.25
```

With no `index` the patch covers the whole chain; fields absent from the patch keep the values the chain was built with.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]], { friction: 0.3 });
setChainMaterial(world, chain, { restitution: 0.6, rollingResistance: 0.12 });
console.log(JSON.stringify(getChainMaterial(world, chain, 0)));
console.log(JSON.stringify(getChainMaterial(world, chain, 1)));
```
**Out[2]=**
```text
{"friction":0.3,"restitution":0.6,"rollingResistance":0.12,"rollingFriction":0,"spinningFriction":0}
{"friction":0.3,"restitution":0.6,"rollingResistance":0.12,"rollingFriction":0,"spinningFriction":0}
```

### Scope

Only the five material coefficients change: non-material segment settings such as `surfaceVelocity` are untouched.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[2, 0], [0, 0], [-2, 0]], { surfaceVelocity: [2, 0] });
const first = getChainSegments(world, chain)[0];
setChainMaterial(world, chain, { friction: 0.2 });
console.log(JSON.stringify(getCollider(world, first).surfaceVelocity));
console.log(getChainMaterial(world, chain, 0).friction);
```
**Out[3]=**
```text
[2,0,0]
0.2
```

An indexed patch overwrites the per-segment `materials` seed of one segment and keeps the other segments' seeds.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[4, 0], [0, 0], [-4, 0]], {
  materials: [{ friction: 0.1 }, { friction: 0.4 }],
});
setChainMaterial(world, chain, { friction: 0.9 }, 0);
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction);
```
**Out[4]=**
```text
0.9 0.4
```

### Properties and Relations

The coefficient reaches the contact solver: a static chain patched with `rollingResistance` 0.12 slows a spinning ball exactly by the rolling law (printed to 6 decimals).

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const floor = addBody(world, { type: 'static' });
const chain = addChain(world, floor, [[2, 0], [-2, 0]]);
setChainMaterial(world, chain, { rollingResistance: 0.12 });
const ball = addBody(world, {
  type: 'dynamic',
  position: [0, 0.25],
  linearVelocity: [0, -1],
  angularVelocity: [10],
});
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1, friction: 0 });
step(world, 0.01);
const spin = getAngularVelocity(world, ball)[0];
console.log(+spin.toFixed(6));
```
**Out[5]=**
```text
9.04
```

Segment handles follow indices, not values: after a splice inherits the preceding segment, the whole-chain patch written later lands on every segment including inherited ones.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const frame = addBody(world, { type: 'static' });
const chain = addChain(world, frame, [[3, 0], [0, 0], [-3, 0]], {
  materials: [{ friction: 0.25 }, { friction: 0.5 }],
});
setChainMaterial(world, chain, { friction: 0.8 }, 1);
spliceChainVertices(world, chain, 1, 0, [[1.5, 0]]);
console.log(getChainSegments(world, chain).length);
console.log(getChainMaterial(world, chain, 0).friction, getChainMaterial(world, chain, 1).friction, getChainMaterial(world, chain, 2).friction);
```
**Out[6]=**
```text
3
0.25 0.25 0.8
```

### Possible Issues

Each field is checked by its own rule, an unknown key is rejected, and a failed patch changes nothing.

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
check(() => setChainMaterial(world, chain, { friction: -1 }));
check(() => setChainMaterial(world, chain, { restitution: 2 }));
check(() => setChainMaterial(world, chain, { damping: 0.1 }));
console.log(getChainMaterial(world, chain, 0).friction);
```
**Out[7]=**
```text
RangeError: friction must be a finite number >= 0; got -1
RangeError: restitution must be a number from 0 to 1; got 2
TypeError: material has no field "damping"; known fields: friction, rollingResistance, rollingFriction, spinningFriction, restitution
0.5
```

The index is checked before the material is read, and a handle that is no longer live is rejected outright.

**In[8]:=**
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
check(() => setChainMaterial(world, chain, { friction: 0.2 }, 2));
check(() => setChainMaterial(world, chain, { friction: -1 }, 2));
removeChain(world, chain);
check(() => setChainMaterial(world, chain, { friction: 0.2 }));
```
**Out[8]=**
```text
RangeError: invalid chain segment index
RangeError: invalid chain segment index
RangeError: chain handle 1 is not live in this world
```

## See Also

See [`getChainMaterial`](getChainMaterial.md) to read the coefficients back per segment, [`addChain`](addChain.md) to attach segments with per-segment `materials`, [`setColliderMaterial`](setColliderMaterial.md) to patch one segment by its own handle, [`getChainSegments`](getChainSegments.md) for the segment handles, [`spliceChainVertices`](spliceChainVertices.md) for the inheritance a later patch must account for, and [`removeChain`](removeChain.md) for the stale-handle wall.

[`getChainMaterial`](getChainMaterial.md) · [`addChain`](addChain.md) · [`setColliderMaterial`](setColliderMaterial.md) · [`getChainSegments`](getChainSegments.md) · [`spliceChainVertices`](spliceChainVertices.md) · [`removeChain`](removeChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/chains.ts#L288`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/chains.ts#L288)

<!-- END GENERATED -->
