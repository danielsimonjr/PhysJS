[PhysJS Reference](../../index.md) / [URDF](index.md) / parseUrdfObj

# parseUrdfObj

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-mesh.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-mesh.ts#L88)

**Usage**

```ts
parseUrdfObj(text)
```

`parseUrdfObj(text)` parses a triangulated Wavefront OBJ text string into `{ vertices, indices }` suitable for a `UrdfMesh` returned from `importUrdf`'s `resolveMesh` callback.

## Import

```ts
import { parseUrdfObj } from '@danielsimonjr/physjs';
```

## Details

- Reads `v x y z` vertex records into `vertices: number[][]` and triangulated `f a b c` face records into flat zero-based triples `indices: number[]`. Supports `v`, `v/vt`, `v//vn`, and `v/vt/vn` face tokens as well as 1-based positive and negative (relative to current vertex count) OBJ indices.
- Strips `#` line comments and ignores visual/grouping directives `vt`, `vn`, `g`, `o`, `s`, `mtllib`, and `usemtl`.
- Throws `TypeError` for non-3-coordinate `v` lines, non-triangulated faces (fewer or more than 3 tokens on `f`), malformed vertex coordinates or face tokens, or unsupported OBJ keywords (such as `l` or `vp`).
- Throws `RangeError` when a face index resolves outside `[0, vertices.length - 1]` (counting only the `v` records before that face) or when the input contains no faces (`empty OBJ surface`).

### TypeScript signatures

```ts
function parseUrdfObj(text: string): TriangleData
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { importUrdf, parseUrdfObj, urdfCollisionBounds } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse a triangulated OBJ surface with comments and normal/UV face indices.

**In[1]:=**
```ts
const obj = [
  '# unit triangle',
  'o tri',
  'v 0 0 0',
  'v 1 0 0',
  'v 0 1 0',
  'vn 0 0 1',
  'f 1//1 2//1 3//1'
].join('\n');
const mesh = parseUrdfObj(obj);
assert.equal(mesh.vertices.length, 3);
assert.deepEqual(mesh.indices, [0, 1, 2]);
console.log(mesh.vertices.length, JSON.stringify(mesh.indices));
```
**Out[1]=**
```text
3 [0,1,2]
```

### Scope

Negative OBJ indices resolve relative to the vertices defined so far, and parsed data plugs directly into `importUrdf` `resolveMesh`.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const tetra = parseUrdfObj([
  'v 0 0 0', 'v 1 0 0', 'v 0 1 0', 'v 0 0 1',
  'f -4 -2 -3', 'f 1/1 2/2 4/4', 'f 2 3 4', 'f 3 1 4'
].join('\n'));
const doc = {
  documentElement: el('robot', { name: 'meshbot' },
    el('link', { name: 'base' },
      el('collision', {}, el('geometry', {}, el('mesh', { filename: 'tetra.obj', scale: '2 2 2' })))
    )
  )
};
const robot = importUrdf(doc, { resolveMesh: () => ({ ...tetra, mode: 'triangles' }) });
const bounds = urdfCollisionBounds(robot);
assert.deepEqual(tetra.indices.slice(0, 3), [0, 2, 1]);
assert.deepEqual(bounds.min, [0, 0, 0]);
assert.deepEqual(bounds.max, [2, 2, 2]);
console.log(JSON.stringify(bounds.min), JSON.stringify(bounds.max));
```
**Out[2]=**
```text
[0,0,0] [2,2,2]
```

### Properties and Relations

Produces zero-based index triples whose length is always `3 * triangleCount`.

**In[3]:=**
```ts
const quadSplit = parseUrdfObj([
  'v 0 0 0', 'v 1 0 0', 'v 1 1 0', 'v 0 1 0',
  'f 1 2 3', 'f 1 3 4'
].join('\n'));
assert.equal(quadSplit.vertices.length, 4);
assert.equal(quadSplit.indices.length, 6);
assert.deepEqual(quadSplit.indices, [0, 1, 2, 0, 2, 3]);
console.log(quadSplit.vertices.length, quadSplit.indices.length);
```
**Out[3]=**
```text
4 6
```

### Possible Issues

Untriangulated quad faces, unsupported OBJ keywords, out-of-range indices, and empty surfaces throw immediately.

**In[4]:=**
```ts
const errs = [];
for (const text of [
  'v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4',
  'v 0 0 0\nl 1 1',
  'v 0 0 0\nf 1 2 3',
  'v 0 0 0'
]) {
  try { parseUrdfObj(text); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'TypeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","TypeError","RangeError","RangeError"]
```

## See Also

See [`parseUrdfStl`](parseUrdfStl.md) for ASCII/binary STL meshes and [`importUrdf`](importUrdf.md) for `resolveMesh` options.

[`parseUrdfStl`](parseUrdfStl.md) · [`importUrdf`](importUrdf.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-mesh.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-mesh.ts#L88)

<!-- END GENERATED -->
