---
id: middleware
number: 10
group: security
kind: base
name_en: Middleware
name_pt: Middleware
synonyms: [middlewares, interceptor, guard, dependency, depends, middleware.ts]
app_safety: [S01]
---

## For the skill

### Read in the inventory

- `middleware[]` (Next.js `middleware.ts`): `matchers`, `authSignals`,
  `coversEverything`.
- `express.globalMiddlewares[]`, `routes[].routerMiddlewares` (Express),
  `routes[].dependencies` (FastAPI `Depends`).
- `terms[middleware].facts.notCovered`: API routes outside the matcher.

### By status

- `found`: point at the middleware and say what it does (login check, JSON
  parsing, logging). For Next.js, show the matcher and list the API routes it
  does not cover (`notCovered`); each of those must check login on its own.
- `missing`: every route repeats its own check. Suggest one middleware or
  dependency so a new route cannot forget it.
- `not-applicable`: few or no routes.

### Next step

"Create a middleware that checks login for <paths>, and list the routes that
would still be outside it."

## EN

### What it is

A middleware is code that runs before (or after) your routes, on every request
it covers. It is used for things every route needs: check login, read JSON,
write a log line, block too many requests.

### Analogy

The security desk in an office building. Everyone passes through it before
reaching any floor, so each office does not need its own guard.

### Real example

In Next.js, `middleware.ts` with `matcher: ["/admin/:path*"]` checks the session
before any admin page. In Express, `router.use(requireAuth)` protects every
route of that router. In FastAPI, `Depends(get_current_user)` does the same.

### Common mistake

Believing the middleware protects everything when its matcher covers only some
paths. A Next.js middleware for `/admin` does not protect `/api/admin`.

### Doing it well

- Keep it small and fast: it runs on every request.
- Check the matcher against the list of routes; protect API routes too.
- In Next.js, still check the user inside sensitive routes: the middleware is a
  first door, not the only one.
- Order matters in Express: `app.use(...)` before the routes it should cover.

## PT

### O que é

Um middleware é um código que roda antes (ou depois) das suas rotas, em todo
pedido que ele cobre. Serve para o que toda rota precisa: conferir login, ler o
JSON, gravar um log, barrar excesso de pedidos.

### Analogia

A portaria de um prédio comercial. Todo mundo passa por ela antes de chegar a
qualquer andar, então cada escritório não precisa de um segurança próprio.

### Exemplo real

No Next.js, `middleware.ts` com `matcher: ["/admin/:path*"]` confere a sessão
antes de qualquer página de admin. No Express, `router.use(requireAuth)` protege
todas as rotas daquele router. No FastAPI, `Depends(get_current_user)` faz o
mesmo.

### Erro comum

Achar que o middleware protege tudo, quando o matcher cobre só alguns caminhos.
Um middleware do Next.js para `/admin` não protege `/api/admin`.

### Como fazer bem feito

- Mantenha pequeno e rápido: ele roda em todo pedido.
- Compare o matcher com a lista de rotas; proteja as rotas de API também.
- No Next.js, confira o usuário também dentro das rotas sensíveis: o
  middleware é a primeira porta, não a única.
- No Express a ordem importa: `app.use(...)` antes das rotas que ele deve cobrir.
