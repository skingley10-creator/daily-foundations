# Push sender

Use Cloudflare Workers Free and a private KV namespace bound as `PUSH_KV`. Set a Worker secret named `PAIRING_CODE` to a unique, randomly generated value of at least 24 characters. Keep it private. The Worker creates a VAPID key pair in private KV on first pairing. Do not expose KV contents. Keep the Worker URL in the app's push configuration after deployment.

Create these UTC Cron Triggers, which the Worker filters against Europe/London time to handle daylight saving:
- `15 8,9 * * *`
- `0 12,13 * * *`
- `30 20,21 * * *`

Pair each installed browser through Settings using the pairing code. The code is not saved in the app. Push delivery requires browser permission and network access. The sender stores only push endpoints and hashed random device tokens. No health records are transmitted. Disabling removes the server registration when reachable, then unsubscribes locally. Expired subscriptions are removed on a 404/410 response.

The sender sends an empty Web Push message. The service worker supplies the generic reminder text. KV deduplication is best effort because KV is eventually consistent. Free-tier limits and push-provider delivery can affect timing.
