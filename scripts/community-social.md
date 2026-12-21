# Optional DotTape sign-in methods

Email verification remains available for setup and recovery. Usernames are optional reservations tied to the immutable account. Mobile clients receive separate sessions with explicit consent. Each link requires proof of control of the account and the provider.

For each provider, configure the exact web callback on a trusted HTTPS DotTape origin. Keep each switch off until the corresponding application, privacy disclosures, cookie behavior and real-device flow have been reviewed.

| Provider | Opt-in variable | Private Worker credentials | Hosted callback |
| --- | --- | --- | --- |
| Google | COMMUNITY_GOOGLE_LOGIN=true | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | https://api.dottape.dev/auth/callback/google |
| Apple | COMMUNITY_APPLE_LOGIN=true | APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY | https://api.dottape.dev/auth/callback/apple |

Use a Google web OAuth client. For Apple, register a web Services ID and store the signing key only as a secret on the private issuer. See the [provider configuration](../apps/api/README.md#apple-and-google). Only Apple's form return may originate from https://appleid.apple.com. Register each environment separately. Never disable the OAuth state cookie check.

For legacy same-origin clients only, a deliberate action after a fresh verified DotTape sign-in can POST JSON to /api/community/link-google or /api/community/link-apple. Subsequent POSTs to /api/community/google or /api/community/apple may sign in an already linked account. Provider selection and the return to the local username section are fixed on the server. An optional lang value selects en, it, fr or es. The provider subject is unique within its provider namespace. A different provider email, including an Apple relay address, requires the same explicit link flow. The hosted sign-up form supports explicit registration. Revocation UI, service-wide logout and native OAuth clients remain separate work.

For the native flow, the private identity service binding is the only channel that can start a mobile sign-in, opt into new account creation or exchange the resulting one-use code. The app asks about an existing account before signup. The normal web sign-in still forbids implicit registration. See the mobile social identity section in docs/community.md.
