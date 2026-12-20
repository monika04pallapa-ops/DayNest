BEGIN;
REVOKE TRUNCATE, TRIGGER, REFERENCES
ON TABLE public.push_devices, public.stickerverse_cloud, public.push_deliveries
FROM anon, authenticated;
COMMIT;
