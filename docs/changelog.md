# DotTape changelog

See the [Community changelog](https://community.dottape.dev/changelog) for more releases and the [roadmap](/roadmap/) for upcoming work.

## Developer portal · 21 December 2026

The [developer portal](https://developers.dottape.dev/) now offers public [kit guides](https://developers.dottape.dev/guides/) and an [API playground](https://developers.dottape.dev/playground/) generated from OpenAPI. [Register an app](https://developers.dottape.dev/apps/) with your .tape account to start testing immediately. Only you and the testers you add can use its sandbox. Production requires manual approval.

When an app asks for read-only access, you can share just an ID specific to that app and environment, include your alias if requested, or decline. You can revoke access at any time under Connected apps.

Both environments use `https://auth.dottape.dev/oauth/authorize` for authorization and `https://api.dottape.dev/v1/me` to read the profile. The client ID selects the environment at sign-in. The API verifies the token on each profile request.

## Open Analytics · 20 December 2026

With your permission, Studio reports successful exports and Playground reports validation results. You can inspect and clear the [local transmission log](/privacy/).

[Open Analytics](/open-analytics/) counts a tape as completed when every playable side ends naturally after at least 90% has played. Unstream Web counts public and private tapes together without identifying individual tapes.
