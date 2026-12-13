---
id: cache
number: 12
group: speed-and-integrations
kind: improvement
name_en: Cache
name_pt: Cache
synonyms: [caching, cachear, cache-control, revalidate, redis, cdn, memória, memoria]
app_safety: []
---

## For the skill

### Read in the inventory

- `terms[cache].facts.signals`: Next.js revalidate, Cache-Control header,
  Redis, Python cache, client cache (React Query, SWR), in-memory cache.
- `cache.hits[]` for file and line; `facts.databaseReads` when missing.

### By status

- `found`: name each kind of cache found and what it keeps (a page, a query, an
  API answer) and for how long, if the line shows it.
- `missing`: every visit asks the database or the external API again. This is
  an improvement, not a risk: suggest it only for slow or paid reads.
- `outside-code`: the hosting caches static files on its own.
- `not-applicable`: nothing slow to keep.

### Next step

"Find the slowest or most repeated reads of my app and cache them for <time>,
saying how the cache is cleared when the data changes."

## EN

### What it is

A cache keeps a copy of an answer that took work to get, so the next request is
answered from the copy instead of doing the work again.

### Analogy

The dishes the cook leaves ready before rush hour. Nobody waits for the most
ordered plates, but they must be thrown out when the recipe changes.

### Real example

In Next.js, `export const revalidate = 60` rebuilds a page at most once a
minute. In Express, `res.set("Cache-Control", "public, max-age=30")` lets the
browser keep the answer for 30 seconds. Redis can keep the result of a heavy
query.

### Common mistake

Caching something personal (a cart, an account page) as if it were public, so
one user sees another's data. Or caching with no expiry, so changes never show.

### Doing it well

- Cache public data that many people read (product list, blog posts).
- Never cache per-user answers in a shared cache without the user in the key.
- Always set an expiry, and clear the cache when the data changes
  (`revalidatePath` in Next.js, delete the Redis key).
- Measure first: cache what is really slow or paid.

## PT

### O que é

Cache é guardar uma cópia de uma resposta que deu trabalho para conseguir, para
o próximo pedido ser respondido pela cópia em vez de refazer o trabalho.

### Analogia

Os pratos que o cozinheiro deixa prontos antes do horário de pico. Ninguém
espera pelos mais pedidos, mas eles vão para o lixo quando a receita muda.

### Exemplo real

No Next.js, `export const revalidate = 60` refaz a página no máximo uma vez por
minuto. No Express, `res.set("Cache-Control", "public, max-age=30")` deixa o
navegador guardar a resposta por 30 segundos. O Redis pode guardar o resultado
de uma consulta pesada.

### Erro comum

Guardar em cache algo pessoal (carrinho, página da conta) como se fosse
público, e um usuário ver os dados de outro. Ou guardar sem prazo, e as
mudanças nunca aparecerem.

### Como fazer bem feito

- Guarde em cache dados públicos que muita gente lê (lista de produtos, posts).
- Nunca guarde respostas de um usuário num cache compartilhado sem o usuário na
  chave.
- Sempre defina um prazo e limpe o cache quando o dado mudar (`revalidatePath`
  no Next.js, apagar a chave no Redis).
- Meça antes: guarde o que é lento ou pago de verdade.
