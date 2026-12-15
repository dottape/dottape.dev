# Open Finance · Expenses and forecasts

**DotTape proposes to cover the minting fees for the first 100,000 certified cassette copies.** At €0.001–€0.003 per copy, that would cost **€100–€300**. Artists and listeners would pay €0 for the sponsored mint. Artists still set the price of their music.

**14 December 2026 · Original forecast.** The proposed €500 spending limit was awaiting approval on that date. The figures above describe the plan. The report below tracks actual spending.

**A sale is separate from project spending.** DotTape charges no node fee. When a publisher selects a paid sales node, [one fee covers the agreed replica shares](/rfc/0002/). Those shares do not draw on the mint budget. The project ledger excludes individual sales, buyer identities and private settlements.

## Sponsored copies and paid fees

<!-- finance-summary -->

The automatic report shows the date through which data are complete and progress toward 100,000 copies. Figures stay unavailable until their source is configured. A remaining budget appears only after explicit approval.

On Base Mainnet, the report counts each sponsored ERC-721 token once after finality. It counts the actual ETH fee once per successful mint transaction sent directly by the sponsor, even if it creates several copies. The euro equivalent is an estimate based on the Coinbase Exchange ETH/EUR closing price for the UTC minute of the mint.

Cloudflare charges paid for DotTape appear separately in their original currencies. Shared or unverified charges remain pending. We publish aggregate figures and keep invoices and wallet addresses private.

## Historical expense ledger · 14 December 2026

<!-- expense-ledger -->

[Download the historical CSV ledger](https://dottape.dev/open-finance.csv)

This manually compiled snapshot distinguishes documented payments from items awaiting verification. A dash means information is missing or does not apply. Records include the payment date, category, euro amount and evidence reference where available. Receipts and personal information stay private. Keep this snapshot separate from the automatic totals to avoid double counting.

## What counts as one cassette?

One numbered copy of an edition counts once, when someone claims it and the mint is confirmed. A release of 10,000 copies with 350 claims would use 350 places and cost an estimated €0.35–€1.05. Unclaimed copies cost nothing to mint.

A C30, C60 and C90 each use one certificate. The audio and booklet stay off-chain. If a copy includes both [FLAC and Opus](/rfc/0005/), downloading both still counts as one copy. Playback and wallet sign-in require no mint.

## Estimated network fees

Multiply confirmed copies by the fee per mint. These scenarios assume one transaction per copy on Base Mainnet.

| Copies | €0.001 each | €0.002 each | €0.003 each |
| ---: | ---: | ---: | ---: |
| 1,000 | €1 | €2 | €3 |
| 10,000 | €10 | €20 | €30 |
| 50,000 | €50 | €100 | €150 |
| 100,000 | €100 | €200 | €300 |

At €0.005 per copy, all 100,000 would use the full €500. At €0.006, the same run would cost €600. We propose pausing sponsored issuance before the next mint would exceed the limit, then publishing a revised estimate. The target is subject to that limit.

## How we estimated the fee

On 14 December 2026, a [third-party ERC-721 mint on Base](https://basescan.org/tx/0x8d14c2095aa7dc10a60b3a314fe2b71b474f69d52ce993adbe84c6856855eebb) used 157,698 gas at 0.006 gwei, plus 4,008,244,855 wei for Ethereum data. The total was 0.000000950196244855 ETH. At the [Coinbase ETH/EUR rate](https://api.exchange.coinbase.com/products/ETH-EUR/ticker) we recorded at 22:00 UTC (€1,325.08 per ETH), that was about €0.00126. The price link shows the latest quote.

One transaction gives a reference point. The range above is a planning assumption. DotTape had no deployed minting contract on 14 December 2026. Before committing funds, measure the actual contract, [network fees](https://docs.base.org/specifications/transactions/network-fees) and exchange rate. [Base Sepolia is the test network](/adr/0003/). Production network selection was open at the time of the estimate.

## What the estimate leaves out

Deployment, edition registration, failed transactions, sponsor service charges, later transfers, file storage, delivery and royalties are separate costs. Sponsorship gives DotTape no rights over the recordings. The [certificate](/rfc/0004/) identifies a copy. [Permissions](/rfc/0006/) govern its use.

## DotTape Network

The proposed [DotTracks pilot](/rfc/0015/) would report verified storage hours, useful bytes delivered, points earned, holds and reversals in aggregate. The [review rules](/rfc/0018/) keep individual records private. DTK carries no cash value. The simulation changes neither the sponsored copy count nor the mint budget. Record any documented operating expense separately in its original currency.
