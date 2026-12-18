# Optional DotTape sign-in methods

This stage adds server operations only. No UI, provider credentials or production release are included. Keep email verification as the account bootstrap and recovery route. Usernames remain optional reservations linked to the immutable DotTape account. Openheard already trusts the private DotTape identity binding. A future Unstream integration must verify the DotTape issuer and immutable subject, obtain explicit consent and maintain separate sessions, permissions and sign-out. Neither an email match nor a username establishes ownership.

For each provider, configure the exact web callback on a trusted HTTPS DotTape origin. Keep each switch off until the corresponding application, privacy disclosures, cookie behavior and real-device flow have been reviewed.

| Provider | Opt-in variable | Private Worker credentials | Callback under the DotTape origin |
| --- | --- | --- | --- |
| Google | COMMUNITY_GOOGLE_LOGIN=true | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | /api/community/auth/callback/google |
| Apple | COMMUNITY_APPLE_LOGIN=true | APPLE_CLIENT_ID, APPLE_CLIENT_SECRET | /api/community/auth/callback/apple |

Use a Google web OAuth client. For Apple, register a web Services ID and rotate its signed client secret before expiry. Do not copy the signing key into the Worker. Only Apple's form return may originate from https://appleid.apple.com. Register each environment separately. Never disable the OAuth state cookie check.

After a fresh verified DotTape sign-in, a deliberate action can POST JSON to /api/community/link-google or /api/community/link-apple. Subsequent POSTs to /api/community/google or /api/community/apple may sign in an already linked account. Provider selection and the return to the local username section are fixed on the server. An optional lang value selects en, it, fr or es. The provider subject is unique within its provider namespace. A different provider email, including an Apple relay address, requires the same explicit link flow. No account is created through these providers. Revocation UI, service-wide logout and native OAuth clients remain separate work.
