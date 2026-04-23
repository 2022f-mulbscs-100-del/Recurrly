<wizard-report>
# PostHog post-wizard report

The wizard has completed a deep integration of PostHog analytics into the Recurly Expo app. Here is a summary of all changes made:

- **`app.config.js`** (new): Dynamic Expo config that reads `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` from `.env` and exposes them via `Constants.expoConfig.extra`, replacing static `app.json` for runtime config.
- **`src/config/posthog.ts`** (new): PostHog client singleton configured with batching, feature flags, lifecycle capture, and debug mode. Reads credentials from `expo-constants`.
- **`app/_layout.tsx`**: Wrapped the app in `PostHogProvider` (with autocapture for touches), and added manual screen tracking via `posthog.screen()` on every route change with Expo Router.
- **`app/(auth)/sign-in.tsx`**: Added `user_signed_in` (with `posthog.identify`), `sign_in_failed`, and `$exception` error capture events.
- **`app/(auth)/sign-up.tsx`**: Added `sign_up_submitted`, `email_verification_submitted`, `user_signed_up` (with `posthog.identify`).
- **`app/(tabs)/Settings.tsx`**: Added `user_signed_out` event and `posthog.reset()` to clear the identity on sign-out.
- **`app/components/SubscriptionCard.tsx`**: Added `subscription_card_expanded` event with subscription name, price, currency, billing, and category properties.
- **`app/(tabs)/index.tsx`**: Wrapped the add icon in a `Pressable` and fires `add_subscription_tapped` on tap.

## Events

| Event | Description | File |
|-------|-------------|------|
| `user_signed_in` | Fired when a user successfully signs in with email and password | `app/(auth)/sign-in.tsx` |
| `sign_in_failed` | Fired when a sign-in attempt fails, with the error message as a property | `app/(auth)/sign-in.tsx` |
| `sign_up_submitted` | Fired when a user submits the sign-up form with email and password | `app/(auth)/sign-up.tsx` |
| `email_verification_submitted` | Fired when a user submits the email verification code during sign-up | `app/(auth)/sign-up.tsx` |
| `user_signed_up` | Fired when a user successfully completes sign-up and email verification | `app/(auth)/sign-up.tsx` |
| `user_signed_out` | Fired when a user signs out from the Settings screen | `app/(tabs)/Settings.tsx` |
| `subscription_card_expanded` | Fired when a user expands a subscription card to view details | `app/components/SubscriptionCard.tsx` |
| `add_subscription_tapped` | Fired when the user taps the add subscription button on the home screen | `app/(tabs)/index.tsx` |

## Next steps

We've built some insights and a dashboard for you to keep an eye on user behavior, based on the events we just instrumented:

- **Dashboard**: [Analytics basics](https://us.posthog.com/project/393044/dashboard/1498209)
- **Sign-up Funnel**: [https://us.posthog.com/project/393044/insights/zrCRl75p](https://us.posthog.com/project/393044/insights/zrCRl75p)
- **Daily Sign-ins & Sign-ups**: [https://us.posthog.com/project/393044/insights/crJDSSH8](https://us.posthog.com/project/393044/insights/crJDSSH8)
- **Sign-in Failure Rate**: [https://us.posthog.com/project/393044/insights/SVSCvCFk](https://us.posthog.com/project/393044/insights/SVSCvCFk)
- **Churn Signal: Sign-outs Over Time**: [https://us.posthog.com/project/393044/insights/ThazbmXP](https://us.posthog.com/project/393044/insights/ThazbmXP)
- **Subscription Engagement: Cards Expanded**: [https://us.posthog.com/project/393044/insights/seUkyKMc](https://us.posthog.com/project/393044/insights/seUkyKMc)

### Agent skill

We've left an agent skill folder in your project. You can use this context for further agent development when using Claude Code. This will help ensure the model provides the most up-to-date approaches for integrating PostHog.

</wizard-report>
