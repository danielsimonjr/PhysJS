---
'@danielsimonjr/physjs': patch
---

Restore worlds and scenarios from Node buffers even when a saved numeric field starts at an unaligned byte. Restored arrays remain independent when the caller reuses the input buffer.

Keep neighboring voxel grids linked when loading earlier snapshots. Clear only the released clutch or gear contributions after a bearing breaks. Validate consistent compound child rotations when restarting a Box3D replay.
