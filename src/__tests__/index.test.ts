import assert from "assert";

import fixture, { getPage } from "./fixture";

declare const scriptValues: unknown[];
declare const inlineScriptValues: unknown[];
declare const writableDOM: typeof import("../index");

it("stream-text", fixture(["Hello", "World"]));

it("stream-elements", fixture(["<h1>H1</h1>", "<h2>H2</h2>", "<h3>H3</h3>"]));

it(
  "blocking-scripts",
  fixture([
    `Embedded App.
<script>window.inlineScriptValues = []</script>
<script src="/external.js?value=a"></script>
<script>inlineScriptValues.push(0, scriptValues.at(-1));</script>
<script src="/external.js?value=b"></script>
<script>inlineScriptValues.push(1, scriptValues.at(-1));</script>
<script src="/external.js?value=c"></script>
<script>inlineScriptValues.push(2, scriptValues.at(-1));</script>
After blocking.`,
    async (page) => {
      assert.deepStrictEqual(
        await page.evaluate(() => ({
          inlineScriptValues,
          scriptValues,
        })),
        {
          scriptValues: ["a", "b", "c"],
          inlineScriptValues: [0, "a", 1, "b", 2, "c"],
        },
      );
    },
  ]),
);

it(
  "blocking-styles",
  fixture([
    `Embedded App.
<script>window.inlineScriptValues = []</script>
<link rel="stylesheet" href="/external.css?color=rgb(255, 0, 0)"/>
<script>inlineScriptValues.push(getComputedStyle(document.body).color);</script>
<link rel="stylesheet" href="/external.css?color=rgb(0, 255, 0)"/>
<script>inlineScriptValues.push(getComputedStyle(document.body).color);</script>
<link rel="stylesheet" href="/external.css?color=rgb(0, 0, 255)"/>
<script>inlineScriptValues.push(getComputedStyle(document.body).color);</script>
After blocking.`,
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "rgb(255, 0, 0)",
        "rgb(0, 255, 0)",
        "rgb(0, 0, 255)",
      ]);
    },
  ]),
);

it(
  "crossorigin-and-integrity-preloads",
  fixture([
    `Embedded App.
<script src="/external.js?value=a"></script>
<script src="/external.js?value=b" crossorigin="use-credentials"></script>
<script src="/external.js?value=c" integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC"></script>
After blocking.`,
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => scriptValues), [
        "a",
        "b",
      ]);
    },
  ]),
);

// Skipped in CI for now since it's flakey 😭
!process.env.CI &&
  it(
    "image-preloads",
    fixture(
      `Embedded App.
<script src="/external.js?value=a"></script>
<img src="/external-a.gif"/>
<img
  srcset="/external-b.gif 480w, /external-c.gif 800w"
  sizes="(max-width: 600px) 480px, 800px"
  src="/external-d.gif"/>
After blocking.`,
    ),
  );

it(
  "stylesheet-preloads",
  fixture(
    `Embedded App.
<link rel="stylesheet" href="/external.css?color=#cb95fc">
<link rel="alternate" href="/external.css?color=#5bbfb8" >
<link rel="stylesheet" href="/external.css?color=#763eee" media="print">
<link rel="stylesheet" href="/external.css?color=#851cd7">
After blocking.`,
  ),
);

it(
  "script-preloads",
  fixture([
    `Embedded App.
<script src="/external.js?value=a"></script>
<script src="/external.js?value=b" async></script>
<script src="/external.js?value=c" nomodule></script>
<script src="/external.js?value=d" type="module"></script>
After blocking.`,
    async (page) => {
      const assets = (await page.evaluate(() => scriptValues)) as string[];
      assert.equal(assets[0], "a"); // `a` must be first since it is a blocking script.

      // b being async will arrive at a non deterministic time, so we'll just make sure it's there.
      assert.ok(assets.includes("b"), "should include b");
      assert.ok(assets.includes("d"), "should include d");

      // c should never be loaded.
      assert.ok(!assets.includes("c"), "should not include c");
    },
  ]),
);

it(
  "inline-scripts",
  fixture([
    "Embedded App.",
    '<script>scriptValues = ["a',
    '", "b"];</script>',
    "After Script.",
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => scriptValues), [
        "a",
        "b",
      ]);
    },
  ]),
);

it(
  "inline-scripts-end-tag-in-text",
  fixture([
    '<script>window.inlineScriptValues = []</script><script>inlineScriptValues.push("a"); //</div>',
    (page) => page.evaluate(() => inlineScriptValues.push("write")),
    '\ninlineScriptValues.push("b");</script>',
    (page) => page.evaluate(() => inlineScriptValues.push("write")),
    async (page) => {
      // The script runs once, in full, during the write that closes it.
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "write",
        "a",
        "b",
        "write",
      ]);
    },
  ]),
);

it(
  "inline-scripts-closed-by-parent-end-tag",
  fixture([
    '<div><script>window.inlineScriptValues = ["a"]</script></div>',
    async (page) => {
      // Runs before close, even though the chunk ends with the parent's end tag.
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
      ]);
    },
  ]),
);

it(
  "inline-scripts-split-end-tag",
  fixture([
    '<script>window.inlineScriptValues = ["a"]</scr',
    async (page) => {
      // A partial end tag may still become text, so the script waits.
      assert.strictEqual(
        await page.evaluate(() => typeof inlineScriptValues),
        "undefined",
      );
    },
    "ipt>",
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
      ]);
    },
  ]),
);

it(
  "inline-scripts-split-at-start-tag",
  fixture([
    "<script>",
    'window.inlineScriptValues = ["a"]',
    async (page) => {
      // The script has text but no end tag yet, so it waits.
      assert.strictEqual(
        await page.evaluate(() => typeof inlineScriptValues),
        "undefined",
      );
    },
    "</script>",
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
      ]);
    },
  ]),
);

it(
  "inline-scripts-text-ends-in-gt",
  fixture([
    '<script>window.inlineScriptValues = []</script><div><script><!--\ninlineScriptValues.push("a");\n//--></script></div>',
    "<p>After Script.</p>",
    async (page) => {
      // Its text ends in `>`, so it waits for the content after its parent.
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
      ]);
    },
  ]),
);

it(
  "inline-scripts-followed-by-parent-sibling",
  fixture([
    '<div><script>window.inlineScriptValues = ["a"]</script></div>After Script.',
    " More.",
    async (page) => {
      // Runs even though the script has no next sibling of its own.
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
      ]);
    },
  ]),
);

it(
  "inline-scripts-foster-parented",
  fixture([
    '<script>window.inlineScriptValues = []</script><table><div><script>inlineScriptValues.push("a");',
    async (page) => {
      // The div is moved in front of the table, so the table follows the
      // script while it is still open.
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), []);
    },
    'inlineScriptValues.push("b")</script></div></table>',
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
        "b",
      ]);
    },
  ]),
);

it(
  "inline-scripts-svg",
  fixture([
    '<script>window.inlineScriptValues = []</script><svg><script>inlineScriptValues.push("a");',
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), []);
    },
    'inlineScriptValues.push("b")</script></svg>',
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
        "b",
      ]);
    },
  ]),
);

it(
  "inline-scripts-svg-comment",
  fixture([
    '<script>window.inlineScriptValues = []</script><svg><script>inlineScriptValues.push("a");<!--c-->',
    async (page) => {
      // In SVG the comment is a node of its own, not part of the text.
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), []);
    },
    "inlineScriptValues.push(",
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), []);
    },
    '"b")</script></svg>',
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => inlineScriptValues), [
        "a",
        "b",
      ]);
    },
  ]),
);

it(
  "inline-styles",
  fixture([
    "Embedded App. ",
    "<style> h1 { colo",
    "r: red; } </style>",
    " After Styles.",
  ]),
);

it(
  "script-types",
  fixture([
    `Embedded App.
<script>window.inlineScriptValues = []</script>
<script src="/external.js?value=data" type="text/plain"></script>
<script>inlineScriptValues.push(window.scriptValues);</script>
<script src="/external.js?value=a" type="Application/JavaScript"></script>
<script>inlineScriptValues.push(scriptValues.at(-1));</script>
<script src="/external.js?value=b" language="javascript"></script>
<script>inlineScriptValues.push(scriptValues.at(-1));</script>
<script src="/external.js?value=data" type="text/plain"></script>
<script src="/external.js?value=module" type="MODULE"></script>
After blocking.`,
    async (page) => {
      const values = await page.evaluate(() => ({
        inlineScriptValues,
        scriptValues,
        requests: performance
          .getEntriesByType("resource")
          .map(({ name }) => new URL(name).searchParams.get("value")),
      }));

      // Only the scripts with a JavaScript type block.
      assert.deepStrictEqual(values.inlineScriptValues, [undefined, "a", "b"]);
      assert.deepStrictEqual(values.scriptValues, ["a", "b", "module"]);
      // Data blocks are not preloaded either.
      assert.ok(!values.requests.includes("data"), "should not load data");
      assert.match(
        await page.evaluate(() => document.body.innerText),
        /After blocking\./,
      );
    },
  ]),
);

it(
  "blocking-scripts-removed",
  fixture([
    `Embedded App.
<script>addEventListener("error", (e) => e.target.localName === "script" && e.target.remove(), true)</script>
<script src="/remove.js?value=a"></script>
<script src="/missing"></script>
<div><script src="/remove.js?value=b"></script>In parent.</div>
After blocking.`,
    async (page) => {
      assert.deepStrictEqual(await page.evaluate(() => scriptValues), [
        "a",
        "b",
      ]);
      assert.match(
        await page.evaluate(() => document.body.innerText),
        /In parent\.\s+After blocking\./,
      );
    },
  ]),
);

it("abort-while-blocked", async () => {
  const page = getPage();
  const html = await page.evaluate(async () => {
    const writer = writableDOM(document.body);
    writer.write('Before.<script src="/external.js?value=a"></script>After.');
    const script = document.querySelector<HTMLScriptElement>("body script")!;
    const loaded = new Promise((resolve) =>
      script.addEventListener("load", resolve),
    );
    writer.abort(new Error("aborted"));
    await loaded;
    return document.body.innerText;
  });

  assert.equal(html.trim(), "Before.");
});
