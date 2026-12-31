create table site (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  name text not null, lat real not null, lon real not null, reach real not null, zone text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index site_workspace on site (workspace_id, name);
create table area (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, site_id text not null references site(id) on delete cascade,
  name text not null, kind text not null, x real not null, y real not null, width real not null, notes text not null default '', closed integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index area_site on area (workspace_id, site_id);
-- A smell event: the reports of one spell, and what people settled on.
create table event (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, site_id text not null references site(id) on delete cascade,
  cause text not null default 'open', cause_area text references area(id) on delete set null, cause_name text not null default '', wind_first text not null default '',
  settled_by text not null default '', settled_on text not null default '', why text not null default '', done text not null default '', visit text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index event_site on event (workspace_id, site_id);
-- x and y are rounded to 100 meters before they get here.
create table report (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, site_id text not null references site(id) on delete cascade, event_id text not null references event(id) on delete cascade,
  at integer not null, exact integer not null, x real not null, y real not null, strength integer, smell text not null default '', came text not null, ref text not null default '', note text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index report_site on report (workspace_id, site_id, at);
create index report_event on report (workspace_id, event_id);
create table wind (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, site_id text not null references site(id) on delete cascade,
  at integer not null, blew_from real not null, speed real not null, on_site integer not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), unique (site_id, at)
);
create index wind_site on wind (workspace_id, site_id, at);
create table activity (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, site_id text not null references site(id) on delete cascade, area_id text not null references area(id) on delete cascade,
  starts integer not null, ends integer not null, what text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index activity_site on activity (workspace_id, site_id, starts);
