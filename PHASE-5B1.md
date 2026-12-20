Phase 5B.1 preliminary device-security patch
- Push registration checks authenticated owner, secure context, permission and VAPID key; retires subscriptions with unknown/different owner or key.
- Serializes registration and cleanup within a tab; account deletion also attempts local push cleanup.
- Includes previously applied privilege revocation as a separate repeatable migration.
- No foreground/background coordination change yet: server scheduling must be upgraded together with it. No VAPID keys or deployment yet.
- Build not verified: offline npm cache lacked dependencies. Cross-tab races, failed logout cleanup, and real push delivery remain to be tested.
