[PhysJS Reference](../../index.md) / [Joints](index.md) / evaluateTorqueConverter

# evaluateTorqueConverter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:249`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/torque-converter.ts#L249)

**Usage**

```ts
evaluateTorqueConverter(map, speeds)
```

`evaluateTorqueConverter(map, speeds)` evaluates a hydrodynamic torque-converter map (`capacityFactor` and `torqueRatio` tables vs speed ratio) directly at `[pumpSpeed, turbineSpeed, statorSpeed]` (rad/s) without attaching any world shafts.

## Import

```ts
import { evaluateTorqueConverter } from '@danielsimonjr/physjs';
```

## Details

- Accepts `map = { capacityFactor, torqueRatio, speedReference?, thermal? }` and 3-component finite `speeds` (`[pump, turbine, stator]` in rad/s).
- Returns `{ speedRatio, slippage, reverseFlow, wrongImpellerDirection, capacityFactor, torqueRatio, flowTorques, powerLoss }`, where `flowTorques = [-pumpLoad, turbineTorque, pumpLoad - turbineTorque]` in N m balance across pump, turbine, and stator (their sum is zero within floating-point rounding).

### TypeScript signatures

```ts
function evaluateTorqueConverter(map: TorqueConverterMap, speeds: NumericInput): TorqueConverterFlow
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { evaluateTorqueConverter } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate a torque converter at stall (`pump = 100 rad/s`, `turbine = 0`, `stator = 0`).

**In[1]:=**
```ts
const tcMap = {
  capacityFactor: [[0, 10], [0.9, 10], [1, 5]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
const f = evaluateTorqueConverter(tcMap, [100, 0, 0]);
assert.equal(f.speedRatio, 0);
assert.equal(f.slippage, 1);
assert.equal(f.torqueRatio, 2);
assert.deepEqual(f.flowTorques, [-100, 200, -100]);
console.log(f.speedRatio, f.torqueRatio, JSON.stringify(f.flowTorques));
```
**Out[1]=**
```text
0 2 [-100,200,-100]
```

### Scope

At equal pump and turbine speeds (`speedRatio = 1`), `slippage` is `0` and `reverseFlow` is `false`.

**In[2]:=**
```ts
const tcMap = {
  capacityFactor: [[0, 10], [0.9, 10], [1, 5]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
const f = evaluateTorqueConverter(tcMap, [100, 100, 0]);
assert.equal(f.speedRatio, 1);
assert.equal(f.slippage, 0);
assert.equal(f.reverseFlow, false);
console.log(f.speedRatio, f.slippage, f.reverseFlow);
```
**Out[2]=**
```text
1 0 false
```

### Properties and Relations

Flow torques on pump, turbine, and stator balance to zero within floating-point tolerance, and `powerLoss >= 0`.

**In[3]:=**
```ts
const tcMap = {
  capacityFactor: [[0, 10], [0.9, 10], [1, 5]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
const f = evaluateTorqueConverter(tcMap, [100, 50, 0]);
const sum = f.flowTorques[0] + f.flowTorques[1] + f.flowTorques[2];
assert.ok(Math.abs(sum) < 1e-12);
assert.ok(f.powerLoss >= 0);
console.log(Number(sum.toFixed(6)), f.powerLoss >= 0);
```
**Out[3]=**
```text
0 true
```

### Possible Issues

Wrong speed vector length throws `TypeError`, and unknown map keys throw `TypeError`.

**In[4]:=**
```ts
const tcMap = {
  capacityFactor: [[0, 10], [0.9, 10], [1, 5]],
  torqueRatio: [[0, 2.0], [0.85, 1.0], [1.0, 1.0]]
};
const errs = [];
for (const fn of [
  () => evaluateTorqueConverter(tcMap, [100, 0]),
  () => evaluateTorqueConverter({ ...tcMap, extra: 1 }, [100, 0, 0])
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","TypeError"]
```

## See Also

See [`addTorqueConverter`](addTorqueConverter.md) and [`getTorqueConverterState`](getTorqueConverterState.md) to couple world shafts.

[`addTorqueConverter`](addTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`removeTorqueConverter`](removeTorqueConverter.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L249`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/torque-converter.ts#L249)

<!-- END GENERATED -->
