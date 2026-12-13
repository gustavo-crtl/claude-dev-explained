---
id: rollback
number: 19
group: going-live
kind: improvement
name_en: Rollback
name_pt: Rollback
synonyms: [roll back, reverter, voltar versão, desfazer deploy, revert, undo, down migration, downgrade]
app_safety: []
---

## For the skill

### Read in the inventory

- `migrations.down[]` (Knex `down`, Alembic `downgrade`, `.down.sql` files).
- `git.tags[]`: tagged versions are easy points to return to.
- `terms[rollback].facts.hosts`.

### By status

- `found`: point at the down migrations or tags. Explain that code and database
  roll back separately.
- `outside-code`: rolling back the code is done at the host. Say where for the
  detected host: Vercel > Deployments > Promote/Instant Rollback; Netlify >
  Deploys > Publish deploy; Cloudflare > Deployments > Rollback;
  Fly.io > `fly releases` and deploy an earlier image; Firebase Hosting >
  release history > Rollback. With no host detected, explain `git revert`.

### Next step

"Write down the steps to roll back my app on <host> and to undo the last
database migration, so I have them ready before the next deploy."

## EN

### What it is

Rollback is going back to the previous version when a deploy breaks something.
For code, it means publishing the last version that worked. For the database,
it means undoing a migration, which is harder because data may have changed.

### Analogy

The "undo" button, used on the whole site at once. It only works if you kept
the previous version.

### Real example

On Vercel, any earlier deployment can be promoted back to production in one
click. In Git, `git revert <commit>` creates a new commit that undoes a change.
With Knex, `knex migrate:rollback` runs the `down` of the last migration.

### Common mistake

Discovering in the middle of an outage that nobody knows how to go back. Or
rolling back the code but not the database, so the old code meets a new
structure.

### Doing it well

- Know the rollback path of your host before you need it.
- Tag releases in Git (`v1.2.0`) so earlier versions are easy to find.
- Prefer database changes that the old code also accepts (add before remove).
- After a rollback, find the cause before trying again.

## PT

### O que é

Rollback é voltar para a versão anterior quando um deploy quebra algo. No
código, é publicar a última versão que funcionava. No banco, é desfazer uma
migration, o que é mais difícil porque os dados podem ter mudado.

### Analogia

O botão "desfazer", usado no site inteiro de uma vez. Só funciona se você
guardou a versão anterior.

### Exemplo real

Na Vercel, qualquer deploy anterior volta para produção com um clique. No Git,
`git revert <commit>` cria um commit novo que desfaz uma mudança. No Knex,
`knex migrate:rollback` roda o `down` da última migration.

### Erro comum

Descobrir no meio de uma pane que ninguém sabe como voltar. Ou voltar o código
e não o banco, e o código antigo encontrar uma estrutura nova.

### Como fazer bem feito

- Saiba o caminho de rollback da sua hospedagem antes de precisar.
- Marque as versões no Git (`v1.2.0`) para achar as anteriores com facilidade.
- Prefira mudanças no banco que o código antigo também aceita (adicione antes
  de remover).
- Depois de um rollback, ache a causa antes de tentar de novo.
