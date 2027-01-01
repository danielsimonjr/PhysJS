[PhysJS Reference](../../index.md) / [Scenarios](index.md) / serializeScenario

# serializeScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:845`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L845)

**Usage**

```ts
serializeScenario(scenario, format?)
```

`serializeScenario(scenario, format?)` validates a `Scenario` object (including unused assets) and encodes its portable initial conditions as pretty-printed JSON (default) or YAML.

## Import

```ts
import { serializeScenario } from '@danielsimonjr/physjs';
```

## Details

- `format` defaults to `'json'` and accepts `'json'` or `'yaml'`; any other value throws a `RangeError` (`'expected json or yaml'`).
- Normalizes typed array vectors into plain arrays via the `portable` replacer (rejecting `null`, `undefined`, and non-finite numbers with a `TypeError`) and instantiates the parsed document with `build(data)` before returning the encoded string, so invalid asset definitions, unknown references, or invalid world options fail immediately.
- When `format === 'json'`, returns 2-space indented JSON (`JSON.stringify(scenario, portable, 2)`); when `format === 'yaml'`, encodes the normalized object with `yaml.stringify`.
- Encodes declarative initial conditions only; to capture live runtime simulation state (positions, velocities, controllers, hydraulics, soft bodies, soil), use `snapshotScenario`.

### TypeScript signatures

```ts
function serializeScenario(scenario: Scenario, format?: ScenarioFormat): string
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { loadScenario, serializeScenario } from '@danielsimonjr/physjs';
```

### Basic Examples

Serialize a valid 2-D scenario to formatted JSON and verify it parses back cleanly.

**In[1]:=**
```ts
const scenario = {
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{ id: 'puck', body: { type: 'dynamic', mass: 1 } }],
  instances: [{ id: 'p1', asset: 'puck', position: [1, 2] }],
};
const json = serializeScenario(scenario);
const parsed = JSON.parse(json);
assert.equal(parsed.version, 1);
assert.deepEqual(parsed.instances[0].position, [1, 2]);
assert.ok(json.includes('\n  "version": 1'));
console.log(parsed.version, parsed.instances[0].position);
```
**Out[1]=**
```text
1 [1,2]
```

### Scope

Serialize a scenario with typed-array vectors to YAML and reload it with `loadScenario`.

**In[2]:=**
```ts
const scenario = {
  version: 1,
  world: { dims: 3, gravity: new Float64Array([0, -9.81, 0]) },
  assets: [{ id: 'stone', body: { type: 'dynamic', mass: 5 } }],
  instances: [{ id: 's1', asset: 'stone', position: new Float32Array([0, 2, 0]) }],
};
const yaml = serializeScenario(scenario, 'yaml');
assert.ok(yaml.includes('version: 1'));
const reloaded = loadScenario(yaml, 'yaml');
assert.deepEqual(reloaded.scenario.world.gravity, [0, -9.81, 0]);
assert.deepEqual(reloaded.scenario.instances[0].position, [0, 2, 0]);
assert.equal(reloaded.scenario.world.dims, 3);
console.log(reloaded.scenario.world.dims, reloaded.scenario.instances[0].position);
```
**Out[2]=**
```text
3 [0,2,0]
```

### Properties and Relations

Unused asset templates are preserved in the serialized output and validated during `serializeScenario`.

**In[3]:=**
```ts
const scenario = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'used', body: { type: 'static' } },
    { id: 'spare', body: { type: 'dynamic', mass: 4 } },
  ],
  instances: [{ id: 'g', asset: 'used' }],
};
const out = JSON.parse(serializeScenario(scenario));
assert.equal(out.assets.length, 2);
assert.equal(out.assets[1].id, 'spare');
assert.equal(out.assets[1].body.mass, 4);
console.log(out.assets.map((a) => a.id));
```
**Out[3]=**
```text
["used","spare"]
```

### Possible Issues

A broken instance reference or an unsupported format makes `serializeScenario` throw a `RangeError`.

**In[4]:=**
```ts
let badRef = false;
let badFormat = false;
try {
  serializeScenario({
    version: 1,
    world: { dims: 2 },
    assets: [],
    instances: [{ id: 'orphan', asset: 'missing' }],
  });
} catch (err) {
  badRef = err instanceof RangeError;
}
try {
  serializeScenario({ version: 1, world: { dims: 2 }, assets: [], instances: [] }, 'xml');
} catch (err) {
  badFormat = err instanceof RangeError;
}
assert.equal(badRef, true);
assert.equal(badFormat, true);
console.log(badRef, badFormat);
```
**Out[4]=**
```text
true true
```

## See Also

See [`loadScenario`](loadScenario.md) to parse serialized output, [`createScenario`](createScenario.md), and [`snapshotScenario`](snapshotScenario.md) for live runtime state.

[`loadScenario`](loadScenario.md) · [`createScenario`](createScenario.md) · [`snapshotScenario`](snapshotScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L845`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L845)

<!-- END GENERATED -->
