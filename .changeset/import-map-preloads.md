---
"writable-dom": patch
---

Don't preload modules while an import map before them still waits to be written. Their imports were resolved without the import map, so the modules failed to load.
