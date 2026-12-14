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

### Supabase (optional)

```bash
npx supabase start
npx supabase db reset   # applies migrations/ draft
```

### Typecheck

```bash
pnpm typecheck
```

## CI / CD drafts

| Workflow | Purpose | Secrets (placeholders) |
|----------|---------|------------------------|
| `ci.yml` | install + typecheck | — |
| `deploy-cloudflare.yml` | deploy each Worker | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |
| `release-desktop.yml` | macOS / Windows / Linux → GitHub Releases | `CSC_*`, `APPLE_*`, `GITHUB_TOKEN` |

Deploy/release jobs **skip or no-op** until secrets are configured.

## Security reminder

Phase-1 forbids:

- arbitrary local shell
- arbitrary code execution (`eval` / dynamic model-supplied code)

Allowed: allowlisted MCP components (e.g. `example-echo`) and allowlisted Trellis CLI argv shapes via `packages/trellis-bridge`.
