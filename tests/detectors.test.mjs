// Webhooks and AI calls (collectors shared with claude-app-safety).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

function inventoryOf(files) {
  const root = makeProject(files);
  try {
    return buildInventory(root, { git: false });
  } finally {
    cleanup(root);
  }
}

test("webhooks: verified Stripe handler versus an unverified Mercado Pago one", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0", stripe: "17.0.0", mercadopago: "2.0.0" } },
    "app/api/webhooks/stripe/route.ts": [
      'import { stripe } from "@/lib/stripe";',
      "export async function POST(request: Request) {",
      "  const body = await request.text();",
      '  const signature = request.headers.get("stripe-signature")!;',
      "  const event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);",
      "  return Response.json({});",
      "}",
    ].join("\n"),
    "app/api/mercadopago/notification/route.ts": [
      "export async function POST(request: Request) {",
      "  const body = await request.json();",
      '  if (body.status === "approved") await db.from("orders").update({ status: "paid" });',
      "}",
    ].join("\n"),
    "app/api/users/route.ts": "export async function GET() {}",
  });
  assert.equal(inventory.webhooks.length, 2);
  const [mercadoPago, stripe] = inventory.webhooks;
  assert.deepEqual(mercadoPago.gateways, ["Mercado Pago"]);
  assert.equal(mercadoPago.signals.signature.length, 0);
  assert.equal(mercadoPago.signals.paymentLookup.length, 0);
  assert.equal(mercadoPago.updatesOrderOrPlan[0].line, 3);
  assert.deepEqual(stripe.gateways, ["Stripe"]);
  assert.deepEqual(stripe.signals.signature.map((signal) => signal.line), [4, 5]);
  assert.deepEqual(stripe.signals.rawBody.map((signal) => signal.line), [3]);
});

test("AI calls: provider, side and tools that act", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0", openai: "4.0.0", ai: "4.0.0" } },
    "components/Chat.tsx": '"use client";\nexport async function ask(q) {\n  return fetch("https://api.anthropic.com/v1/messages", { method: "POST" });\n}',
    "app/api/agent/route.ts": [
      'import OpenAI from "openai";',
      "const client = new OpenAI();",
      "export async function POST(req) {",
      "  return client.chat.completions.create({ model: 'x', messages: [], tools: [sendEmailTool] });",
      "}",
    ].join("\n"),
    "lib/plain.ts": "export const x = 1;",
  });
  assert.deepEqual(inventory.ai.map((entry) => `${entry.file} ${entry.side} ${entry.providers.join("+")} tools=${entry.hasTools} lines=${entry.calls.map((call) => call.line).join(",")}`), [
    "app/api/agent/route.ts server OpenAI tools=true lines=4",
    "components/Chat.tsx client Anthropic tools=false lines=3",
  ]);
});

test("AI calls: a client created in one file and called from another", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0", openai: "4.0.0" } },
    "lib/openai.ts": 'import OpenAI from "openai";\nexport const openai = new OpenAI();',
    "app/api/tutor/route.ts": [
      'import { openai } from "@/lib/openai";',
      "export async function POST() {",
      "  return openai.chat.completions.create({ model: 'x', messages: [] });",
      "}",
    ].join("\n"),
    "app/api/other/route.ts": 'import { formatDate } from "@/lib/format";\nexport async function GET() { return chain.invoke({}); }',
    "lib/format.ts": "export const formatDate = () => '';",
  });
  assert.deepEqual(inventory.ai.map((entry) => `${entry.file} ${entry.providers.join("+")} lines=${entry.calls.map((call) => call.line).join(",")}`), [
    "app/api/tutor/route.ts OpenAI lines=3",
    "lib/openai.ts OpenAI lines=",
  ]);
});
