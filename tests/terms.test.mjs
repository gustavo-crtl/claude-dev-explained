// The new detectors and the status rules, one small project per case.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { startHere } from "../plugins/dev-explained/scripts/lib/terms.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

function inventoryOf(files) {
  const root = makeProject(files);
  try {
    return buildInventory(root, { git: false });
  } finally {
    cleanup(root);
  }
}

const termOf = (inventory, id) => inventory.terms.find((entry) => entry.id === id);

const expressPackage = (extra = {}) => ({ dependencies: { express: "4.21.0", ...extra } });

test("rate limit: a login route without a limit is missing, with a limit it is found", () => {
  const login = 'const express = require("express");\nconst router = express.Router();\nrouter.post("/login", async (req, res) => res.json({}));\nmodule.exports = router;';
  const without = inventoryOf({
    "package.json": expressPackage(),
    "server.js": 'const express = require("express");\nconst app = express();\napp.use("/api/auth", require("./auth"));',
    "auth.js": login,
  });
  assert.equal(termOf(without, "rate-limit").status, "missing");
  assert.match(termOf(without, "rate-limit").evidence[0].text, /login route/);

  const limited = inventoryOf({
    "package.json": expressPackage({ "express-rate-limit": "7.0.0" }),
    "server.js": 'const express = require("express");\nconst rateLimit = require("express-rate-limit");\nconst app = express();\napp.use(rateLimit({ limit: 5 }));\napp.use("/api/auth", require("./auth"));',
    "auth.js": login,
  });
  assert.equal(termOf(limited, "rate-limit").status, "found");
});

test("cache: Redis used only for rate-limit counters is not a cache", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0", "@upstash/ratelimit": "2.0.0", "@upstash/redis": "1.0.0" } },
    "next.config.mjs": "export default {};",
    "lib/ratelimit.ts": 'import { Ratelimit } from "@upstash/ratelimit";\nimport { Redis } from "@upstash/redis";\nexport const limit = new Ratelimit({ redis: Redis.fromEnv(), limiter: Ratelimit.slidingWindow(5, "1 m") });',
    "app/page.tsx": "export default function Page() { return <main />; }",
  });
  assert.equal(termOf(inventory, "cache").status, "not-applicable");
  assert.equal(termOf(inventory, "rate-limit").status, "found");
});

test("authentication: Supabase signInWithPassword is not mistaken for Firebase", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0", "@supabase/supabase-js": "2.0.0" } },
    "next.config.mjs": "export default {};",
    "components/Login.tsx": '"use client";\nimport { supabase } from "../lib/supabase";\nexport const go = (email, password) => supabase.auth.signInWithPassword({ email, password });',
    "lib/supabase.ts": 'import { createClient } from "@supabase/supabase-js";\nexport const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);',
  });
  assert.deepEqual(termOf(inventory, "authentication").facts.providers, ["Supabase Auth"]);
});

test("RLS: outside the code when Supabase has no tables in the repository; not applicable without Supabase", () => {
  const supabase = inventoryOf({
    "package.json": { dependencies: { "@supabase/supabase-js": "2.0.0", vite: "5.0.0", react: "18.0.0" } },
    "src/main.jsx": 'import { createClient } from "@supabase/supabase-js";\nconst db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);\ndb.from("notes").select("*");',
  });
  assert.equal(termOf(supabase, "rls").status, "outside-code");
  assert.equal(termOf(supabase, "migration").status, "outside-code");

  const express = inventoryOf({ "package.json": expressPackage(), "server.js": 'const express = require("express");\nexpress();' });
  assert.equal(termOf(express, "rls").status, "not-applicable");
});

test("deploy and staging: Vercel config, a deploy script and a preview workflow", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0" }, scripts: { build: "next build", deploy: "vercel --prod" } },
    "next.config.mjs": "export default {};",
    "vercel.json": "{}",
    "app/page.tsx": "export default function Page() { return <main />; }",
    ".github/workflows/preview.yml": "on: pull_request\njobs:\n  preview:\n    runs-on: ubuntu-latest\n    environment: preview\n    steps:\n      - run: npx vercel deploy\n",
  });
  const deploy = termOf(inventory, "deploy");
  assert.equal(deploy.status, "found");
  assert.deepEqual(deploy.facts.hosts, ["Vercel"]);
  assert.ok(deploy.evidence.some((item) => /script "deploy"/.test(item.text)));
  assert.equal(termOf(inventory, "staging").status, "found");
});

test("staging: a real .env.staging counts by its name, and its content is never read", () => {
  const inventory = inventoryOf({
    "package.json": expressPackage(),
    "server.js": 'const express = require("express");\nexpress().listen(process.env.PORT);',
    ".env.staging": "SECRET_TOKEN=do-not-read-me",
  });
  assert.equal(termOf(inventory, "staging").status, "found");
  assert.doesNotMatch(JSON.stringify(inventory), /do-not-read-me/);
});

test("migration: a schema.sql without migrations is missing; Prisma migrations without down have no rollback", () => {
  const schemaOnly = inventoryOf({
    "package.json": expressPackage({ pg: "8.0.0" }),
    "server.js": 'const express = require("express");\nexpress();',
    "db/schema.sql": "create table users (id serial primary key);",
  });
  assert.equal(termOf(schemaOnly, "migration").status, "missing");

  const prisma = inventoryOf({
    "package.json": expressPackage({ "@prisma/client": "5.0.0" }),
    "server.js": 'const express = require("express");\nexpress();',
    "prisma/migrations/20261201_init/migration.sql": "create table users (id serial primary key);",
  });
  assert.equal(termOf(prisma, "migration").status, "found");
  assert.equal(termOf(prisma, "rollback").status, "outside-code");
});

test("logs: only console.log on the server is partial; Sentry is found", () => {
  const consoleOnly = inventoryOf({
    "package.json": expressPackage(),
    "server.js": 'const express = require("express");\nconsole.log("started");',
  });
  assert.equal(termOf(consoleOnly, "logs").status, "partial");

  const sentry = inventoryOf({
    "package.json": expressPackage({ "@sentry/node": "8.0.0" }),
    "server.js": 'const express = require("express");\nconst Sentry = require("@sentry/node");\nSentry.init({ dsn: process.env.SENTRY_DSN });',
  });
  assert.equal(termOf(sentry, "logs").status, "found");
});

test("API: calls to other services by URL and by SDK, local URLs ignored", () => {
  const inventory = inventoryOf({
    "package.json": expressPackage({ resend: "4.0.0" }),
    "server.js": [
      'const express = require("express");',
      'const { Resend } = require("resend");',
      'fetch("https://api.github.com/repos");',
      'fetch("http://localhost:3000/health");',
    ].join("\n"),
  });
  const api = termOf(inventory, "api");
  assert.equal(api.status, "found");
  assert.deepEqual(api.facts.externalHosts, ["api.github.com"]);
  assert.deepEqual(api.facts.externalServices, ["Resend"]);
});

test("startHere: risk before base before improvement, missing before partial, three at most", () => {
  const terms = [
    { id: "cache", number: 12, kind: "improvement", status: "missing", reason: "" },
    { id: "logs", number: 20, kind: "base", status: "missing", reason: "" },
    { id: "rls", number: 8, kind: "risk", status: "partial", reason: "" },
    { id: "rate-limit", number: 11, kind: "risk", status: "missing", reason: "" },
    { id: "git", number: 14, kind: "base", status: "found", reason: "" },
  ];
  assert.deepEqual(startHere(terms).map((entry) => entry.id), ["rate-limit", "rls", "logs"]);
});
