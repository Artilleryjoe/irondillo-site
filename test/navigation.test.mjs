import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const pages = new Map();
for (const name of await readdir(root)) {
  if (name.endsWith(".html")) pages.set(name, await readFile(new URL(name, root), "utf8"));
}

test("every page exposes the same navigation, contact links and skip target", () => {
  const shared = (html) => {
    const header = html.match(/<header class="masthead">[\s\S]*?<\/header>/)?.[0];
    const footer = html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0];
    assert.ok(header && footer);
    return [header.replace(/ aria-current="(page|true)"/g, ""), footer];
  };
  const expected = shared(pages.get("index.html"));
  for (const [name, html] of pages) {
    assert.deepEqual(shared(html), expected, name);
    assert.match(html, /href="#main"/, name);
    assert.match(html, /<main id="main">/, name);
    assert.equal(html.match(/<h1\b/g)?.length, 1, name);
  }
});

test("in-page and cross-page shortcuts reach existing sections", () => {
  for (const [name, html] of pages) {
    for (const [, page, id] of html.matchAll(/href="(?:\/([^"#]+\.html))?#([^"]+)"/g)) {
      assert.ok(pages.get(page || name)?.includes('id="' + id + '"'), name + " → " + (page || name) + "#" + id);
    }
  }
});
