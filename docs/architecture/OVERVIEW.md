# PhysJS architecture

PhysJS simulates bodies, contacts and joints in a world that the caller owns.
The caller supplies each time step. A step updates the same world in place.

## Start with a task

| Task | Read first | Source |
| --- | --- | --- |
| Add a body and apply a force | [Quick start](../../README.md#quick-start) | [Body operations](../../functions/src/world/bodies.ts) |
| Predict a collision between two moving shapes | [API guide](API.md#query-two-shapes) | [Shape queries](../../functions/src/collision/shape-pair.ts) |
| Follow a collision through a step | [Data flow](DATAFLOW.md) | [Step coordinator](../../functions/src/world/step.ts) |
| Extend a shape or joint | [Package boundaries](ARCHITECTURE.md) | [Core catalogs](../../core/src/catalog/) |
| Load a scene | [Scenarios](../design/SCENARIOS.md) | [Scenario loader](../../functions/src/scenario.ts) |
| Connect a group of soft particles to a body | [Soft clusters](../design/SOFT_CLUSTERS.md) | [Cluster joints](../../functions/src/continuum/soft-cluster-joint.ts) |
| Import a robot | [URDF guide](../design/URDF.md) | [Robot loader](../../functions/src/urdf.ts) |
| Inspect a native Box recording | [Component reference](COMPONENTS.md) | [Recording reader](../../functions/src/box-recording.ts) |
| Replay a state | [API guide](API.md) | [Snapshot codec](../../functions/src/world/snapshot.ts) |
| Find a subsystem | [Components](COMPONENTS.md) | [File inventory](FILE_INVENTORY.md) |

## What the reports measure

The [graph](DEPENDENCY_GRAPH.md) includes tracked TypeScript and JavaScript across the repository.
Its export count includes internal declarations and re-exports.
Use the [package surfaces](package-export-surfaces.json) to find the names exposed by package entry points.

[TEST_COVERAGE.md](TEST_COVERAGE.md) shows direct imports from tests.
A test can exercise a helper through another module.
The report cannot measure which branches execute.

Run `bun run tools:deps` from the repository root after a source change.
Run `repo-tools check . --docs=docs/architecture` to verify the tables against a fresh graph.
Run `repo-tools docs check .` to check source comments.

## Verification

| Claim | Value | Source |
| --- | ---: | --- |
| totalSourceFiles | generated | dependency-graph.json |
| totalLinesOfCode | generated | dependency-graph.json |
| totalModules | generated | dependency-graph.json |
