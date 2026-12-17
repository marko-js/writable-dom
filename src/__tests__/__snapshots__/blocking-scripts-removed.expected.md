# Step 0

```html
Embedded App.
<script>
  addEventListener("error", (e) => e.target.localName === "script" && e.target.remove(), true)
</script>
<script src="/remove.js?value=a">
</script>
<link
  href="/missing"
  rel="preload"
  as="script"
>
<link
  href="/remove.js?value=b"
  rel="preload"
  as="script"
>
```

```html
Embedded App.
<script>
  addEventListener("error", (e) => e.target.localName === "script" && e.target.remove(), true)
</script>
<link
  href="/missing"
  rel="preload"
  as="script"
>
<link
  href="/remove.js?value=b"
  rel="preload"
  as="script"
>
<script src="/missing">
</script>
```

```html
Embedded App.
<script>
  addEventListener("error", (e) => e.target.localName === "script" && e.target.remove(), true)
</script>
<link
  href="/remove.js?value=b"
  rel="preload"
  as="script"
>
<div>
  <script src="/remove.js?value=b">
  </script>
</div>
```

```html
Embedded App.
<script>
  addEventListener("error", (e) => e.target.localName === "script" && e.target.remove(), true)
</script>
<div>
  In parent.
</div>
After blocking.
```

