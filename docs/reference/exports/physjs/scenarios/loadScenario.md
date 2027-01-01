[PhysJS Reference](../../index.md) / [Scenarios](index.md) / loadScenario

# loadScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:833`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L833)

**Usage**

```ts
loadScenario(text, format?)
```

`loadScenario(text, format?)` parses a serialized JSON (default) or YAML scenario string and builds a validated `LoadedScenario` with all named references resolved.

## Import

```ts
import { loadScenario } from '@danielsimonjr/physjs';
```

## Details

- `format` defaults to `'json'` and accepts `'json'` or `'yaml'`; any other value throws a `RangeError` (`'expected json or yaml'`).
- When `format === 'json'`, parses `text` with `JSON.parse(text, portable)` and builds directly; `null` values in the JSON document are rejected with a `TypeError` (`'scenario values must be defined, non-null and finite'`).
- When `format === 'yaml'`, parses `text` using the YAML `core` schema with `resolveKnownTags: false` and `maxAliasCount: 0` (rejecting YAML aliases, parser errors, and warnings) before delegating to `createScenario`.
- Rotations encoded in the document follow PhysJS conventions: 2-D angles in radians (`[angle]`) and 3-D `[w, x, y, z]` unit quaternions.

### TypeScript signatures

```ts
function loadScenario(text: string, format?: ScenarioFormat): LoadedScenario
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getPosition, loadScenario, serializeScenario } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse a JSON scenario string with default `format = 'json'` and verify the created body position.

**In[1]:=**
```ts
const json = JSON.stringify({
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{ id: 'ball', body: { type: 'dynamic', mass: 1.5 } }],
  instances: [{ id: 'b1', asset: 'ball', position: [2, 3] }],
});
const scene = loadScenario(json);
const pos = getPosition(scene.world, scene.bodies.get('b1'));
assert.deepEqual(pos, [2, 3]);
assert.equal(scene.bodies.size, 1);
console.log(scene.bodies.size, pos);
```
**Out[1]=**
```text
1 [2,3]
```

### Scope

Load a YAML-formatted scenario document by passing `'yaml'` as the second argument.

**In[2]:=**
```ts
const yaml = [
  'version: 1',
  'world:',
  '  dims: 2',
  '  gravity: [0, -10]',
  'assets:',
  '  - id: box',
  '    body:',
  '      type: dynamic',
  '      mass: 3',
  'instances:',
  '  - id: box1',
  '    asset: box',
  '    position: [1, 4]',
].join('\n');
const scene = loadScenario(yaml, 'yaml');
const pos = getPosition(scene.world, scene.bodies.get('box1'));
assert.deepEqual(pos, [1, 4]);
assert.equal(scene.scenario.world.gravity[1], -10);
console.log(pos, scene.scenario.world.gravity[1]);
```
**Out[2]=**
```text
[1,4] -10
```

### Properties and Relations

Round-tripping a scenario through `serializeScenario` and `loadScenario` reproduces identical normalized documents in both JSON and YAML.

**In[3]:=**
```ts
const spec = {
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{ id: 'block', body: { type: 'static' } }],
  instances: [{ id: 'g', asset: 'block', position: [0, -1] }],
};
const fromJson = loadScenario(serializeScenario(spec, 'json'), 'json');
const fromYaml = loadScenario(serializeScenario(spec, 'yaml'), 'yaml');
assert.deepEqual(fromJson.scenario, fromYaml.scenario);
assert.deepEqual(getPosition(fromJson.world, fromJson.bodies.get('g')), [0, -1]);
assert.deepEqual(getPosition(fromYaml.world, fromYaml.bodies.get('g')), [0, -1]);
console.log(JSON.stringify(fromJson.scenario) === JSON.stringify(fromYaml.scenario));
```
**Out[3]=**
```text
true
```

### Possible Issues

An unsupported format throws a `RangeError`, and a JSON `null` value throws a `TypeError`.

**In[4]:=**
```ts
let badFormat = false;
let hasNull = false;
try {
  loadScenario('{}', 'toml');
} catch (err) {
  badFormat = err instanceof RangeError;
}
try {
  loadScenario('{"version":1,"world":{"dims":2},"assets":null,"instances":[]}');
} catch (err) {
  hasNull = err instanceof TypeError;
}
assert.equal(badFormat, true);
assert.equal(hasNull, true);
console.log(badFormat, hasNull);
```
**Out[4]=**
```text
true true
```

## See Also

See [`createScenario`](createScenario.md) to build from an in-memory object, [`serializeScenario`](serializeScenario.md) to emit JSON/YAML, and [`restoreScenario`](restoreScenario.md) for binary checkpoints.

[`createScenario`](createScenario.md) · [`serializeScenario`](serializeScenario.md) · [`restoreScenario`](restoreScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L833`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L833)

<!-- END GENERATED -->
