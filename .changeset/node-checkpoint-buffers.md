---
'@danielsimonjr/physjs': patch
---

Restore worlds and scenarios from Node buffers even when a saved numeric field starts at an unaligned byte. Restored arrays remain independent when the caller reuses the input buffer.
