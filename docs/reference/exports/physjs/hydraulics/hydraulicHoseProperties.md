[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / hydraulicHoseProperties

# hydraulicHoseProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-hose.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-hose.ts#L62)

**Usage**

```ts
hydraulicHoseProperties(options)
```

`hydraulicHoseProperties(options)` computes the lumped acoustic and section parameters of a uniform hydraulic delivery hose: wave speed, characteristic impedance, one-way transit time, and per-section compliance, inertance, resistance, and inlet compliance.

## Import

```ts
import { hydraulicHoseProperties } from '@danielsimonjr/physjs';
```

## Details

- `options` requires strictly positive `length` (m), strictly positive `diameter` (m), and integer `sections` in `[1, 65536]` (`RangeError('expected 1 to 65536 hose sections')`). Optional positive `density` defaults to `850` kg/m^3, non-negative `viscosity` defaults to `0` Pa.s, positive effective `bulk` modulus defaults to `1.5e9` Pa, and non-negative `inletVolume` defaults to `0` m^3. Unknown keys throw `TypeError`.
- With `dx = length / sections` and cross-sectional area `A = pi * (diameter / 2)^2`: `waveSpeed = sqrt(bulk / density)` (m/s), `impedance = density * waveSpeed / A` (Pa.s/m^3), `transitTime = length / waveSpeed` (s), `compliance = A * dx / bulk` (m^3/Pa), `inertance = density * dx / A` (Pa.s^2/m^3), `resistance = 8 * pi * viscosity * dx / A^2` (Pa.s/m^3, Hagen-Poiseuille laminar resistance), and `inletCompliance = inletVolume / bulk + 0.5 * compliance` (m^3/Pa).
- Pure function over plain options; used internally by `stepHydraulicNetwork` and `stepHydraulicWorld` when a `HydraulicRailOptions.hose` is configured.

### TypeScript signatures

```ts
function hydraulicHoseProperties(o: HydraulicHoseOptions): { waveSpeed: number; impedance: number; transitTime: number; compliance: number; inertance: number; resistance: number; inletCompliance: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { hydraulicHoseProperties } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute wave speed, transit time, impedance, and section constants for a 2 m, 10 mm bore hose split into 4 sections with default oil properties.

**In[1]:=**
```ts
const p = hydraulicHoseProperties({ length: 2, diameter: 0.01, sections: 4 });
const expectedC = Math.sqrt(1.5e9 / 850);
assert.ok(Math.abs(p.waveSpeed - expectedC) < 1e-9);
assert.ok(Math.abs(p.transitTime - 2 / expectedC) < 1e-12);
assert.equal(p.resistance, 0);
assert.ok(Math.abs(p.inletCompliance - 0.5 * p.compliance) < 1e-24);
console.log(p.waveSpeed.toFixed(2), (p.transitTime * 1e3).toFixed(4), p.resistance);
```
**Out[1]=**
```text
1328.42 1.5055 0
```

### Scope

Include laminar viscosity and an extra inlet volume to obtain positive section resistance and increased `inletCompliance`.

**In[2]:=**
```ts
const p = hydraulicHoseProperties({
  length: 1,
  diameter: 0.01,
  sections: 2,
  density: 850,
  viscosity: 0.03,
  bulk: 1.0e9,
  inletVolume: 1e-5,
});
const area = Math.PI * 0.005 ** 2;
const expectedR = (8 * Math.PI * 0.03 * 0.5) / (area * area);
const expectedInletC = 1e-5 / 1e9 + 0.5 * p.compliance;
assert.ok(Math.abs(p.resistance - expectedR) < 1e-6);
assert.ok(Math.abs(p.inletCompliance - expectedInletC) < 1e-20);
console.log(p.resistance.toExponential(3), p.inletCompliance.toExponential(3));
```
**Out[2]=**
```text
6.112e+7 2.963e-14
```

### Properties and Relations

For any section count `n`, `sqrt(inertance / compliance)` equals `impedance` and `n * sqrt(inertance * compliance)` equals `transitTime`.

**In[3]:=**
```ts
const p = hydraulicHoseProperties({ length: 3, diameter: 0.012, sections: 10, bulk: 1.2e9, density: 840 });
const z = Math.sqrt(p.inertance / p.compliance);
const t = 10 * Math.sqrt(p.inertance * p.compliance);
assert.ok(Math.abs(z - p.impedance) / p.impedance < 1e-12);
assert.ok(Math.abs(t - p.transitTime) / p.transitTime < 1e-12);
console.log(z.toExponential(4), (t * 1e3).toFixed(4));
```
**Out[3]=**
```text
8.8772e+9 2.5100
```

### Possible Issues

Section counts outside `[1, 65536]`, non-positive length/diameter, negative viscosity, and unknown option keys throw.

**In[4]:=**
```ts
const errs = [];
for (const opts of [
  { length: 1, diameter: 0.01, sections: 0 },
  { length: 0, diameter: 0.01, sections: 2 },
  { length: 1, diameter: 0.01, sections: 2, viscosity: -1 },
  { length: 1, diameter: 0.01, sections: 2, bogus: 1 },
]) {
  try { hydraulicHoseProperties(opts); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError","TypeError"]
```

## See Also

See [`stepHydraulicNetwork`](stepHydraulicNetwork.md) and [`stepHydraulicWorld`](stepHydraulicWorld.md) for stepping hydraulic rails with distributed hoses.

[`stepHydraulicNetwork`](stepHydraulicNetwork.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md) · [`hydraulicResponse`](hydraulicResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-hose.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-hose.ts#L62)

<!-- END GENERATED -->
