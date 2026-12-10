create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- Enable pg_net for outbound Supabase -> Svix webhook dispatch
create extension if not exists pg_net;

create or replace function public.notify_svix_on_insert()
returns trigger
language plpgsql
security definer
as $$
begin
  perform net.http_post(
    url := 'https://svix.com<YOUR_SVIX_APP_ID>/msg/',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <YOUR_SVIX_API_KEY>'
    ),
    body := jsonb_build_object(
      'eventType', 'supabase.record.inserted',
      'payload', row_to_json(NEW)
    )
  );
  return NEW;
end;
$$;

create trigger tr_webhook_events_svix
after insert on public.webhook_events
for each row execute function public.notify_svix_on_insert();
