# Reduced mode: finding the terms with Glob and Grep

Use when `summary.mode` is `reduced` (a stack the script does not know) or when
Node is not available. The script's statuses for these projects are weak: it
only sees generic files. Confirm each term yourself and mark as `unknown` what
you cannot confirm. Open a file with Read before citing a line from it.

Keep it short: one or two Grep calls per term, limited to code folders (skip
`node_modules`, `vendor`, `venv`, `.venv`, `dist`, `build`).

## First: recognize the stack

| Stack | Signs |
|-------|-------|
| Django | `manage.py`, `settings.py`, `urls.py`, `requirements.txt` with `Django` |
| Flask | `from flask import`, `@app.route` |
| Laravel | `artisan`, `composer.json` with `laravel/framework`, `routes/web.php` |
| Plain PHP | `.php` files with `$_GET`, `$_POST`, `mysqli`, `PDO` |
| Rails | `Gemfile` with `rails`, `config/routes.rb`, `app/controllers/` |
| Go | `go.mod`, `net/http`, `gin`, `echo`, `fiber` |
| Spring | `pom.xml` or `build.gradle` with `spring-boot` |
| Flutter / mobile | `pubspec.yaml`, `lib/main.dart` (front-end only; the back-end is usually Firebase or Supabase) |

## Where each term usually lives

| Term | Django / Flask | Laravel / PHP | Rails | Other |
|------|----------------|---------------|-------|-------|
| front-end | `templates/`, `static/` | `resources/views/`, `*.blade.php` | `app/views/` | `public/`, `web/`, `lib/` (Flutter) |
| back-end, endpoint | `urls.py` `path(`, `@app.route` | `routes/*.php` `Route::get` | `config/routes.rb` | `HandleFunc`, `@GetMapping` |
| database, crud | `models.py`, `.objects.filter/create`, SQLAlchemy | `app/Models/`, Eloquent `::create`, `->update` | `app/models/`, `.create`, `.where` | ORM calls |
| authentication | `@login_required`, `django.contrib.auth`, Flask-Login | `Auth::`, `middleware('auth')`, Breeze, Sanctum | `devise`, `has_secure_password` | JWT libraries |
| env-vars | `os.environ`, `os.getenv`, `env(` | `env(`, `config(` | `ENV[` | `os.Getenv`, `.env.example` |
| middleware | `MIDDLEWARE` in settings, `@app.before_request` | `app/Http/Middleware/` | `before_action` | `Use(` |
| rate-limit | `django-ratelimit`, `Flask-Limiter` | `throttle:` | `rack-attack` | `rate`, `limiter` |
| cache | `cache.get`, `@cache_page`, `lru_cache` | `Cache::` | `Rails.cache` | `redis` |
| webhook | routes with `webhook` | routes with `webhook` | routes with `webhook` | routes with `webhook` |
| migration | `migrations/` folders | `database/migrations/` | `db/migrate/` | `migrations/` |
| rollback | migrations with reverse or `down` | `down()` methods | `def down`, `change` | Git tags |
| logs | `logging.getLogger`, Sentry | `Log::`, `logger(` | `Rails.logger` | `log.` |

RLS is `not-applicable` unless the project uses Postgres with policies
(`CREATE POLICY`) or Supabase. Git, branch, deploy and staging work as in full
mode: the inventory's Git and deploy facts are reliable in any stack.

## Without Node

There is no inventory. Use the table above for every term, and Glob for the
deploy files (`vercel.json`, `netlify.toml`, `Dockerfile`, `fly.toml`,
`.github/workflows/*`). Git: a `.git/HEAD` file means `found`; branch is then
`unknown` (reading branches needs the script). Skip `startHere` from the script: build it yourself
with the rule in the map template.
