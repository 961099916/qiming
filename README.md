# 启明 (qiming)

Jarvis-style personal assistant platform — **Phase-1 empty shell**.

| | |
|---|---|
| Display name | 启明 |
| Slug | `qiming` |
| Security (Phase-1) | Controlled tools / MCP **only** — no arbitrary local shell or arbitrary code execution |
| Stack | Electron (multi-platform) · Vue3 · Cloudflare Workers · Supabase multi-tenant · Trellis · GitHub Actions |

Architecture: [`docs/architecture.md`](./docs/architecture.md)

Git / branch rules (AI-mandatory): [`docs/git-workflow.md`](./docs/git-workflow.md)

## Repository layout

```text
apps/desktop          Electron + Vue3 renderer + tool broker
apps/web              Vue3 SPA
services/api          CF Worker — core API stub
services/auth         CF Worker — auth/session stub
services/ai-gateway   CF Worker — AI + policy gate
services/mcp-registry CF Worker — MCP catalog metadata
packages/*            shared, auth, ui, mcp-protocol, security-policy, trellis-bridge
mcp-components/example-echo   example controlled MCP component
supabase/             tenant schema draft + local config
.trellis/             Trellis project (workflow, spec, tasks)
.cursor/ .claude/ .codex/ .codebuddy/   Trellis IDE adapters
.agents/skills/       shared Trellis skills (Codex + other agents)
.workbuddy/           thin pointer — WorkBuddy uses .codebuddy/ + AGENTS.md
.github/workflows/    CI, CF deploy draft, desktop release draft
```

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io) 9+
- Optional: Cloudflare account + Wrangler, Supabase CLI, Trellis CLI

## Trellis / multi-IDE

Initialized for Cursor, Claude Code, Codex, and CodeBuddy (`trellis init … --cursor --codex --codebuddy --claude`).

**WorkBuddy:** no Trellis `--workbuddy` flag. WorkBuddy reads the same `.codebuddy/` + root `AGENTS.md` + `.agents/skills/` set (see `.workbuddy/README.md`).

**Codex hooks (owner machine only):** project files are under `.codex/` (`hooks.json` + scripts). Do **not** commit personal global config. The owner must:

1. Set `features.hooks = true` in `~/.codex/config.toml` (Codex 0.129+; older versions: `codex_hooks = true`).
2. Approve once via `/hooks` in Codex.

Without those steps, Trellis workflow breadcrumb / native sub-agent context may not auto-inject (agents retain a pull fallback).

## Setup

```bash
cp .env.example .env
pnpm install
```

Do **not** commit `.env`. Use GitHub Actions secrets for `CLOUDFLARE_*`, signing keys, etc.

## Run the empty shell locally

### Web (Vue3)

```bash
pnpm dev:web
# http://127.0.0.1:5173/login
```

RBAC 演示（登录 / 权限管理 / 用户访问）与 mock→Supabase 切换说明：[`docs/rbac-auth.md`](./docs/rbac-auth.md)。

### Desktop (Electron)

If Electron’s postinstall fails to download, retry with a mirror:

```bash
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ pnpm install
```

```bash
pnpm dev:desktop
```

Starts Vite on `:5174`, bundles main/preload, opens Electron. Try **Invoke example-echo** (controlled MCP). There is **no** shell tool.

### Cloudflare Workers (stubs)

```bash
pnpm dev:api           # :8787  /health
pnpm dev:auth          # :8788
pnpm dev:ai-gateway    # :8789
pnpm dev:mcp-registry  # :8790
```

### Supabase Auth + RBAC (local)

Default web auth mode is **supabase** (not mock). Handbook: [`docs/rbac-auth.md`](./docs/rbac-auth.md).

```bash
npx supabase start
npx supabase db reset   # migrations + seed users (admin@qiming.local / admin123)
npx supabase status     # copy API URL + anon key into .env
pnpm --filter @qiming/web dev
```

### Typecheck

```bash
pnpm typecheck
```

## Public deploy (Cloudflare)

| Surface | Where it lives | URL |
|---------|----------------|-----|
| Web SPA (`@qiming/web`) | **Cloudflare Pages** project `qiming-web` | https://qiming-web.pages.dev |
| API / Auth / AI / MCP | **Cloudflare Workers** | `*.961099916.workers.dev` (see below) |
| Desktop (Electron) | **GitHub Releases only** via `release-desktop.yml` | not on Cloudflare |

Workers already live:

- https://qiming-api.961099916.workers.dev
- https://qiming-auth.961099916.workers.dev
- https://qiming-ai-gateway.961099916.workers.dev
- https://qiming-mcp-registry.961099916.workers.dev

**Local vs production (web)**

- Local: `pnpm dev:web` → http://127.0.0.1:5173 (uses `.env` / `.env.example`; default `VITE_AUTH_MODE=supabase`).
- Production Pages build injects the public `*.workers.dev` URLs above and `VITE_AUTH_MODE=supabase` in CI. Put `VITE_SUPABASE_URL` in GitHub Variables and `VITE_SUPABASE_ANON_KEY` in Secrets — never commit keys or bake non-anon secrets into the frontend bundle.

**Trigger Cloudflare deploy**

1. Push to `main` (paths under `apps/web/**`, `services/**`, `packages/**`, lockfile, or the workflow file), or
2. GitHub → Actions → **deploy-cloudflare** → **Run workflow** (`workflow_dispatch`).

Required repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. The token needs **Workers** deploy permissions **and** Account → **Cloudflare Pages → Edit** (Pages Write) for `wrangler pages deploy`. For live Pages login also set Variable `VITE_SUPABASE_URL` and Secret `VITE_SUPABASE_ANON_KEY`.

SPA deep links (`/login`, `/permissions`, `/access`) use `apps/web/public/_redirects` (`/* → /index.html` 200) for Pages fallback.

## CI / CD

| Workflow | Purpose | Secrets / Vars |
|----------|---------|----------------|
| `ci.yml` | install + typecheck | — |
| `deploy-cloudflare.yml` | Workers matrix + Pages (`qiming-web`) | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; Pages Auth: `VITE_SUPABASE_URL` (var), `VITE_SUPABASE_ANON_KEY` (secret) |
| `release-desktop.yml` | macOS / Windows / Linux → GitHub Releases | `CSC_*`, `APPLE_*`, `GITHUB_TOKEN` |

Deploy/release jobs **skip** when Cloudflare secrets are missing. Pages may build without live Auth keys until Supabase vars/secrets are set. Desktop stays on Releases — do **not** put Electron on Cloudflare Pages.

## Security reminder

Phase-1 forbids:

- arbitrary local shell
- arbitrary code execution (`eval` / dynamic model-supplied code)

Allowed: allowlisted MCP components (e.g. `example-echo`) and allowlisted Trellis CLI argv shapes via `packages/trellis-bridge`.
