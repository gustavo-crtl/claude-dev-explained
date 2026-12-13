# express-api (intentionally vulnerable)

> **Do not deploy or reuse this code.** It is never installed or run: the tests only read the files. It comes from [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety), where it tests security flaws.

A small shop API with Express, Postgres (`pg`), Mercado Pago and an OpenAI support assistant. The schema changes by hand (no migrations), the webhook does not check signatures and nothing limits login attempts.

`expected.json` lists the right answer: the status of each of the 20 terms and the three priorities of "where to start".

---

**PT:** API de exemplo com falhas de propósito: sem migrations, webhook sem assinatura e login sem rate limit. Não publique nem reaproveite este código.
