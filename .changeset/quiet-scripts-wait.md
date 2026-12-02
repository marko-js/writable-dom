---
"writable-dom": patch
---

Fix inline scripts running before their closing tag when a chunk ends with end tag like text inside the script (eg `//</div>`), inline scripts never running when they are the last child of an element followed by more content, inline script and style text being copied twice, and text being rewritten (and styles reparsed) when it has not changed.
