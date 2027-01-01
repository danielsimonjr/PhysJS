[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / trackDifferential

# trackDifferential

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-differential.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-differential.ts#L40)

**Usage**

```ts
trackDifferential(input)
```

`trackDifferential(input)` evaluates one analytical speed-sensitive limited-slip torque split and skid-steering modulation across left and right tracked sprockets with no hidden history.

## Import

```ts
import { trackDifferential } from '@danielsimonjr/physjs';
```

## Details

- Requires finite `leftSpeed`, `rightSpeed` (rad/s, forward positive), finite `torque` (N m), `maxBias >= 1` (`1` = open differential), `steering` in `[-1, 1]` (positive toward `+X`, reducing right torque), and optional boolean `gyration` (reverses inner torque when `|steering| > 0.5`).
- Computes `ramp = clamp((|leftSpeed - rightSpeed| - 0.25) * 4, 0, 1)` and `bias = 1 + (maxBias - 1) * ramp`. Assigns the larger share `torque * bias / (1 + bias)` to the slower-magnitude shaft (`|leftSpeed| < |rightSpeed|` favors left; on equal magnitudes, including equal and opposite speeds, the right shaft gets the larger share), then scales the inner side by `1 - |steering| * (gyration ? 2 : 1)`.
- Returns `{ speed, bias, inputTorque, leftTorque, rightTorque, inputPower, outputPower }` where `speed = 0.5 * (leftSpeed + rightSpeed)`, `inputPower = torque * speed`, and `outputPower = leftTorque * leftSpeed + rightTorque * rightSpeed`.

### TypeScript signatures

```ts
function trackDifferential(input: TrackDifferentialInput): TrackDifferentialTelemetry
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { trackDifferential } from '@danielsimonjr/physjs';
```

### Basic Examples

Split torque across two sprockets moving at different speeds with a 3:1 maximum bias and no steering.

**In[1]:=**
```ts
const out = trackDifferential({
  maxBias: 3,
  leftSpeed: 2,
  rightSpeed: 4,
  torque: 400,
  steering: 0
});
assert.equal(out.speed, 3);
assert.equal(out.bias, 3);
assert.equal(out.leftTorque, 300);
assert.equal(out.rightTorque, 100);
console.log(out.bias, out.leftTorque, out.rightTorque);
```
**Out[1]=**
```text
3 300 100
```

### Scope

With `gyration: true` and full right steering (`steering: 1`), the inner right sprocket reverses torque (`factor = -1`).

**In[2]:=**
```ts
const out = trackDifferential({
  maxBias: 1,
  leftSpeed: 2,
  rightSpeed: 2,
  torque: 400,
  steering: 1,
  gyration: true
});
assert.equal(out.leftTorque, 200);
assert.equal(out.rightTorque, -200);
console.log(out.leftTorque, out.rightTorque);
```
**Out[2]=**
```text
200 -200
```

### Properties and Relations

An open differential (`maxBias: 1`) with zero steering splits torque equally, so `outputPower` equals `inputPower` up to floating-point rounding (exactly for these values).

**In[3]:=**
```ts
const out = trackDifferential({
  maxBias: 1,
  leftSpeed: 1,
  rightSpeed: 5,
  torque: 200,
  steering: 0
});
assert.equal(out.leftTorque, 100);
assert.equal(out.rightTorque, 100);
assert.equal(out.outputPower, out.inputPower);
assert.equal(out.outputPower, 600);
console.log(out.leftTorque, out.rightTorque, out.outputPower);
```
**Out[3]=**
```text
100 100 600
```

### Possible Issues

`maxBias < 1`, `|steering| > 1`, or non-boolean `gyration` throws immediately.

**In[4]:=**
```ts
const base = { maxBias: 2, leftSpeed: 1, rightSpeed: 1, torque: 100, steering: 0 };
const errs = [];
for (const inp of [
  { ...base, maxBias: 0.5 },
  { ...base, steering: 1.5 },
  { ...base, gyration: 'yes' }
]) {
  try { trackDifferential(inp); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`createTrackedVehicle`](createTrackedVehicle.md) and [`applyTrackedVehicle`](applyTrackedVehicle.md) to use the differential in a tracked vehicle.

[`createTrackedVehicle`](createTrackedVehicle.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackDrive`](createTrackDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-differential.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-differential.ts#L40)

<!-- END GENERATED -->
