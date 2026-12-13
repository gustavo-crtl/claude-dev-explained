# The 21 words every beginner needs to understand

Glossary of [dev-explained](../README.md). Each term has what it is, an analogy, a real example, the common mistake and how to do it well. The plugin explains the same terms with the files of your own project.

Staging and its Brazilian name, homologação, are explained together: 20 entries for 21 words.

> Generated from `plugins/dev-explained/references/terms/`. Do not edit by hand.

## Contents

- **1. How a site works:** [Front-end](#1-front-end), [Back-end](#2-back-end), [API](#3-api), [Endpoint](#4-endpoint), [Database](#5-database), [CRUD](#6-crud)
- **2. Security:** [Authentication](#7-authentication), [RLS (Row Level Security)](#8-rls-row-level-security), [Environment variables](#9-environment-variables), [Middleware](#10-middleware), [Rate limit](#11-rate-limit)
- **3. Speed and integrations:** [Cache](#12-cache), [Webhook](#13-webhook)
- **4. Going live:** [Git](#14-git), [Branch](#15-branch), [Deploy](#16-deploy), [Staging (pre-production)](#17-staging-pre-production), [Migration](#18-migration), [Rollback](#19-rollback), [Logs](#20-logs)

## 1. How a site works

### 1. Front-end

**What it is**

The front-end is the part of the app that runs in the visitor's browser: the
screens, buttons, forms and everything they see and click.

**Analogy**

The dining room of a restaurant. Customers see the menu, the tables and the
waiters. They never enter the kitchen.

**Real example**

In a Next.js shop, `app/page.tsx` draws the product list and
`components/Cart.tsx` draws the cart. Both run in the browser.

**Common mistake**

Trusting the front-end. Anyone can open the browser tools and change what it
sends: the price, the user ID, "isPremium: true". A rule that matters (price,
permission, payment) must be checked again on the back-end.

**Doing it well**

- Keep secret keys out: anything in front-end code is public.
- Treat every check in the screen as a convenience, never as protection.
- **Next.js:** mark only interactive components with `"use client"`; fetch data
  in server components.
- **React (Vite):** only `VITE_` variables reach the browser; never put a secret
  key in one.

**Related app-safety checks:** [S03 API key in the browser](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S04 Changing the price](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S04-client-price.md), [S08 Premium without paying](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S08-premium-client-check.md).

### 2. Back-end

**What it is**

The back-end is the part that runs on a server, out of the visitor's reach. It
keeps the secrets, talks to the database and decides what each person may do.

**Analogy**

The kitchen of the restaurant. The customer only sees the plate arrive. The
recipes, the stock and the cash register stay inside.

**Real example**

In Next.js, `app/api/checkout/route.ts` runs on the server: it reads the price
from the database and creates the payment with the secret Stripe key. In
Express, the files in `routes/` play the same role.

**Common mistake**

Having no back-end at all and calling paid services straight from the browser.
Or having one, but letting it accept whatever the front-end sends (price,
user ID, role) without checking.

**Doing it well**

- Every important decision happens here: who the user is, what they may see,
  how much they pay.
- Secrets live only in back-end environment variables.
- **Supabase/Firebase without a server:** the back-end is the service, so the
  protection is in RLS or in the security rules.
- **Express/FastAPI:** group routes by subject and put the login check in a
  middleware or dependency.

**Related app-safety checks:** [S01 Typing /admin and getting in](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md), [S04 Changing the price](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S04-client-price.md), [S08 Premium without paying](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S08-premium-client-check.md).

### 3. API

**What it is**

An API (Application Programming Interface) is a door that one program opens for
another. It defines what you can ask ("give me the products", "charge R$ 50")
and what comes back. Your app can have its own API and also use APIs of other
companies.

**Analogy**

The waiter. You do not walk into the kitchen; you order from the waiter, in the
format the menu allows, and the dish comes back.

**Real example**

Your front-end asks your own API: `GET /api/products`. Your back-end, in turn,
uses the Stripe API to charge a card and the OpenAI API to answer a chat.

**Common mistake**

Calling a paid API (OpenAI, Stripe) straight from the browser with the secret
key. Anyone can copy the key and use it on your bill.

**Doing it well**

- Call paid APIs only from the back-end, with the key in an environment
  variable.
- Check what comes in: type, size, allowed values (a validation library such as
  Zod or Pydantic helps).
- Limit how often each user can call your API (see rate limit).
- Handle failures: the other company's API can be slow or down.

**Related app-safety checks:** [S03 API key in the browser](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S05 Buying -1 items](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S05-input-validation.md), [S10 Guessing the code](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S10-brute-force.md).

### 4. Endpoint

**What it is**

An endpoint is one address of an API: a method plus a path, such as
`POST /api/orders`. Each endpoint does one job.

**Analogy**

Each window at a bank branch. One is for deposits, another for withdrawals. You
go to the right window with the right paper.

**Real example**

`GET /api/orders/42` returns order 42. `POST /api/orders` creates an order.
`DELETE /api/products/7` removes product 7. In Next.js they live in
`app/api/.../route.ts`; in Express, in `router.get(...)` and `router.post(...)`.

**Common mistake**

An endpoint that returns or changes a record using only the ID in the URL.
Whoever changes 42 to 43 sees someone else's order (app-safety check S02).

**Doing it well**

- One job per endpoint, with a clear name.
- GET only reads; POST, PUT, PATCH and DELETE change data and need login.
- Check that the record belongs to the user, not only that the user is signed in.
- Validate the body of the request before using it.

**Related app-safety checks:** [S01 Typing /admin and getting in](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md), [S02 Changing the ID in the URL](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S02-idor.md), [S05 Buying -1 items](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S05-input-validation.md).

### 5. Database

**What it is**

The database is where the app keeps what must last: users, orders, posts. It is
organized in tables (Postgres, MySQL) or collections (Firestore, MongoDB).

**Analogy**

The restaurant's stockroom with labeled shelves. Each shelf (table) holds one
kind of thing, and each box (row) is one item.

**Real example**

A `profiles` table with `id`, `name` and `plan`, and an `orders` table with
`id`, `user_id`, `total` and `status`. In Supabase they are created in
`supabase/migrations/*.sql`; in Firestore they are collections such as
`users/{uid}`.

**Common mistake**

Letting the browser read and write the database with no rule. With Supabase,
that means tables without RLS; with Firebase, rules like
`allow read, write: if true`.

**Doing it well**

- Only the back-end, or rules like RLS, decide who reads each row.
- Keep the structure in files (migrations), not only in the dashboard.
- Save only the personal data you really need.
- Make backups and test restoring one at least once.

**Related app-safety checks:** [S14 Opening your database](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S14-exposed-database.md).

### 6. CRUD

**What it is**

CRUD is the four things an app does with data: Create, Read, Update and Delete.
Almost every screen is one of these four over one table.

**Analogy**

A contact list in your phone: you add a contact, look it up, edit the number
and delete it. Those four actions are the CRUD of contacts.

**Real example**

In Supabase: `supabase.from("posts").insert(...)` (create),
`.select()` (read), `.update(...)` (update), `.delete()` (delete). In SQL:
`INSERT`, `SELECT`, `UPDATE`, `DELETE`.

**Common mistake**

Updating with whatever the form sent, all fields at once. A user adds
`"role": "admin"` to the request and becomes an admin (app-safety check S09).

**Doing it well**

- Write and update only the fields the screen should change.
- Before update or delete, check the record belongs to the user.
- Prefer "soft delete" (a `deleted_at` column) for data you may need back.
- Validate the data before create and update.

**Related app-safety checks:** [S02 Changing the ID in the URL](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S02-idor.md), [S09 Admin at sign-up](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S09-mass-assignment.md).

## 2. Security

### 7. Authentication

**What it is**

Authentication is how the app knows who the user is: login with email and
password, a magic link, Google, and so on. After login, each request carries a
proof (a session cookie or a token) that the back-end checks.

**Analogy**

The wristband at a festival. You show your ID once at the entrance; after that,
the wristband proves who you are at every stage.

**Real example**

With Supabase, `supabase.auth.getUser()` on the server returns the signed-in
user. With Express and JWT, a `requireAuth` middleware reads the token and puts
the user in `req.user`.

**Common mistake**

Hiding the button in the screen but leaving the route open. Or trusting a user
ID sent by the front-end instead of the one from the session.

**Doing it well**

- Use a provider (Supabase Auth, Clerk, Auth.js, Firebase Auth) instead of
  writing your own password system.
- Read the user on the server, from the session, in every route that needs it.
- After "who are you", check "may you do this": owner of the record, admin role,
  paid plan.
- If you store passwords yourself, use bcrypt or argon2, never plain text.

**Related app-safety checks:** [S01 Typing /admin and getting in](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md), [S02 Changing the ID in the URL](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S02-idor.md), [S08 Premium without paying](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S08-premium-client-check.md), [S10 Guessing the code](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S10-brute-force.md).

### 8. RLS (Row Level Security)

**What it is**

RLS (Row Level Security) is a Postgres feature, central in Supabase: rules in
the database itself that decide which rows each user can see or change. In
Firebase, the security rules play the same role.

**Analogy**

Safe-deposit boxes in a bank. Everyone enters the same vault, but each key opens
only its own box.

**Real example**

```sql
alter table orders enable row level security;
create policy "own orders" on orders
  for select using (auth.uid() = user_id);
```

With this, `supabase.from("orders").select()` from the browser returns only the
user's own orders.

**Common mistake**

Creating tables in Supabase and never turning RLS on. The anon key is public by
design, so anyone with it can read the whole table.

**Doing it well**

- Turn RLS on in every table, then add one policy per action (select, insert,
  update, delete).
- Compare with `auth.uid()`, never with a value the browser sends.
- Keep the policies in migrations, so they are reviewed and versioned.
- Use the service role key only on the server: it skips RLS.

**Related app-safety checks:** [S14 Opening your database](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S14-exposed-database.md).

### 9. Environment variables

**What it is**

Environment variables are settings that live outside the code: API keys,
database URLs, the site address. Locally they sit in a `.env` file; in
production, in the hosting dashboard. The code reads them by name, such as
`process.env.STRIPE_SECRET_KEY`.

**Analogy**

The keys of the house kept in a key box, not taped to the front door. The door
(the code) can be public; the keys are not.

**Real example**

`.env.example` (committed) lists `DATABASE_URL=` and `OPENAI_API_KEY=` with no
values. `.env` (never committed) holds the real values. The server reads
`process.env.OPENAI_API_KEY`.

**Common mistake**

Giving a secret a public prefix (`NEXT_PUBLIC_OPENAI_API_KEY`,
`VITE_STRIPE_SECRET`). The framework copies it into the browser bundle. Another
one: committing `.env` to GitHub.

**Doing it well**

- Public prefixes (`NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, `EXPO_PUBLIC_`) only for
  values that may be seen by anyone.
- `.env` in `.gitignore`; a `.env.example` with names only.
- One set of values per environment (development, staging, production).
- If a key leaked, revoke it at the provider; deleting the file is not enough.

**Related app-safety checks:** [S03 API key in the browser](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S13 Passwords on GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

### 10. Middleware

**What it is**

A middleware is code that runs before (or after) your routes, on every request
it covers. It is used for things every route needs: check login, read JSON,
write a log line, block too many requests.

**Analogy**

The security desk in an office building. Everyone passes through it before
reaching any floor, so each office does not need its own guard.

**Real example**

In Next.js, `middleware.ts` with `matcher: ["/admin/:path*"]` checks the session
before any admin page. In Express, `router.use(requireAuth)` protects every
route of that router. In FastAPI, `Depends(get_current_user)` does the same.

**Common mistake**

Believing the middleware protects everything when its matcher covers only some
paths. A Next.js middleware for `/admin` does not protect `/api/admin`.

**Doing it well**

- Keep it small and fast: it runs on every request.
- Check the matcher against the list of routes; protect API routes too.
- In Next.js, still check the user inside sensitive routes: the middleware is a
  first door, not the only one.
- Order matters in Express: `app.use(...)` before the routes it should cover.

**Related app-safety checks:** [S01 Typing /admin and getting in](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S01-admin-route.md).

### 11. Rate limit

**What it is**

A rate limit caps how many requests one person (or IP) can make in a period:
5 login attempts per 15 minutes, 20 AI messages per hour. Past the limit, the
app answers "too many requests" (HTTP 429).

**Analogy**

The turnstile that lets five people through per minute. It does not judge who
is good or bad; it just keeps a crowd from rushing in.

**Real example**

In Express: `rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 })` on the login
route. In Next.js with Upstash:
`new Ratelimit({ limiter: Ratelimit.slidingWindow(20, "1 h") })` before calling
OpenAI.

**Common mistake**

A chat with a paid AI behind it and no limit. One script repeating the request
all night turns into a huge bill. Another: a 6-digit code that can be tried a
million times.

**Doing it well**

- Limit login, sign-up, password reset, codes and coupons, and every paid call.
- Count per user when signed in, per IP when not.
- In serverless hosting (Vercel, Netlify), memory resets: keep the counter in
  Redis (Upstash) or similar.
- Set a spending cap at the AI provider too.

**Related app-safety checks:** [S10 Guessing the code](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S10-brute-force.md), [S07 Using a coupon 100 times](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S07-race-condition.md).

## 3. Speed and integrations

### 12. Cache

**What it is**

A cache keeps a copy of an answer that took work to get, so the next request is
answered from the copy instead of doing the work again.

**Analogy**

The dishes the cook leaves ready before rush hour. Nobody waits for the most
ordered plates, but they must be thrown out when the recipe changes.

**Real example**

In Next.js, `export const revalidate = 60` rebuilds a page at most once a
minute. In Express, `res.set("Cache-Control", "public, max-age=30")` lets the
browser keep the answer for 30 seconds. Redis can keep the result of a heavy
query.

**Common mistake**

Caching something personal (a cart, an account page) as if it were public, so
one user sees another's data. Or caching with no expiry, so changes never show.

**Doing it well**

- Cache public data that many people read (product list, blog posts).
- Never cache per-user answers in a shared cache without the user in the key.
- Always set an expiry, and clear the cache when the data changes
  (`revalidatePath` in Next.js, delete the Redis key).
- Measure first: cache what is really slow or paid.

### 13. Webhook

**What it is**

A webhook is a route of your app that another service calls when something
happens on its side: "payment approved", "subscription cancelled", "email
bounced". Instead of you asking all the time, they warn you.

**Analogy**

The doorbell. You do not open the door every minute to check for the mail
carrier; the carrier rings when the package arrives. But you look through the
peephole before opening.

**Real example**

Stripe calls `POST /api/webhooks/stripe` with the event
`checkout.session.completed`. The route checks the `stripe-signature` header
with `stripe.webhooks.constructEvent(...)` and only then marks the order as
paid.

**Common mistake**

Trusting the notice without checking who sent it. A fake request saying
"paid" releases the product without payment.

**Doing it well**

- Check the signature with the gateway's SDK and the webhook secret.
- When in doubt, ask the gateway for the payment status before releasing.
- Save the event ID and ignore repeats (idempotency).
- Answer fast (200) and do slow work afterwards; gateways retry on errors.

**Related app-safety checks:** [S06 Faking a paid Pix](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S06-unverified-webhook.md).

## 4. Going live

### 14. Git

**What it is**

Git is the tool that records the history of your code. Each commit is a saved
snapshot with a message: what changed and why. GitHub and GitLab are websites
that keep a copy of that history online.

**Analogy**

The "save game" of a video game, with a note on each save. If something breaks,
you load an earlier save.

**Real example**

```bash
git init
git add .
git commit -m "Checkout page with Stripe"
```

Later, `git log` shows every save, and `git diff` shows what changed.

**Common mistake**

Working for weeks without commits, or making one giant commit called "update".
Another: committing `.env` with real keys; they stay in the history even after
the file is deleted.

**Doing it well**

- Small commits with a clear message, each one leaving the app working.
- `.gitignore` from day one: `.env`, `node_modules`, build folders.
- Keep a copy on GitHub (a private repository is fine).
- Before asking an AI for a big change, commit: it is your way back.

**Related app-safety checks:** [S13 Passwords on GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

### 15. Branch

**What it is**

A branch is a parallel line of work in Git. You copy the current state, change
it on the side, and merge it back only when it works. `main` is usually the
branch that goes live.

**Analogy**

A draft copy of a document. You write on the draft; the clean copy stays
untouched until you decide the draft is ready.

**Real example**

```bash
git switch -c new-checkout
# ... changes and commits ...
git switch main
git merge new-checkout
```

On GitHub, the merge is usually done through a pull request, which shows the
changes for review.

**Common mistake**

Doing everything on `main` while the site deploys from it. A half-finished
change goes live by accident.

**Doing it well**

- `main` always works and is what goes live.
- One short-lived branch per change, with a name that says what it is.
- Merge often; long branches drift away and become hard to merge.
- Connect branches to environments: preview deploys per branch, `develop` to
  staging.

### 16. Deploy

**What it is**

Deploy is the act of putting a version of your app on a server, where anyone
can open it. It usually means: build the code, upload it, set the environment
variables and switch the traffic to the new version.

**Analogy**

Opening the restaurant's doors after the kitchen is ready. Cooking at home
(your computer) is not serving customers.

**Real example**

The project is connected to Vercel: every push to `main` builds and publishes
it. Or a `fly.toml` plus a `Dockerfile`, published with `fly deploy`, or a
GitHub Actions workflow that runs the tests and then deploys.

**Common mistake**

Deploying by hand from your computer with local files, including a `.env` with
test keys. Or forgetting to set the environment variables at the host, so the
site breaks only in production.

**Doing it well**

- Deploy from Git (a push to `main`), never from loose files.
- Set the environment variables in the host's dashboard, one set per
  environment.
- Run the tests before deploying (a GitHub Actions workflow helps).
- Know how to go back to the previous version (see rollback).

**Related app-safety checks:** [S03 API key in the browser](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S13 Passwords on GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

### 17. Staging (pre-production)

**What it is**

Staging (in Brazil, "homologação") is a copy of the app, as close as possible to
production, where changes are tested before real users see them. It has its own
database and its own keys, so tests never touch real data or real payments.

**Analogy**

The dress rehearsal of a play: same stage, same costumes, no audience. Mistakes
there cost nothing.

**Real example**

A push to `develop` deploys to `staging.mysite.com`, with test Stripe keys and
a separate database. When it works, `develop` is merged into `main` and goes to
production. On Vercel, every pull request also gets a preview URL.

**Common mistake**

Pointing staging at the production database "just to test". A test deletes real
data or charges a real card.

**Doing it well**

- Separate database, keys and webhooks for staging.
- Same code path as production: the only difference is the configuration.
- Use preview deploys for each pull request when the host offers them.
- Fake or anonymized data in staging, never a raw copy of real customers.

### 18. Migration

**What it is**

A migration is a file that describes one change to the database structure:
create a table, add a column, turn on RLS. Migrations are numbered or dated and
run in order, so any copy of the database (yours, staging, production) ends up
with the same structure.

**Analogy**

The renovation log of a house: "1. build the kitchen. 2. add a window. 3. move
the door". Follow the log in order and any lot gets the same house.

**Real example**

`supabase/migrations/20261201000000_init.sql` creates the tables;
`20261205000000_add_plan.sql` adds the `plan` column. With Prisma, each change
becomes a folder in `prisma/migrations/`; with Knex, a file with `up` and
`down`.

**Common mistake**

Changing the tables by hand in the dashboard of production. Staging and your
computer drift apart, and nobody knows what changed or when.

**Doing it well**

- Every structure change is a new migration; never edit one that already ran.
- Commit migrations with the code that needs them.
- Run them in staging before production, ideally in the deploy itself.
- For risky changes (drop a column), go in steps: stop using it, then remove it.

**Related app-safety checks:** [S14 Opening your database](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S14-exposed-database.md).

### 19. Rollback

**What it is**

Rollback is going back to the previous version when a deploy breaks something.
For code, it means publishing the last version that worked. For the database,
it means undoing a migration, which is harder because data may have changed.

**Analogy**

The "undo" button, used on the whole site at once. It only works if you kept
the previous version.

**Real example**

On Vercel, any earlier deployment can be promoted back to production in one
click. In Git, `git revert <commit>` creates a new commit that undoes a change.
With Knex, `knex migrate:rollback` runs the `down` of the last migration.

**Common mistake**

Discovering in the middle of an outage that nobody knows how to go back. Or
rolling back the code but not the database, so the old code meets a new
structure.

**Doing it well**

- Know the rollback path of your host before you need it.
- Tag releases in Git (`v1.2.0`) so earlier versions are easy to find.
- Prefer database changes that the old code also accepts (add before remove).
- After a rollback, find the cause before trying again.

### 20. Logs

**What it is**

Logs are the lines the app writes about what it is doing: "order 42 created",
"payment failed: card declined". When something breaks in production, logs are
how you find out what happened.

**Analogy**

The flight recorder of a plane. Nobody reads it on a normal day; after a
problem, it is the first thing everyone looks for.

**Real example**

With pino: `logger.info({ orderId }, "order created")` and
`logger.error({ err }, "payment failed")`. Vercel, Fly.io and Cloudflare show
these lines in their dashboards. Sentry groups errors and sends an alert.

**Common mistake**

Logging secrets or personal data: the whole request body with the password, a
token, a card number. Logs are read by many people and kept for a long time.

**Doing it well**

- Use levels: `info` for normal events, `warn` for odd ones, `error` for
  failures.
- Log the context (route, user ID, order ID), never passwords, keys or tokens.
- Add an error tracker (Sentry or similar) to be warned, not just to read.
- Know where your host keeps the logs and for how long.

**Related app-safety checks:** [S03 API key in the browser](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S03-client-secret.md), [S13 Passwords on GitHub](https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security/S13-git-secrets.md).

---

Independent project, not affiliated with or endorsed by Anthropic.
