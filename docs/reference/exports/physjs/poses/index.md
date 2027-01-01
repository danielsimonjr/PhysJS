[PhysJS Reference](../../index.md) / Poses

# Poses

<!-- BEGIN GENERATED (api-docs-gen) -->

9 public exports in category **Poses**.

| Export | Kind | Description |
| --- | --- | --- |
| [`FourTransform`](FourTransform.md) | interface | Structural subset of fourJS scene.Transform. Use an identity parent and zero pivot. |
| [`packPoses`](packPoses.md) | function | `packPoses(world, bodies, out?)` packs the world positions and orientations of `bodies` into a `Float32Array` of 8 floats (two `vec4`s) per  |
| [`PoseBuffer`](PoseBuffer.md) | type | Storage for a sequence of poses. |
| [`PoseChannel`](PoseChannel.md) | interface | Channel for exchanging pose samples. |
| [`receivePoses`](receivePoses.md) | function | `receivePoses(data, count, lastSequence?)` validates and decodes a little-endian `PJS1` pose frame for `count` bodies, returning `{ sequence |
| [`sendPoses`](sendPoses.md) | function | `sendPoses(channel, sequence, poses, budget?)` serializes a validated `PoseBuffer` into a little-endian `PJS1` binary frame and sends it on  |
| [`syncFourTransform`](syncFourTransform.md) | function | `syncFourTransform(world, body, target)` copies the binary64 world position and orientation of `body` in `world` into a `FourTransform` targ |
| [`uploadWebGL`](uploadWebGL.md) | function | `uploadWebGL(gl, poses)` uploads a packed `PoseBuffer` into the currently bound WebGL `ARRAY_BUFFER` at byte offset `0` via `gl.bufferSubDat |
| [`uploadWebGPU`](uploadWebGPU.md) | function | `uploadWebGPU(queue, buffer, poses)` writes a packed `PoseBuffer` into a WebGPU destination buffer at byte offset `0` via `queue.writeBuffer |

<!-- END GENERATED -->
