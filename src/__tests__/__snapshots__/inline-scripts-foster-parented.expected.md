# Step 0

```html
<script>
  window.inlineScriptValues = []
</script>
<div>
  <script>
  </script>
</div>
```

# Step 1

```html
<script>
  window.inlineScriptValues = []
</script>
<div>
  <script>
    inlineScriptValues.push("a");inlineScriptValues.push("b")
  </script>
</div>
<table>
</table>
```

