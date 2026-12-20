do $$
declare
  anchor timestamptz := nullif(current_setting('app.seed_anchor', true), '')::timestamptz;
begin
  execute format(
    'alter table public.messages alter column created_at set default %L::timestamptz',
    anchor + interval '1 minute'
  );
end;
$$;

