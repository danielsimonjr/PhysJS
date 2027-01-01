[PhysJS Reference](../../index.md) / [Tires](index.md) / loadPac02Tir

# loadPac02Tir

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pac02-tir.ts:115`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/pac02-tir.ts#L115)

**Usage**

```ts
loadPac02Tir(source, options?)
```

`loadPac02Tir(source, options?)` parses a PAC2002 / MF_05 `.tir` property file string into SI `{ radius, tire, tireDamping, ignored }`, converting declared `LENGTH`, `FORCE` and `TIME` units to SI. `PRESSURE` units are only checked (inflation is used as a ratio) and `ANGLE` must be radians.

## Import

```ts
import { loadPac02Tir } from '@danielsimonjr/physjs';
```

## Details

- Accepts `PROPERTY_FILE_FORMAT` `"PAC2002"` or `"MF_05"`, `FITTYP` in `{6, 21, 52}` (default `6`), `USE_MODE` in `0..4`, `FE_METHOD` (`"YES"` -> `"ellipse"`, default; `"NO"` -> `"weighted"`), and `TYRESIDE` (`"LEFT"`, `"RIGHT"`, `"UNKNOWN"`, `"SYMMETRIC"`).
- `options` supports `interpretation` (`"coefficients"` default, or `"chrono10"` which suppresses Chrono-ignored coefficients and sets `camberLimit: 0`), `referenceFriction` (default `0.8`), and optional `relaxation`.
- Fits vertical stiffness from `[DEFLECTION_LOAD_CURVE]` if present, otherwise `QFZ1`/`QFZ2` (under `"coefficients"`), or `VERTICAL_STIFFNESS`. Under `"coefficients"` only, the stiffness is scaled by `1 + QPFZ1 * (pressureRatio / LIP - 1)`. Unconsumed keys are returned in `ignored`.
- Throws `RangeError` for unsupported format/FITTYP/units, missing required keys or unmatched inflation pressure pairs, and `TypeError` for unknown options, ambiguous pressure keys or malformed file text.

### TypeScript signatures

```ts
function loadPac02Tir(source: string, options?: Pac02TirOptions): { radius: number; tire: Pac02Model; tireDamping: number; ignored: string[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { loadPac02Tir, pac02NormalForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Parse a PAC2002 `.tir` property string and check SI dimensions, damping, and vertical load.

**In[1]:=**
```ts
const tir = "[MODEL]\nPROPERTY_FILE_FORMAT = 'PAC2002'\nUSE_MODE = 4\nTYRESIDE = 'LEFT'\n[UNITS]\nLENGTH = 'METER'\nFORCE = 'NEWTON'\nANGLE = 'RADIANS'\nMASS = 'KG'\nTIME = 'SECOND'\nPRESSURE = 'PASCAL'\n[DIMENSION]\nUNLOADED_RADIUS = 0.32\nWIDTH = 0.22\n[VERTICAL]\nFNOMIN = 4000\nVERTICAL_STIFFNESS = 200000\nVERTICAL_DAMPING = 1500\n[LONGITUDINAL_COEFFICIENTS]\nPCX1 = 1.65\nPDX1 = 1.1\nPKX1 = 20\n[LATERAL_COEFFICIENTS]\nPCY1 = 1.3\nPDY1 = 1.0\nPKY1 = -15\nPKY2 = 2.0";
const loaded = loadPac02Tir(tir);
const fz = pac02NormalForce(loaded.tire, loaded.radius, 0.02);
assert.equal(loaded.radius, 0.32);
assert.equal(loaded.tireDamping, 1500);
assert.equal(loaded.tire.model, 'pac02');
assert.equal(fz, 4000);
console.log(loaded.radius, loaded.tireDamping, fz);
```
**Out[1]=**
```text
0.32 1500 4000
```

### Scope

Converts non-SI `.tir` units (`MM`, `KN`, `MS`) automatically into SI metres, newtons, and N s/m.

**In[2]:=**
```ts
const tir = [
  "[MODEL]", "PROPERTY_FILE_FORMAT = 'MF_05'", "USE_MODE = 4",
  "[UNITS]", "LENGTH = 'MM'", "FORCE = 'KN'", "TIME = 'MS'", "PRESSURE = 'KPA'", "ANGLE = 'RAD'",
  "[DIMENSION]", "UNLOADED_RADIUS = 320", "WIDTH = 220",
  "[VERTICAL]", "FNOMIN = 4", "VERTICAL_STIFFNESS = 0.2", "VERTICAL_DAMPING = 1.5",
  "[LONGITUDINAL_COEFFICIENTS]", "PCX1 = 1.65", "PDX1 = 1.1", "PKX1 = 20",
  "[LATERAL_COEFFICIENTS]", "PCY1 = 1.3", "PDY1 = 1.0", "PKY1 = -15", "PKY2 = 2.0"
].join('\n');
const loaded = loadPac02Tir(tir);
assert.ok(Math.abs(loaded.radius - 0.32) < 1e-12);
assert.equal(loaded.tire.nominalLoad, 4000);
assert.ok(Math.abs(loaded.tire.radialStiffness - 200000) < 1e-9);
assert.ok(Math.abs(loaded.tireDamping - 1500) < 1e-9);
console.log(loaded.radius, loaded.tire.nominalLoad, loaded.tireDamping);
```
**Out[2]=**
```text
0.32 4000 1500
```

### Properties and Relations

Selecting `interpretation: "chrono10"` sets `camberLimit` to `0` and leaves unused keys in `ignored`.

**In[3]:=**
```ts
const tir = "[MODEL]\nPROPERTY_FILE_FORMAT = 'PAC2002'\nUSE_MODE = 4\nTYRESIDE = 'LEFT'\n[UNITS]\nLENGTH = 'METER'\nFORCE = 'NEWTON'\nANGLE = 'RADIANS'\nMASS = 'KG'\nTIME = 'SECOND'\nPRESSURE = 'PASCAL'\n[DIMENSION]\nUNLOADED_RADIUS = 0.32\nWIDTH = 0.22\n[VERTICAL]\nFNOMIN = 4000\nVERTICAL_STIFFNESS = 200000\nVERTICAL_DAMPING = 1500\n[LONGITUDINAL_COEFFICIENTS]\nPCX1 = 1.65\nPDX1 = 1.1\nPKX1 = 20\n[LATERAL_COEFFICIENTS]\nPCY1 = 1.3\nPDY1 = 1.0\nPKY1 = -15\nPKY2 = 2.0";
const def = loadPac02Tir(tir);
const c10 = loadPac02Tir(tir, { interpretation: 'chrono10', referenceFriction: 1.0 });
assert.ok(Math.abs(def.tire.camberLimit - Math.PI / 60) < 1e-12);
assert.equal(c10.tire.camberLimit, 0);
assert.equal(c10.tire.referenceFriction, 1.0);
assert.ok(c10.ignored.includes('UNITS.MASS'));
console.log(c10.tire.camberLimit, c10.tire.referenceFriction);
```
**Out[3]=**
```text
0 1
```

### Possible Issues

Unsupported `PROPERTY_FILE_FORMAT`, unknown `interpretation`, or unknown option keys throw.

**In[4]:=**
```ts
const tir = "[MODEL]\nPROPERTY_FILE_FORMAT = 'PAC2002'\nUSE_MODE = 4\nTYRESIDE = 'LEFT'\n[UNITS]\nLENGTH = 'METER'\nFORCE = 'NEWTON'\nANGLE = 'RADIANS'\nMASS = 'KG'\nTIME = 'SECOND'\nPRESSURE = 'PASCAL'\n[DIMENSION]\nUNLOADED_RADIUS = 0.32\nWIDTH = 0.22\n[VERTICAL]\nFNOMIN = 4000\nVERTICAL_STIFFNESS = 200000\nVERTICAL_DAMPING = 1500\n[LONGITUDINAL_COEFFICIENTS]\nPCX1 = 1.65\nPDX1 = 1.1\nPKX1 = 20\n[LATERAL_COEFFICIENTS]\nPCY1 = 1.3\nPDY1 = 1.0\nPKY1 = -15\nPKY2 = 2.0";
const errs = [];
for (const fn of [
  () => loadPac02Tir(tir.replace('PAC2002', 'PAC89')),
  () => loadPac02Tir(tir, { interpretation: 'custom' }),
  () => loadPac02Tir(tir, { extra: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`stepPac02Tire`](stepPac02Tire.md), [`pac02NormalForce`](pac02NormalForce.md), and [`pac02RelaxationLengths`](pac02RelaxationLengths.md) to evaluate the imported PAC02 tire.

[`stepPac02Tire`](stepPac02Tire.md) · [`pac02NormalForce`](pac02NormalForce.md) · [`pac02RelaxationLengths`](pac02RelaxationLengths.md) · [`loadFialaTireJson`](loadFialaTireJson.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pac02-tir.ts#L115`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/pac02-tir.ts#L115)

<!-- END GENERATED -->
