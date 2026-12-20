BEGIN;
GRANT SELECT ON TABLE public.calendar_events, public.reminders, public.user_preferences TO service_role;
REVOKE TRUNCATE ON TABLE public.calendar_events, public.reminders, public.push_devices, public.push_deliveries, public.user_preferences FROM service_role;
COMMIT;
