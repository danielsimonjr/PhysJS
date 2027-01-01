[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepAdaptiveCoupledAncfShell

# stepAdaptiveCoupledAncfShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:178`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell-impact.ts#L178)

**Usage**

```ts
stepAdaptiveCoupledAncfShell(coupling, dt, options)
```

Advance a coupled rigid world and ANCF shell over an interval with adaptive compliant-contact substeps.

## Import

```ts
import { stepAdaptiveCoupledAncfShell } from '@danielsimonjr/physjs';
```

## Details

- The controller subdivides intervals for contact transitions, missed sweeps and failed implicit solves. Set `maxDepthChange` to also limit changes in contact depth. The contact solve uses compliant forces without a separate restitution impulse.
- After all slices succeed, the function publishes both states. The report lists accepted step sizes, contact events and impulses.
- Use `maxStep` to limit each advance. Invalid step limits throw before simulation starts.

### TypeScript signatures

```ts
function stepAdaptiveCoupledAncfShell(c: AncfShellCoupling, dt: number, options?: AncfShellImpactOptions): AncfShellImpactReport
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepAdaptiveCoupledAncfShell, createWorld, addBody, createAncfShell, createAncfShellCoupling } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance a coupled sphere before it reaches the fixed shell.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const body = addBody(world, {
  type: 'dynamic', mass: 0.25, inertia: [0.0000625, 0.0000625, 0.0000625],
  position: [0, 0, 0.08], linearVelocity: [0, 0, -6],
});
const shell = createAncfShell({
  nodes: [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]]
    .map((position) => ({
      position, gradientX: [1, 0, 0], gradientY: [0, 1, 0], gradientZ: [0, 0, 1],
      fixed: Array(12).fill(true),
    })),
  elements: [{
    nodes: [0, 1, 2, 3], lengthX: 1, lengthY: 1, formulation: 'chrono-10',
    layers: [{ thickness: 0.05, density: 1000, young: 6000000, poisson: 0.2 }],
  }],
  sphereContact: {
    surface: 'triangles', normalStiffness: 62500,
    spheres: [{ center: [0, 0, 0.08], radius: 0.025, patches: 'connected' }],
  },
});
const coupling = createAncfShellCoupling(world, shell, [{ body, sphere: 0 }]);
const report = stepAdaptiveCoupledAncfShell(coupling, 0.002);
assert.equal(world.time, 0.002);
assert.equal(shell.time, 0.002);
assert.equal(report.maxContacts, 0);
console.log(world.time, shell.time, report.maxContacts);
```
**Out[1]=**
```text
0.002 0.002 0
```

### Scope

Continue through an impact and check that the report contains contact events.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const body = addBody(world, {
  type: 'dynamic', mass: 0.25, inertia: [0.0000625, 0.0000625, 0.0000625],
  position: [0, 0, 0.08], linearVelocity: [0, 0, -6],
});
const shell = createAncfShell({
  nodes: [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]]
    .map((position) => ({
      position, gradientX: [1, 0, 0], gradientY: [0, 1, 0], gradientZ: [0, 0, 1],
      fixed: Array(12).fill(true),
    })),
  elements: [{
    nodes: [0, 1, 2, 3], lengthX: 1, lengthY: 1, formulation: 'chrono-10',
    layers: [{ thickness: 0.05, density: 1000, young: 6000000, poisson: 0.2 }],
  }],
  sphereContact: {
    surface: 'triangles', normalStiffness: 62500,
    spheres: [{ center: [0, 0, 0.08], radius: 0.025, patches: 'connected' }],
  },
});
const coupling = createAncfShellCoupling(world, shell, [{ body, sphere: 0 }]);
const report = stepAdaptiveCoupledAncfShell(coupling, 0.026);
assert.equal(report.maxContacts, 1);
assert.ok(report.events.length > 0);
assert.ok(report.bodies[0].peakForce > 0);
console.log(report.maxContacts);
```
**Out[2]=**
```text
1
```

### Properties and Relations

Check that the accepted substeps add up to the interval and respect the ceiling.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const body = addBody(world, {
  type: 'dynamic', mass: 0.25, inertia: [0.0000625, 0.0000625, 0.0000625],
  position: [0, 0, 0.08], linearVelocity: [0, 0, -6],
});
const shell = createAncfShell({
  nodes: [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]]
    .map((position) => ({
      position, gradientX: [1, 0, 0], gradientY: [0, 1, 0], gradientZ: [0, 0, 1],
      fixed: Array(12).fill(true),
    })),
  elements: [{
    nodes: [0, 1, 2, 3], lengthX: 1, lengthY: 1, formulation: 'chrono-10',
    layers: [{ thickness: 0.05, density: 1000, young: 6000000, poisson: 0.2 }],
  }],
  sphereContact: {
    surface: 'triangles', normalStiffness: 62500,
    spheres: [{ center: [0, 0, 0.08], radius: 0.025, patches: 'connected' }],
  },
});
const coupling = createAncfShellCoupling(world, shell, [{ body, sphere: 0 }]);
const report = stepAdaptiveCoupledAncfShell(coupling, 0.002, { maxStep: 0.001 });
const elapsed = report.steps.reduce((total, stepSize) => total + stepSize, 0);
assert.ok(Math.abs(elapsed - 0.002) < 1e-12);
assert.ok(report.steps.every((stepSize) => stepSize <= 0.001));
assert.equal(report.accepted, report.steps.length);
console.log(elapsed);
```
**Out[3]=**
```text
0.002
```

### Possible Issues

An invalid attempt budget leaves both clocks unchanged.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const body = addBody(world, {
  type: 'dynamic', mass: 0.25, inertia: [0.0000625, 0.0000625, 0.0000625],
  position: [0, 0, 0.08], linearVelocity: [0, 0, -6],
});
const shell = createAncfShell({
  nodes: [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]]
    .map((position) => ({
      position, gradientX: [1, 0, 0], gradientY: [0, 1, 0], gradientZ: [0, 0, 1],
      fixed: Array(12).fill(true),
    })),
  elements: [{
    nodes: [0, 1, 2, 3], lengthX: 1, lengthY: 1, formulation: 'chrono-10',
    layers: [{ thickness: 0.05, density: 1000, young: 6000000, poisson: 0.2 }],
  }],
  sphereContact: {
    surface: 'triangles', normalStiffness: 62500,
    spheres: [{ center: [0, 0, 0.08], radius: 0.025, patches: 'connected' }],
  },
});
const coupling = createAncfShellCoupling(world, shell, [{ body, sphere: 0 }]);
assert.throws(() => stepAdaptiveCoupledAncfShell(coupling, 0.002, { maxAttempts: 0 }), RangeError);
assert.equal(world.time, 0);
assert.equal(shell.time, 0);
console.log(world.time, shell.time);
```
**Out[4]=**
```text
0 0
```

## See Also

[`createAncfShellCoupling`](createAncfShellCoupling.md) · [`stepCoupledAncfShell`](stepCoupledAncfShell.md) · [`createAncfShell`](createAncfShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L178`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell-impact.ts#L178)

<!-- END GENERATED -->
