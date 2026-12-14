---
id: authentication
number: 7
group: security
kind: risk
name_en: Authentication
name_pt: Autenticação
synonyms: [auth, login, sign in, sign-in, signin, entrar, cadastro, sign up, senha, password, jwt, session, sessão, autenticacao]
app_safety: [S01, S02, S08, S10]
---

## For the skill

### Read in the inventory

- `terms[authentication].facts.providers`: Supabase Auth, Auth.js, Clerk,
  Firebase Auth, JWT, Passport, FastAPI security, password hashing.
- `facts.protectedRoutes`, `facts.apiRoutes`, `facts.unprotectedWriteRoutes`.
- `routes[].authSignals`, `middleware`, `database.firebaseRules` (`auth-check`).

### By status

- `found`: name the provider and point at where the user is read (one line).
  Say how many API routes check the user. Then explain the second half:
  authentication says who the user is; checking what they may do
  (authorization) is a separate step, covered by app-safety S01, S02 and S08.
  Keep `found` even when a logged-in user can do too much (read another user's
  order, send a role at sign-up, reach an admin route as a plain user): that is
  authorization. Mention it in one sentence with file:line and point to
  app-safety S01, S02 or S09, without changing the status.
- `partial`: only when `unprotectedWriteRoutes` is not empty. List those
  routes with file:line: they change data without asking who is calling.
- `missing`: the app changes data but has no login. Recommend a provider for
  the stack instead of a custom password table.
- `not-applicable`: no data that belongs to a user.

### Next step

"Add login checks to these routes: <routes>. Use <provider> and return 401 when
there is no user."

## EN

### What it is

Authentication is how the app knows who the user is: login with email and
password, a magic link, Google, and so on. After login, each request carries a
proof (a session cookie or a token) that the back-end checks.

### Analogy

The wristband at a festival. You show your ID once at the entrance; after that,
the wristband proves who you are at every stage.

### Real example

With Supabase, `supabase.auth.getUser()` on the server returns the signed-in
user. With Express and JWT, a `requireAuth` middleware reads the token and puts
the user in `req.user`.

### Common mistake

Hiding the button in the screen but leaving the route open. Or trusting a user
ID sent by the front-end instead of the one from the session.

### Doing it well

- Use a provider (Supabase Auth, Clerk, Auth.js, Firebase Auth) instead of
  writing your own password system.
- Read the user on the server, from the session, in every route that needs it.
- After "who are you", check "may you do this": owner of the record, admin role,
  paid plan.
- If you store passwords yourself, use bcrypt or argon2, never plain text.

## PT

### O que é

Autenticação é como o app sabe quem é o usuário: login com e-mail e senha, link
mágico, Google e outros. Depois do login, cada pedido leva uma prova (um cookie
de sessão ou um token) que o back-end confere.

### Analogia

A pulseira de um festival. Você mostra o documento uma vez na entrada; depois, a
pulseira prova quem você é em todos os palcos.

### Exemplo real

Com Supabase, `supabase.auth.getUser()` no servidor devolve o usuário logado.
Com Express e JWT, um middleware `requireAuth` lê o token e põe o usuário em
`req.user`.

### Erro comum

Esconder o botão na tela, mas deixar a rota aberta. Ou confiar no ID de
usuário mandado pelo front-end, em vez do que vem da sessão.

### Como fazer bem feito

- Use um provedor (Supabase Auth, Clerk, Auth.js, Firebase Auth) em vez de
  escrever o seu próprio sistema de senhas.
- Leia o usuário no servidor, pela sessão, em toda rota que precisa dele.
- Depois de "quem é você", confira "você pode fazer isso": dono do registro,
  cargo de admin, plano pago.
- Se guardar senhas, use bcrypt ou argon2, nunca texto puro.
