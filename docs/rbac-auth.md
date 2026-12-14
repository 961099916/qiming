# RBAC + Auth（Web 演示）

Phase-1 在 `apps/web` 落地三页：登录、权限管理、用户访问；数据模型为经典 RBAC（可挂租户）。

## 路由

| Path | 权限 | 说明 |
|------|------|------|
| `/login` | 公开 | 会话登录 |
| `/access` | `user.access` | 已登录用户访问入口 |
| `/permissions` | `perm.manage` | 角色/权限管理（仅管理员） |

路由守卫与 SQL `public.can_manage_permissions(tenant_id)` / `public.has_permission(...)` 对齐。

## 数据模型（迁移）

增量迁移：`supabase/migrations/20251214120000_rbac_classic.sql`

- `permissions` — 全局权限码（种子：`perm.manage`、`user.access`）
- `roles` — 租户内角色（种子：`admin`、`member`）
- `role_permissions` — 角色↔权限
- `user_roles` — 用户↔角色（含 `tenant_id`）

本地应用：

```bash
npx supabase start
npx supabase db reset
```

## Mock 演示账号

默认 `VITE_AUTH_MODE=mock`（`packages/auth` → `createMockAuthClient`）：

| Email | Password | 角色 | 可进权限管理 |
|-------|----------|------|--------------|
| `admin@qiming.local` | `admin123` | admin | 是 |
| `member@qiming.local` | `member123` | member | 否 |

## Mock → 真 Supabase Auth

1. 在 Supabase 创建项目，执行上述迁移。
2. 复制 `.env.example` → `apps/web/.env`（或仓库根 `.env`，按 Vite 约定）：
   ```bash
   VITE_AUTH_MODE=supabase
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```
3. 在 `packages/auth` 实现 `createSupabaseAuthClient`：用 `@supabase/supabase-js` 的 `signInWithPassword` / `getSession`，并用 PostgREST 读 `roles` / `permissions` / `user_roles`（RLS 已按 `perm.manage` 收紧写路径）。
4. 将演示用户改为真实 `auth.users`，并写入对应 `user_roles`（或登录后由触发器绑定默认 `member`）。

当前仓库保留 `createSupabaseAuthClient` 类型兼容入口；未配置 SDK/密钥时会抛出明确错误，避免静默假登录。

## 本地打开三页

```bash
pnpm install
pnpm --filter @qiming/web dev
# 或：pnpm dev:web
# http://127.0.0.1:5173/login
```
