# SensCritique accounts sync

People link public SensCritique accounts in oklezzgo, and movie-api imports them into `senscritique_accounts` (see movie-api `doc/accounts.md`).

With `SC_SYNC=true`, this service syncs every stored account every `SC_SYNC_INTERVAL` seconds (one day by default), through `syncSensCritiqueActivity` from `@fethcat/shared/senscritique`:

- it reads the account's activity feed, newest first, 50 entries at a time, and stops at the newest entry already seen (`activityAt`), so a night usually costs one request per account
- it adds the movies rated since then, dated by their rating
- once a week, or for an account never imported, it runs a full sync instead, since the feed misses about a third of the movies

Enable it in a single container: both scrappers share the same database.
