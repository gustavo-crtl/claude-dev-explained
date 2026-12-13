import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { matcherToRegExp, middlewareCoverage } from "../plugins/dev-explained/scripts/lib/routes.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

function inventoryOf(files) {
  const root = makeProject(files);
  try {
    return buildInventory(root, { git: false });
  } finally {
    cleanup(root);
  }
}

const describe = (route) => `${route.method} ${route.fullPath} ${route.file}:${route.line}`;

test("matcher syntax: params, wildcards and negative lookahead", () => {
  assert.ok(matcherToRegExp("/admin/:path*").test("/admin"));
  assert.ok(matcherToRegExp("/admin/:path*").test("/admin/users/x"));
  assert.equal(matcherToRegExp("/admin/:path*").test("/api/admin/users"), false);
  assert.ok(matcherToRegExp("/orders/:id").test("/orders/x"));
  assert.ok(matcherToRegExp("/((?!api|_next/static|favicon.ico).*)").test("/dashboard"));
  assert.equal(matcherToRegExp("/((?!api|_next/static|favicon.ico).*)").test("/api/users"), false);
});

test("middleware coverage: no matcher covers everything; dynamic segments are filled in", () => {
  assert.equal(middlewareCoverage({ coversEverything: true, matchers: [] }, "/api/x"), "covered");
  assert.equal(middlewareCoverage({ coversEverything: false, matchers: ["/orders/:id"] }, "/orders/[id]"), "covered");
  assert.equal(middlewareCoverage({ coversEverything: false, matchers: ["/admin/:path*"] }, "/api/admin"), "not-covered");
  assert.equal(middlewareCoverage(null, "/x"), "none");
});

test("Next.js: route handlers, route groups, re-exported methods, pages, Server Actions", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0" } },
    "middleware.ts": 'export function middleware() {}\nexport const config = { matcher: ["/dashboard/:path*"] };',
    "app/(shop)/orders/[id]/route.ts": "export async function GET() {}\nexport const DELETE = async () => {};",
    "app/api/upload/route.ts": "async function handler() {}\nexport { handler as GET, handler as POST };",
    "app/dashboard/page.tsx": "export default function Page() { return null; }",
    "app/actions.ts": '"use server";\nexport async function deleteAccount(id: string) {}\nexport const promote = async () => {};',
    "pages/api/legacy.ts": 'export default function handler(req, res) { if (req.method === "POST") {} }',
  });
  assert.deepEqual(inventory.routes.map(describe), [
    "GET /orders/[id] app/(shop)/orders/[id]/route.ts:1",
    "DELETE /orders/[id] app/(shop)/orders/[id]/route.ts:2",
    "POST action:deleteAccount app/actions.ts:2",
    "POST action:promote app/actions.ts:3",
    "GET /api/upload app/api/upload/route.ts:2",
    "POST /api/upload app/api/upload/route.ts:2",
    "GET /dashboard app/dashboard/page.tsx:1",
    "POST /api/legacy pages/api/legacy.ts:1",
  ]);
  const dashboard = inventory.routes.find((route) => route.fullPath === "/dashboard");
  assert.equal(dashboard.middleware.coverage, "covered");
  assert.deepEqual(dashboard.tags, ["admin"]);
  const order = inventory.routes.find((route) => route.method === "GET" && route.fullPath === "/orders/[id]");
  assert.equal(order.middleware.coverage, "not-covered");
  assert.ok(order.tags.includes("idInPath"));
});

test("Express: route middlewares, global middlewares and routers mounted by require or import", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { express: "4.21.0" } },
    "server.js": [
      'const express = require("express");',
      'const ordersRouter = require("./routes/orders");',
      "const app = express();",
      "app.use(express.json());",
      'app.use("/api/orders", ordersRouter);',
      'app.use("/api/admin", require("./routes/admin"));',
      'app.get("/health", (req, res) => res.send("ok"));',
    ].join("\n"),
    "routes/orders.js": [
      'const router = require("express").Router();',
      'router.get("/:id", requireAuth, async (req, res) => {});',
      'router.post("/", requireAuth, createOrder);',
      "module.exports = router;",
    ].join("\n"),
    "routes/admin.js": 'const router = require("express").Router();\nrouter.delete("/users/:id", async (req, res) => {});\nmodule.exports = router;',
  });
  assert.deepEqual(inventory.routes.map(describe), [
    "DELETE /api/admin/users/:id routes/admin.js:2",
    "GET /api/orders/:id routes/orders.js:2",
    "POST /api/orders routes/orders.js:3",
    "GET /health server.js:7",
  ]);
  const getOrder = inventory.routes.find((route) => route.fullPath === "/api/orders/:id");
  assert.deepEqual(getOrder.routeMiddlewares, ["requireAuth"]);
  const postOrder = inventory.routes.find((route) => route.fullPath === "/api/orders");
  assert.deepEqual(postOrder.routeMiddlewares, ["requireAuth"], "the handler createOrder is not a middleware");
  assert.deepEqual(inventory.express.globalMiddlewares.map((entry) => entry.name), ["express.json"]);
  assert.ok(inventory.routes.find((route) => route.file === "routes/admin.js").tags.includes("admin"));
});

test("FastAPI: router prefix and Depends in decorator, router and signature", () => {
  const inventory = inventoryOf({
    "requirements.txt": "fastapi\n",
    "app/routes.py": [
      "from fastapi import APIRouter, Depends",
      'router = APIRouter(prefix="/admin", dependencies=[Depends(require_admin)])',
      "",
      '@router.get("/users")',
      "def list_users(",
      "    db = Depends(get_db),",
      "):",
      "    return []",
      "",
      '@router.post("/items/{item_id}", dependencies=[Depends(rate_limit)])',
      "async def update_item(item_id: int, user = Depends(get_current_user)):",
      "    return {}",
    ].join("\n"),
  });
  assert.deepEqual(inventory.routes.map(describe), ["GET /admin/users app/routes.py:4", "POST /admin/items/{item_id} app/routes.py:10"]);
  assert.deepEqual(inventory.routes[0].dependencies, ["require_admin", "get_db"]);
  assert.deepEqual(inventory.routes[1].dependencies, ["require_admin", "rate_limit", "get_current_user"]);
  assert.ok(inventory.routes[1].authSignals.length > 0);
});

test("FastAPI: a route without a guard does not borrow the signals of its neighbours", () => {
  const inventory = inventoryOf({
    "requirements.txt": "fastapi\n",
    "app/notes.py": [
      "from fastapi import APIRouter, Depends",
      'router = APIRouter(prefix="/notes")',
      "",
      '@router.get("/mine")',
      "def mine(user = Depends(get_current_user)):",
      "    return []",
      "",
      '@router.get("/{note_id}")',
      "def read_note(note_id: int):",
      "    return {}",
    ].join("\n"),
  });
  assert.deepEqual(inventory.routes.map(describe), ["GET /notes/mine app/notes.py:4", "GET /notes/{note_id} app/notes.py:8"]);
  assert.deepEqual(inventory.routes[0].authSignals.map((signal) => signal.line), [5]);
  assert.deepEqual(inventory.routes[1].authSignals, []);
});

test("Astro endpoints, Supabase Edge Functions and Firebase functions", () => {
  const inventory = inventoryOf({
    "web/package.json": { dependencies: { astro: "5.0.0" } },
    "web/src/pages/api/contact.ts": "export const POST = async () => new Response();",
    "web/src/pages/blog/[slug].astro": "---\n---",
    "web/supabase/functions/send-email/index.ts": "Deno.serve(() => new Response());",
    "fn/package.json": { dependencies: { "firebase-functions": "6.0.0", "firebase-admin": "12.0.0" } },
    "fn/firebase.json": {},
    "fn/functions/index.js": 'exports.payHook = functions.https.onRequest((req, res) => {});\nexport const ask = onCall(async () => {});',
  });
  assert.deepEqual(inventory.routes.map(describe), [
    "ANY function:payHook fn/functions/index.js:1",
    "CALL function:ask fn/functions/index.js:2",
    "POST /api/contact web/src/pages/api/contact.ts:1",
    "GET /blog/[slug] web/src/pages/blog/[slug].astro:1",
    "ANY /functions/v1/send-email web/supabase/functions/send-email/index.ts:1",
  ]);
});
