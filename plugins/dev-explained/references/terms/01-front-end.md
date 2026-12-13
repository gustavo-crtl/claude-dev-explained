---
id: front-end
number: 1
group: how-a-site-works
kind: base
name_en: Front-end
name_pt: Front-end
synonyms: [frontend, front end, client side, client-side, lado do cliente, interface, ui, tela, telas]
app_safety: [S03, S04, S08]
---

## For the skill

### Read in the inventory

- `terms[front-end].facts.frameworks` and `facts.clientFiles`.
- `files[]` with `side` `client` or `both`: pick 2 or 3 real examples (a page, a
  component, a file that talks to the back-end).
- `env.variables[].readInClientCode`: anything the browser reads is public.

### By status

- `found`: name the framework and point at a page and a component. Say that
  everything in these files reaches the visitor's browser, including any key.
- `not-applicable`: the project is back-end only. Say who shows the screens (a
  mobile app, another repository, a tool like Bubble), if the user knows.

### Next step

Request ready to paste: "List the files of my front-end that talk to the
back-end or to a database, and tell me if any of them holds a secret key."

## EN

### What it is

The front-end is the part of the app that runs in the visitor's browser: the
screens, buttons, forms and everything they see and click.

### Analogy

The dining room of a restaurant. Customers see the menu, the tables and the
waiters. They never enter the kitchen.

### Real example

In a Next.js shop, `app/page.tsx` draws the product list and
`components/Cart.tsx` draws the cart. Both run in the browser.

### Common mistake

Trusting the front-end. Anyone can open the browser tools and change what it
sends: the price, the user ID, "isPremium: true". A rule that matters (price,
permission, payment) must be checked again on the back-end.

### Doing it well

- Keep secret keys out: anything in front-end code is public.
- Treat every check in the screen as a convenience, never as protection.
- **Next.js:** mark only interactive components with `"use client"`; fetch data
  in server components.
- **React (Vite):** only `VITE_` variables reach the browser; never put a secret
  key in one.

## PT

### O que é

O front-end é a parte do app que roda no navegador de quem visita: as telas, os
botões, os formulários e tudo o que a pessoa vê e clica.

### Analogia

O salão de um restaurante. O cliente vê o cardápio, as mesas e os garçons. Ele
nunca entra na cozinha.

### Exemplo real

Numa loja em Next.js, `app/page.tsx` desenha a lista de produtos e
`components/Cart.tsx` desenha o carrinho. Os dois rodam no navegador.

### Erro comum

Confiar no front-end. Qualquer pessoa abre as ferramentas do navegador e muda o
que ele envia: o preço, o ID do usuário, "isPremium: true". Regra importante
(preço, permissão, pagamento) precisa ser conferida de novo no back-end.

### Como fazer bem feito

- Não coloque chaves secretas: tudo o que está no front-end é público.
- Trate cada verificação na tela como conforto, nunca como proteção.
- **Next.js:** use `"use client"` só nos componentes interativos; busque os
  dados nos componentes de servidor.
- **React (Vite):** só as variáveis `VITE_` chegam ao navegador; nunca ponha
  uma chave secreta nelas.
