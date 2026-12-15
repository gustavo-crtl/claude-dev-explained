# django-recipes (reduced mode)

> **Do not deploy or reuse this code.** It is never installed or run: the tests only read the files.

A small recipe site in Django: pages from templates, login with `django.contrib.auth`, recipes and comments in a database, two migrations, a cached list and a read-only JSON endpoint (`/api/recipes/`). The login has no rate limit and the only logs are `print()` calls.

Django is not one of the stacks the inventory script knows, so it runs in **reduced mode** and sees little (most terms come out `not-applicable`). The skill must confirm each term with Grep and Read, following `references/reduced-mode.md`.

`expected.json` has two answers: what the script gives (`terms`, checked by `npm test`) and the statuses accepted in the skill's map (`skill.accepted`, checked by `tests/eval/compare.mjs`).

---

**PT:** site de receitas em Django, para testar o modo reduzido (o script não conhece Django; a skill confere cada termo com Grep e Read). Não publique nem reaproveite este código.
