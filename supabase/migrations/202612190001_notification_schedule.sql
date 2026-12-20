BEGIN;
ALTER TABLE public.calendar_events ADD COLUMN IF NOT EXISTS notification_offsets integer[] NOT NULL DEFAULT ARRAY[0];
ALTER TABLE public.calendar_events ADD CONSTRAINT calendar_notification_offsets_valid CHECK (notification_offsets <@ ARRAY[0,5,10,15,30,60,1440]);
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS schedule_timezone text;
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS monthly_anchor integer CHECK (monthly_anchor BETWEEN 1 AND 31);
ALTER TABLE public.push_deliveries ADD COLUMN IF NOT EXISTS delivered_at timestamptz;
-- Existing claims predate the lease protocol; treat them as delivered.
UPDATE public.push_deliveries SET delivered_at=coalesce(created_at,now()) WHERE delivered_at IS NULL;
COMMIT;
