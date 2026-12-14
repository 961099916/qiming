# 启明 (qiming) — System Architecture

> Display name: **启明** · Slug: **qiming** · Separate product from `astock-review`  
> Phase-1 posture: empty-shell scaffold with **controlled tools / MCP only** (no arbitrary local shell or arbitrary code execution).

## 1. System context

启明 is a Jarvis-style personal assistant platform: a multi-tenant desktop + web product that orchestrates AI agents, structured tools (MCP components), and project workflows (Trellis), with cloud backends on Cloudflare Workers and data on Supabase.

```text
┌─────────────────────────────────────────────────────────────────┐
│                         Users / Tenants                          │
└───────────────┬─────────────────────────────┬───────────────────┘
                │                             │
        ┌───────▼────────┐            ┌───────▼────────┐
        │ apps/desktop   │            │ apps/web       │
        │ Electron+Vue3  │            │ Vue3 SPA       │
        │ + auto-updater │            │ (browser)      │
        └───────┬────────┘            └───────┬────────┘
                │  HTTPS / WS                  │
                └──────────────┬───────────────┘
                               │
        ┌──────────────────────▼──────────────────────┐
        │         Cloudflare edge (multi-Worker)       │
        │  api · auth · ai-gateway · mcp-registry      │
        └───────┬───────────────────────┬─────────────┘
                │                       │
        ┌───────▼────────┐      ┌───────▼────────────┐
        │ Supabase       │      │ Model / MCP hosts  │
        │ Auth+DB+RLS    │      │ (allowlisted only) │
        └────────────────┘      └────────────────────┘

Local (desktop Phase-1):
  Electron main ──► Tool Broker (allowlist) ──► MCP components
                 └──► Trellis bridge (read/write .trellis patterns)
  FORBIDDEN: arbitrary shell, arbitrary eval/code exec
```

### External actors

| Actor | Role |
|-------|------|
| End user (tenant member) | Uses desktop/web; runs AI sessions inside tenant |
| Tenant admin | Manages members, MCP allowlist, Trellis project bindings |
| Platform operator | Deploys Workers, manages GitHub Releases, secrets in GH/CF |
| Trellis CLI / agents | Local workflow runtime; 启明 adapts patterns, does not embed secrets |
| MCP component authors | Ship allowlisted tool packages consumed by the broker |

### Product locks

- Brand/display: 启明; repo/slug: `qiming`
- Not coupled to `astock-review` product surface or data
- Phase-1 sandbox: **controlled tools and MCP only**
- Stack: Electron (multi-platform) · Vue3 · multiple CF Workers · GH Actions · Supabase multi-tenant · Trellis integration

---

## 2. Monorepo package layout

pnpm workspace + TypeScript. Phase-1 is an **empty shell**: packages exist, wire up, and run placeholders; business logic comes later.

```text
qiming/
├── apps/
│   ├── desktop/          # Electron main/preload/renderer (Vue3)
│   └── web/              # Vue3 SPA (Vite)
├── services/             # Cloudflare Workers (one deployable unit each)
│   ├── api/              # Core HTTP API (tenant-scoped)
│   ├── auth/             # Session exchange / tenant claims helpers
│   ├── ai-gateway/       # Model routing + policy enforcement
│   └── mcp-registry/     # Published MCP component catalog (metadata)
├── packages/
│   ├── shared/           # Types, IDs, env helpers
│   ├── ui/               # Shared Vue UI primitives (placeholder)
│   ├── auth/             # Multi-tenant auth client/skeleton
│   ├── mcp-protocol/     # MCP component protocol types + validation
│   ├── trellis-bridge/   # Trellis integration adapters (no secrets)
│   └── security-policy/  # Allowlist / forbid arbitrary shell+exec
├── mcp-components/
│   └── example-echo/     # Example MCP component (controlled tool)
├── supabase/
│   ├── migrations/       # Tenant schema draft
│   └── config.toml       # Local Supabase draft
├── .trellis/             # Trellis project hooks (adapted from 九夏 patterns)
├── .github/workflows/    # CF deploy + desktop multi-platform release
├── docs/architecture.md
├── .env.example
└── README.md
```

### Dependency direction

```text
apps/*  →  packages/{ui,auth,shared,mcp-protocol,trellis-bridge,security-policy}
services/*  →  packages/{shared,auth,mcp-protocol,security-policy}
mcp-components/*  →  packages/{mcp-protocol,shared}
```

Apps never import other apps. Workers never import Electron-only modules. Security policy is a hard dependency of the desktop tool broker and `ai-gateway`.

---

## 3. Multi-backend boundaries (Cloudflare Workers)

Phase-1 uses **multiple Workers/services**, not a single monolith Worker.

| Service | Responsibility | Non-goals |
|---------|----------------|-----------|
| `services/api` | Tenant CRUD stubs, health, version | Model calls, MCP execution |
| `services/auth` | Token/session helpers layered on Supabase Auth | Storing long-lived secrets in client |
| `services/ai-gateway` | Prompt/session stubs; enforces tool policy before any model tool-use | Local shell; arbitrary code |
| `services/mcp-registry` | Component metadata registry (name, version, permissions) | Hosting untrusted binaries |

### Boundary rules

1. **Trust boundary at Worker ingress**: every request carries tenant context (JWT + `tenant_id` claim); Workers reject missing/mismatched tenant.
2. **No cross-Worker DB sharing via global state**: shared persistence is Supabase only; Workers talk over HTTPS with service bindings or public routes as configured.
3. **ai-gateway is the only path to models** from product UIs in Phase-1 cloud path.
4. **MCP execution in Phase-1 desktop** stays local behind the Electron tool broker; cloud Workers publish allowlists/metadata, they do not execute arbitrary tenant code on CF.
5. **Separate `wrangler` projects** per service so deploys, secrets, and rollbacks are independent.

### Suggested routes (stubs)

```text
api.*/health
api.*/v1/tenants/:id/...
auth.*/v1/session/exchange
ai-gateway.*/v1/sessions
ai-gateway.*/v1/completions   (stub)
mcp-registry.*/v1/components
```

---

## 4. Supabase multi-tenant model (draft)

### Principles

- One Supabase project (Phase-1); isolation via `tenant_id` + RLS
- Auth users map to memberships; never trust client-supplied tenant without membership check
- Soft-delete and audit columns reserved for later phases

### Core tables (draft)

```text
tenants
  id uuid pk
  slug text unique
  display_name text
  created_at timestamptz

profiles
  user_id uuid pk → auth.users
  display_name text
  created_at timestamptz

tenant_members
  tenant_id uuid → tenants
  user_id uuid → auth.users
  role text  -- owner | admin | member
  primary key (tenant_id, user_id)

mcp_allowlist
  tenant_id uuid → tenants
  component_id text
  version_constraint text
  enabled boolean
  primary key (tenant_id, component_id)

ai_sessions
  id uuid pk
  tenant_id uuid → tenants
  user_id uuid → auth.users
  status text
  created_at timestamptz

trellis_project_bindings
  id uuid pk
  tenant_id uuid → tenants
  local_project_key text   -- opaque client-side key, not a secret
  label text
  created_at timestamptz
```

### RLS sketch

- `tenant_members` readable by the authenticated user for their own rows
- All tenant-scoped tables: `exists (select 1 from tenant_members m where m.tenant_id = row.tenant_id and m.user_id = auth.uid())`
- Writes: role-gated (`owner`/`admin` for allowlist and bindings)

Phase-1 ships SQL migrations as **draft**; RLS policies are present but product flows are stubs.

---

## 5. Cloudflare + GitHub Actions

### Deploy (Workers)

- Workflow: `.github/workflows/deploy-cloudflare.yml`
- Triggers: push to `main` (and manual `workflow_dispatch`)
- Matrix or sequential deploy of `services/{api,auth,ai-gateway,mcp-registry}` via `wrangler deploy`
- Secrets (placeholders only in docs/CI): `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- Per-service vars: `SUPABASE_URL`, `SUPABASE_ANON_KEY` / service role only on server Workers that need it (never in desktop renderer)

### Desktop release

- Workflow: `.github/workflows/release-desktop.yml`
- Matrix: `macos-latest`, `windows-latest`, `ubuntu-latest`
- Build Electron artifacts; upload to **GitHub Releases**
- Code signing / notarization secrets as placeholders: `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` (macOS); Windows cert placeholders as needed
- Updater feed points at GitHub Releases (electron-updater style)

### CI draft policy

- No real secrets in repo; `.env.example` + GH Actions secret names only
- `pnpm install` + typecheck/build stubs on PR
- Deploy jobs require environment protection when secrets are later attached

---

## 6. Electron multi-platform + updater

### Process model

| Process | Privilege | Duties |
|---------|-----------|--------|
| Main | Node, OS APIs | Window lifecycle, updater, **tool broker**, Trellis bridge FS access |
| Preload | Bridged | Expose narrow `contextBridge` API; no raw Node to renderer |
| Renderer | Vue3 | UI only; calls preload IPC |

### Updater

- `electron-updater` (or equivalent) checking GitHub Releases
- Channels: `latest` (stable); optional `beta` later
- Main process owns download/install; renderer only shows status events

### Multi-platform

- Targets: macOS (dmg/zip), Windows (nsis/portable), Linux (AppImage/deb as chosen in packaging config)
- GH Actions matrix produces all three; version from git tag `v*`

### Phase-1 desktop security

- `contextIsolation: true`, `nodeIntegration: false`
- IPC allowlist; tool invocations go through `packages/security-policy` then MCP broker
- **No** terminal spawn API for arbitrary commands
- **No** `eval` / dynamic script execution of model-supplied code

---

## 7. Trellis integration points

Adapted from 九夏 (`ios-action-assistant`) Trellis skills/agents — **patterns only, no secrets copied**.

### Surfaces 启明 cares about

| Trellis surface | 启明 integration |
|-----------------|------------------|
| `.trellis/workflow.md` | Project workflow source of truth; desktop can open/status |
| `.trellis/config.yaml` | Local config; 启明 reads selected keys via bridge |
| `.trellis/tasks/` | Task tree listing / deep-link into task artifacts |
| `.trellis/spec/` | Inject conventions into AI session context (read-only by default) |
| `.trellis/agents/{implement,check}.md` | Channel-runtime agent cards; map to MCP/agent profiles |
| `trellis channel` | Optional: spawn/review workers; 启明 orchestrates via CLI bridge, not by reimplementing the log format |
| `trellis mem` | Session insight; out of Phase-1 runtime critical path |
| Platform dirs (`.cursor/`, etc.) | Not owned by 启明; Trellis manages; 启明 does not overwrite secrets |

### Bridge package (`packages/trellis-bridge`)

- Resolve project root + `.trellis` presence
- Read workflow phase / active task metadata (stub APIs)
- Never store Trellis or provider API keys in 启明 cloud DB
- Channel operations shell out only to **allowlisted** `trellis` subcommands with argv validation (not free-form shell)

### Repo bootstrap

Phase-1 includes a minimal `.trellis/` stub so `trellis`-aware agents recognize the project; full `trellis init` can refresh later.

---

## 8. AI orchestration + MCP component protocol

### Orchestration (Phase-1)

```text
UI → ai-gateway (cloud) or local session controller (desktop)
   → planner stub
   → tool broker (security-policy allowlist)
   → MCP component invoke
   → model continuation (stub)
```

Cloud and desktop share protocol types from `packages/mcp-protocol`. Desktop is where MCP **execution** happens in Phase-1; cloud enforces policy and records session metadata.

### MCP component protocol (draft)

A component is a versioned package under `mcp-components/<id>` with:

```text
manifest:
  id, name, version
  permissions: [ "net:https", "fs:workspace-read", ... ]  # closed enum
  tools: [{ name, inputSchema, outputSchema }]
entry: exported handler conforming to McpToolHandler
```

Rules:

1. Components declare permissions; broker intersects with tenant `mcp_allowlist` + global deny list
2. Unknown permission bits → reject load
3. Example component `example-echo` only echoes input (no FS/net/shell)
4. Protocol package validates manifests with zod (or equivalent) before registration

### AI ↔ tools contract

- Model may request tools by name only from the **session allowlist**
- Arguments validated against JSON schema before invoke
- Results returned as structured content; no opaque “run this bash” tool in Phase-1

---

## 9. Security boundary (Phase-1)

### Hard forbids

| Forbidden | Rationale |
|-----------|-----------|
| Arbitrary local shell (`sh -c`, `cmd`, PowerShell free-form) | Prevents RCE via prompt injection |
| Arbitrary code execution (`eval`, `new Function`, dynamic `import()` of model URLs) | Same |
| Unallowlisted MCP components | Supply-chain / capability escape |
| Putting service-role keys in Electron renderer or web bundle | Tenant data breach |

### Allow (controlled)

- Explicit MCP tools registered in-process
- Allowlisted `trellis` CLI subcommands with fixed argv shapes
- HTTPS to configured Workers / Supabase / model providers
- Workspace file read/write only when a component’s declared permission includes it **and** path is sandboxed to project root

### Enforcement points

1. `packages/security-policy` — pure functions: `assertToolAllowed`, `assertNoShell`, `assertPathInWorkspace`
2. Electron main tool broker — last gate before invoke
3. `services/ai-gateway` — rejects tool calls not in policy for cloud-planned sessions
4. Supabase RLS — tenant isolation regardless of client bugs

### Threat notes (Phase-1 scope)

- Prompt injection → mitigated by no shell/exec tools and schema-checked MCP only
- Malicious component → mitigated by allowlist + permission enum + code review before registry publish
- Token theft → httpOnly/session patterns via Supabase Auth; minimal claims in JWT

---

## 10. Phase-1 empty-shell scope vs later

| In Phase-1 | Deferred |
|------------|----------|
| Monorepo layout + runnable placeholders | Real model providers |
| Auth + tenant schema draft | Billing, SSO |
| Example MCP component | Rich tool ecosystem |
| GH Actions drafts + `.env.example` | Live production secrets |
| Trellis stub + bridge APIs | Deep channel UI |
| Electron updater wiring stubs | Signed release pipeline fully configured |

---

## 11. Local development (see README)

High level: `pnpm install` → run web / desktop / worker stubs → optional Supabase local via CLI. Details and scripts live in the repository `README.md`.
