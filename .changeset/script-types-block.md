---
"writable-dom": patch
---

Only wait for, and preload, external scripts that browsers would run. A data block such as `<script type="text/plain" src>` was preloaded, and stopped the rest of the html from being written. Modules not written exactly as `type="module"` (eg `type="MODULE"`) no longer block either.
