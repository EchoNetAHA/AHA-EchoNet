-- PRODUCTION PILOT CANDIDATE: start with no eligible accounts.
-- Apply as one reviewed transaction; do not apply staging-only file separately.
-- Existing legacy tables, grants, RLS and rows are unchanged.
BEGIN;
create schema aha_notebook_internal;
revoke all on schema aha_notebook_internal from public, anon, authenticated;

create table public.aha_notebook_workspaces_v1 (
  profile_id uuid primary key references public.aha_profiles(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  workspace jsonb not null,
  updated_at timestamptz not null default now(),
  constraint aha_notebook_workspace_shape_v1 check ((
    jsonb_typeof(workspace) = 'object'
    and workspace->>'schema' = 'aha-notebook-workspace-v1'
    and workspace->'version' = '1'::jsonb
    and workspace->>'ownerId' = profile_id::text
    and jsonb_typeof(workspace->'notebooks') = 'array'
    and jsonb_typeof(workspace->'folders') = 'array'
    and jsonb_typeof(workspace->'documents') = 'array'
    and jsonb_typeof(workspace->'history') = 'array'
    and octet_length(workspace::text) <= 16777216
  ) is true)
);

create table public.aha_notebook_workspace_revisions_v1 (
  profile_id uuid not null references public.aha_notebook_workspaces_v1(profile_id) on delete cascade,
  revision bigint not null check (revision > 0),
  workspace jsonb not null,
  recorded_at timestamptz not null default now(),
  primary key (profile_id, revision)
);

alter table public.aha_notebook_workspaces_v1 enable row level security;
alter table public.aha_notebook_workspace_revisions_v1 enable row level security;
revoke all on public.aha_notebook_workspaces_v1, public.aha_notebook_workspace_revisions_v1
  from public, anon, authenticated;
grant select on public.aha_notebook_workspaces_v1, public.aha_notebook_workspace_revisions_v1 to authenticated;
grant insert (profile_id, revision, workspace) on public.aha_notebook_workspaces_v1 to authenticated;
grant update (revision, workspace) on public.aha_notebook_workspaces_v1 to authenticated;

create policy aha_notebook_workspace_select_own_v1 on public.aha_notebook_workspaces_v1
  for select to authenticated using (profile_id = (select auth.uid()));
create policy aha_notebook_workspace_insert_own_v1 on public.aha_notebook_workspaces_v1
  for insert to authenticated with check (profile_id = (select auth.uid()));
create policy aha_notebook_workspace_update_own_v1 on public.aha_notebook_workspaces_v1
  for update to authenticated using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));
create policy aha_notebook_revisions_select_own_v1 on public.aha_notebook_workspace_revisions_v1
  for select to authenticated using (profile_id = (select auth.uid()));

create function aha_notebook_internal.validate_workspace_v1()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if auth.uid() is distinct from new.profile_id then
    raise exception 'notebook owner mismatch' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    if new.revision <> 1 then
      raise exception 'initial revision must be 1' using errcode = '23514';
    end if;
  else
    if new.profile_id is distinct from old.profile_id or new.revision <> old.revision + 1 then
      raise exception 'workspace revision conflict' using errcode = '23514';
    end if;
  end if;
  -- The pure client engine also validates all graph and block semantics.
  -- Enforce own, private record identity on the database boundary.
  if jsonb_typeof(new.workspace->'documents') = 'array' and
     jsonb_typeof(new.workspace->'history') = 'array' then
    if exists (
      select 1 from (
        select value from jsonb_array_elements(new.workspace->'documents')
        union all select value from jsonb_array_elements(new.workspace->'history')
      ) d
      where d.value->>'ownerId' is distinct from new.profile_id::text
        or d.value->>'visibility' is distinct from 'private'
        or d.value->>'schema' is distinct from 'aha-notebook-document-v1'
    ) then
      raise exception 'invalid private document owner or visibility' using errcode = '23514';
    end if;
  end if;
  new.updated_at = statement_timestamp();
  return new;
end
$$;

-- Narrow privileged trigger only: archive the previous committed row.
-- Direct INSERT/UPDATE/DELETE on the history table are not granted to clients.
-- Internal schema is not exposed, function cannot be used as a public RPC.
create function aha_notebook_internal.archive_workspace_v1()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is distinct from old.profile_id or new.profile_id is distinct from old.profile_id
     or new.revision <> old.revision + 1 then
    raise exception 'notebook archive owner or revision mismatch' using errcode = '42501';
  end if;
  insert into public.aha_notebook_workspace_revisions_v1(profile_id,revision,workspace,recorded_at)
  values(old.profile_id,old.revision,old.workspace,old.updated_at);
  return null;
end
$$;

revoke all on function aha_notebook_internal.validate_workspace_v1() from public, anon, authenticated;
revoke all on function aha_notebook_internal.archive_workspace_v1() from public, anon, authenticated;
create trigger aha_notebook_workspace_validate_v1 before insert or update on public.aha_notebook_workspaces_v1
  for each row execute function aha_notebook_internal.validate_workspace_v1();
create trigger aha_notebook_workspace_archive_v1 after update on public.aha_notebook_workspaces_v1
  for each row execute function aha_notebook_internal.archive_workspace_v1();

-- Private server-managed membership; no client may enumerate or mutate.
-- The production rollout starts with an empty private list.
create table aha_notebook_internal.pilot_members_v1 (
  profile_id uuid primary key references public.aha_profiles(id) on delete cascade
);
revoke all on aha_notebook_internal.pilot_members_v1 from public, anon, authenticated;
alter table aha_notebook_internal.pilot_members_v1 enable row level security;

-- Only a boolean about the caller; no arbitrary target or user-supplied ID.
create function aha_notebook_internal.pilot_member_v1()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from aha_notebook_internal.pilot_members_v1 where profile_id=(select auth.uid()))
$$;
revoke all on function aha_notebook_internal.pilot_member_v1() from public, anon, authenticated;
grant usage on schema aha_notebook_internal to authenticated;
grant execute on function aha_notebook_internal.pilot_member_v1() to authenticated;

-- Existing owner policies remain conjunctive with the new restrictive policy.
create policy aha_notebook_workspace_pilot_v1 on public.aha_notebook_workspaces_v1
  as restrictive for all to authenticated
  using ((select aha_notebook_internal.pilot_member_v1()))
  with check ((select aha_notebook_internal.pilot_member_v1()));
create policy aha_notebook_revisions_pilot_v1 on public.aha_notebook_workspace_revisions_v1
  as restrictive for select to authenticated
  using ((select aha_notebook_internal.pilot_member_v1()));

-- PostgREST entrypoint is security invoker, no arguments, no information about others.
create function public.aha_notebook_pilot_access_v1()
returns boolean language sql stable security invoker set search_path = ''
as $$ select aha_notebook_internal.pilot_member_v1() $$;
revoke all on function public.aha_notebook_pilot_access_v1() from public, anon, authenticated;
grant execute on function public.aha_notebook_pilot_access_v1() to authenticated;
COMMIT;
