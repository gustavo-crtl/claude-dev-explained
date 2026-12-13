---
id: rate-limit
number: 11
group: security
kind: risk
name_en: Rate limit
name_pt: Rate limit (limite de pedidos)
synonyms: [rate limiting, ratelimit, throttling, throttle, limite de requisições, limite de tentativas, limite de pedidos, brute force, força bruta]
app_safety: [S10, S07]
---

## For the skill

### Read in the inventory

- `terms[rate-limit].facts.libraries`, `facts.limitedFiles`,
  `facts.sensitiveRoutes`.
- `rateLimit.hits[]`: where the limiter is created and used.
- The evidence of a `missing` status lists login routes and paid AI calls.

### By status

- `found`: point at the limiter and say what it limits (window and number, if
  visible). Check that the login and AI routes actually use it.
- `missing`: list the routes and calls with file:line. Explain the two risks:
  guessing passwords or codes, and a bill that grows when someone repeats a
  paid AI call. Point to app-safety S10.
- `outside-code`: Supabase or Firebase already limits its own login; paid calls
  of their own still need a limit.
- `not-applicable`: nothing paid and no login of its own.

### Next step

"Add a rate limit of <N> requests per <minutes> per IP and per user to <routes>,
using <express-rate-limit | @upstash/ratelimit | slowapi>."

## EN

### What it is

A rate limit caps how many requests one person (or IP) can make in a period:
5 login attempts per 15 minutes, 20 AI messages per hour. Past the limit, the
app answers "too many requests" (HTTP 429).

### Analogy

The turnstile that lets five people through per minute. It does not judge who
is good or bad; it just keeps a crowd from rushing in.

### Real example

In Express: `rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 })` on the login
route. In Next.js with Upstash:
`new Ratelimit({ limiter: Ratelimit.slidingWindow(20, "1 h") })` before calling
OpenAI.

### Common mistake

A chat with a paid AI behind it and no limit. One script repeating the request
all night turns into a huge bill. Another: a 6-digit code that can be tried a
million times.

### Doing it well

- Limit login, sign-up, password reset, codes and coupons, and every paid call.
- Count per user when signed in, per IP when not.
- In serverless hosting (Vercel, Netlify), memory resets: keep the counter in
  Redis (Upstash) or similar.
- Set a spending cap at the AI provider too.

## PT

### O que é

Rate limit é o limite de quantos pedidos uma pessoa (ou um IP) pode fazer num
período: 5 tentativas de login a cada 15 minutos, 20 mensagens de IA por hora.
Passou do limite, o app responde "pedidos demais" (HTTP 429).

### Analogia

A catraca que deixa passar 5 pessoas por minuto. Ela não julga quem é bom ou
mau; só impede que a multidão entre de uma vez.

### Exemplo real

No Express: `rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 })` na rota de
login. No Next.js com Upstash:
`new Ratelimit({ limiter: Ratelimit.slidingWindow(20, "1 h") })` antes de
chamar a OpenAI.

### Erro comum

Um chat com IA paga por trás e sem limite. Um script repetindo o pedido a noite
toda vira uma conta enorme. Outro: um código de 6 dígitos que pode ser tentado
um milhão de vezes.

### Como fazer bem feito

- Limite login, cadastro, troca de senha, códigos e cupons, e toda chamada paga.
- Conte por usuário quando ele está logado, por IP quando não está.
- Em hospedagem serverless (Vercel, Netlify), a memória zera: guarde o contador
  no Redis (Upstash) ou parecido.
- Defina também um teto de gastos no provedor de IA.
