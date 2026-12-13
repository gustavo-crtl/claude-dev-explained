---
id: deploy
number: 16
group: going-live
kind: base
name_en: Deploy
name_pt: Deploy
synonyms: [deployment, publicar, publicação, ir ao ar, colocar no ar, hospedagem, hosting, vercel, netlify, cloudflare, fly, docker, ci, cd, ci/cd, github actions]
app_safety: [S03, S13]
---

## For the skill

### Read in the inventory

- `deploy.configs[]` (file and host), `deploy.workflows[]` (GitHub Actions),
  `deploy.scripts[]` (package.json scripts like `deploy`).
- `terms[deploy].facts.hosts`.

### By status

- `found`: name the host and point at the file that configures it. If there is
  a workflow, say what triggers it (push to which branch).
- `outside-code`: no deploy file. Many hosts (Vercel, Netlify, Lovable,
  Cloudflare Pages) are set up only in the dashboard, connected to GitHub.
  Ask where the site is hosted; if it is not live yet, suggest a host that fits
  the stack.

### Next step

"Tell me which host fits my stack, what it needs (build command, environment
variables), and what to check before the first deploy."

## EN

### What it is

Deploy is the act of putting a version of your app on a server, where anyone
can open it. It usually means: build the code, upload it, set the environment
variables and switch the traffic to the new version.

### Analogy

Opening the restaurant's doors after the kitchen is ready. Cooking at home
(your computer) is not serving customers.

### Real example

The project is connected to Vercel: every push to `main` builds and publishes
it. Or a `fly.toml` plus a `Dockerfile`, published with `fly deploy`, or a
GitHub Actions workflow that runs the tests and then deploys.

### Common mistake

Deploying by hand from your computer with local files, including a `.env` with
test keys. Or forgetting to set the environment variables at the host, so the
site breaks only in production.

### Doing it well

- Deploy from Git (a push to `main`), never from loose files.
- Set the environment variables in the host's dashboard, one set per
  environment.
- Run the tests before deploying (a GitHub Actions workflow helps).
- Know how to go back to the previous version (see rollback).

## PT

### O que é

Deploy é colocar uma versão do seu app num servidor, onde qualquer pessoa
consegue abrir. Em geral significa: montar o código (build), enviar, configurar
as variáveis de ambiente e passar o tráfego para a nova versão.

### Analogia

Abrir as portas do restaurante depois que a cozinha está pronta. Cozinhar em
casa (no seu computador) não é atender clientes.

### Exemplo real

O projeto está ligado à Vercel: cada push na `main` monta e publica o site. Ou
um `fly.toml` com um `Dockerfile`, publicado com `fly deploy`, ou um workflow
do GitHub Actions que roda os testes e depois faz o deploy.

### Erro comum

Fazer deploy à mão a partir do computador, com arquivos locais, incluindo um
`.env` com chaves de teste. Ou esquecer de configurar as variáveis de ambiente
na hospedagem, e o site quebrar só em produção.

### Como fazer bem feito

- Faça deploy a partir do Git (um push na `main`), nunca de arquivos soltos.
- Configure as variáveis de ambiente no painel da hospedagem, um conjunto por
  ambiente.
- Rode os testes antes do deploy (um workflow do GitHub Actions ajuda).
- Saiba voltar para a versão anterior (veja rollback).
