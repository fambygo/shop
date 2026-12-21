-- The Edge Functions run as service_role, which got no SELECT/INSERT on the new checkout tables.
-- paddle-webhook failed to log events ("permission denied for table paddle_events") and
-- create-paddle-checkout could not read an order back after a race.
grant select, insert on public.paddle_events to service_role;
grant select on public.orders to service_role;
