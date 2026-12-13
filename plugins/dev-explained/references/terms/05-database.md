---
id: database
number: 5
group: how-a-site-works
kind: base
name_en: Database
name_pt: Banco de dados
synonyms: [db, banco, database, bd, tabela, tabelas, tables, postgres, supabase, firestore, mongodb, sql]
app_safety: [S14]
---

## For the skill

### Read in the inventory

- `terms[database].facts.service`, `facts.libraries`, `facts.tables`.
- `database.schema.tables[]`: name, file and line of each table.
- `database.calls[]`: where the code reads and writes, and from which `side`.

### By status

- `found`: name the database (Supabase Postgres, Firestore, Postgres via `pg`,
  Prisma, SQLAlchemy), list the tables (at most 8) and point at the file that
  defines them. If calls come from `side: client`, say the browser talks to the
  database directly, so RLS or the Firebase rules are the only lock.
- `not-applicable`: nothing is saved. Say where data would go when needed.

### Next step

"Draw the tables of my database with their columns and say which ones hold
personal data."

## EN

### What it is

The database is where the app keeps what must last: users, orders, posts. It is
organized in tables (Postgres, MySQL) or collections (Firestore, MongoDB).

### Analogy

The restaurant's stockroom with labeled shelves. Each shelf (table) holds one
kind of thing, and each box (row) is one item.

### Real example

A `profiles` table with `id`, `name` and `plan`, and an `orders` table with
`id`, `user_id`, `total` and `status`. In Supabase they are created in
`supabase/migrations/*.sql`; in Firestore they are collections such as
`users/{uid}`.

### Common mistake

Letting the browser read and write the database with no rule. With Supabase,
that means tables without RLS; with Firebase, rules like
`allow read, write: if true`.

### Doing it well

- Only the back-end, or rules like RLS, decide who reads each row.
- Keep the structure in files (migrations), not only in the dashboard.
- Save only the personal data you really need.
- Make backups and test restoring one at least once.

## PT

### O que é

O banco de dados é onde o app guarda o que precisa durar: usuários, pedidos,
posts. Ele é organizado em tabelas (Postgres, MySQL) ou coleções (Firestore,
MongoDB).

### Analogia

O estoque do restaurante, com prateleiras etiquetadas. Cada prateleira
(tabela) guarda um tipo de coisa, e cada caixa (linha) é um item.

### Exemplo real

Uma tabela `profiles` com `id`, `name` e `plan`, e uma tabela `orders` com
`id`, `user_id`, `total` e `status`. No Supabase elas são criadas em
`supabase/migrations/*.sql`; no Firestore são coleções como `users/{uid}`.

### Erro comum

Deixar o navegador ler e escrever no banco sem regra. No Supabase, isso são
tabelas sem RLS; no Firebase, regras como `allow read, write: if true`.

### Como fazer bem feito

- Só o back-end, ou regras como o RLS, decidem quem lê cada linha.
- Guarde a estrutura em arquivos (migrations), não só no painel.
- Guarde só os dados pessoais que você realmente usa.
- Faça backup e teste restaurar pelo menos uma vez.
