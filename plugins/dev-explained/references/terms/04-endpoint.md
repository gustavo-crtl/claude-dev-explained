---
id: endpoint
number: 4
group: how-a-site-works
kind: base
name_en: Endpoint
name_pt: Endpoint
synonyms: [endpoints, route, routes, rota, rotas, api route, url da api]
app_safety: [S01, S02, S05]
---

## For the skill

### Read in the inventory

- `routes[]` with `kind` `api` or `action`: `method`, `fullPath`, `file`, `line`.
- `authSignals`, `middleware.coverage`, `routerMiddlewares`, `dependencies`:
  whether each endpoint checks who is calling.
- `terms[endpoint].facts.count` and `facts.pages` (pages are not endpoints).

### By status

- `found`: show a short table (method, path, file:line), at most 8 rows, and say
  how many there are in total. Mark the ones that change data (POST, PUT,
  PATCH, DELETE) and say which ones check login.
- `not-applicable` with Supabase or Firebase: the app uses the endpoints the
  service provides; protection is in RLS or the rules.
- `not-applicable` otherwise: no API routes.

### Next step

"For each endpoint of my project that changes data, check that it confirms who
the user is and that the user owns the record being changed."

## EN

### What it is

An endpoint is one address of an API: a method plus a path, such as
`POST /api/orders`. Each endpoint does one job.

### Analogy

Each window at a bank branch. One is for deposits, another for withdrawals. You
go to the right window with the right paper.

### Real example

`GET /api/orders/42` returns order 42. `POST /api/orders` creates an order.
`DELETE /api/products/7` removes product 7. In Next.js they live in
`app/api/.../route.ts`; in Express, in `router.get(...)` and `router.post(...)`.

### Common mistake

An endpoint that returns or changes a record using only the ID in the URL.
Whoever changes 42 to 43 sees someone else's order (app-safety check S02).

### Doing it well

- One job per endpoint, with a clear name.
- GET only reads; POST, PUT, PATCH and DELETE change data and need login.
- Check that the record belongs to the user, not only that the user is signed in.
- Validate the body of the request before using it.

## PT

### O que é

Um endpoint é um endereço de uma API: um método mais um caminho, como
`POST /api/orders`. Cada endpoint faz um trabalho.

### Analogia

Cada guichê de uma agência bancária. Um é de depósito, outro de saque. Você vai
ao guichê certo com o papel certo.

### Exemplo real

`GET /api/orders/42` devolve o pedido 42. `POST /api/orders` cria um pedido.
`DELETE /api/products/7` apaga o produto 7. No Next.js eles ficam em
`app/api/.../route.ts`; no Express, em `router.get(...)` e `router.post(...)`.

### Erro comum

Um endpoint que devolve ou muda um registro só pelo ID da URL. Quem troca 42
por 43 vê o pedido de outra pessoa (falha S02 do app-safety).

### Como fazer bem feito

- Um trabalho por endpoint, com nome claro.
- GET só lê; POST, PUT, PATCH e DELETE mudam dados e precisam de login.
- Confira se o registro é do usuário, não só se ele está logado.
- Valide o corpo do pedido antes de usar.
