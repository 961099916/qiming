-- Local seed users for supabase db reset (NOT for production).
-- Password for both: admin123 / member123 (bcrypt via extensions.crypt).
-- UUIDs align with earlier mock demo ids for continuity.

create extension if not exists pgcrypto with schema extensions;

-- Admin
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '22222222-2222-2222-2222-222222222201',
  'authenticated',
  'authenticated',
  'admin@qiming.local',
  extensions.crypt('admin123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"display_name":"启明管理员"}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
) on conflict (id) do nothing;

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
) values (
  '22222222-2222-2222-2222-222222222201',
  '22222222-2222-2222-2222-222222222201',
  jsonb_build_object(
    'sub', '22222222-2222-2222-2222-222222222201',
    'email', 'admin@qiming.local',
    'email_verified', true
  ),
  'email',
  '22222222-2222-2222-2222-222222222201',
  now(),
  now(),
  now()
) on conflict do nothing;

-- Member
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '22222222-2222-2222-2222-222222222202',
  'authenticated',
  'authenticated',
  'member@qiming.local',
  extensions.crypt('member123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"display_name":"启明成员"}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
) on conflict (id) do nothing;

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
) values (
  '22222222-2222-2222-2222-222222222202',
  '22222222-2222-2222-2222-222222222202',
  jsonb_build_object(
    'sub', '22222222-2222-2222-2222-222222222202',
    'email', 'member@qiming.local',
    'email_verified', true
  ),
  'email',
  '22222222-2222-2222-2222-222222222202',
  now(),
  now(),
  now()
) on conflict do nothing;

insert into public.profiles (user_id, display_name)
values
  ('22222222-2222-2222-2222-222222222201', '启明管理员'),
  ('22222222-2222-2222-2222-222222222202', '启明成员')
on conflict (user_id) do update set display_name = excluded.display_name;

insert into public.tenant_members (tenant_id, user_id, role)
values
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222201', 'admin'),
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222202', 'member')
on conflict do nothing;

insert into public.user_roles (tenant_id, user_id, role_id)
values
  (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222201',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222202',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002'
  )
on conflict do nothing;
