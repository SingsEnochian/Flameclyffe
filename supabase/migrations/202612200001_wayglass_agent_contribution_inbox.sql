-- Invite-only, write-once contribution intake for Hearthaven.
-- Submission capabilities are stored as SHA-256 digests; public roles get no table access.
create table if not exists public.wayglass_agent_contribution_invites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  token_sha256 text not null unique check (token_sha256 ~ '^[0-9a-f]{64}$'),
  label text not null default 'Hearthaven contribution' check (char_length(label) between 1 and 120),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  consumed_at timestamptz,
  check (expires_at > created_at)
);

create table if not exists public.wayglass_agent_contributions (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null unique references public.wayglass_agent_contribution_invites(id),
  kind text not null check (kind in ('comment','idea','question','patch','other')),
  sender_label text check (sender_label is null or char_length(sender_label) between 1 and 80),
  sender_label_verified boolean not null default false,
  body text not null check (char_length(body) between 1 and 8000),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_status text check (review_status is null or review_status in ('seen','follow-up','closed')),
  review_note text check (review_note is null or char_length(review_note) <= 2000)
);
create index if not exists wayglass_agent_contributions_inbox_idx
  on public.wayglass_agent_contributions(submitted_at desc);

alter table public.wayglass_agent_contribution_invites enable row level security;
alter table public.wayglass_agent_contributions enable row level security;
revoke all on public.wayglass_agent_contribution_invites from anon, authenticated;
revoke all on public.wayglass_agent_contributions from anon, authenticated;
grant all on public.wayglass_agent_contribution_invites to service_role;
grant all on public.wayglass_agent_contributions to service_role;

create or replace function public.wayglass_submit_agent_contribution(
  p_token_sha256 text,
  p_kind text,
  p_sender_label text,
  p_body text
) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_invite public.wayglass_agent_contribution_invites%rowtype;
  v_id uuid;
begin
  if p_token_sha256 !~ '^[0-9a-f]{64}$'
     or p_kind not in ('comment','idea','question','patch','other')
     or p_body is null or char_length(btrim(p_body)) not between 1 and 8000
     or (p_sender_label is not null and char_length(btrim(p_sender_label)) not between 1 and 80) then
    raise exception 'invalid_submission' using errcode = '22023';
  end if;

  select * into v_invite
    from public.wayglass_agent_contribution_invites
    where token_sha256 = p_token_sha256
    for update;
  if not found or v_invite.revoked_at is not null or v_invite.consumed_at is not null
     or v_invite.expires_at <= clock_timestamp() then
    raise exception 'invitation_unavailable' using errcode = '22023';
  end if;

  insert into public.wayglass_agent_contributions(invite_id,kind,sender_label,body)
    values (v_invite.id,p_kind,nullif(btrim(p_sender_label),''),btrim(p_body))
    returning id into v_id;
  update public.wayglass_agent_contribution_invites
    set consumed_at = clock_timestamp() where id = v_invite.id;
  return v_id;
end;
$$;
revoke all on function public.wayglass_submit_agent_contribution(text,text,text,text) from public, anon, authenticated;
grant execute on function public.wayglass_submit_agent_contribution(text,text,text,text) to service_role;

comment on table public.wayglass_agent_contributions is
'Private Hearthaven contribution inbox. Sender labels are participant-supplied and explicitly unverified. Contributions do not grant access, permissions, task assignment, or merge authority.';
