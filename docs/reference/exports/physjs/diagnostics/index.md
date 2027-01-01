[PhysJS Reference](../../index.md) / Diagnostics

# Diagnostics

<!-- BEGIN GENERATED (api-docs-gen) -->

14 public exports in category **Diagnostics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`createRecording`](createRecording.md) | function | `createRecording(world, capacity?)` creates a bounded `WorldRecording` timeline initialized with the current state of `world` as frame `0`. |
| [`debugDraw`](debugDraw.md) | function | `debugDraw(world, draw)` traverses live bodies, active colliders, joints, and current contacts in `world`, invoking whichever optional callb |
| [`DebugDrawCallbacks`](DebugDrawCallbacks.md) | interface | Callbacks that receive the diagnostic geometry. |
| [`debugRender`](debugRender.md) | function | `debugRender(world, options?)` packs world-space wireframe line segments and per-vertex RGBA colors for the selected layers of `world` into  |
| [`DebugVector`](DebugVector.md) | type | Vector primitive for diagnostic drawing. |
| [`RecordedFrame`](RecordedFrame.md) | interface | Captured state of one recorded frame. |
| [`recordFrame`](recordFrame.md) | function | `recordFrame(world, recording)` appends an exact binary snapshot of `world` (including handles, solver caches, events, and queued loads) to  |
| [`recordStep`](recordStep.md) | function | `recordStep(world, recording, dt, advance?)` validates that `world` can append to `recording`, advances `world` by `dt` seconds via `advance |
| [`replay`](replay.md) | function | `replay(world, recording, visit, from?, to?)` restores each retained frame from `from` through `to` inclusive (forward or backward), invokin |
| [`seekFrame`](seekFrame.md) | function | `seekFrame(world, recording, index)` restores `world` to the retained snapshot at original frame `index` via `restore` and returns that `Rec |
| [`seekTime`](seekTime.md) | function | `seekTime(world, recording, time)` binary-searches the retained frames of `recording` for the most recent sample with `frame.time <= time` ( |
| [`worldCounters`](worldCounters.md) | function | `worldCounters(world)` returns a read-only `WorldCounters` snapshot summarizing storage, body/collider/joint topology, island counts, previo |
| [`WorldCounters`](WorldCounters-interface-2.md) | interface | Read-only storage, topology and previous-step counters returned by `worldCounters`. |
| [`WorldRecording`](WorldRecording.md) | interface | Sequence of captured world states. |

<!-- END GENERATED -->
