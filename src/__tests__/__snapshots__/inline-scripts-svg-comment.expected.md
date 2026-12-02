# Step 0

```html
<script>
  window.inlineScriptValues = []
</script>
<svg>
  <script>
  </script>
</svg>
```

# Step 1

```html
<script>
  window.inlineScriptValues = []
</script>
<svg>
  <script>
    inlineScriptValues.push("a");
    <!--c-->inlineScriptValues.push("b")
  </script>
</svg>
```

