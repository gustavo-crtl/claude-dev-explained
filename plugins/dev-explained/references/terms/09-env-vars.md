---
id: env-vars
number: 9
group: security
kind: risk
name_en: Environment variables
name_pt: Variáveis de ambiente
synonyms: [env, .env, env vars, environment variable, variável de ambiente, variaveis de ambiente, secrets, segredos, chaves, api key, keys, dotenv]
app_safety: [S03, S13]
---

## For the skill

### Read in the inventory

- `terms[env-vars].facts`: `count`, `public`, `secret`, `publicSecrets`,
  `exampleFile`, `envIgnored`.
- `env.variables[]`: `references` (file, line, side), `readInClientCode`,
  `publicByDesign` (the Supabase anon key is public by design).
- Never read real `.env` files and never print a value. Names only.

### By status

- `found`: list a few names, split into public (prefix like `NEXT_PUBLIC_`,
  `VITE_`) and secret. Point at where one secret is read on the server.
- `partial`: name the problem: a secret with a public prefix (it ends up in the
  browser, app-safety S03) or `.env` missing from `.gitignore` (S13).
- `missing`: the app uses services but reads no variable, so keys are probably
  written in the code. Suggest checking with app-safety S03 and S13.
- `not-applicable`: no keys or settings.

### Next step

"Move every key and URL that is written in my code into environment variables,
create a .env.example with the names only, and make sure .env is in .gitignore."

## EN

### What it is

Environment variables are settings that live outside the code: API keys,
database URLs, the site address. Locally they sit in a `.env` file; in
production, in the hosting dashboard. The code reads them by name, such as
`process.env.STRIPE_SECRET_KEY`.

### Analogy

The keys of the house kept in a key box, not taped to the front door. The door
(the code) can be public; the keys are not.

### Real example

`.env.example` (committed) lists `DATABASE_URL=` and `OPENAI_API_KEY=` with no
values. `.env` (never committed) holds the real values. The server reads
`process.env.OPENAI_API_KEY`.

### Common mistake

Giving a secret a public prefix (`NEXT_PUBLIC_OPENAI_API_KEY`,
`VITE_STRIPE_SECRET`). The framework copies it into the browser bundle. Another
one: committing `.env` to GitHub.

### Doing it well

- Public prefixes (`NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, `EXPO_PUBLIC_`) only for
  values that may be seen by anyone.
- `.env` in `.gitignore`; a `.env.example` with names only.
- One set of values per environment (development, staging, production).
- If a key leaked, revoke it at the provider; deleting the file is not enough.

## PT

### O que é

Variáveis de ambiente são configurações que ficam fora do código: chaves de
API, endereço do banco, URL do site. No seu computador elas ficam num arquivo
`.env`; em produção, no painel da hospedagem. O código lê pelo nome, como
`process.env.STRIPE_SECRET_KEY`.

### Analogia

As chaves da casa guardadas num chaveiro, não coladas na porta. A porta (o
código) pode ser pública; as chaves, não.

### Exemplo real

O `.env.example` (vai para o Git) lista `DATABASE_URL=` e `OPENAI_API_KEY=` sem
valores. O `.env` (nunca vai para o Git) guarda os valores reais. O servidor lê
`process.env.OPENAI_API_KEY`.

### Erro comum

Dar um prefixo público a um segredo (`NEXT_PUBLIC_OPENAI_API_KEY`,
`VITE_STRIPE_SECRET`). O framework copia o valor para o navegador. Outro erro:
mandar o `.env` para o GitHub.

### Como fazer bem feito

- Prefixos públicos (`NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, `EXPO_PUBLIC_`) só
  para valores que qualquer pessoa pode ver.
- `.env` no `.gitignore`; um `.env.example` só com os nomes.
- Um conjunto de valores por ambiente (desenvolvimento, homologação, produção).
- Se uma chave vazou, revogue no provedor; apagar o arquivo não basta.
