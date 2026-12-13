# As 21 palavras que todo iniciante precisa entender

Glossário do [dev-explained](../README.md). Cada termo traz o que é, uma analogia, um exemplo real, o erro comum e como fazer bem feito. O plugin explica os mesmos termos com os arquivos do seu próprio projeto.

Staging e homologação são explicados juntos: 20 verbetes para 21 palavras.

> Gerado a partir de `plugins/dev-explained/references/terms/`. Não edite à mão.

## Sumário

- **1. Como um site funciona:** [Front-end](#1-front-end), [Back-end](#2-back-end), [API](#3-api), [Endpoint](#4-endpoint), [Banco de dados](#5-banco-de-dados), [CRUD](#6-crud)
- **2. Segurança:** [Autenticação](#7-autenticação), [RLS (segurança por linha)](#8-rls-segurança-por-linha), [Variáveis de ambiente](#9-variáveis-de-ambiente), [Middleware](#10-middleware), [Rate limit (limite de pedidos)](#11-rate-limit-limite-de-pedidos)
- **3. Velocidade e integrações:** [Cache](#12-cache), [Webhook](#13-webhook)
- **4. Ir ao ar:** [Git](#14-git), [Branch](#15-branch), [Deploy](#16-deploy), [Staging e homologação](#17-staging-e-homologação), [Migration](#18-migration), [Rollback](#19-rollback), [Logs](#20-logs)

## 1. Como um site funciona

### 1. Front-end

**O que é**

O front-end é a parte do app que roda no navegador de quem visita: as telas, os
botões, os formulários e tudo o que a pessoa vê e clica.

**Analogia**

O salão de um restaurante. O cliente vê o cardápio, as mesas e os garçons. Ele
nunca entra na cozinha.

**Exemplo real**

Numa loja em Next.js, `app/page.tsx` desenha a lista de produtos e
`components/Cart.tsx` desenha o carrinho. Os dois rodam no navegador.

**Erro comum**

Confiar no front-end. Qualquer pessoa abre as ferramentas do navegador e muda o
que ele envia: o preço, o ID do usuário, "isPremium: true". Regra importante
(preço, permissão, pagamento) precisa ser conferida de novo no back-end.

**Como fazer bem feito**

- Não coloque chaves secretas: tudo o que está no front-end é público.
- Trate cada verificação na tela como conforto, nunca como proteção.
- **Next.js:** use `"use client"` só nos componentes interativos; busque os
  dados nos componentes de servidor.
- **React (Vite):** só as variáveis `VITE_` chegam ao navegador; nunca ponha
  uma chave secreta nelas.

**Falhas ligadas no app-safety:** [S03 Chave de API no navegador](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S04 Mudar o preço](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S04-client-price.md), [S08 Premium sem pagar](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S08-premium-client-check.md).

### 2. Back-end

**O que é**

O back-end é a parte que roda num servidor, fora do alcance de quem visita. Ele
guarda os segredos, conversa com o banco de dados e decide o que cada pessoa
pode fazer.

**Analogia**

A cozinha do restaurante. O cliente só vê o prato chegar. As receitas, o
estoque e o caixa ficam lá dentro.

**Exemplo real**

No Next.js, `app/api/checkout/route.ts` roda no servidor: ele lê o preço no
banco e cria o pagamento com a chave secreta do Stripe. No Express, os arquivos
de `routes/` fazem o mesmo papel.

**Erro comum**

Não ter back-end e chamar serviços pagos direto do navegador. Ou ter, mas
aceitar tudo o que o front-end manda (preço, ID do usuário, cargo) sem
conferir.

**Como fazer bem feito**

- Toda decisão importante acontece aqui: quem é o usuário, o que ele pode ver,
  quanto ele paga.
- Segredos ficam só nas variáveis de ambiente do back-end.
- **Supabase/Firebase sem servidor próprio:** o back-end é o serviço, então a
  proteção fica no RLS ou nas regras de segurança.
- **Express/FastAPI:** agrupe as rotas por assunto e ponha a checagem de login
  num middleware ou numa dependência.

**Falhas ligadas no app-safety:** [S01 Digitar /admin e entrar](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md), [S04 Mudar o preço](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S04-client-price.md), [S08 Premium sem pagar](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S08-premium-client-check.md).

### 3. API

**O que é**

Uma API (interface de programação de aplicações) é uma porta que um programa
abre para outro. Ela define o que dá para pedir ("me dá os produtos", "cobre
R$ 50") e o que volta. O seu app pode ter uma API própria e também usar APIs de
outras empresas.

**Analogia**

O garçom. Você não entra na cozinha; você pede ao garçom, no formato que o
cardápio permite, e o prato volta.

**Exemplo real**

O seu front-end pede à sua própria API: `GET /api/products`. O seu back-end,
por sua vez, usa a API do Stripe para cobrar o cartão e a API da OpenAI para
responder um chat.

**Erro comum**

Chamar uma API paga (OpenAI, Stripe) direto do navegador com a chave secreta.
Qualquer pessoa copia a chave e usa na sua conta.

**Como fazer bem feito**

- Chame APIs pagas só do back-end, com a chave numa variável de ambiente.
- Confira o que chega: tipo, tamanho, valores permitidos (uma biblioteca de
  validação, como Zod ou Pydantic, ajuda).
- Limite quantas vezes cada usuário chama a sua API (veja rate limit).
- Trate falhas: a API da outra empresa pode ficar lenta ou fora do ar.

**Falhas ligadas no app-safety:** [S03 Chave de API no navegador](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S05 Comprar -1 item](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S05-input-validation.md), [S10 Adivinhar o código](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S10-brute-force.md).

### 4. Endpoint

**O que é**

Um endpoint é um endereço de uma API: um método mais um caminho, como
`POST /api/orders`. Cada endpoint faz um trabalho.

**Analogia**

Cada guichê de uma agência bancária. Um é de depósito, outro de saque. Você vai
ao guichê certo com o papel certo.

**Exemplo real**

`GET /api/orders/42` devolve o pedido 42. `POST /api/orders` cria um pedido.
`DELETE /api/products/7` apaga o produto 7. No Next.js eles ficam em
`app/api/.../route.ts`; no Express, em `router.get(...)` e `router.post(...)`.

**Erro comum**

Um endpoint que devolve ou muda um registro só pelo ID da URL. Quem troca 42
por 43 vê o pedido de outra pessoa (falha S02 do app-safety).

**Como fazer bem feito**

- Um trabalho por endpoint, com nome claro.
- GET só lê; POST, PUT, PATCH e DELETE mudam dados e precisam de login.
- Confira se o registro é do usuário, não só se ele está logado.
- Valide o corpo do pedido antes de usar.

**Falhas ligadas no app-safety:** [S01 Digitar /admin e entrar](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md), [S02 Trocar o ID na URL](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S02-idor.md), [S05 Comprar -1 item](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S05-input-validation.md).

### 5. Banco de dados

**O que é**

O banco de dados é onde o app guarda o que precisa durar: usuários, pedidos,
posts. Ele é organizado em tabelas (Postgres, MySQL) ou coleções (Firestore,
MongoDB).

**Analogia**

O estoque do restaurante, com prateleiras etiquetadas. Cada prateleira
(tabela) guarda um tipo de coisa, e cada caixa (linha) é um item.

**Exemplo real**

Uma tabela `profiles` com `id`, `name` e `plan`, e uma tabela `orders` com
`id`, `user_id`, `total` e `status`. No Supabase elas são criadas em
`supabase/migrations/*.sql`; no Firestore são coleções como `users/{uid}`.

**Erro comum**

Deixar o navegador ler e escrever no banco sem regra. No Supabase, isso são
tabelas sem RLS; no Firebase, regras como `allow read, write: if true`.

**Como fazer bem feito**

- Só o back-end, ou regras como o RLS, decidem quem lê cada linha.
- Guarde a estrutura em arquivos (migrations), não só no painel.
- Guarde só os dados pessoais que você realmente usa.
- Faça backup e teste restaurar pelo menos uma vez.

**Falhas ligadas no app-safety:** [S14 Abrir teu banco de dados](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S14-exposed-database.md).

### 6. CRUD

**O que é**

CRUD são as quatro coisas que um app faz com dados: criar (Create), ler (Read),
atualizar (Update) e apagar (Delete). Quase toda tela é uma dessas quatro sobre
uma tabela.

**Analogia**

A agenda do celular: você adiciona um contato, procura, edita o número e apaga.
Essas quatro ações são o CRUD dos contatos.

**Exemplo real**

No Supabase: `supabase.from("posts").insert(...)` (criar), `.select()` (ler),
`.update(...)` (atualizar), `.delete()` (apagar). Em SQL: `INSERT`, `SELECT`,
`UPDATE`, `DELETE`.

**Erro comum**

Atualizar com tudo o que o formulário mandou, todos os campos de uma vez. O
usuário acrescenta `"role": "admin"` no pedido e vira administrador (falha S09
do app-safety).

**Como fazer bem feito**

- Grave e atualize só os campos que a tela deve mudar.
- Antes de atualizar ou apagar, confira se o registro é do usuário.
- Prefira "apagar sem apagar" (uma coluna `deleted_at`) para dados que podem
  voltar.
- Valide os dados antes de criar e atualizar.

**Falhas ligadas no app-safety:** [S02 Trocar o ID na URL](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S02-idor.md), [S09 Admin no cadastro](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S09-mass-assignment.md).

## 2. Segurança

### 7. Autenticação

**O que é**

Autenticação é como o app sabe quem é o usuário: login com e-mail e senha, link
mágico, Google e outros. Depois do login, cada pedido leva uma prova (um cookie
de sessão ou um token) que o back-end confere.

**Analogia**

A pulseira de um festival. Você mostra o documento uma vez na entrada; depois, a
pulseira prova quem você é em todos os palcos.

**Exemplo real**

Com Supabase, `supabase.auth.getUser()` no servidor devolve o usuário logado.
Com Express e JWT, um middleware `requireAuth` lê o token e põe o usuário em
`req.user`.

**Erro comum**

Esconder o botão na tela, mas deixar a rota aberta. Ou confiar no ID de
usuário mandado pelo front-end, em vez do que vem da sessão.

**Como fazer bem feito**

- Use um provedor (Supabase Auth, Clerk, Auth.js, Firebase Auth) em vez de
  escrever o seu próprio sistema de senhas.
- Leia o usuário no servidor, pela sessão, em toda rota que precisa dele.
- Depois de "quem é você", confira "você pode fazer isso": dono do registro,
  cargo de admin, plano pago.
- Se guardar senhas, use bcrypt ou argon2, nunca texto puro.

**Falhas ligadas no app-safety:** [S01 Digitar /admin e entrar](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md), [S02 Trocar o ID na URL](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S02-idor.md), [S08 Premium sem pagar](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S08-premium-client-check.md), [S10 Adivinhar o código](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S10-brute-force.md).

### 8. RLS (segurança por linha)

**O que é**

RLS (Row Level Security, segurança por linha) é um recurso do Postgres, central
no Supabase: regras no próprio banco que decidem quais linhas cada usuário pode
ver ou mudar. No Firebase, as regras de segurança fazem o mesmo papel.

**Analogia**

Os cofres de aluguel de um banco. Todo mundo entra na mesma sala, mas cada chave
abre só a própria caixa.

**Exemplo real**

```sql
alter table orders enable row level security;
create policy "own orders" on orders
  for select using (auth.uid() = user_id);
```

Com isso, `supabase.from("orders").select()` no navegador devolve só os pedidos
do próprio usuário.

**Erro comum**

Criar tabelas no Supabase e nunca ligar o RLS. A chave anon é pública por
natureza, então qualquer pessoa com ela lê a tabela inteira.

**Como fazer bem feito**

- Ligue o RLS em todas as tabelas e crie uma política por ação (select,
  insert, update, delete).
- Compare com `auth.uid()`, nunca com um valor que o navegador manda.
- Guarde as políticas em migrations, para revisar e ter histórico.
- Use a chave service role só no servidor: ela ignora o RLS.

**Falhas ligadas no app-safety:** [S14 Abrir teu banco de dados](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S14-exposed-database.md).

### 9. Variáveis de ambiente

**O que é**

Variáveis de ambiente são configurações que ficam fora do código: chaves de
API, endereço do banco, URL do site. No seu computador elas ficam num arquivo
`.env`; em produção, no painel da hospedagem. O código lê pelo nome, como
`process.env.STRIPE_SECRET_KEY`.

**Analogia**

As chaves da casa guardadas num chaveiro, não coladas na porta. A porta (o
código) pode ser pública; as chaves, não.

**Exemplo real**

O `.env.example` (vai para o Git) lista `DATABASE_URL=` e `OPENAI_API_KEY=` sem
valores. O `.env` (nunca vai para o Git) guarda os valores reais. O servidor lê
`process.env.OPENAI_API_KEY`.

**Erro comum**

Dar um prefixo público a um segredo (`NEXT_PUBLIC_OPENAI_API_KEY`,
`VITE_STRIPE_SECRET`). O framework copia o valor para o navegador. Outro erro:
mandar o `.env` para o GitHub.

**Como fazer bem feito**

- Prefixos públicos (`NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, `EXPO_PUBLIC_`) só
  para valores que qualquer pessoa pode ver.
- `.env` no `.gitignore`; um `.env.example` só com os nomes.
- Um conjunto de valores por ambiente (desenvolvimento, homologação, produção).
- Se uma chave vazou, revogue no provedor; apagar o arquivo não basta.

**Falhas ligadas no app-safety:** [S03 Chave de API no navegador](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S13 Senhas no GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

### 10. Middleware

**O que é**

Um middleware é um código que roda antes (ou depois) das suas rotas, em todo
pedido que ele cobre. Serve para o que toda rota precisa: conferir login, ler o
JSON, gravar um log, barrar excesso de pedidos.

**Analogia**

A portaria de um prédio comercial. Todo mundo passa por ela antes de chegar a
qualquer andar, então cada escritório não precisa de um segurança próprio.

**Exemplo real**

No Next.js, `middleware.ts` com `matcher: ["/admin/:path*"]` confere a sessão
antes de qualquer página de admin. No Express, `router.use(requireAuth)` protege
todas as rotas daquele router. No FastAPI, `Depends(get_current_user)` faz o
mesmo.

**Erro comum**

Achar que o middleware protege tudo, quando o matcher cobre só alguns caminhos.
Um middleware do Next.js para `/admin` não protege `/api/admin`.

**Como fazer bem feito**

- Mantenha pequeno e rápido: ele roda em todo pedido.
- Compare o matcher com a lista de rotas; proteja as rotas de API também.
- No Next.js, confira o usuário também dentro das rotas sensíveis: o
  middleware é a primeira porta, não a única.
- No Express a ordem importa: `app.use(...)` antes das rotas que ele deve cobrir.

**Falhas ligadas no app-safety:** [S01 Digitar /admin e entrar](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md).

### 11. Rate limit (limite de pedidos)

**O que é**

Rate limit é o limite de quantos pedidos uma pessoa (ou um IP) pode fazer num
período: 5 tentativas de login a cada 15 minutos, 20 mensagens de IA por hora.
Passou do limite, o app responde "pedidos demais" (HTTP 429).

**Analogia**

A catraca que deixa passar 5 pessoas por minuto. Ela não julga quem é bom ou
mau; só impede que a multidão entre de uma vez.

**Exemplo real**

No Express: `rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 })` na rota de
login. No Next.js com Upstash:
`new Ratelimit({ limiter: Ratelimit.slidingWindow(20, "1 h") })` antes de
chamar a OpenAI.

**Erro comum**

Um chat com IA paga por trás e sem limite. Um script repetindo o pedido a noite
toda vira uma conta enorme. Outro: um código de 6 dígitos que pode ser tentado
um milhão de vezes.

**Como fazer bem feito**

- Limite login, cadastro, troca de senha, códigos e cupons, e toda chamada paga.
- Conte por usuário quando ele está logado, por IP quando não está.
- Em hospedagem serverless (Vercel, Netlify), a memória zera: guarde o contador
  no Redis (Upstash) ou parecido.
- Defina também um teto de gastos no provedor de IA.

**Falhas ligadas no app-safety:** [S10 Adivinhar o código](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S10-brute-force.md), [S07 Cupom 100 vezes](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S07-race-condition.md).

## 3. Velocidade e integrações

### 12. Cache

**O que é**

Cache é guardar uma cópia de uma resposta que deu trabalho para conseguir, para
o próximo pedido ser respondido pela cópia em vez de refazer o trabalho.

**Analogia**

Os pratos que o cozinheiro deixa prontos antes do horário de pico. Ninguém
espera pelos mais pedidos, mas eles vão para o lixo quando a receita muda.

**Exemplo real**

No Next.js, `export const revalidate = 60` refaz a página no máximo uma vez por
minuto. No Express, `res.set("Cache-Control", "public, max-age=30")` deixa o
navegador guardar a resposta por 30 segundos. O Redis pode guardar o resultado
de uma consulta pesada.

**Erro comum**

Guardar em cache algo pessoal (carrinho, página da conta) como se fosse
público, e um usuário ver os dados de outro. Ou guardar sem prazo, e as
mudanças nunca aparecerem.

**Como fazer bem feito**

- Guarde em cache dados públicos que muita gente lê (lista de produtos, posts).
- Nunca guarde respostas de um usuário num cache compartilhado sem o usuário na
  chave.
- Sempre defina um prazo e limpe o cache quando o dado mudar (`revalidatePath`
  no Next.js, apagar a chave no Redis).
- Meça antes: guarde o que é lento ou pago de verdade.

### 13. Webhook

**O que é**

Webhook é uma rota do seu app que outro serviço chama quando algo acontece do
lado dele: "pagamento aprovado", "assinatura cancelada", "e-mail voltou". Em vez
de você perguntar o tempo todo, ele avisa.

**Analogia**

A campainha. Você não abre a porta a cada minuto para ver se o carteiro chegou;
ele toca quando a encomenda chega. Mas você olha pelo olho mágico antes de
abrir.

**Exemplo real**

O Stripe chama `POST /api/webhooks/stripe` com o evento
`checkout.session.completed`. A rota confere o cabeçalho `stripe-signature` com
`stripe.webhooks.constructEvent(...)` e só então marca o pedido como pago.

**Erro comum**

Confiar no aviso sem conferir quem mandou. Um pedido falso dizendo "pago"
libera o produto sem pagamento.

**Como fazer bem feito**

- Confira a assinatura com o SDK do gateway e o segredo do webhook.
- Na dúvida, pergunte ao gateway o status do pagamento antes de liberar.
- Guarde o ID do evento e ignore repetidos (idempotência).
- Responda rápido (200) e faça o trabalho lento depois; os gateways tentam de
  novo quando dá erro.

**Falhas ligadas no app-safety:** [S06 Fingir o Pix pago](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S06-unverified-webhook.md).

## 4. Ir ao ar

### 14. Git

**O que é**

Git é a ferramenta que guarda o histórico do seu código. Cada commit é uma foto
salva com uma mensagem: o que mudou e por quê. GitHub e GitLab são sites que
guardam uma cópia desse histórico na internet.

**Analogia**

O "salvar jogo" de um videogame, com uma anotação em cada save. Se algo quebra,
você carrega um save anterior.

**Exemplo real**

```bash
git init
git add .
git commit -m "Página de checkout com Stripe"
```

Depois, `git log` mostra todos os saves, e `git diff` mostra o que mudou.

**Erro comum**

Trabalhar semanas sem commit, ou fazer um commit gigante chamado "update".
Outro: mandar o `.env` com chaves reais; elas ficam no histórico mesmo depois
de apagar o arquivo.

**Como fazer bem feito**

- Commits pequenos, com mensagem clara, cada um deixando o app funcionando.
- `.gitignore` desde o primeiro dia: `.env`, `node_modules`, pastas de build.
- Guarde uma cópia no GitHub (repositório privado serve).
- Antes de pedir uma mudança grande para uma IA, faça um commit: é o seu
  caminho de volta.

**Falhas ligadas no app-safety:** [S13 Senhas no GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

### 15. Branch

**O que é**

Branch é uma linha de trabalho paralela no Git. Você copia o estado atual, muda
ao lado e junta de volta só quando funciona. A `main` costuma ser a branch que
vai ao ar.

**Analogia**

O rascunho de um documento. Você escreve no rascunho; a versão final fica
intacta até você decidir que o rascunho está pronto.

**Exemplo real**

```bash
git switch -c novo-checkout
# ... mudanças e commits ...
git switch main
git merge novo-checkout
```

No GitHub, a junção costuma ser feita por um pull request, que mostra as
mudanças para revisão.

**Erro comum**

Fazer tudo na `main` enquanto o site faz deploy a partir dela. Uma mudança pela
metade vai ao ar sem querer.

**Como fazer bem feito**

- A `main` sempre funciona e é o que vai ao ar.
- Uma branch curta por mudança, com um nome que diz o que ela é.
- Junte com frequência; branches longas se afastam e ficam difíceis de juntar.
- Ligue branches a ambientes: deploy de prévia por branch, `develop` para
  homologação.

### 16. Deploy

**O que é**

Deploy é colocar uma versão do seu app num servidor, onde qualquer pessoa
consegue abrir. Em geral significa: montar o código (build), enviar, configurar
as variáveis de ambiente e passar o tráfego para a nova versão.

**Analogia**

Abrir as portas do restaurante depois que a cozinha está pronta. Cozinhar em
casa (no seu computador) não é atender clientes.

**Exemplo real**

O projeto está ligado à Vercel: cada push na `main` monta e publica o site. Ou
um `fly.toml` com um `Dockerfile`, publicado com `fly deploy`, ou um workflow
do GitHub Actions que roda os testes e depois faz o deploy.

**Erro comum**

Fazer deploy à mão a partir do computador, com arquivos locais, incluindo um
`.env` com chaves de teste. Ou esquecer de configurar as variáveis de ambiente
na hospedagem, e o site quebrar só em produção.

**Como fazer bem feito**

- Faça deploy a partir do Git (um push na `main`), nunca de arquivos soltos.
- Configure as variáveis de ambiente no painel da hospedagem, um conjunto por
  ambiente.
- Rode os testes antes do deploy (um workflow do GitHub Actions ajuda).
- Saiba voltar para a versão anterior (veja rollback).

**Falhas ligadas no app-safety:** [S03 Chave de API no navegador](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S13 Senhas no GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

### 17. Staging e homologação

**O que é**

Staging, ou homologação, é uma cópia do app, o mais parecida possível com a
produção, onde as mudanças são testadas antes de os usuários reais verem. Ela
tem banco e chaves próprios, então os testes nunca mexem em dados reais nem em
pagamentos reais.

**Analogia**

O ensaio geral de uma peça: mesmo palco, mesmo figurino, sem plateia. Errar ali
não custa nada.

**Exemplo real**

Um push na `develop` publica em `staging.meusite.com`, com chaves de teste do
Stripe e um banco separado. Quando funciona, a `develop` é juntada na `main` e
vai para produção. Na Vercel, cada pull request também ganha uma URL de prévia.

**Erro comum**

Apontar a homologação para o banco de produção "só para testar". Um teste apaga
dados reais ou cobra um cartão de verdade.

**Como fazer bem feito**

- Banco, chaves e webhooks separados para a homologação.
- O mesmo caminho de código da produção: só a configuração muda.
- Use deploy de prévia por pull request quando a hospedagem oferece.
- Dados falsos ou anonimizados na homologação, nunca uma cópia crua dos
  clientes reais.

### 18. Migration

**O que é**

Uma migration é um arquivo que descreve uma mudança na estrutura do banco:
criar tabela, adicionar coluna, ligar o RLS. As migrations são numeradas ou
datadas e rodam em ordem, então qualquer cópia do banco (a sua, a homologação,
a produção) fica com a mesma estrutura.

**Analogia**

O diário de reforma de uma casa: "1. construir a cozinha. 2. abrir uma janela.
3. mudar a porta". Seguindo o diário em ordem, qualquer terreno vira a mesma
casa.

**Exemplo real**

`supabase/migrations/20261201000000_init.sql` cria as tabelas;
`20261205000000_add_plan.sql` adiciona a coluna `plan`. No Prisma, cada mudança
vira uma pasta em `prisma/migrations/`; no Knex, um arquivo com `up` e `down`.

**Erro comum**

Mudar as tabelas à mão no painel da produção. A homologação e o seu computador
ficam diferentes, e ninguém sabe o que mudou nem quando.

**Como fazer bem feito**

- Toda mudança de estrutura é uma migration nova; nunca edite uma que já rodou.
- Faça commit das migrations junto com o código que precisa delas.
- Rode na homologação antes da produção, de preferência no próprio deploy.
- Em mudanças arriscadas (apagar coluna), vá por etapas: pare de usar, depois
  remova.

**Falhas ligadas no app-safety:** [S14 Abrir teu banco de dados](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S14-exposed-database.md).

### 19. Rollback

**O que é**

Rollback é voltar para a versão anterior quando um deploy quebra algo. No
código, é publicar a última versão que funcionava. No banco, é desfazer uma
migration, o que é mais difícil porque os dados podem ter mudado.

**Analogia**

O botão "desfazer", usado no site inteiro de uma vez. Só funciona se você
guardou a versão anterior.

**Exemplo real**

Na Vercel, qualquer deploy anterior volta para produção com um clique. No Git,
`git revert <commit>` cria um commit novo que desfaz uma mudança. No Knex,
`knex migrate:rollback` roda o `down` da última migration.

**Erro comum**

Descobrir no meio de uma pane que ninguém sabe como voltar. Ou voltar o código
e não o banco, e o código antigo encontrar uma estrutura nova.

**Como fazer bem feito**

- Saiba o caminho de rollback da sua hospedagem antes de precisar.
- Marque as versões no Git (`v1.2.0`) para achar as anteriores com facilidade.
- Prefira mudanças no banco que o código antigo também aceita (adicione antes
  de remover).
- Depois de um rollback, ache a causa antes de tentar de novo.

### 20. Logs

**O que é**

Logs são as linhas que o app escreve sobre o que está fazendo: "pedido 42
criado", "pagamento falhou: cartão recusado". Quando algo quebra em produção, é
pelos logs que você descobre o que aconteceu.

**Analogia**

A caixa-preta de um avião. Ninguém lê num dia normal; depois de um problema, é a
primeira coisa que todos procuram.

**Exemplo real**

Com pino: `logger.info({ orderId }, "pedido criado")` e
`logger.error({ err }, "pagamento falhou")`. Vercel, Fly.io e Cloudflare mostram
essas linhas nos painéis. O Sentry agrupa os erros e manda um alerta.

**Erro comum**

Gravar segredos ou dados pessoais: o corpo inteiro do pedido com a senha, um
token, o número do cartão. Muita gente lê os logs, e eles ficam guardados por
muito tempo.

**Como fazer bem feito**

- Use níveis: `info` para eventos normais, `warn` para os estranhos, `error`
  para falhas.
- Grave o contexto (rota, ID do usuário, ID do pedido), nunca senhas, chaves ou
  tokens.
- Use um rastreador de erros (Sentry ou parecido) para ser avisado, não só para
  ler.
- Saiba onde a sua hospedagem guarda os logs e por quanto tempo.

**Falhas ligadas no app-safety:** [S03 Chave de API no navegador](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S13 Senhas no GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

---

Projeto independente, sem vínculo com a Anthropic.
