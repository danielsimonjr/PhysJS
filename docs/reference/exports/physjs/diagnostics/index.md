[PhysJS Reference](../../index.md) / Diagnostics

# Diagnostics

<!-- BEGIN GENERATED (api-docs-gen) -->

14 public exports in category **Diagnostics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`createRecording`](createRecording.md) | function | Create a bounded timeline containing the current world as frame 0. |
| [`debugDraw`](debugDraw.md) | function | Emit enabled collider outlines and optional diagnostics without advancing or modifying the world. |
| [`DebugDrawCallbacks`](DebugDrawCallbacks.md) | interface | Callbacks that receive the diagnostic geometry. |
| [`debugRender`](debugRender.md) | function | Return independent packed line segments and RGBA colours for the current scene. Disabled geometry stays visible in grey. Use a pure query pr |
| [`DebugVector`](DebugVector.md) | type | Vector primitive for diagnostic drawing. |
| [`RecordedFrame`](RecordedFrame.md) | interface | Captured state of one recorded frame. |
| [`recordFrame`](recordFrame.md) | function | Append an exact snapshot including handles, solver caches, events and queued loads. |
| [`recordStep`](recordStep.md) | function | Advance once using a chosen backend and record the result. |
| [`replay`](replay.md) | function | Visit restored states in either direction, inclusive. Leaves world at the last visited frame. |
| [`seekFrame`](seekFrame.md) | function | Restore a retained frame by its original index. Only use trusted state. |
| [`seekTime`](seekTime.md) | function | Restore the most recent sample at or before a retained time in seconds. |
| [`worldCounters`](worldCounters.md) | function | Current storage and previous step counters. Does not run collision detection. |
| [`WorldCounters`](WorldCounters-interface-2.md) | interface | Read-only storage, topology and previous-step counters returned by `worldCounters`. |
| [`WorldRecording`](WorldRecording.md) | interface | Sequence of captured world states. |

<!-- END GENERATED -->
