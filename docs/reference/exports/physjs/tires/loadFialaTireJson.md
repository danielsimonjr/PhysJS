[PhysJS Reference](../../index.md) / [Tires](index.md) / loadFialaTireJson

# loadFialaTireJson

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/chrono-fiala.ts:233`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/chrono-fiala.ts#L233)

**Usage**

```ts
loadFialaTireJson(source)
```

`loadFialaTireJson(source)` parses a Chrono Vehicle `FialaTire` JSON string (stripping C/C++ `//` and `/* */` comments) into SI `{ radius, tire, tireDamping, mass, inertia, ignored }`.

## Import

```ts
import { loadFialaTireJson } from '@danielsimonjr/physjs';
```

## Details

- Requires a JSON object with `Type === "Tire"`, `Template === "FialaTire"`, positive `Mass`, 3-component positive `Inertia`, and a `Fiala Parameters` object supplying `Unloaded Radius`, `Width`, `Vertical Stiffness`, `Vertical Damping`, `Rolling Resistance`, `CSLIP`, `CALPHA`, `UMIN`, `UMAX`, and optional `Vertical Curve Data`.
- The top-level `Coefficient of Friction` defaults to `0.8` when omitted. Any unrecognized keys inside `Fiala Parameters` are listed in `ignored` without opening external paths or visualization meshes.
- `source` is typed as a string; at runtime an already-parsed record is also accepted. Throws `TypeError` for other non-object input, wrong `Type`/`Template`, or missing/non-numeric fields, `SyntaxError` for malformed JSON or unterminated block comments, and `RangeError` for out-of-range numbers.

### TypeScript signatures

```ts
function loadFialaTireJson(source: string): { radius: number; tire: ChronoFialaModel; tireDamping: number; mass: number; inertia: readonly number[]; ignored: string[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { chronoFialaNormalForce, loadFialaTireJson } from '@danielsimonjr/physjs';
```

### Basic Examples

Import a commented Chrono `FialaTire` JSON string and evaluate its static vertical force.

**In[1]:=**
```ts
const json = `{
  // Chrono Vehicle FialaTire sample
  "Type": "Tire",
  "Template": "FialaTire",
  "Mass": 14.5,
  "Inertia": [0.4, 0.7, 0.4],
  "Coefficient of Friction": 0.85,
  "Fiala Parameters": {
    "Unloaded Radius": 0.35,
    "Width": 0.22,
    "Vertical Stiffness": 220000,
    "Vertical Damping": 1800,
    "Rolling Resistance": 0.005,
    "CSLIP": 90000,
    "CALPHA": 70000,
    "UMIN": 0.6,
    "UMAX": 0.9
  }
}`;
const loaded = loadFialaTireJson(json);
const fz = chronoFialaNormalForce(loaded.tire, loaded.radius, 0.02);
assert.equal(loaded.radius, 0.35);
assert.equal(loaded.tire.model, 'chronoFiala');
assert.equal(loaded.mass, 14.5);
assert.equal(fz, 4400);
assert.deepEqual(loaded.ignored, []);
console.log(loaded.radius, loaded.mass, fz, loaded.ignored.length);
```
**Out[1]=**
```text
0.35 14.5 4400 0
```

### Scope

Reports extra keys in `Fiala Parameters` via `ignored` and defaults `referenceFriction` to `0.8` when omitted.

**In[2]:=**
```ts
const json = JSON.stringify({
  Type: 'Tire', Template: 'FialaTire', Mass: 12, Inertia: [0.3, 0.5, 0.3],
  'Fiala Parameters': {
    'Unloaded Radius': 0.32, Width: 0.2, 'Vertical Stiffness': 200000, 'Vertical Damping': 1000,
    'Rolling Resistance': 0.01, CSLIP: 80000, CALPHA: 60000, UMIN: 0.5, UMAX: 0.8,
    'Custom Note': 'kept in ignored'
  }
});
const loaded = loadFialaTireJson(json);
assert.equal(loaded.tire.referenceFriction, 0.8);
assert.deepEqual(loaded.ignored, ['Custom Note']);
console.log(loaded.tire.referenceFriction, JSON.stringify(loaded.ignored));
```
**Out[2]=**
```text
0.8 ["Custom Note"]
```

### Properties and Relations

Supports optional `Vertical Curve Data` lookup tables and freezes `inertia`.

**In[3]:=**
```ts
const json = JSON.stringify({
  Type: 'Tire', Template: 'FialaTire', Mass: 12, Inertia: [0.3, 0.5, 0.3],
  'Fiala Parameters': {
    'Unloaded Radius': 0.32, Width: 0.2, 'Vertical Stiffness': 200000, 'Vertical Damping': 1000,
    'Vertical Curve Data': [[0, 0], [0.02, 3000], [0.04, 7000]],
    'Rolling Resistance': 0.01, CSLIP: 80000, CALPHA: 60000, UMIN: 0.5, UMAX: 0.8
  }
});
const loaded = loadFialaTireJson(json);
assert.equal(Object.isFrozen(loaded.inertia), true);
assert.equal(chronoFialaNormalForce(loaded.tire, loaded.radius, 0.03), 5000);
console.log(Object.isFrozen(loaded.inertia), chronoFialaNormalForce(loaded.tire, loaded.radius, 0.03));
```
**Out[3]=**
```text
true 5000
```

### Possible Issues

Wrong `Template`, a number instead of text, or an unterminated block comment throws immediately.

**In[4]:=**
```ts
const errs = [];
for (const fn of [
  () => loadFialaTireJson('{"Type":"Tire","Template":"TMeasyTire"}'),
  () => loadFialaTireJson(123),
  () => loadFialaTireJson('/* unterminated')
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'TypeError', 'SyntaxError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","TypeError","SyntaxError"]
```

## See Also

See [`chronoFialaNormalForce`](chronoFialaNormalForce.md) and [`evaluateTire`](evaluateTire.md) to evaluate the imported tire.

[`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`evaluateTire`](evaluateTire.md) · [`loadPac02Tir`](loadPac02Tir.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-fiala.ts#L233`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/chrono-fiala.ts#L233)

<!-- END GENERATED -->
