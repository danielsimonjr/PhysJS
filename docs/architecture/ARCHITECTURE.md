# Package and state boundaries

## From declarations to a running world

```mermaid
flowchart LR
  Client[Application] --> Engine["@danielsimonjr/physjs"]
  Engine --> Core["@danielsimonjr/physjs-core"]
  Engine --> Math["MathTS"]
  Engine --> World["World state"]
  Engine --> Events["Events and queries"]
```

Arrows show use or access. The [dependency graph](DEPENDENCY_GRAPH.md) resolves individual module imports.

The [core entry point](../../core/src/index.ts) exposes catalogs, configuration and shared types.
For example, `BODY_FIELDS` describes the columns of the body store.
The [engine entry point](../../functions/src/index.ts) exposes operations on those records.
[World creation](../../functions/src/world/create-world.ts) derives default gravity from MathTS and the up direction in `WORLD_DEFAULTS`.

## Body identity and storage

Field arrays store the values for many bodies. A handle identifies a slot and a generation.
[Handle resolution](../../functions/src/world/handles.ts) rejects an invalid index, a dead slot or a generation mismatch.
A caller cannot use an old handle to address a replacement body in a reused slot.

The [step coordinator](../../functions/src/world/step.ts) reads field widths from `BODY_FIELDS` when clearing accumulators.
A field change can also affect saved state. Review the [snapshot header](../../functions/src/world/snapshot.ts) when changing the body layout.

## Which object owns the state?

A [loaded scenario](../../functions/src/scenario.ts) associates names with the world and with objects outside the world.
For example, a hydraulic actuator uses two body handles, but the actuator keeps its pressure and spool state in the scene.
A [soft cluster](../../functions/src/continuum/soft-cluster.ts) selects particles from a soft body.
Two clusters can share particles. Pinning a shared particle affects both selections.

Choose the save operation according to the state you need to keep.
The [API guide](API.md#choose-a-save-format) lists the matching read and write operations.

## Execution paths

The regular step delegates velocity and position updates to integration phases.
The [WebAssembly adapter](../../functions/src/wasm.ts) provides an alternative implementation of those phases.
The [kernel source](../../assembly/integrate.ts) operates on packed rows.
Run `bun run check:wasm` to compare compiled kernels with the embedded bytes.
See [the WebAssembly design](../design/WASM.md) for the integration contract.

The [step report](../../functions/src/world/observations.ts) gives callers a common view of a rigid step.
When you call `stepWithReports`, the report includes body poses, new events and solved contact points.
Copying the events into the report leaves them in the world queue for `drainEvents`.

## Reviewing dependencies

A cycle count measures paths. A strongly connected component can contain several cycles.
Use [the layer report](dependency-layers.json) to locate the files that form each component.
Inspect type imports separately from runtime imports.

## Verification

| Claim | Value | Source |
| --- | ---: | --- |
| entryRoots | generated | dependency-graph.json |
| runtimeCircularDeps | generated | dependency-graph.json |
| runtimeCyclicComponents | generated | dependency-graph.json |
| typeOnlyCircularDeps | generated | dependency-graph.json |
