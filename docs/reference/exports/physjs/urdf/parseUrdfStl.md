[PhysJS Reference](../../index.md) / [URDF](index.md) / parseUrdfStl

# parseUrdfStl

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-mesh.ts:117`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-mesh.ts#L117)

**Usage**

```ts
parseUrdfStl(source)
```

`parseUrdfStl(source)` parses an ASCII (`string`, `Uint8Array`, or `ArrayBuffer`) or binary (`Uint8Array` or `ArrayBuffer`) STL mesh into `{ vertices, indices }`, welding identical vertex coordinates into shared indices.

## Import

```ts
import { parseUrdfStl } from '@danielsimonjr/physjs';
```

## Details

- When `source` is a `Uint8Array` or `ArrayBuffer`, binary STL detection checks `byteLength >= 84 && 84 + 50 * uint32LE(80) === byteLength` (even if the 80-byte header starts with `"solid"`). Binary triangles read little-endian `float32` vertex triplets at byte offsets 12, 24, and 36 of each 50-byte record.
- If `source` is a string or a byte buffer that does not match the binary STL length formula, it is decoded as UTF-8 (`fatal: true`) and parsed as ASCII STL (`solid ...` to `endsolid ...` with case-insensitive `facet normal`, `outer loop`, three `vertex`, `endloop`, `endfacet` records).
- Vertices with identical exact string keys (`p.join(",")`) are welded to a single vertex index, so shared triangle edges share indices in the returned `{ vertices, indices }`.
- Throws `RangeError` on non-finite binary coordinates or zero triangles (`empty STL surface`), and `TypeError` on malformed or non-finite ASCII numbers, malformed ASCII envelopes, bad facet syntax, or invalid UTF-8 bytes.

### TypeScript signatures

```ts
function parseUrdfStl(source: string | Uint8Array | ArrayBuffer): TriangleData
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { parseUrdfStl } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse a two-triangle ASCII STL square and verify shared vertices are welded into 4 unique vertices.

**In[1]:=**
```ts
const ascii = [
  'solid square',
  '  facet normal 0 0 1',
  '    outer loop',
  '      vertex 0 0 0',
  '      vertex 1 0 0',
  '      vertex 1 1 0',
  '    endloop',
  '  endfacet',
  '  facet normal 0 0 1',
  '    outer loop',
  '      vertex 0 0 0',
  '      vertex 1 1 0',
  '      vertex 0 1 0',
  '    endloop',
  '  endfacet',
  'endsolid square'
].join('\n');
const mesh = parseUrdfStl(ascii);
assert.equal(mesh.vertices.length, 4);
assert.deepEqual(mesh.indices, [0, 1, 2, 0, 2, 3]);
console.log(mesh.vertices.length, JSON.stringify(mesh.indices));
```
**Out[1]=**
```text
4 [0,1,2,0,2,3]
```

### Scope

Parse a binary STL `Uint8Array` whose header begins with `"solid"`, detected as binary by its 84 + 50*N byte size.

**In[2]:=**
```ts
const buf = new ArrayBuffer(84 + 50);
const bytes = new Uint8Array(buf);
bytes.set([115, 111, 108, 105, 100]); // "solid"
const view = new DataView(buf);
view.setUint32(80, 1, true);
const verts = [[0, 0, 0], [2, 0, 0], [0, 3, 0]];
verts.forEach((v, i) => v.forEach((c, k) => view.setFloat32(84 + 12 + i * 12 + k * 4, c, true)));
const mesh = parseUrdfStl(bytes);
assert.deepEqual(mesh.vertices, verts);
assert.deepEqual(mesh.indices, [0, 1, 2]);
console.log(mesh.vertices.length, JSON.stringify(mesh.vertices[1]), JSON.stringify(mesh.vertices[2]));
```
**Out[2]=**
```text
3 [2,0,0] [0,3,0]
```

### Properties and Relations

UTF-8 encoded ASCII STL passed as a `Uint8Array` produces the same welded result as passing the string directly.

**In[3]:=**
```ts
const ascii = 'solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t';
const fromText = parseUrdfStl(ascii);
const fromBytes = parseUrdfStl(new TextEncoder().encode(ascii));
assert.deepEqual(fromBytes, fromText);
assert.equal(fromBytes.vertices.length, 3);
assert.equal(fromBytes.indices.length, 3);
console.log(fromBytes.vertices.length, fromBytes.indices.length);
```
**Out[3]=**
```text
3 3
```

### Possible Issues

An empty STL, missing `solid`/`endsolid` envelope, or non-finite binary float throws immediately.

**In[4]:=**
```ts
const badBin = new ArrayBuffer(84 + 50);
const dv = new DataView(badBin);
dv.setUint32(80, 1, true);
dv.setFloat32(84 + 12, NaN, true);
const errs = [];
for (const src of ['solid empty\nendsolid empty', 'not an stl', badBin]) {
  try { parseUrdfStl(src); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError","RangeError"]
```

## See Also

See [`parseUrdfObj`](parseUrdfObj.md) for Wavefront OBJ meshes and [`importUrdf`](importUrdf.md) to attach meshes via `resolveMesh`.

[`parseUrdfObj`](parseUrdfObj.md) · [`importUrdf`](importUrdf.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-mesh.ts#L117`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-mesh.ts#L117)

<!-- END GENERATED -->
