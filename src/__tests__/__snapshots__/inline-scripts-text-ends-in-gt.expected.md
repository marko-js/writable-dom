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
    <!--
inlineScriptValues.push("a");
//-->
  </script>
</div>
<p>
  After Script.
</p>
```

