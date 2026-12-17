# Step 0

```html
Embedded App.
<script>
  window.inlineScriptValues = []
</script>
<script
  src="/external.js?value=data"
  type="text/plain"
>
</script>
<script>
  inlineScriptValues.push(window.scriptValues);
</script>
<script
  src="/external.js?value=a"
  type="Application/JavaScript"
>
</script>
<link
  href="/external.js?value=b"
  rel="preload"
  as="script"
>
<link
  href="/external.js?value=module"
  rel="modulepreload"
>
```

```html
Embedded App.
<script>
  window.inlineScriptValues = []
</script>
<script
  src="/external.js?value=data"
  type="text/plain"
>
</script>
<script>
  inlineScriptValues.push(window.scriptValues);
</script>
<script
  src="/external.js?value=a"
  type="Application/JavaScript"
>
</script>
<link
  href="/external.js?value=b"
  rel="preload"
  as="script"
>
<link
  href="/external.js?value=module"
  rel="modulepreload"
>
<script>
  inlineScriptValues.push(scriptValues.at(-1));
</script>
<script
  src="/external.js?value=b"
  language="javascript"
>
</script>
```

```html
Embedded App.
<script>
  window.inlineScriptValues = []
</script>
<script
  src="/external.js?value=data"
  type="text/plain"
>
</script>
<script>
  inlineScriptValues.push(window.scriptValues);
</script>
<script
  src="/external.js?value=a"
  type="Application/JavaScript"
>
</script>
<link
  href="/external.js?value=module"
  rel="modulepreload"
>
<script>
  inlineScriptValues.push(scriptValues.at(-1));
</script>
<script
  src="/external.js?value=b"
  language="javascript"
>
</script>
<script>
  inlineScriptValues.push(scriptValues.at(-1));
</script>
<script
  src="/external.js?value=data"
  type="text/plain"
>
</script>
<script
  src="/external.js?value=module"
  type="MODULE"
>
</script>
After blocking.
```

```html
Embedded App.
<script>
  window.inlineScriptValues = []
</script>
<script
  src="/external.js?value=data"
  type="text/plain"
>
</script>
<script>
  inlineScriptValues.push(window.scriptValues);
</script>
<script
  src="/external.js?value=a"
  type="Application/JavaScript"
>
</script>
<script>
  inlineScriptValues.push(scriptValues.at(-1));
</script>
<script
  src="/external.js?value=b"
  language="javascript"
>
</script>
<script>
  inlineScriptValues.push(scriptValues.at(-1));
</script>
<script
  src="/external.js?value=data"
  type="text/plain"
>
</script>
<script
  src="/external.js?value=module"
  type="MODULE"
>
</script>
After blocking.
```

