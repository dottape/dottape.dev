# Community and DotTape accounts

## Launch page

The localized launch page embeds the same Unstream demo as the home page. Playback starts on user action. The standalone player link, Studio, community links and username form remain independent of the embedded player. No account data is passed to the player.

## Username reservations

The [home page](https://dottape.dev/#claim) and the [launch page](https://dottape.dev/ph/#claim) share the same reservation form and DotTape email session. A link from Unstream can suggest an editable name via `#claim?username=mixtape`. Only a valid lowercase username is prefilled. The browser replaces the fragment with `#claim`. A suggestion never starts verification, overwrites an existing reservation or confirms a name. A reservation is one lowercase username per verified account in this issuer's namespace. The primary key prevents a second claim by the same account. The unique constraint resolves competing claims, including mixed case. A repeat request returns the saved profile without overwriting edits. Openheard display names stay independent. External federation, public profile pages, transfers and self-service name changes remain open decisions.

Apply `apps/docs/community/usernames.sql` once to the existing DotTape account database (binding `DB`) after the auth schema. Before release, check both uniqueness constraints and the account foreign key. Keep the existing delivery limits, including the pilot ceiling of 75 email requests per UTC day. A claim requires an explicit confirmation after sign-in. No email is sent when saving a name or updating the private profile.

`GET /api/community/username` returns the current account's reservation, if any. `POST /api/community/username` accepts a username and optional profile. Names begin with a letter, contain 3–24 ASCII letters, digits or underscores and may be entered with a leading @. Product and service names are reserved. `POST /api/community/username/profile` replaces the roles and optional contact details. All fields can be cleared. These routes never provide a public directory or disclose another account's email.

For internal participation counts, use `SELECT j.value AS role, count(*) AS accounts FROM community_usernames u, json_each(u.roles) j GROUP BY j.value`. People may select several roles. Keep all contact details out of exports, logs and public analytics. A reservation does not subscribe anyone to email.

The production configuration selects Openheard with `COMMUNITY_BOARD=openheard`. The [board](https://community.dottape.dev/) hosts feedback, with one shared thread per RFC across languages. RFC 0001 through 0018 use post IDs 1 through 18. Assign and verify a post ID before linking any subsequent RFC. Upvotes and downvotes are advisory. A signed-in member can change or withdraw a vote. The board keeps positive and negative totals separate. The original write routes return 410 and the scheduled task skips GitHub discussion imports. Keep the node, registry and finance jobs.

The community Worker calls the DotTape Worker through the private `DOTTAPE_IDENTITY` binding to request and verify email codes. The stable identity is the pair of the DotTape origin and the immutable DotTape user ID. Openheard uses that same ID for its local profile. Sessions, service roles and account permissions remain separate. A verified email alone cannot merge two existing IDs. Other services must verify the issuer and subject before granting a local session, and grant their own permissions. The format and offline playback have no identity dependency. An external federation protocol and cross-service sign-out remain open.

For email sign-in, send the email and six-digit code to `verify` without an alias. Existing users keep their account name. Only a valid code for a new account returns `{ "needsAlias": true }` without a session. Submit the same code with a valid alias to finish registration before the original expiry. Keep codes out of logs, URLs and persistent browser storage.

The board has its own EU D1 database, KV cache and EU R2 bucket. Public counts at `/api/dottape/analytics` feed [Open Analytics](https://stats.dottape.dev/?section=community). The main Worker uses the private `COMMUNITY_STATS` service binding for this fixed public endpoint. Exclude merged posts, pending review, internal comments and unpublished updates. The board limits the summary to its configured public categories. The reader accepts only `rfc`, `ideas`, `support`, `showcase`, `developers` and `unstream`. Unstream contributes to overall counts, while the RFC subset covers only `rfc`. Deploy the reader first. Earlier snapshots omit the Unstream gauge and display a dash until the writer reports a count.

## Embedded board

The homepage opens the featured thread on demand. The Community page and each RFC include a lazy-loaded panel, with a direct board link for readers without JavaScript. The only allowed external frame ancestor is `https://dottape.dev`. The host supplies a locale and optional numeric post ID, and sends theme changes to that exact origin. Comments, votes and login are handled inside Openheard. Openheard is the sole reply form. The embedded thread reports its height so the page can accommodate comments. The parent checks the origin and frame, and bounds the height. No draft text or bearer token crosses into the parent page.

The board requires migration `0022_downvote.sql`. In the aggregate API, `votes` remains the number of positive votes and `downvotes` counts negative votes. Neither direction is a binding decision.

## Legacy RFC pilot

The following describes the earlier pilot, retained for local tests and historical context. The production board replaces discussion, voting and mirroring. The existing email code and node sign-in paths still use the pilot authentication configuration.

The [review guide](rfc-review.md) and RFC text remain readable without a database. Openheard provides the only comment form. The direct link to the same thread remains available if the widget cannot load. The account, comment, moderation, sync and voting features below require separate configuration and remain disabled in the default deployment.

Each [proposal](open-questions.md) is static, public and translatable. Accounts are for posting and voting through the optional service. The cassette, its signatures, offline listening and the Markdown exports have no dependency on this service. The four languages share one thread per RFC. Comments are never inserted into generated documentation.

## Sign-in methods

The public pilot offers email and GitHub. Wallet sign-in and linking are paused. The release configuration sets `COMMUNITY_WALLET_LOGIN` to `false`. Only the exact string `true` enables the optional wallet prototype. While disabled, Better Auth omits the SIWE plugin and both wallet endpoints reject requests, including previously issued challenges. Existing links remain stored. Review the public documentation and privacy notice before reactivation.

## Sign-in marks

The sign-in and manual linking buttons serve unmodified marks from `apps/docs/public/brands/`. Both use visible, translated text. The decorative marks identify the sign-in methods and imply no endorsement.

- GitHub’s white Invertocat comes from the [GitHub brand toolkit](https://brand.github.com/foundations/logo), file `GitHub Logos/SVG/GitHub_Invertocat_White.svg` in the [official archive](https://brand.github.com/GitHub_Logos.zip).
- The black Ethereum diamond comes from [ethereum.org assets](https://ethereum.org/en/assets/) ([original SVG](https://ethereum.org/images/assets/svgs/eth-diamond-black.svg)). It identifies compatible Ethereum wallets. The optional prototype requests a signature on Base Sepolia and does not require a particular wallet brand.

## RFC 0006 pilot

[Privacy notice](privacy.md) · [Public discussion](https://github.com/dottape/dottape.dev/discussions/2)

The optional production configuration sets `COMMUNITY_PILOT_RFC=0006`. Only this RFC accepts sign-in and votes. The service reserves at most 75 email requests per UTC day across all recipients during the pilot. This limit is independent of the provider’s shared account quota. Sign-in requires the migrated database, the authorized mail binding and the Better Auth secret. Comment and review writes stay closed until moderation credentials, the moderator and the discussion mirror are configured. Other RFCs remain readable. The default configuration without a pilot still requires moderation for accounts.

For authorized pilot releases, set `DOTTAPE_D1_ID` in the release environment to the UUID of the migrated EU database. Set `DOTTAPE_REGISTRY_ID` to the separate [public demo registry](../scripts/federation/production.md) database and retain `DOTTAPE_EMAILFLARE_SERVICE=emailflare-unstream` for the login mail binding. Run `mise exec -- node scripts/community-release.mjs` after building. Use `--config .env.community.wrangler.json` with Wrangler in apps/docs for the dry run and deployment. The generated file is ignored. The normal static configuration omits the database, mail and scheduled bindings. Deploying it over the pilot disables these integrations. Keep all credentials in Worker secrets. The cron handler skips unconfigured services.

To deliver through a private EmailFlare Worker, set `DOTTAPE_EMAILFLARE_SERVICE` to its Worker name whenever generating the release configuration. Verify that the dry run lists `LOGIN_MAIL` bound to the named `DotTapeLogin` entrypoint. Deploy the receiving Worker first. Its `sendLoginCode(email, otp)` method must send an English sign-in template immediately, keep the six-digit code out of logs and storage, and return the boolean `true` only after the provider accepts the message. An exception or any other result invalidates the challenge. The caller never retries through a second transport.

Omitting the service name selects direct Cloudflare Email Service delivery from `login@auth.dottape.dev`. Verify this sender before switching. Both delivery modes require an authorized sending domain and an account eligible for arbitrary recipients.

## Topic and vote boundaries

RFCs 0007–0012 discuss the v0.2 file format. RFCs 0013–0018 are separate proposals for optional network services. They do not add requirements to the v0.2 reader. Each topic has its own advisory vote, moderation queue and optional GitHub Discussion.

The browser includes `?rfc=0001` through `?rfc=0018` on requests, including the start of GitHub sign-in or linking. The OAuth return address comes from that validated topic and the selected language. Older clients without a topic use RFC 0006. Accounts and abuse limits span all topics. Public posts, review queues, report actions and vote totals are scoped to one RFC.

`GET /api/community/thread?rfc=0007` returns the public counts for `support`, `revise` and `oppose`. Only the signed-in person sees their current vote. Send `{"vote":"revise"}` to `POST /api/community/vote?rfc=0007` to set or change it, or `{"vote":null}` to withdraw. The database enforces one current vote per account per RFC. Linked identities share the account. Separate accounts may belong to the same person. Votes are advisory, stay on DotTape and cannot ratify an RFC. A material rewrite should receive a new RFC number so that old votes retain their meaning.

## Local review

The unreleased `threads.sql` now allows RFCs up to 0018. A local database already initialized with the earlier 0012 checks cannot accept newer comments or votes. Do not rerun the column additions. For a disposable test, use a fresh database. To preserve an existing installation, back it up and stage a table rebuild that widens both RFC checks, retains comment, reply, report and vote IDs and restores indexes and triggers. Check row counts, foreign keys and topic isolation before switching databases.

Run `mise run verify` for the whole workspace or `mise exec -- node --test scripts/community*.test.mjs scripts/track-rights.test.mjs` for the focused suite. Tests use disposable signing keys, SQLite and simulated email, OpenAI and GitHub responses. The tests exercise the real Better Auth flow, including encrypted provider tokens, callback cookies and manual linking. They do not authenticate a real provider or exercise the live chains.

The checked-in [Worker configuration](../apps/docs/wrangler.jsonc) deliberately binds only static assets. Run the [local Worker checks](discoverability/README.md) and visit [the proposal](http://127.0.0.1:8793/rfc/0006/). With no service bindings, the comments section reports its availability and writes return 503. No test sign-in bypass ships with the site. An unavailable discussion must never prevent access to the RFC.

## Account boundaries

- [Better Auth email OTP](https://better-auth.com/docs/plugins/email-otp) creates an account on the first successful sign-in. The six-digit code expires after ten minutes or five incorrect guesses. A recipient can request one code per minute, with a second per-IP limit. Email and session data are private. Public aliases need not be unique.
- [GitHub sign-in](https://better-auth.com/docs/authentication/github) uses a GitHub App. Register the exact callback `https://dottape.dev/api/community/auth/callback/github` for production. Use a separate registration and origin for tests. For a mirrored topic the session that signed in through GitHub publishes using that user’s encrypted provider credentials. A failed authorization never falls back to the bot.
- [Sign-In with Ethereum](https://better-auth.com/docs/plugins/siwe) uses the connected browser provider and [viem’s local verifier](https://viem.sh/docs/utilities/verifyMessage) for personal keys on Base Sepolia, chain 84532. A single-use message binds the origin, address, chain, action and five-minute window. A wallet-first account receives a random public alias. Neither the address nor Better Auth’s placeholder email is supplied as its display name. No RPC, token balance, transaction, mint, secret phrase or custody is involved. Smart contract wallets and wallet recovery are outside this prototype.
- Start [manual linking](https://better-auth.com/docs/concepts/users-accounts#account-linking) from a session less than ten minutes old. GitHub requires an OAuth round trip in the same session. A new wallet requires a separate signature for that session. An account accepts one GitHub identity and one wallet. A matching email does not silently link a GitHub account. Existing accounts cannot be merged. Linking does not change the current posting identity. Sign in through GitHub to post directly. Adding an email to a wallet-only account and unlinking are future work.
- The API accepts only the configured origin for JSON writes. Keep the same-origin proxy and cookie protections. Do not expose the generic Better Auth router. Session cookies are secure, HTTP-only and expire after seven days. The account identified by a verified moderator email can inspect the private queue.

## Publication and synchronization

[OpenAI Moderation](https://developers.openai.com/api/docs/guides/moderation) receives the displayed alias and body as two text inputs. Both results must explicitly pass. Flags, timeouts and malformed responses wait for a human. The classifier cannot decide copyright, legal clearance, spam or relevance. The public page shows the latest 100 visible contributions and the moderator sees up to 100 queued items. Text is displayed literally.

Without a configured mirror, moderated submissions stay on the site. Site-only posts remain local even after a mirror is enabled and a moderator approves the post. Each comment request carries the `mirror` boolean shown during consent. A mismatch returns HTTP 409. Refresh before resubmitting. A pre-migration RFC 0006 client without a query string assumes the existing GitHub mirror.

On mirrored topics, approved submissions post to the RFC’s own [GitHub Discussion](https://docs.github.com/en/graphql/guides/using-the-graphql-api-for-discussions). Email sessions use the project bot. A report hides the local post pending review. Restoring it keeps its existing remote identity. A final rejection may withdraw a bot-authored copy. A user-authored post requires separate moderation on GitHub. An existing native GitHub post may be visible on GitHub before DotTape screens it.

The Worker’s scheduled handler reads each configured public discussion and its replies from `dottape/dottape.dev`. It checks the repository and topic, maps node IDs, compares content hashes and screens new or changed text. Missing or minimized posts disappear locally after a complete snapshot. A partial or shifting read cannot authorize removal. For each topic the prototype stops after 20 GitHub requests and screens up to 15 changes per run. Check the aggregate budget before connecting multiple topics. A failed topic does not authorize removal from another thread. Larger threads need incremental synchronization. This is eventual synchronization, with no automatic live feed in an open tab.

When a mutation has an unknown outcome, the local record remains marked `uncertain`. Audit `sending` records after interruptions and `checking` records after classifier interruption. Compare the public node, author, text and hidden comment marker against the local record before resolving the outcome. Never retry a write solely because a request timed out. Restore a missing binding only after checking authorship and the intended discussion. A marker alone conveys no authority.

## Activation checklist for a separate authorized release

1. Provision an isolated Cloudflare D1 binding named `DB`. On an empty database apply [auth.sql](../apps/docs/community/auth.sql) once, then [discussion.sql](../apps/docs/community/discussion.sql), then [threads.sql](../apps/docs/community/threads.sql). On an installation with the original discussion schema, back up the database and apply only the final migration once. Original posts are assigned to RFC 0006. Keep its original GitHub topic binding. The first file includes the Better Auth 1.7.30 schema and application constraints. Compare generated migrations before upgrades. Existing databases require migration review.
2. Configure the private login service above or set up [Email Service](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/) as `MAILER` with an authorized `MAIL_FROM`. Verify plan eligibility for arbitrary recipients. Set the private `MODERATOR_EMAIL` and a high-entropy `BETTER_AUTH_SECRET` of at least 32 characters. Secure and back up the encryption secret. Set `COMMUNITY_ORIGIN` to an exact HTTPS origin without a trailing slash for isolated tests. It defaults to `https://dottape.dev`.
3. GitHub sign-in and mirroring are optional. To use them, configure the GitHub App on the target repository with Discussions read and write and user email read access. Verify the app’s actual user permissions on the target repository. Configure `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` for user authorization. Install the app on `dottape/dottape.dev` only. Configure the numeric `GITHUB_APP_ID` and `GITHUB_INSTALLATION_ID` as decimal strings and store `GITHUB_PRIVATE_KEY` as a secret containing an unencrypted PKCS#8 PEM with real line breaks. Keep private keys out of the repository. The bot requests a [short-lived installation token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app) restricted to this repository and Discussions write permission for each bot mutation and once per scheduled import. Existing deployments may use a separately scoped `GITHUB_TOKEN` only when all three app settings are absent. An incomplete configuration or a failed grant does not fall back to that credential. For each mirrored RFC, enable Discussions and independently verify the public topic in `dottape/dottape.dev`. Assign its GraphQL node ID to `GITHUB_DISCUSSION_ID_0007` for RFC 0007, and use the equivalent suffix for other RFCs. RFC 0006 accepts the original `GITHUB_DISCUSSION_ID` when its numbered setting is absent. Each ID must be unique. Do not repoint or recycle bindings. The public consultation in GitHub Issues is separate and cannot serve as a Discussion node. Never point a local test at a live thread.
4. Configure `OPENAI_API_KEY` privately. Review [data controls](https://developers.openai.com/api/docs/guides/your-data), provider access, rate limits, privacy notices, retention and deletion, external publication consent, abuse handling and appeals. Keep credentials and user content out of logs. Moderation is free at the review date. Hosting, storage, email and other operations require their own budget review.
5. Configure a [Cron Trigger](https://developers.cloudflare.com/workers/configuration/cron-triggers/) for the scheduled handler in the authorized environment, initially every five minutes. Review provider quotas, queued items and reconciliation before opening posting. No trigger or external resource is provisioned by this change. Verify sign-in, moderation, deletion and recovery with a dedicated test installation before release.

### Delegated identity

The Community binding may request `GET /api/community/identity` with its short-lived session cookie and the configured issuer origin. Only verified accounts return an issuer, stable subject and display alias. No email, username claim, staff permissions or session token is forwarded to a client. Community must verify the issuer and retire this temporary session after exchange. This endpoint is independent of the public tape format.

### Optional passkeys

Apply `apps/docs/community/passkeys.sql` once to the existing community database before deploying the issuer. Deploy the site with the private production configuration, then the separate `dottape-auth` gateway. The gateway needs its existing private `ISSUER` binding. No app, board, or player stores private credentials.

The [Better Auth passkey plugin](https://better-auth.com/docs/plugins/passkey) uses the RP ID `dottape.dev`, discoverable credentials and required user verification. The issuer accepts registration only from an email-verified session less than ten minutes old. Users can also rename and remove their own passkeys from the profile after a recent sign-in. Removing a passkey prevents future use of that credential. Existing sessions and authorized apps have separate controls. Email sign-in remains available.

Each endpoint checks its exact origin. On `account.dottape.dev` only authenticated passkey management is available. The issuer on `auth.dottape.dev` supports sign-in and optional enrollment at consent. On `dottape.dev` sign-in establishes an issuer session before normal OAuth consent. The optional setup prompt does not approve any client scopes. On `auth.dottape.dev` the Community login can authenticate with an existing key, then exchanges the temporary session for the original single-use, verifier-bound grant. The gateway never receives the session. Unsupported browsers and cancelled prompts leave the email form available.

### Mobile social identity

The production entry module keeps the existing site and schedule and exposes mobile RPC methods on its default Worker entrypoint. Grant a service binding to this Worker only to the trusted Community service. Apply `apps/docs/community/mobile.sql` once to the account database before deploying. It adds expiring authorization transactions. Run the existing schedule to remove expired rows.

Follow the [issuer configuration](../apps/api/README.md#apple-and-google) for the registered Apple and Google clients. The browser uses [Apple’s localized button images](https://appleid.apple.com/signinwithapple/button) and the [Google sign-in guidelines](https://developers.google.com/identity/branding-guidelines). Register `https://api.dottape.dev/auth/callback/apple` and `https://api.dottape.dev/auth/callback/google` for hosted sign-in. Store provider credentials in Worker secrets. Configure each login flag independently. The issuer signs short-lived Apple credentials with its dedicated private key. The mobile app uses the system authentication surface. It never receives provider secrets or a browser session. Registration is explicit. Linking requires a fresh proof for the same verified account and does not transfer a username, votes or posts from another user.

## Hosted Community login

The public entry point at `auth.dottape.dev` uses the site Blueprint and the same verified identities. The dedicated Worker has only a private binding to the issuer. The existing email sender and username reservations stay unchanged. Session cookies are host-only. Provider keys remain on the issuer.

Before deploying the issuer, apply `apps/docs/community/hosted.sql` once to the account database. The issuer consumes a one-time grant matching the client S256 challenge within 90 seconds and deletes expired grants on its existing schedule. Publish the issuer with the generated configuration, then the separate login Worker using `../auth/wrangler.jsonc` from the docs project, then enable the Community client. Test both a web session and the short-lived mobile approval with an isolated mail sink. Mobile access requires explicit consent and never grants administrative permissions. Roll back the client first if the login service is unavailable.

## Authorizing mobile clients

Build 10 uses the Better Auth OAuth Provider plugin. Apply `apps/docs/community/oauth-provider.sql` to the account database after the existing auth and hosted migrations. It adds the provider tables and registers two public native clients for one Community resource. Verify the client IDs, exact platform callbacks and resource grants before deploying the issuer, the auth Worker and finally the Community resource server. Older clients keep using their existing routes.

The system browser opens `https://auth.dottape.dev/oauth/authorize`. The issuer moves the signed request into a ten-minute host-only cookie and presents `/sign-in` and `/consent`. Community uses a separate `/community` flow. The API relays each provider response to the initiating browser host for state verification and code exchange. New registrations require an explicit action. Sign in to the existing profile before linking a provider. The apps receive a one-use code with the original state and exchange it through `/oauth/token` using S256 PKCE. Provider credentials and DotTape session cookies remain outside the apps.

The opaque token lasts up to seven days and grants only profile access and Community reads and writes. The private Community binding checks the token, audience, active consent and verified subject on each request. Signing out of an app revokes that token at `/oauth/revoke`. At [Connected apps](https://auth.dottape.dev/profile), revoking a client removes its consent and tokens across devices for that platform. It leaves the account, linked providers and offline library intact.

Run `node --test apps/auth/*.test.mjs scripts/oauth*.test.mjs` to check the gateway, migrations, signup, linking, consent, replay and revocation without contacting providers or sending mail.

For clients requesting `unstream:preferences`, apply `apps/docs/community/oauth-preferences.sql` after the provider schema. The token exchange must explicitly request `resource=https://api.unstream.app`. The plugin checks both resource grants and the issuer projects only the corresponding claims to each service. The preferences RPC returns the verified subject without an email address. Unstream owns the preferences database. No playback settings or onboarding state are stored at the issuer. Earlier clients continue to request only Community access.

### Account handoff

The profile lives at `https://account.dottape.dev/`. Guests go through `auth.dottape.dev`. An active browser session can move from the original site to the issuer and from the issuer to the account using a destination-bound Better Auth one-time token submitted by POST. Each transfer lasts at most 60 seconds and preserves the session creation time. No parent-domain cookie is needed. A provider callback can return only to the initiating host using a short-lived marker for its OAuth state.

Unstream sends its bearer token and client ID to `POST https://auth.dottape.dev/profile-ticket`. Only the one-use ticket travels to `/open` in the fragment. The page removes the fragment before submitting to the account origin. Redemption checks the original grant again. A ticket without a matching browser session shows the public profile with a sign-in link for account controls. A different browser account is flagged and never overwritten. The verification table holds a hash of the ticket identifier for up to 60 seconds. No new schema or provider credentials are needed.

For the initial rollout, set `LEGACY_IDENTITY_PAGES=true` on the private issuer until the updated login gateway serves both hosts, then set it to `false` to redirect legacy links. Preserve the private bindings, mail records and registered provider callbacks. Test with `node --test scripts/account-host.test.mjs scripts/provider-return.test.mjs apps/auth/*.test.mjs`.

### Community authorization

Apply `apps/docs/community/oauth-community.sql` once after the provider schema. Register Community as a separate public client with S256 PKCE, a single HTTPS return URL and the profile scope. Its verified identity includes the public alias and verified email. Its private binding redeems codes and checks the exact grant on subsequent requests. The browser never receives an access token. Revoking Community leaves native clients intact. Roles remain local to Community. The older hosted form is available to deployments without an OAuth client ID.

### Opt-in links on .tape profiles

Apply [profile-links.sql](../apps/docs/community/profile-links.sql) after the usernames and account organizations migrations, before releasing the account and public Workers together. The two tables start empty. Removing a handle or managed organization cascades to its links. Existing username contact details stay private and are never copied. The public website field of an organization keeps its existing behavior.

[Manage profile links](https://account.dottape.dev/links) in a signed-in browser. Reserve a personal handle first. Each person or organization can save up to twelve HTTPS links and choose which ones to show. These can include a personal website, streaming profiles, a Facebook Page, Instagram, X or other social profiles. Service labels are based on the destination hostname. A link does not grant access to the external account. The public personal page contains the handle and those links alone. With no visible links it returns 404. Only current owners can edit organization links. An organization also needs a published profile. Removing a URL or clearing its checkbox takes it off the public page on the next request.

The four localized public pages share the existing `/@handle/` namespace. Render external addresses as outbound HTTPS links with their destination visible, without remote previews or provider sign-in. These are self-reported destinations. They confer no artist credit, streaming rights or account verification. Apps should open the hosted settings. OAuth scopes, grants and the strict existing organization profile response remain unchanged.
