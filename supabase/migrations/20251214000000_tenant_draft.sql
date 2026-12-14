-- 启明 (qiming) — multi-tenant schema draft (Phase-1)
-- RLS enabled; wire product flows later.

create extension if not exists "pgcrypto";

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.tenant_members (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create table if not exists public.mcp_allowlist (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  component_id text not null,
  version_constraint text not null default '*',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (tenant_id, component_id)
);

create table if not exists public.ai_sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'stub',
  created_at timestamptz not null default now()
);

create table if not exists public.trellis_project_bindings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  local_project_key text not null,
  label text,
  created_at timestamptz not null default now(),
  unique (tenant_id, local_project_key)
);

create or replace function public.is_tenant_member(p_tenant uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenant_members m
    where m.tenant_id = p_tenant
      and m.user_id = auth.uid()
  );
$$;

alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.tenant_members enable row level security;
alter table public.mcp_allowlist enable row level security;
alter table public.ai_sessions enable row level security;
alter table public.trellis_project_bindings enable row level security;

create policy tenants_select_member on public.tenants
  for select using (public.is_tenant_member(id));

create policy profiles_select_self on public.profiles
  for select using (user_id = auth.uid());

create policy profiles_update_self on public.profiles
  for update using (user_id = auth.uid());

create policy tenant_members_select_own on public.tenant_members
  for select using (user_id = auth.uid() or public.is_tenant_member(tenant_id));

create policy mcp_allowlist_select_member on public.mcp_allowlist
  for select using (public.is_tenant_member(tenant_id));

create policy ai_sessions_select_member on public.ai_sessions
  for select using (public.is_tenant_member(tenant_id));

create policy trellis_bindings_select_member on public.trellis_project_bindings
  for select using (public.is_tenant_member(tenant_id));
