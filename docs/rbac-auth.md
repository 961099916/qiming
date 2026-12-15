# RBAC + Auth（真 · Supabase）

本仓库的 Web 权限演示使用 **Supabase Auth + RLS + Custom Access Token Hook**，经典模型：

**User → Role → Permission**（租户维度；表：`roles` / `permissions` / `role_permissions` / `user_roles` + `tenants` / `tenant_members` / `profiles`）。

权威参考：

- [Custom Claims & RBAC](https://supabase.com/docs/guides/api/custom-claims-and-role-based-access-control-rbac)
- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Custom Access Token Hook](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook)

## 硬约束

1. **禁止**把授权信息放进 `user_metadata`。角色/权限由 `custom_access_token_hook` 写入 JWT **`app_metadata.qiming_rbac`**；敏感写操作再经 RPC/`has_permission` **实时查 `user_roles`**（不只信 JWT）。
2. RBAC 表全部 **RLS ON**。`authenticated` 不能给自己提权；写路径需要 **`perm.manage`**。
3. 策略按 **select / insert / update / delete** 拆分；系统角色 `admin`（`is_system`）不可删。
4. 生产默认 **`VITE_AUTH_MODE=supabase`**。`mock` 仅当显式设置，且视为不安全演示。

## 路由

| Path | 权限 | 说明 |
|------|------|------|
| `/login` | 公开 | `signInWithPassword` |
| `/access` | `user.access` | 用户访问入口 |
| `/permissions` | `perm.manage` | 角色/权限/绑定 CRUD |

## 迁移

| 文件 | 内容 |
|------|------|
| `20251214000000_tenant_draft.sql` | tenants / profiles / tenant_members |
| `20251214120000_rbac_classic.sql` | roles / permissions / bindings + 种子 |
| `20251215120000_rbac_hook_rls.sql` | Hook、收紧 RLS、`authorize`、审计、管理 RPC |

本地启用 Hook：`supabase/config.toml` → `[auth.hook.custom_access_token]`。

## 本地：supabase start + 种子用户

```bash
# 需要 Docker + Supabase CLI（npx 亦可）
npx supabase start
npx supabase db reset   # 跑 migrations + seed.sql
npx supabase status     # 复制 API URL 与 anon key
```

`supabase/seed.sql` 写入 **auth.users**（不是前端硬编码表）：

| Email | Password | RBAC |
|-------|----------|------|
| `admin@qiming.local` | `admin123` | admin → perm.manage + user.access |
| `member@qiming.local` | `member123` | member → user.access |

种子还会写入 `profiles`、`tenant_members`、`user_roles`（演示租户 `11111111-1111-1111-1111-111111111111`）。

### Web 环境

根目录或 `apps/web/.env`：

```bash
VITE_AUTH_MODE=supabase
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<anon key from supabase status>
```

```bash
pnpm install
pnpm --filter @qiming/web dev
# http://127.0.0.1:5173/login
```

用 admin 登录 → `/permissions` 可：创建/改名/删角色（非系统）、勾选角色↔权限、勾选用户↔角色。

### 仅本地 mock（不安全）

```bash
VITE_AUTH_MODE=mock
```

不要用于 Pages / 生产。

## 云项目对接（尚未创建项目时不阻塞本地）

1. 在 [Supabase Dashboard](https://supabase.com/dashboard) 建项目。
2. `npx supabase link --project-ref <ref>` 后 `npx supabase db push`（或 SQL Editor 顺序执行 migrations）。
3. Authentication → Hooks → 启用 **Custom Access Token**，指向 `public.custom_access_token_hook`（云上与 `config.toml` 等价）。
4. 创建用户：Dashboard Auth Users，或 Admin API；再插入 `profiles` / `tenant_members` / `user_roles`（或复用 seed 逻辑改密码）。
5. 把项目 URL + **anon** key 配到本地 `.env` 或 GitHub Secrets/Vars（见下）。**切勿提交密钥。**

## Cloudflare Pages 登录 / 验证 CRUD

部署构建注入（仓库 Secrets / Vars，勿进 git）：

| 变量 | 来源建议 |
|------|----------|
| `VITE_AUTH_MODE` | 固定 `supabase` |
| `VITE_SUPABASE_URL` | GitHub **Variable** |
| `VITE_SUPABASE_ANON_KEY` | GitHub **Secret** |

见 `.github/workflows/deploy-cloudflare.yml` 的 `deploy-web` job。URL/anon 未配置时 job 会跳过或告警，不阻塞本地开发。

上线后验证：

1. 打开 Pages URL → `/login`，用云项目用户（或同步后的种子邮箱）登录。
2. admin：进入 `/permissions`，增删改角色、勾选权限与用户角色，刷新后仍生效。
3. member：不能进 `/permissions`，仅 `/access`。

## 包说明

- `packages/auth`：`createSupabaseAuthClient`（`@supabase/supabase-js` + PostgREST/RPC）；`createMockAuthClient` 仅显式 mock。
- 管理写路径优先 RPC：`assign_user_role` / `revoke_user_role` / `set_role_permission` / `list_tenant_rbac_members`（内部再查 `user_roles`）。
