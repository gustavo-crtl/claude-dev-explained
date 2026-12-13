---
id: api
number: 3
group: how-a-site-works
kind: base
name_en: API
name_pt: API
synonyms: [apis, rest, rest api, integração, integration, sdk, external api, api externa]
app_safety: [S03, S05, S10]
---

## For the skill

### Read in the inventory

- `terms[api].facts.ownApiRoutes`: the project's own API (see also `endpoint`).
- `facts.externalServices` and `facts.externalHosts`: APIs of other companies
  the project calls (Stripe, OpenAI, Resend, a public URL).
- `ai[]`: AI calls, and their `side` (a call from the browser exposes the key).

### By status

- `found`: separate the two meanings. "Your API" = the routes listed under
  endpoint. "APIs you use" = the services in `externalServices` and
  `externalHosts`, each with a file and line. If a paid service is called from
  `side: client`, say so and point to the app-safety check S03.
- `found` with only `backendService`: the app talks to the Supabase or Firebase
  API through its SDK.
- `not-applicable`: no API of its own and no other service.

### Next step

"List every external API my project calls, say which ones cost money per call,
and check that each key is only used on the server."

## EN

### What it is

An API (Application Programming Interface) is a door that one program opens for
another. It defines what you can ask ("give me the products", "charge R$ 50")
and what comes back. Your app can have its own API and also use APIs of other
companies.

### Analogy

The waiter. You do not walk into the kitchen; you order from the waiter, in the
format the menu allows, and the dish comes back.

### Real example

Your front-end asks your own API: `GET /api/products`. Your back-end, in turn,
uses the Stripe API to charge a card and the OpenAI API to answer a chat.

### Common mistake

Calling a paid API (OpenAI, Stripe) straight from the browser with the secret
key. Anyone can copy the key and use it on your bill.

### Doing it well

- Call paid APIs only from the back-end, with the key in an environment
  variable.
- Check what comes in: type, size, allowed values (a validation library such as
  Zod or Pydantic helps).
- Limit how often each user can call your API (see rate limit).
- Handle failures: the other company's API can be slow or down.

## PT

### O que é

Uma API (interface de programação de aplicações) é uma porta que um programa
abre para outro. Ela define o que dá para pedir ("me dá os produtos", "cobre
R$ 50") e o que volta. O seu app pode ter uma API própria e também usar APIs de
outras empresas.

### Analogia

O garçom. Você não entra na cozinha; você pede ao garçom, no formato que o
cardápio permite, e o prato volta.

### Exemplo real

O seu front-end pede à sua própria API: `GET /api/products`. O seu back-end,
por sua vez, usa a API do Stripe para cobrar o cartão e a API da OpenAI para
responder um chat.

### Erro comum

Chamar uma API paga (OpenAI, Stripe) direto do navegador com a chave secreta.
Qualquer pessoa copia a chave e usa na sua conta.

### Como fazer bem feito

- Chame APIs pagas só do back-end, com a chave numa variável de ambiente.
- Confira o que chega: tipo, tamanho, valores permitidos (uma biblioteca de
  validação, como Zod ou Pydantic, ajuda).
- Limite quantas vezes cada usuário chama a sua API (veja rate limit).
- Trate falhas: a API da outra empresa pode ficar lenta ou fora do ar.
