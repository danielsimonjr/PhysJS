[PhysJS Reference](../../index.md) / Poses

# Poses

<!-- BEGIN GENERATED (api-docs-gen) -->

9 public exports in category **Poses**.

| Export | Kind | Description |
| --- | --- | --- |
| [`FourTransform`](FourTransform.md) | interface | Structural subset of fourJS scene.Transform. Use an identity parent and zero pivot. |
| [`packPoses`](packPoses.md) | function | Two vec4s per instance in caller-supplied order. Never feed this lossy view back into dynamics. |
| [`PoseBuffer`](PoseBuffer.md) | type | Storage for a sequence of poses. |
| [`PoseChannel`](PoseChannel.md) | interface | Channel for exchanging pose samples. |
| [`receivePoses`](receivePoses.md) | function | Reject malformed frames before exposing data to a renderer. Ignore late packets. |
| [`sendPoses`](sendPoses.md) | function | One unordered, disposable WebRTC data-channel message per frame. |
| [`syncFourTransform`](syncFourTransform.md) | function | Retain binary64 precision and trigger fourJS dirty hooks. |
| [`uploadWebGL`](uploadWebGL.md) | function | The caller binds and allocates ARRAY_BUFFER before calling. |
| [`uploadWebGPU`](uploadWebGPU.md) | function | The destination GPUBuffer needs COPY_DST and enough space for the whole view. |

<!-- END GENERATED -->
