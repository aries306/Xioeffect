-- XIO 6.0 canonical Work Graph, Shadow governance, and Learning Genome foundation.
-- All records are workspace-scoped and retain the internal UUID owner boundary.

create table if not exists outcomes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  description text not null default '',
  success_criteria jsonb not null default '[]',
  status text not null default 'proposed' check (status in ('proposed','active','achieved','missed','cancelled')),
  target_date timestamptz,
  achieved_at timestamptz,
  provenance jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists outcomes_workspace_status_idx on outcomes(workspace_id,status,updated_at desc);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  outcome_id uuid references outcomes(id) on delete set null,
  title text not null,
  description text not null default '',
  status text not null default 'active' check (status in ('proposed','active','paused','completed','archived')),
  priority smallint not null default 50 check (priority between 0 and 100),
  target_date timestamptz,
  provenance jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_workspace_status_idx on projects(workspace_id,status,updated_at desc);

create table if not exists milestones (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  description text not null default '',
  status text not null default 'pending' check (status in ('pending','active','completed','blocked','cancelled')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists milestones_project_idx on milestones(project_id,status,due_at);

create table if not exists work_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  milestone_id uuid references milestones(id) on delete set null,
  title text not null,
  description text not null default '',
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  priority smallint not null default 50 check (priority between 0 and 100),
  due_at timestamptz,
  completed_at timestamptz,
  provenance jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists work_tasks_workspace_status_idx on work_tasks(workspace_id,status,priority desc,updated_at desc);

create table if not exists decisions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  context text not null default '',
  decision text not null,
  rationale text not null default '',
  status text not null default 'proposed' check (status in ('proposed','accepted','rejected','superseded','revisited')),
  decided_at timestamptz,
  provenance jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists decisions_workspace_idx on decisions(workspace_id,created_at desc);

create table if not exists people (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  display_name text not null,
  relationship text,
  organization text,
  notes text not null default '',
  provenance jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists people_workspace_name_idx on people(workspace_id,display_name);

create table if not exists work_graph_nodes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  node_type text not null check (node_type in ('outcome','project','milestone','task','document','research','decision','person','event','memory','learning','shadow')),
  entity_id uuid,
  title text not null,
  summary text not null default '',
  status text not null default 'active',
  confidence smallint check (confidence between 0 and 100),
  provenance jsonb not null default '{}',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id,node_type,entity_id)
);
create index if not exists work_graph_nodes_workspace_idx on work_graph_nodes(workspace_id,node_type,updated_at desc);
create index if not exists work_graph_nodes_provenance_idx on work_graph_nodes using gin(provenance);

create table if not exists work_graph_edges (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  source_node_id uuid not null references work_graph_nodes(id) on delete cascade,
  target_node_id uuid not null references work_graph_nodes(id) on delete cascade,
  relation_type text not null check (relation_type in ('supports','depends_on','blocks','derived_from','related','owns','advances','contradicts','supersedes')),
  confidence smallint not null default 100 check (confidence between 0 and 100),
  provenance jsonb not null default '{}',
  created_at timestamptz not null default now(),
  check (source_node_id <> target_node_id),
  unique(source_node_id,target_node_id,relation_type)
);
create index if not exists work_graph_edges_source_idx on work_graph_edges(workspace_id,source_node_id);
create index if not exists work_graph_edges_target_idx on work_graph_edges(workspace_id,target_node_id);

-- Shadow stores hypotheses and proposals separately from facts and executed actions.
create table if not exists shadow_observations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  observation_type text not null check (observation_type in ('observation','signal','hypothesis','recommendation')),
  statement text not null,
  confidence smallint not null default 50 check (confidence between 0 and 100),
  status text not null default 'candidate' check (status in ('candidate','reviewed','accepted','dismissed','expired')),
  evidence jsonb not null default '[]',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shadow_observations_workspace_idx on shadow_observations(workspace_id,status,created_at desc);

create table if not exists action_proposals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  proposal_type text not null,
  provider text,
  summary text not null,
  payload jsonb not null default '{}',
  evidence jsonb not null default '[]',
  risk_level text not null default 'low' check (risk_level in ('low','medium','high','critical')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired','executing','executed','failed','verified')),
  idempotency_key text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id,idempotency_key)
);
create index if not exists action_proposals_queue_idx on action_proposals(workspace_id,status,created_at);

create table if not exists action_approvals (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references action_proposals(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  decision text not null check (decision in ('approved','rejected','revoked')),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists action_approvals_proposal_idx on action_approvals(proposal_id,created_at desc);

create table if not exists action_executions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references action_proposals(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  provider text not null,
  status text not null check (status in ('queued','running','succeeded','failed','dead_letter')),
  attempt integer not null default 0,
  lease_expires_at timestamptz,
  provider_operation_id text,
  result jsonb not null default '{}',
  error_code text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists action_executions_queue_idx on action_executions(status,lease_expires_at,created_at);

create table if not exists outcome_verifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  proposal_id uuid references action_proposals(id) on delete set null,
  outcome_id uuid references outcomes(id) on delete set null,
  verification_status text not null check (verification_status in ('verified','partially_verified','unverified','failed')),
  evidence jsonb not null default '[]',
  verifier text not null,
  verified_at timestamptz not null default now()
);
create index if not exists outcome_verifications_workspace_idx on outcome_verifications(workspace_id,verified_at desc);

create table if not exists learning_genome_signals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  signal_type text not null check (signal_type in ('knowledge','skill','gap','interest','goal','behavior','confidence','retention','experience','mastery','curiosity')),
  subject text not null,
  value jsonb not null default '{}',
  confidence smallint not null default 50 check (confidence between 0 and 100),
  provenance jsonb not null default '{}',
  observed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists learning_genome_workspace_idx on learning_genome_signals(workspace_id,signal_type,observed_at desc);

create table if not exists learning_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  event_type text not null check (event_type in ('user_decision','verified_outcome','signed_provider_result','reflection','correction')),
  source_id uuid,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists learning_events_workspace_idx on learning_events(workspace_id,created_at desc);
