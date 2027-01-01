[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / inspectBoxRecording

# inspectBoxRecording

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-recording.ts:386`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-recording.ts#L386)

**Usage**

```ts
inspectBoxRecording(source)
```

`inspectBoxRecording(source)` inspects the header, command framing, Box3D geometry registry, and query-tag inventory of a B2RC 3.13 or B3RC 2.2 recording without executing commands or decoding native world memory.

## Import

```ts
import { inspectBoxRecording } from '@danielsimonjr/physjs';
```

## Details

- `source` is a `Uint8Array` (including a Node `Buffer` or a `subarray` view) or an `ArrayBuffer`. The input bytes are never modified.
- Magic `0x43523242` (`B2RC`) selects `dims: 2` and requires version `'3.13'`, byte 18 equal to `0`, and little-endian float32 length scale `1` at byte 12. Magic `0x43523342` (`B3RC`) selects `dims: 3` and requires version `'2.2'`, byte 9 equal to `0`, and length scale `1` at byte 12. Other magics throw `RangeError: expected B2RC or B3RC recording`; version, marker-byte, or scale mismatches throw `RangeError: unsupported Box recording version, byte order or length scale`.
- `snapshotBytes` is the embedded initial snapshot length from byte 24 (uint64 LE). For B3RC, `registryBytes` is the trailing geometry-and-tag registry length from byte 40; for B2RC, `registryBytes` is `0`. Stream bounds where `begin > end` or `end + registryBytes !== byteLength` throw `RangeError: invalid Box recording bounds`, and incomplete command headers or payloads throw `RangeError: truncated Box record header` or `RangeError: truncated Box record payload`.
- `frames` counts step records (opcode `0x80`), and `operations` is a `Map<number, number>` mapping each encountered opcode to its count.
- `geometryKinds` lists the kind byte of each Box3D registry blob (`0` hull, `1` mesh, `2` height field, `3` compound), and `queryTags` is a `Map<bigint, BoxQueryTag>` mapping Box3D query keys to `{ key, id, name }`. For B2RC recordings, `geometryKinds` is `[]` and `queryTags` is empty.

### TypeScript signatures

```ts
function inspectBoxRecording(source: Source): { dims: 2 | 3; version: "3.13" | "2.2"; snapshotBytes: number; registryBytes: number; frames: number; operations: Map<number, number>; geometryKinds: number[]; queryTags: Map<bigint, BoxQueryTag>; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeBoxSnapshot, inspectBoxRecording, replayBoxRecording } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect a Box2D (`B2RC 3.13`) recording header and confirm its 5 framed steps and zero registry bytes.

**In[1]:=**
```ts
const data = readFileSync('functions/tests/fixtures/capture.b2rec');
const info = inspectBoxRecording(data);
assert.equal(info.dims, 2);
assert.equal(info.version, '3.13');
assert.equal(info.frames, 5);
assert.equal(info.operations.get(0x80), 5);
assert.equal(info.registryBytes, 0);
assert.ok(info.snapshotBytes > 0);
assert.equal(info.geometryKinds.length, 0);
assert.equal(info.queryTags.size, 0);
console.log(info.dims, info.version, info.frames, info.registryBytes);
```
**Out[1]=**
```text
2 3.13 5 0
```

### Scope

Inspect Box3D (`B3RC 2.2`) recordings to read geometry registry kinds (`1` mesh, `2` height field, `0` hull) and query tags.

**In[2]:=**
```ts
const geom = inspectBoxRecording(readFileSync('functions/tests/fixtures/geometry.b3rec'));
const queries = inspectBoxRecording(readFileSync('functions/tests/fixtures/queries.b3rec'));
const names = [...queries.queryTags.values()].map((t) => t.name);
assert.equal(geom.dims, 3);
assert.equal(geom.version, '2.2');
assert.deepEqual(geom.geometryKinds, [1, 2, 0]);
assert.equal(geom.frames, 2);
assert.ok(geom.registryBytes > 0);
assert.equal(queries.queryTags.size, 2);
assert.deepEqual(names, ['scan', 'filtered']);
console.log(geom.geometryKinds, names.join(','));
```
**Out[2]=**
```text
[1,2,0] scan,filtered
```

### Properties and Relations

`inspectBoxRecording` works on `subarray` slices without copying and matches `decodeBoxSnapshot` dimensions and `replayBoxRecording` frame counts (`frames + 1`).

**In[3]:=**
```ts
const data = readFileSync('functions/tests/fixtures/queries.b3rec');
const wide = new Uint8Array(data.length + 16);
wide.set(data, 8);
const info = inspectBoxRecording(wide.subarray(8, -8));
const initial = decodeBoxSnapshot(data);
const replay = replayBoxRecording(data, { capacity: 10 });
assert.equal(info.dims, initial.world.dims);
assert.equal(replay.history.frames.length, info.frames + 1);
console.log(info.dims, info.frames, replay.history.frames.length);
```
**Out[3]=**
```text
3 9 10
```

### Possible Issues

Bad magic, unsupported version, out-of-range bounds, and truncated payloads throw distinct `RangeError`s.

**In[4]:=**
```ts
const data = readFileSync('functions/tests/fixtures/capture.b2rec');
const { snapshotBytes } = inspectBoxRecording(data);
const errOf = (buf) => { try { inspectBoxRecording(buf); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const badVer = new Uint8Array(data); badVer[4] = 77;
const badBounds = new Uint8Array(data); new DataView(badBounds.buffer).setBigUint64(24, 1n << 62n, true);
const trunc = new Uint8Array(data); trunc[32 + snapshotBytes + 3] = 255;
const errs = [
  errOf(new Uint8Array(64)),
  errOf(badVer),
  errOf(badBounds),
  errOf(trunc),
];
assert.deepEqual(errs, [
  'RangeError: expected B2RC or B3RC recording',
  'RangeError: unsupported Box recording version, byte order or length scale',
  'RangeError: invalid Box recording bounds',
  'RangeError: truncated Box record payload',
]);
console.log(errs.length);
```
**Out[4]=**
```text
4
```

## See Also

See [`decodeBoxSnapshot`](decodeBoxSnapshot.md) to import the initial snapshot, [`replayBoxRecording`](replayBoxRecording.md) and [`replayBoxCommands`](replayBoxCommands.md) to replay the stream, and [`BoxQueryTag`](BoxQueryTag.md).

[`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxRecording`](replayBoxRecording.md) · [`replayBoxCommands`](replayBoxCommands.md) · [`BoxQueryTag`](BoxQueryTag.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-recording.ts#L386`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-recording.ts#L386)

<!-- END GENERATED -->
