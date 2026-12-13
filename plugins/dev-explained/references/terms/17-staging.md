---
id: staging
number: 17
group: going-live
kind: improvement
name_en: Staging (pre-production)
name_pt: Staging e homologação
synonyms: [homologação, homologacao, homolog, hml, pre-production, pré-produção, preview, ambiente de teste, test environment, qa, stage]
app_safety: []
---

## For the skill

### Read in the inventory

- `staging[]`: each signal with its file or branch (env file name, workflow
  environment, Firebase alias, Cloudflare environments, `develop` branch).
- `terms[staging].facts.hosts`.

### By status

- `found`: point at each signal and explain how a change reaches staging before
  production.
- `outside-code`: nothing in the code. Many hosts create a preview per branch or
  pull request (Vercel, Netlify, Cloudflare Pages). Say where to check for the
  detected host. Staging and homologação are the same idea: explain them
  together, without treating them as two things.

### Next step

"Set up a staging environment for my project on <host>: its own database and
keys, deployed from the <develop> branch."

## EN

### What it is

Staging (in Brazil, "homologação") is a copy of the app, as close as possible to
production, where changes are tested before real users see them. It has its own
database and its own keys, so tests never touch real data or real payments.

### Analogy

The dress rehearsal of a play: same stage, same costumes, no audience. Mistakes
there cost nothing.

### Real example

A push to `develop` deploys to `staging.mysite.com`, with test Stripe keys and
a separate database. When it works, `develop` is merged into `main` and goes to
production. On Vercel, every pull request also gets a preview URL.

### Common mistake

Pointing staging at the production database "just to test". A test deletes real
data or charges a real card.

### Doing it well

- Separate database, keys and webhooks for staging.
- Same code path as production: the only difference is the configuration.
- Use preview deploys for each pull request when the host offers them.
- Fake or anonymized data in staging, never a raw copy of real customers.

## PT

### O que é

Staging, ou homologação, é uma cópia do app, o mais parecida possível com a
produção, onde as mudanças são testadas antes de os usuários reais verem. Ela
tem banco e chaves próprios, então os testes nunca mexem em dados reais nem em
pagamentos reais.

### Analogia

O ensaio geral de uma peça: mesmo palco, mesmo figurino, sem plateia. Errar ali
não custa nada.

### Exemplo real

Um push na `develop` publica em `staging.meusite.com`, com chaves de teste do
Stripe e um banco separado. Quando funciona, a `develop` é juntada na `main` e
vai para produção. Na Vercel, cada pull request também ganha uma URL de prévia.

### Erro comum

Apontar a homologação para o banco de produção "só para testar". Um teste apaga
dados reais ou cobra um cartão de verdade.

### Como fazer bem feito

- Banco, chaves e webhooks separados para a homologação.
- O mesmo caminho de código da produção: só a configuração muda.
- Use deploy de prévia por pull request quando a hospedagem oferece.
- Dados falsos ou anonimizados na homologação, nunca uma cópia crua dos
  clientes reais.
