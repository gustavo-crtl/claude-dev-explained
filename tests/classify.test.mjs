import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { readDirective, readImports } from "../plugins/dev-explained/scripts/lib/classify.mjs";
import { cleanup, makeProject, sideOf } from "./helpers.mjs";

function inventoryOf(files) {
  const root = makeProject(files);
  try {
    return buildInventory(root);
  } finally {
    cleanup(root);
  }
}

test("readDirective skips comments and ignores the directive later in the file", () => {
  assert.equal(readDirective('// header\n/* license */\n"use client";\nexport {}'), "use client");
  assert.equal(readDirective("'use server'\nexport async function save() {}"), "use server");
  assert.equal(readDirective('import x from "y";\n"use client";'), null);
});

test("readImports finds import, export-from, require and dynamic import", () => {
  const source = [
    'import a from "./a";',
    'import type { B } from "@/b";',
    'import "./side-effect";',
    'export { c } from "../c";',
    'const d = require("./d");',
    'const e = await import("./e");',
  ].join("\n");
  assert.deepEqual(readImports(source).sort(), ["../c", "./a", "./d", "./e", "./side-effect", "@/b"]);
});

const nextProject = {
  "package.json": { dependencies: { next: "15.0.0", react: "19.0.0" } },
  "app/page.tsx": 'import Widget from "@/components/Widget";\nimport { helper } from "@/lib/helper";\nexport default function Page() { return null; }',
  "app/dashboard/Chart.tsx": "export function Chart() { return null; }",
  "app/dashboard/page.tsx": 'import { Chart } from "./Chart";\nexport default function Page() { return null; }',
  "components/Widget.tsx": '"use client";\nimport { Chart } from "../app/dashboard/Chart";\nimport { save } from "@/app/actions";\nimport { shared } from "@/lib/shared";\nexport default function Widget() { return null; }',
  "app/actions.ts": '"use server";\nexport async function save() {}',
  "lib/helper.ts": 'import { shared } from "./shared";\nexport const helper = 1;',
  "lib/shared/index.ts": "export const shared = 1;",
  "lib/orphan.ts": "export const unused = 1;",
  "src/notes.md": "not code",
};

test("Next.js: client files pull their imports into the browser", () => {
  const inventory = inventoryOf(nextProject);
  assert.equal(sideOf(inventory, "components/Widget.tsx"), "client");
  // A Server Component imported by a client file becomes client code.
  assert.equal(sideOf(inventory, "app/dashboard/Chart.tsx"), "client");
  // Imported by both sides: client wins, because it ships in the bundle.
  assert.equal(sideOf(inventory, "lib/shared/index.ts"), "client");
  // Server Actions stay on the server even when a client file imports them.
  assert.equal(sideOf(inventory, "app/actions.ts"), "server");
  assert.equal(sideOf(inventory, "lib/helper.ts"), "server");
  assert.equal(sideOf(inventory, "app/page.tsx"), "server");
});

test("Next.js: a file nobody imports stays unknown, and non-code files are left out", () => {
  const inventory = inventoryOf(nextProject);
  assert.equal(sideOf(inventory, "lib/orphan.ts"), "unknown");
  assert.equal(sideOf(inventory, "src/notes.md"), undefined);
});

test("Next.js Pages Router: pages run on both sides, API routes on the server", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "14.2.0" } },
    "pages/index.tsx": 'import { util } from "../lib/util";\nexport default function Home() { return null; }',
    "pages/api/users.ts": "export default function handler() {}",
    "lib/util.ts": "export const util = 1;",
  });
  assert.equal(sideOf(inventory, "pages/index.tsx"), "both");
  assert.equal(sideOf(inventory, "lib/util.ts"), "both");
  assert.equal(sideOf(inventory, "pages/api/users.ts"), "server");
});

test("Vite SPA: everything in src/ runs in the browser", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { react: "18.3.1" }, devDependencies: { vite: "5.4.0" } },
    "vite.config.ts": "export default {};",
    "src/main.tsx": "",
    "src/lib/api.ts": "",
  });
  assert.equal(sideOf(inventory, "src/lib/api.ts"), "client");
  assert.equal(sideOf(inventory, "vite.config.ts"), "build");
});

test("Express: backend files on the server, public/ and views/ in the browser", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { express: "4.21.0" } },
    "server.js": 'const routes = require("./routes/orders");',
    "routes/orders.js": "module.exports = {};",
    "public/app.js": "",
    "views/index.html": "<html></html>",
  });
  assert.equal(sideOf(inventory, "server.js"), "server");
  assert.equal(sideOf(inventory, "routes/orders.js"), "server");
  assert.equal(sideOf(inventory, "public/app.js"), "client");
  assert.equal(sideOf(inventory, "views/index.html"), "client");
});

test("FastAPI, Astro, Supabase functions and test files", () => {
  const inventory = inventoryOf({
    "requirements.txt": "fastapi\n",
    "main.py": "",
    "templates/index.html": "",
    "tests/test_api.py": "",
    "web/package.json": { dependencies: { astro: "5.0.0" } },
    "web/src/pages/index.astro": "---\n---",
    "web/src/pages/api/contact.ts": "",
    "web/supabase/functions/send/index.ts": "",
  });
  assert.equal(sideOf(inventory, "main.py"), "server");
  assert.equal(sideOf(inventory, "templates/index.html"), "client");
  assert.equal(sideOf(inventory, "tests/test_api.py"), "test");
  assert.equal(sideOf(inventory, "web/src/pages/index.astro"), "both");
  assert.equal(sideOf(inventory, "web/src/pages/api/contact.ts"), "server");
  assert.equal(sideOf(inventory, "web/supabase/functions/send/index.ts"), "server");
});
