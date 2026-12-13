---
id: back-end
number: 2
group: how-a-site-works
kind: base
name_en: Back-end
name_pt: Back-end
synonyms: [backend, back end, server, servidor, server side, server-side, lado do servidor]
app_safety: [S01, S04, S08]
---

## For the skill

### Read in the inventory

- `terms[back-end].facts.serverFiles` and `facts.backendService`.
- `files[]` with `side` `server`: API routes, server actions, database helpers.
- `stacks[]`: Express, FastAPI or Next.js route handlers mean a server of its own.

### By status

- `found` with server files: point at the folder or files that run on the server
  and one route as an example.
- `found` with `backendService` and no server files: say "Supabase (or
  Firebase) is your back-end". Explain that the rules then live in RLS or in
  the Firebase rules, because there is no server of its own to check things.
- `not-applicable`: front-end only. Say that anything secret needs a back-end
  (or a service like Supabase) before going live.

### Next step

"Show me which rules of my app (price, permission, payment) are checked only in
the front-end and should move to the back-end."

## EN

### What it is

The back-end is the part that runs on a server, out of the visitor's reach. It
keeps the secrets, talks to the database and decides what each person may do.

### Analogy

The kitchen of the restaurant. The customer only sees the plate arrive. The
recipes, the stock and the cash register stay inside.

### Real example

In Next.js, `app/api/checkout/route.ts` runs on the server: it reads the price
from the database and creates the payment with the secret Stripe key. In
Express, the files in `routes/` play the same role.

### Common mistake

Having no back-end at all and calling paid services straight from the browser.
Or having one, but letting it accept whatever the front-end sends (price,
user ID, role) without checking.

### Doing it well

- Every important decision happens here: who the user is, what they may see,
  how much they pay.
- Secrets live only in back-end environment variables.
- **Supabase/Firebase without a server:** the back-end is the service, so the
  protection is in RLS or in the security rules.
- **Express/FastAPI:** group routes by subject and put the login check in a
  middleware or dependency.

## PT

### O que é

O back-end é a parte que roda num servidor, fora do alcance de quem visita. Ele
guarda os segredos, conversa com o banco de dados e decide o que cada pessoa
pode fazer.

### Analogia

A cozinha do restaurante. O cliente só vê o prato chegar. As receitas, o
estoque e o caixa ficam lá dentro.

### Exemplo real

No Next.js, `app/api/checkout/route.ts` roda no servidor: ele lê o preço no
banco e cria o pagamento com a chave secreta do Stripe. No Express, os arquivos
de `routes/` fazem o mesmo papel.

### Erro comum

Não ter back-end e chamar serviços pagos direto do navegador. Ou ter, mas
aceitar tudo o que o front-end manda (preço, ID do usuário, cargo) sem
conferir.

### Como fazer bem feito

- Toda decisão importante acontece aqui: quem é o usuário, o que ele pode ver,
  quanto ele paga.
- Segredos ficam só nas variáveis de ambiente do back-end.
- **Supabase/Firebase sem servidor próprio:** o back-end é o serviço, então a
  proteção fica no RLS ou nas regras de segurança.
- **Express/FastAPI:** agrupe as rotas por assunto e ponha a checagem de login
  num middleware ou numa dependência.
