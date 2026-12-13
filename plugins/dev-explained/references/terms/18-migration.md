---
id: migration
number: 18
group: going-live
kind: base
name_en: Migration
name_pt: Migration
synonyms: [migrations, migração, migracao, migrações, schema change, mudança no banco, prisma migrate, alembic, knex migrate, drizzle]
app_safety: [S14]
---

## For the skill

### Read in the inventory

- `migrations.tools[]` (tool, count, first and last file), `migrations.configs`.
- `database.schema.tables[]` and `facts.tools`, `facts.total`.

### By status

- `found`: name the tool, the number of migrations and the first and last file.
  Explain that the order of the file names is the order they run.
- `missing`: the structure lives in one schema file or is changed by hand.
  Suggest the migration tool of the stack.
- `outside-code`: the tables were made in the Supabase dashboard. Suggest
  `supabase db pull` to bring them into migrations.
- `not-applicable`: Firestore has no fixed tables, or there is no database.

### Next step

"Set up migrations for my database with <tool>, create the first one from the
current structure, and show me how to add a column with a new migration."

## EN

### What it is

A migration is a file that describes one change to the database structure:
create a table, add a column, turn on RLS. Migrations are numbered or dated and
run in order, so any copy of the database (yours, staging, production) ends up
with the same structure.

### Analogy

The renovation log of a house: "1. build the kitchen. 2. add a window. 3. move
the door". Follow the log in order and any lot gets the same house.

### Real example

`supabase/migrations/20261201000000_init.sql` creates the tables;
`20261205000000_add_plan.sql` adds the `plan` column. With Prisma, each change
becomes a folder in `prisma/migrations/`; with Knex, a file with `up` and
`down`.

### Common mistake

Changing the tables by hand in the dashboard of production. Staging and your
computer drift apart, and nobody knows what changed or when.

### Doing it well

- Every structure change is a new migration; never edit one that already ran.
- Commit migrations with the code that needs them.
- Run them in staging before production, ideally in the deploy itself.
- For risky changes (drop a column), go in steps: stop using it, then remove it.

## PT

### O que é

Uma migration é um arquivo que descreve uma mudança na estrutura do banco:
criar tabela, adicionar coluna, ligar o RLS. As migrations são numeradas ou
datadas e rodam em ordem, então qualquer cópia do banco (a sua, a homologação,
a produção) fica com a mesma estrutura.

### Analogia

O diário de reforma de uma casa: "1. construir a cozinha. 2. abrir uma janela.
3. mudar a porta". Seguindo o diário em ordem, qualquer terreno vira a mesma
casa.

### Exemplo real

`supabase/migrations/20261201000000_init.sql` cria as tabelas;
`20261205000000_add_plan.sql` adiciona a coluna `plan`. No Prisma, cada mudança
vira uma pasta em `prisma/migrations/`; no Knex, um arquivo com `up` e `down`.

### Erro comum

Mudar as tabelas à mão no painel da produção. A homologação e o seu computador
ficam diferentes, e ninguém sabe o que mudou nem quando.

### Como fazer bem feito

- Toda mudança de estrutura é uma migration nova; nunca edite uma que já rodou.
- Faça commit das migrations junto com o código que precisa delas.
- Rode na homologação antes da produção, de preferência no próprio deploy.
- Em mudanças arriscadas (apagar coluna), vá por etapas: pare de usar, depois
  remova.
