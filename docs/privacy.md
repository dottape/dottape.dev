# Privacy notice

15 December 2026 · dottape.dev

You can read proposals, try the format and draft a reply without an account. **Copying a draft keeps it on your device.** Anyone can read and copy a published comment.

## Who handles your data

Walter Franchetti, Italy, is the data controller for DotTape. To send a private request about your data or a moderation decision, use the email link on [Walter Franchetti’s contact page](https://wa.lter.it/). Include “DotTape privacy” in the subject.

This notice covers the website and [DotTape community](/community/). Operators of other players and nodes decide how their own services process data.

## When you visit

- **[DotTape Studio](https://studio.dottape.dev/).** Your browser processes audio and titles locally. Studio does not upload your recordings or save drafts. The downloaded file includes the audio, track titles and publisher name you entered.
- **Connection and security.** Cloudflare delivers the pages and may process your IP address, time, requested path, browser information and security signals. It can set technical cookies to check the connection. We have a legitimate interest in keeping the site available and preventing abuse.
- **Preferences.** When you choose a language, your browser saves it locally and sends your choice to DotTape in a first-party cookie for up to 180 days. Without this cookie, the homepage uses your browser’s language settings. In personal mode, the [Playground](/playground/) saves the side, position and direction on your device against an edition fingerprint. Guest mode keeps position in memory. Clear site data in your browser to remove saved preferences.
- **Files and player.** File inspection runs on your device. Loading the embedded Unstream player connects your browser to unstream.app and shares connection information. Only when you choose to open your file in that player does the browser pass it a complete copy, including embedded metadata, without its filename or modification date. The file stays out of discussions.
- **Drafts.** You can copy text to your device clipboard. If you paste it into another service, that service’s rules also apply.

## Ecosystem measurements

The [observatory](/open-analytics/) reads public node and provider reports and, where authorized, aggregate statistics from GitHub and Cloudflare. Providers process requests under their own privacy policies. DotTape adds no tracking cookies, visitor identifiers or browser fingerprints for these measurements and does not reconstruct sessions or link visits across sites.

We keep country, route section and GitHub referring domain separate. We exclude query strings and dynamic identifiers. If any category has fewer than 10 observations, we withhold that whole breakdown for the interval. Top pages use a separate rule. Each approved public path needs at least 10 successful HTML GET requests per quarter hour. We receive aggregate daily visitor counts from Cloudflare without the underlying IP addresses.

For successful page navigations on dottape.dev we read the browser’s `Referer` header, which may be missing or inaccurate. We count only approved external domains, without storing the URL or linking the domain to a country, page or listener. Temporary counters normally expire within 48 hours. We publish only domains with at least 10 qualifying requests per completed UTC day, without a referral total. These safeguards limit inference but cannot guarantee anonymity. Music follows the separate rules below.

## Optional play counts and public downloads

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

The following applies when the feature is available on an RFC. The form tells you whether a comment will also be published on GitHub.

**Accounts.** To provide the service you request, we process your alias, identifier, login method, session and verification information. Email access requires an address to deliver a code via Cloudflare. GitHub may provide a username, image, email, identifier and authorization credentials. We encrypt stored OAuth tokens. Linking your GitHub account is optional. Your email address stays private.

**Discussions.** To publish your contribution we display your alias, text, date and any GitHub reference. We record your individual vote so you can change it and publish only totals. Reports and moderation decisions are private. Leave out contracts, other people’s personal information and unreleased material.

**Moderation.** In our legitimate interest in protecting the discussion, we send the alias and text to [OpenAI](https://developers.openai.com/api/docs/guides/your-data), including for imported comments. A comment that passes can appear automatically. A person reviews uncertain results, failures and reports. You can ask for a review at the contact above.

**GitHub.** In mirrored discussions, you agree to publication on [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) as well. If you signed in through GitHub the post uses your profile. With email access the project bot posts under your alias. To keep the conversation readable, we import author, content, date, identifiers, links and changes from linked public discussions. A GitHub post may already be visible there before DotTape checks it. Removing external copies may require a separate request.

The account and posting features rely on performance of the service you request. Mirroring your contribution to GitHub requires your consent. We import public replies on the basis of our legitimate interest in keeping a consistent record of the review. You can read the RFCs without providing account information.

## Operating a node

We use the account ID, verified email as a private contact, operator name, HTTPS origin, declared fees, proof digest, check results, decisions and times to review node applications. Only the applicant and authorized reviewers see the application. The proof is public on your server for the check and expires after 15 minutes. Review expires after seven days. The registry normally removes closed records within 30 days plus the next cleanup cycle. This does not delete your account.

## Retention and recipients

[Cloudflare](https://www.cloudflare.com/privacypolicy/) provides hosting, the community database and code delivery. A technical session cookie lasts up to seven days. An email code is valid for ten minutes. Expiry prevents reuse. Technical security data, including IP address and browser, helps prevent and investigate abuse.

The community database runs and stores data in the European Union. This restriction applies to that database. We keep profiles and linked identities while the account is active, contributions and votes while needed to document a discussion, and moderation evidence to handle reports and disputes. We consider deletion requests for these records, subject to legal obligations and the protection of rights. Expiry of a credential does not immediately delete every record.

Providers may process data outside the European Economic Area. Where required, transfers rely on adequacy decisions or appropriate safeguards such as standard contractual clauses. You can request details and a copy of the applicable safeguards.

## Your rights

You can request access, correction, erasure, restriction and, where applicable, portability. You can object to processing based on legitimate interests and withdraw consent for future processing where it is the legal basis. In a private request, share only what is needed to identify the account or contribution. Avoid public issues. You may complain to the [Italian data protection authority](https://www.garanteprivacy.it/) or your local supervisory authority.
