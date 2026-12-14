-- 启明 (qiming) — classic RBAC extension (tenant-scoped)
-- Incremental on 20251214000000_tenant_draft.sql
-- Tables: roles, permissions, role_permissions, user_roles
-- Seeds: admin / member + perm.manage / user.access
-- RLS: only holders of perm.manage may mutate RBAC catalog; user.access for read of own assignments

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  display_name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  slug text not null,
  display_name text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table if not exists public.user_roles (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id, role_id)
);

create index if not exists user_roles_user_idx on public.user_roles (user_id);
create index if not exists roles_tenant_idx on public.roles (tenant_id);

-- Does the current user hold a permission code in a tenant?
create or replace function public.has_permission(p_tenant uuid, p_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    where ur.tenant_id = p_tenant
      and ur.user_id = auth.uid()
      and p.code = p_code
  );
$$;

-- Admin of RBAC catalog for a tenant (aligns with 权限管理页 route guard).
create or replace function public.can_manage_permissions(p_tenant uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_permission(p_tenant, 'perm.manage')
      or exists (
        select 1
        from public.tenant_members m
        where m.tenant_id = p_tenant
          and m.user_id = auth.uid()
          and m.role in ('owner', 'admin')
      );
$$;

alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;

-- Permissions catalog: readable by any signed-in tenant member who can access the app;
-- writable only by perm.manage / tenant admin.
create policy permissions_select_authenticated on public.permissions
  for select to authenticated
  using (true);

create policy permissions_write_admin on public.permissions
  for all to authenticated
  using (
    exists (
      select 1 from public.tenants t
      where public.can_manage_permissions(t.id)
    )
  )
  with check (
    exists (
      select 1 from public.tenants t
      where public.can_manage_permissions(t.id)
    )
  );

create policy roles_select_member on public.roles
  for select to authenticated
  using (public.is_tenant_member(tenant_id));

create policy roles_write_admin on public.roles
  for all to authenticated
  using (public.can_manage_permissions(tenant_id))
  with check (public.can_manage_permissions(tenant_id));

create policy role_permissions_select_member on public.role_permissions
  for select to authenticated
  using (
    exists (
      select 1 from public.roles r
      where r.id = role_id and public.is_tenant_member(r.tenant_id)
    )
  );

create policy role_permissions_write_admin on public.role_permissions
  for all to authenticated
  using (
    exists (
      select 1 from public.roles r
      where r.id = role_id and public.can_manage_permissions(r.tenant_id)
    )
  )
  with check (
    exists (
      select 1 from public.roles r
      where r.id = role_id and public.can_manage_permissions(r.tenant_id)
    )
  );

create policy user_roles_select_self_or_admin on public.user_roles
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.can_manage_permissions(tenant_id)
  );

create policy user_roles_write_admin on public.user_roles
  for all to authenticated
  using (public.can_manage_permissions(tenant_id))
  with check (public.can_manage_permissions(tenant_id));

-- Seed global permission codes (idempotent).
insert into public.permissions (id, code, display_name, description)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0001', 'perm.manage', '权限管理', '管理角色与权限绑定；进入权限管理页'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002', 'user.access', '用户访问', '进入用户访问入口与可用资源')
on conflict (code) do nothing;

-- Demo tenant + roles (safe for local reset; remote may already have tenants).
insert into public.tenants (id, slug, display_name)
values ('11111111-1111-1111-1111-111111111111', 'demo', '启明演示租户')
on conflict (slug) do nothing;

insert into public.roles (id, tenant_id, slug, display_name, description)
values
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001',
    '11111111-1111-1111-1111-111111111111',
    'admin',
    '管理员',
    '可管理角色/权限，也可访问用户资源'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002',
    '11111111-1111-1111-1111-111111111111',
    'member',
    '成员',
    '可访问用户资源，不可进权限管理'
  )
on conflict (tenant_id, slug) do nothing;

insert into public.role_permissions (role_id, permission_id)
values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0001'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002')
on conflict do nothing;

comment on table public.roles is 'Tenant-scoped RBAC roles (admin/member seeds)';
comment on table public.permissions is 'Global permission codes (perm.manage, user.access)';
comment on function public.can_manage_permissions(uuid) is 'Gate for 权限管理页 — aligns with Vue router meta.permission=perm.manage';
