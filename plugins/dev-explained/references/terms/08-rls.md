---
id: rls
number: 8
group: security
kind: risk
name_en: RLS (Row Level Security)
name_pt: RLS (segurança por linha)
synonyms: [row level security, row-level security, policies, policy, políticas, regras do supabase, firebase rules, firestore rules, regras do firebase, security rules]
app_safety: [S14]
---

## For the skill

### Read in the inventory

- `terms[rls].facts.engine`: Postgres RLS (Supabase) or Firebase security rules.
- `facts.tables` and `facts.withoutRls`; `database.schema.tables[]` with
  `rls`, `rlsLine` and `policies`.
- `database.firebaseRules[]` with `kind` `open`, `test-mode-expiry`,
  `auth-check`.

### By status

- `found`: say RLS is on in every table and point at one `enable row level
  security` line and one policy. Remind that RLS on with no policy blocks
  everything, which is safe but may break a screen.
- `partial`/`missing`: list the tables without RLS with file:line. Explain that
  the public (anon) key is in the browser, so anyone can read those tables.
  Point to app-safety S14 for the full check.
- `outside-code`: the tables were made in the Supabase dashboard (or the rules
  in the Firebase console). Say where to look: Supabase > Table editor >
  each table > RLS; Firebase > Firestore > Rules.
- `not-applicable`: only the server talks to the database, so the server code
  is the lock. Do not push RLS here.

### Next step

"Enable RLS on <tables> and write policies so each user reads and changes only
their own rows. Save it as a new migration."

## EN

### What it is

RLS (Row Level Security) is a Postgres feature, central in Supabase: rules in
the database itself that decide which rows each user can see or change. In
Firebase, the security rules play the same role.

### Analogy

Safe-deposit boxes in a bank. Everyone enters the same vault, but each key opens
only its own box.

### Real example

```sql
alter table orders enable row level security;
create policy "own orders" on orders
  for select using (auth.uid() = user_id);
```

With this, `supabase.from("orders").select()` from the browser returns only the
user's own orders.

### Common mistake

Creating tables in Supabase and never turning RLS on. The anon key is public by
design, so anyone with it can read the whole table.

### Doing it well

- Turn RLS on in every table, then add one policy per action (select, insert,
  update, delete).
- Compare with `auth.uid()`, never with a value the browser sends.
- Keep the policies in migrations, so they are reviewed and versioned.
- Use the service role key only on the server: it skips RLS.

## PT

### O que é

RLS (Row Level Security, segurança por linha) é um recurso do Postgres, central
no Supabase: regras no próprio banco que decidem quais linhas cada usuário pode
ver ou mudar. No Firebase, as regras de segurança fazem o mesmo papel.

### Analogia

Os cofres de aluguel de um banco. Todo mundo entra na mesma sala, mas cada chave
abre só a própria caixa.

### Exemplo real

```sql
alter table orders enable row level security;
create policy "own orders" on orders
  for select using (auth.uid() = user_id);
```

Com isso, `supabase.from("orders").select()` no navegador devolve só os pedidos
do próprio usuário.

### Erro comum

Criar tabelas no Supabase e nunca ligar o RLS. A chave anon é pública por
natureza, então qualquer pessoa com ela lê a tabela inteira.

### Como fazer bem feito

- Ligue o RLS em todas as tabelas e crie uma política por ação (select,
  insert, update, delete).
- Compare com `auth.uid()`, nunca com um valor que o navegador manda.
- Guarde as políticas em migrations, para revisar e ter histórico.
- Use a chave service role só no servidor: ela ignora o RLS.
