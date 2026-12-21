# Step 0

```html
Embedded App.
<script src="/external.js?value=a&amp;slow">
</script>
```

```html
Embedded App.
<script src="/external.js?value=a&amp;slow">
</script>
<script type="importmap">
  { "imports": { "mapped": "/external.js?value=mapped" } }
</script>
<script
  src="/module.js?import=mapped"
  type="module"
>
</script>
```

# Step 1

```html
Embedded App.
<script src="/external.js?value=a&amp;slow">
</script>
<script type="importmap">
  { "imports": { "mapped": "/external.js?value=mapped" } }
</script>
<script
  src="/module.js?import=mapped"
  type="module"
>
</script>
<script src="/external.js?value=b">
</script>
<link
  href="/external.js?value=b"
  rel="preload"
  as="script"
>
<link
  href="/external.js?value=c"
  rel="modulepreload"
>
```

```html
Embedded App.
<script src="/external.js?value=a&amp;slow">
</script>
<script type="importmap">
  { "imports": { "mapped": "/external.js?value=mapped" } }
</script>
<script
  src="/module.js?import=mapped"
  type="module"
>
</script>
<script src="/external.js?value=b">
</script>
<link
  href="/external.js?value=c"
  rel="modulepreload"
>
<script
  src="/external.js?value=c"
  type="module"
>
</script>
After blocking.
```

```html
Embedded App.
<script src="/external.js?value=a&amp;slow">
</script>
<script type="importmap">
  { "imports": { "mapped": "/external.js?value=mapped" } }
</script>
<script
  src="/module.js?import=mapped"
  type="module"
>
</script>
<script src="/external.js?value=b">
</script>
<script
  src="/external.js?value=c"
  type="module"
>
</script>
After blocking.
```

