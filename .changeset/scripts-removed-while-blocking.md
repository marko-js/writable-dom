---
"writable-dom": patch
---

Keep writing after a blocking script (or style) that was removed from the DOM by the time it loaded, for example because it ran `document.currentScript.remove()`.
