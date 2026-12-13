---
id: webhook
number: 13
group: speed-and-integrations
kind: risk
name_en: Webhook
name_pt: Webhook
synonyms: [webhooks, callback, notificação de pagamento, payment notification, ipn, web hook]
app_safety: [S06]
---

## For the skill

### Read in the inventory

- `webhooks[]`: `file`, `line`, `path`, `gateways`, and `signals`
  (`signature`, `paymentLookup`, `rawBody`, `idempotency`), plus
  `updatesOrderOrPlan`.
- `terms[webhook].facts.unsigned`.

### By status

- `found`: point at the webhook route, the gateway and the line that checks the
  signature. Mention idempotency if present (the same notice twice does not
  pay twice).
- `partial`: the route changes orders or plans without checking the signature.
  Anyone who finds the URL can send a fake "paid" notice. Point to app-safety
  S06.
- `not-applicable`: no route receives notices from other services.

### Next step

"Make my <gateway> webhook check the signature with the official SDK, look up
the payment at the gateway before marking it paid, and ignore repeated events."

## EN

### What it is

A webhook is a route of your app that another service calls when something
happens on its side: "payment approved", "subscription cancelled", "email
bounced". Instead of you asking all the time, they warn you.

### Analogy

The doorbell. You do not open the door every minute to check for the mail
carrier; the carrier rings when the package arrives. But you look through the
peephole before opening.

### Real example

Stripe calls `POST /api/webhooks/stripe` with the event
`checkout.session.completed`. The route checks the `stripe-signature` header
with `stripe.webhooks.constructEvent(...)` and only then marks the order as
paid.

### Common mistake

Trusting the notice without checking who sent it. A fake request saying
"paid" releases the product without payment.

### Doing it well

- Check the signature with the gateway's SDK and the webhook secret.
- When in doubt, ask the gateway for the payment status before releasing.
- Save the event ID and ignore repeats (idempotency).
- Answer fast (200) and do slow work afterwards; gateways retry on errors.

## PT

### O que é

Webhook é uma rota do seu app que outro serviço chama quando algo acontece do
lado dele: "pagamento aprovado", "assinatura cancelada", "e-mail voltou". Em vez
de você perguntar o tempo todo, ele avisa.

### Analogia

A campainha. Você não abre a porta a cada minuto para ver se o carteiro chegou;
ele toca quando a encomenda chega. Mas você olha pelo olho mágico antes de
abrir.

### Exemplo real

O Stripe chama `POST /api/webhooks/stripe` com o evento
`checkout.session.completed`. A rota confere o cabeçalho `stripe-signature` com
`stripe.webhooks.constructEvent(...)` e só então marca o pedido como pago.

### Erro comum

Confiar no aviso sem conferir quem mandou. Um pedido falso dizendo "pago"
libera o produto sem pagamento.

### Como fazer bem feito

- Confira a assinatura com o SDK do gateway e o segredo do webhook.
- Na dúvida, pergunte ao gateway o status do pagamento antes de liberar.
- Guarde o ID do evento e ignore repetidos (idempotência).
- Responda rápido (200) e faça o trabalho lento depois; os gateways tentam de
  novo quando dá erro.
