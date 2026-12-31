-- When someone first settled an event. It stays when the event is opened again, so only an owner can take out its reports, its wind or its lines of work.
alter table event add column finished_at text;
update event set finished_at = updated_at where cause <> 'open';
create trigger event_finished after update of cause on event when new.cause <> 'open' and new.finished_at is null
begin update event set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id; end;
create trigger event_added_finished after insert on event when new.cause <> 'open' and new.finished_at is null
begin update event set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id; end;
