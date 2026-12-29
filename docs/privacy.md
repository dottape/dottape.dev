# Privacy notice

29 December 2026 · dottape.dev

You can read proposals and try the format without an account. **Anyone can read and copy a published comment.**

## Who handles your data

Walter Franchetti, Italy, is the data controller for DotTape. To send a private request about your data or a moderation decision, use the email link on [Walter Franchetti’s contact page](https://wa.lter.it/). Include “DotTape privacy” in the subject.

This notice covers the website and [DotTape community](/community/). Operators of other players and nodes decide how their own services process data.

## When you visit

- **[DotTape Studio](https://studio.dottape.dev/).** Editing and export run in your browser by default. You can make a tape without signing in or uploading files. The downloaded file includes the audio, track titles and publisher name you entered.
- **Connection and security.** Cloudflare delivers the pages and may process your IP address, time, requested path, browser information and security signals. It can set technical cookies to check the connection. We have a legitimate interest in keeping the site available and preventing abuse.
- **Preferences.** When you choose a language, your browser saves it locally and sends your choice to DotTape in a first-party cookie for up to 180 days. Without this cookie, the homepage uses your browser’s language settings. In personal mode, the [Playground](/playground/) saves the side, position and direction on your device against an edition fingerprint. Guest mode keeps position in memory. Clear site data in your browser to remove saved preferences.
- **Files and player.** File inspection runs on your device. Loading the embedded Unstream player connects your browser to unstream.app and shares connection information. Only when you choose to open your file in that player does the browser pass it a complete copy, including embedded metadata, without its filename or modification date. The file stays out of discussions.
- **Drafts.** You can copy text to your device clipboard. If you paste it into another service, that service’s rules also apply.

## Private Studio projects · Pilot

Signing in with a .tape account is optional. Studio receives an ID unique to the editor and a reference to your permission. Signing in alone does not upload your work.

You can save private creator profiles and project plans in Cloudflare D1. A plan can include track titles, durations, the order on each side, credits, booklet text and optional Suno clip IDs. Studio stores original audio and images in private Cloudflare R2 storage only when you choose to upload them. You can delete your profiles, projects and saved files.

With separate permission, an assistant connected to Studio through the Model Context Protocol (MCP) can list projects, read plans and create new ones. The assistant receives the plan data you authorize. It cannot access original files, change or delete existing projects, or publish a tape. Check your assistant provider’s privacy terms before sharing a plan. You can grant access for up to seven days and disconnect the assistant sooner.

If you connect Suno and DotTape to the same assistant, you authorize each service separately. The assistant can use selected song titles, durations and optional Suno clip IDs to prepare a plan in Studio. Review what you share with each service. Studio has no access to your Suno account. You choose the audio files on your device. Disconnect each service in your assistant’s settings.

Deleting your .tape account also queues private Studio data for removal. Unattached uploads become eligible for cleanup after 24 hours.

## Optional measurement of Meta ads

**Measurement is off by default.** On the campaign page you can accept or decline it. Either way, the page works in full. A cookie named `dottape.meta` remembers your choice for 180 days on dottape.dev only. You can change your choice at any time in [ad preferences at the bottom of the campaign page](/ph/#ad-settings). Withdrawing consent stops future reports.

With your consent, DotTape reports visits to that page and clicks there on links to Studio and Product Hunt to Meta Platforms Ireland to measure ad performance. Your browser sends a Meta Pixel image request without loading a Meta script. Our server sends the same event via the Conversions API. A random ID lets Meta match the two reports of each event.

Meta receives the event type and time, campaign page path, event ID, IP address and browser user agent. We exclude URL query strings, audio and claim form entries. Depending on your browser settings, Meta may also receive and use its own cookies. See [Meta’s privacy policy](https://www.facebook.com/privacy/policy/).

## Ecosystem measurements

The [observatory](/open-analytics/) reads public node and provider reports and, where authorized, aggregate statistics from GitHub and Cloudflare. Providers process requests under their own privacy policies. DotTape adds no tracking cookies, visitor identifiers or browser fingerprints for these measurements and does not reconstruct sessions or link visits across sites.

We keep country, route section and GitHub referring domain separate. We exclude query strings and dynamic identifiers. If any category has fewer than 10 observations, we withhold that whole breakdown for the interval. Top pages use a separate rule. Each approved public path needs at least 10 successful HTML GET requests per quarter hour. Cloudflare supplies daily counts of distinct IP addresses, including automation. We receive no addresses in that report.

Where enabled, we read daily Cloudflare Web Analytics aggregates for approved public pages only. We keep device type, browser family, operating system family and country in separate groups. We exclude account and authentication pages. The issuer can release rounded account counts after threshold checks. It sends no account details to the observatory. We skip our referral counter and optional play and campaign reports when we receive a Global Privacy Control or Do Not Track signal. This does not disable network operations or provider-side processing.

For successful page navigations on dottape.dev we read the browser’s `Referer` header, which may be missing or inaccurate. We count only approved external domains, without storing the URL or linking the domain to a country, page or listener. Temporary counters normally expire within 48 hours. We publish only domains with at least 10 qualifying requests per completed UTC day, without a referral total. These safeguards limit inference but cannot guarantee anonymity. Music follows the separate rules below.

## Optional listening and tool reports

On the web, these choices start off and last for the open page. In Unstream Web Options, choose independently whether to share listening milestones and editorial actions, import successes or diagnostics such as playback errors. In Studio and Playground you can share export or validation outcomes and example download requests. All features work without reporting. Embedded players skip these reports. Global Privacy Control and Do Not Track override consent.

The web app sends each permitted event without cookies to `https://api.dottape.dev/api/analytics/events/v1`. The message contains the event type, product, platform, distribution channel, schema version and, for listening, completion policy version. Public and private tapes share the same counts. There is no privacy flag, file name, hash, audio, text, account, device or session identifier. The player keeps coverage intervals in memory. Offline or failed messages are discarded without retry.

Open the transmission log to check event types, destination and delivery outcomes. Acceptance means the server accepted a request. It does not guarantee publication. The log stays in memory on this device. Clear it at any time or withdraw consent to stop future sends and clear the corresponding entries. Leaving the page clears the log. Neither action recalls earlier reports.

**Unstream on iOS via TestFlight.** From build 17, internal and external testers can turn on listening reports at the last step of setup or later in Settings → Optional analytics. The switch starts off. Only this device remembers your permission across launches, for this distribution channel and listening policy version. The choice never syncs with your account.

With permission, the app sends new listening milestones and editorial actions, including artwork views, to `https://api.dottape.dev/api/analytics/events/v1` under the `testflight` channel. It skips past activity, imports and diagnostics. You can inspect and clear the local transmission log or withdraw permission at any time.

Cloudflare processes network details, including the IP address, and records receipt time. Analytics Engine retains events for three months. Timing and uncommon combinations can permit indirect identification. We keep only thresholded aggregates in the public reporting database. See [Open Analytics](/open-analytics/) for publication and retention rules.

## Separate counter for public demo tracks and downloads

**Play counts are off by default.** On unstream.app, choose whether to count plays when you first insert a recognized public tape. This browser saves your yes or no on this device. If you agree, counting starts automatically for verified public tapes, including local copies. Change your choice in Options at any time to stop future reports. Clearing site data resets the choice. If storage is blocked, it lasts only in the open page.

Embedded players ask separately in Options for each loaded tape. They never inherit the saved preference. You can listen either way.

Only approved public demos qualify. When you open a local file or pass it to Unstream, the player compares its complete SHA-256 on your device with the approved list and public catalog. It never sends your file, its name or an unknown hash for analytics. Private copies and Studio or Playground previews are excluded.

With your consent and an exact public match, Unstream sends only the archive digest, side and track position to dottape.dev once per qualifying play. The counter uses no cookies or listener IDs. Cloudflare sees connection details for delivery and security. DotTape immediately adds plays to UTC totals without storing individual play reports or listening histories.

The two [public nodes](/rfc/0002/) separately count complete public archive responses by edition, independently of the player setting. HEAD requests, byte ranges and technical checks are excluded. A delivery does not establish that someone saved the file or listened. Repeat downloads can count again.

[Open Analytics Live](https://stats.dottape.dev/) publishes exact aggregate counts from the first qualifying play and the first complete public download. We publish no listener IDs or exact event times. When traffic is low, someone who knows when you were listening may infer which track you played by watching the numbers change. Totals do not measure unique listeners.

[Plays by player](https://stats.dottape.dev/#players) counts qualifying plays for the selected period, including those from matching local copies. Only Unstream Web participates today. A future Unstream desktop app and third-party players each need separate approval. Player totals stay separate from node and edition totals. Play reports need no extra fields or device IDs. The reported origin does not authenticate the app or the listener.

[Downloads by node](https://stats.dottape.dev/#nodes) shows how many complete public downloads each eligible node served and its share of the total for the selected period. We do not attribute plays to delivery nodes, even when a local file matches a public edition. When activity is low, someone who knows when you downloaded a file may infer which node served it.

We keep hourly counts for 32 days, daily counts for 13 months and up to 52 complete weeks plus the current week. We keep monthly totals for as long as the edition remains eligible so we can show all-time counts.

## If you participate

You can read every RFC without signing in. We host the [Openheard board](https://community.dottape.dev/) for public feedback. The embedded discussion connects to community.dottape.dev and can use your community session.

**Accounts.** To provide the service you request, we process your alias, identifier, login method, session and verification information. Email access requires an address to deliver a code via Cloudflare. GitHub may provide a username, image, email, identifier and authorization credentials. We encrypt stored OAuth tokens. Linking your GitHub account is optional. Your email address stays private.

If you choose Apple or Google, the provider receives your sign-in request and shares a stable identifier and an email address with DotTape. Apple can supply a private relay address that forwards messages to your inbox. If you already have an account, sign in first and link the provider from your profile. Matching email addresses alone never link accounts.

**Username reservation.** If you reserve a username, we store the name, your account ID and the time of your claim. You can optionally share several roles, a contact email and a website or profile link with the DotTape team to help us understand who is taking part and how to reach you about your contribution. These details stay private. You can edit or remove them on the reservation page. We keep your reservation while the account is active. This does not sign you up for a newsletter.

[Website, music and social profiles](https://account.dottape.dev/links). Links saved here are separate from private contact details. We keep addresses and your visibility choices until you remove them or delete the profile. Anyone can see your username and the addresses you choose to show. Owners can display links on a published organization page. Clear a checkbox and save to hide a link. Following a link takes the reader to the external service.

**Connected apps.** When you authorize an app registered through DotTape Developers, we record the app, the permissions you grant and any revocation. The app receives an ID specific to that app and environment. It receives your alias only if you agree. The sandbox uses a sample alias. These permissions do not share your email or .tape account ID. Review or revoke access in [Connected apps](https://developers.dottape.dev/apps/). Revoking access stops future reads. It cannot erase data the app already received.

**Community profile.** Sign in with a DotTape email code to post. Openheard uses your account identifier, name and email to maintain your profile. The board and node applications have separate sessions and permissions.

**Public contributions.** Your display name, posts, comments, publication dates and any files you attach to public contributions are visible to everyone. Sign in to vote. We record the direction of your vote and display separate totals. Openheard can show your name and avatar among recent upvoters. The public board does not list downvoters. Openheard does not copy posts to GitHub. Keep contracts, personal details and unreleased music private.

For the community, [Open Analytics](/open-analytics/) publishes aggregate counts of boards, statuses, RFC posts, public comments, upvotes and downvotes and published updates. These statistics exclude private data.

Openheard checks workspace membership daily. Each member counts once, including administrators. We show a lower bound rounded down to tens starting at ten memberships. We show how many public posts have at least one public comment and how many have none only when both groups reach ten.

## Operating a node

We use the account ID, verified email as a private contact, operator name, HTTPS origin, declared fees, proof digest, check results, decisions and times to review node applications. Only the applicant and authorized reviewers see the application. The proof is public on your server for the check and expires after 15 minutes. Review expires after seven days. The registry normally removes closed records within 30 days plus the next cleanup cycle. This does not delete your account.

## Retention and recipients

[Cloudflare](https://www.cloudflare.com/privacypolicy/) provides hosting, the community databases and code delivery. A DotTape session cookie lasts up to seven days. An email code is valid for ten minutes. Expiry prevents reuse. Technical security data, including IP address and browser, helps prevent and investigate abuse.

The DotTape and Openheard community databases run and store data in the European Union. We keep profiles and linked identities while the account is active, contributions and votes while needed to document a discussion, and moderation evidence to handle reports and disputes. We consider deletion requests for these records, subject to legal obligations and the protection of rights. Expiry of a credential does not immediately delete every record.

Providers may process data outside the European Economic Area. Where required, transfers rely on adequacy decisions or appropriate safeguards such as standard contractual clauses. You can request details and a copy of the applicable safeguards.

## Your rights

You can request access, correction, erasure, restriction and, where applicable, portability. You can object to processing based on legitimate interests and withdraw consent for future processing where it is the legal basis. In a private request, share only what is needed to identify the account or contribution. Avoid public issues. You may complain to the [Italian data protection authority](https://www.garanteprivacy.it/) or your local supervisory authority.
