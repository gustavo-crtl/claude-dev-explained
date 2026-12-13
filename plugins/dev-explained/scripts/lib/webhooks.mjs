// Payment webhooks (flaw 6): which routes receive them, which gateway, and
// whether the handler file shows signature checks, a lookup of the payment in
// the gateway API, raw body reading or idempotency. Absence is evidence for
// the reviewer, not a verdict.
import { lineText } from "./text.mjs";

export const GATEWAYS = {
  Stripe: /stripe/i,
  "Mercado Pago": /mercado[\s_-]?pago|mercadopago/i,
  Asaas: /asaas/i,
  "Efí": /\befi\b|efipay|gerencianet/i,
  "Pagar.me": /pagar\.?me/i,
  PagSeguro: /pagseguro|pagbank/i,
  Hotmart: /hotmart|hottok/i,
  Kiwify: /kiwify/i,
};

const SIGNALS = {
  signature: [
    /\bwebhooks\.constructEvent(Async)?\(/,
    /x-signature|x-hub-signature|stripe-signature|asaas-access-token|x-hotmart-hottok|hottok|x-kiwify|x-pagarme-signature/i,
    /\bcreateHmac\(|\btimingSafeEqual\(|\bhmac\.new\(|\bhmac\.compare_digest\(|\bcrypto\.subtle\.verify\(/,
    /\bverify\w*Signature\w*\(|\bvalidate\w*Signature\w*\(|\bWebhook\.verify\(/i,
  ],
  paymentLookup: [
    /\bpaymentIntents\.retrieve\(|\bcheckout\.sessions\.retrieve\(|\bcharges\.retrieve\(|\binvoices\.retrieve\(/,
    /\bpayment\.get\(|\bPayment\(\w*\)\.get\(|\/v1\/payments\/|\/payments\/\$\{|\/v3\/payments\/|\/v5\/orders\/|\/charge\//,
    /\bgetPayment\w*\(|\bfetchPayment\w*\(|\bconsult\w*Pagamento\w*\(|\bbuscar\w*Pagamento\w*\(/i,
  ],
  rawBody: [
    /\brequest\.text\(\)|\breq\.text\(\)|\brawBody\b|\bexpress\.raw\(|\bbodyParser\.raw\(|\bbuffer\(req\)|\barrayBuffer\(\)|\bawait\s+request\.body\(\)/,
  ],
  idempotency: [/idempot|processed_events|webhook_events|already\s+processed|event\.id\b|eventId\b|on\s+conflict/i],
};

function signalLines(source, patterns) {
  const found = [];
  source.split(/\r?\n/).forEach((text, index) => {
    if (patterns.some((pattern) => pattern.test(text))) found.push({ line: index + 1, text: lineText(source, index + 1, 120) });
  });
  return found.slice(0, 6);
}

export function gatewaysIn(text) {
  return Object.entries(GATEWAYS).filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

/** Webhook entries from the route list, plus files that verify webhooks outside a tagged route. */
export function collectWebhooks(routes, readSource) {
  const byFile = new Map();
  for (const route of routes) {
    const isWebhook = route.tags.includes("webhook");
    const source = readSource(route.file);
    if (source === null) continue;
    const verifiesWebhook = /\bwebhooks\.constructEvent/.test(source);
    if (!isWebhook && !verifiesWebhook) continue;
    if (!byFile.has(route.file)) {
      byFile.set(route.file, {
        file: route.file,
        line: route.line,
        path: route.fullPath,
        methods: [],
        gateways: gatewaysIn(`${route.fullPath}\n${source}`),
        signals: Object.fromEntries(Object.entries(SIGNALS).map(([name, patterns]) => [name, signalLines(source, patterns)])),
        updatesOrderOrPlan: signalLines(source, [/\b(paid|approved|status|plan|premium|is_premium|credits|balance)\b[^\n]*(update|set|=)|\.(update|upsert)\(/i]).slice(0, 4),
      });
    }
    byFile.get(route.file).methods.push(route.method);
  }
  return [...byFile.values()];
}
