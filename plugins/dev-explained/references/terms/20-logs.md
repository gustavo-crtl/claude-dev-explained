---
id: logs
number: 20
group: going-live
kind: base
name_en: Logs
name_pt: Logs
synonyms: [log, logging, registro, registros, console.log, sentry, monitoramento, monitoring, observability, observabilidade, erros, errors]
app_safety: [S03, S13]
---

## For the skill

### Read in the inventory

- `logs.loggers.hits[]` (pino, winston, Python logging, Sentry, structlog,
  morgan) and `logs.console` (count and a few lines).
- `terms[logs].facts.hosts`.

### By status

- `found`: name the logger or error tracker and point at where it is set up.
  Say where the logs are read (the host's dashboard or Sentry).
- `partial`: only `console.log`/`print`. It works, and shows up in the host's
  logs, but without levels, context or alerts.
- `missing`: the server writes nothing. When something breaks there is no trace.
- `outside-code`: no server of its own; logs live in the host and in the
  Supabase or Firebase dashboard. Say where.

### Next step

"Add a logger with levels to my back-end, log every error with the route and
the user ID (never passwords or keys), and tell me where to read the logs on
<host>."

## EN

### What it is

Logs are the lines the app writes about what it is doing: "order 42 created",
"payment failed: card declined". When something breaks in production, logs are
how you find out what happened.

### Analogy

The flight recorder of a plane. Nobody reads it on a normal day; after a
problem, it is the first thing everyone looks for.

### Real example

With pino: `logger.info({ orderId }, "order created")` and
`logger.error({ err }, "payment failed")`. Vercel, Fly.io and Cloudflare show
these lines in their dashboards. Sentry groups errors and sends an alert.

### Common mistake

Logging secrets or personal data: the whole request body with the password, a
token, a card number. Logs are read by many people and kept for a long time.

### Doing it well

- Use levels: `info` for normal events, `warn` for odd ones, `error` for
  failures.
- Log the context (route, user ID, order ID), never passwords, keys or tokens.
- Add an error tracker (Sentry or similar) to be warned, not just to read.
- Know where your host keeps the logs and for how long.

## PT

### O que é

Logs são as linhas que o app escreve sobre o que está fazendo: "pedido 42
criado", "pagamento falhou: cartão recusado". Quando algo quebra em produção, é
pelos logs que você descobre o que aconteceu.

### Analogia

A caixa-preta de um avião. Ninguém lê num dia normal; depois de um problema, é a
primeira coisa que todos procuram.

### Exemplo real

Com pino: `logger.info({ orderId }, "pedido criado")` e
`logger.error({ err }, "pagamento falhou")`. Vercel, Fly.io e Cloudflare mostram
essas linhas nos painéis. O Sentry agrupa os erros e manda um alerta.

### Erro comum

Gravar segredos ou dados pessoais: o corpo inteiro do pedido com a senha, um
token, o número do cartão. Muita gente lê os logs, e eles ficam guardados por
muito tempo.

### Como fazer bem feito

- Use níveis: `info` para eventos normais, `warn` para os estranhos, `error`
  para falhas.
- Grave o contexto (rota, ID do usuário, ID do pedido), nunca senhas, chaves ou
  tokens.
- Use um rastreador de erros (Sentry ou parecido) para ser avisado, não só para
  ler.
- Saiba onde a sua hospedagem guarda os logs e por quanto tempo.
