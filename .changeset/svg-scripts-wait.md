---
"writable-dom": patch
---

Fix inline scripts in SVG (including ones with comments in their body), or in content the parser moves in front of a table it is misnested in, running before their closing tag when a chunk ends inside them.
