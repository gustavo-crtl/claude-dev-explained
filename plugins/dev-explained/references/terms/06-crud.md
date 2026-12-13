---
id: crud
number: 6
group: how-a-site-works
kind: base
name_en: CRUD
name_pt: CRUD
synonyms: [create read update delete, criar ler atualizar apagar, operações do banco]
app_safety: [S02, S09]
---

## For the skill

### Read in the inventory

- `terms[crud].facts.matrix`: table × create/read/update/delete counts.
- `database.calls[]` for the file and line of each operation, its `side`, and
  `passesBody` (the whole request body saved as is).

### By status

- `found`: show the matrix as a small table (only tables with at least one
  operation). Point at one example of each letter that exists. If an update or
  insert passes the whole request body (`passesBody`), mention app-safety S09.
- `partial`: there is a database but the script could not read the calls
  (another library or raw queries). Say so and search with Grep if asked.
- `not-applicable`: no database.

### Next step

"For each table of my project, show where it is created, read, updated and
deleted, and whether each operation checks that the record belongs to the user."

## EN

### What it is

CRUD is the four things an app does with data: Create, Read, Update and Delete.
Almost every screen is one of these four over one table.

### Analogy

A contact list in your phone: you add a contact, look it up, edit the number
and delete it. Those four actions are the CRUD of contacts.

### Real example

In Supabase: `supabase.from("posts").insert(...)` (create),
`.select()` (read), `.update(...)` (update), `.delete()` (delete). In SQL:
`INSERT`, `SELECT`, `UPDATE`, `DELETE`.

### Common mistake

Updating with whatever the form sent, all fields at once. A user adds
`"role": "admin"` to the request and becomes an admin (app-safety check S09).

### Doing it well

- Write and update only the fields the screen should change.
- Before update or delete, check the record belongs to the user.
- Prefer "soft delete" (a `deleted_at` column) for data you may need back.
- Validate the data before create and update.

## PT

### O que é

CRUD são as quatro coisas que um app faz com dados: criar (Create), ler (Read),
atualizar (Update) e apagar (Delete). Quase toda tela é uma dessas quatro sobre
uma tabela.

### Analogia

A agenda do celular: você adiciona um contato, procura, edita o número e apaga.
Essas quatro ações são o CRUD dos contatos.

### Exemplo real

No Supabase: `supabase.from("posts").insert(...)` (criar), `.select()` (ler),
`.update(...)` (atualizar), `.delete()` (apagar). Em SQL: `INSERT`, `SELECT`,
`UPDATE`, `DELETE`.

### Erro comum

Atualizar com tudo o que o formulário mandou, todos os campos de uma vez. O
usuário acrescenta `"role": "admin"` no pedido e vira administrador (falha S09
do app-safety).

### Como fazer bem feito

- Grave e atualize só os campos que a tela deve mudar.
- Antes de atualizar ou apagar, confira se o registro é do usuário.
- Prefira "apagar sem apagar" (uma coluna `deleted_at`) para dados que podem
  voltar.
- Valide os dados antes de criar e atualizar.
