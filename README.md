<p align="center">
  <a href="https://giwadex.com"><img src=".github/assets/card.jpg" alt="GIWAdex: every DEX market, on one calm screen" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/useGIWAdex/giwadex-programs/actions/workflows/tests.yml"><img src="https://github.com/useGIWAdex/giwadex-programs/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-4b5569" alt="Licence: MIT"></a>
  <a href="https://x.com/useGIWAdex"><img src="https://img.shields.io/badge/X-@useGIWAdex-2b3040" alt="X: @useGIWAdex"></a>
</p>

<p align="center">
  <a href="https://giwadex.com">Website</a> ·
  <a href="https://giwadex.com/docs">Docs</a> ·
  <a href="https://giwadex.com/race">Chain Race</a> ·
  <a href="https://giwadex.com/launch">Launch</a> ·
  <a href="https://t.me/GIWAdexAlerts">Telegram</a>
</p>

**The open code behind [GIWAdex](https://giwadex.com), yours to read and check.**

GIWAdex is a DEX for Solana and Solana Classic. The website and its servers live in a private repository. Here are the parts we have opened so far: two on-chain programs, the code that encrypts messages on the site, a tool that checks a launch's locked liquidity, and the code that draws event winners.

## What's inside

| Folder | What it does | Where it runs |
| --- | --- | --- |
| [`chain-race`](chain-race) | Does the same work on two chains, so they can be timed side by side | Solana, Solana Classic |
| [`pons-splits`](pons-splits) | Splits a coin's creator fees 80 / 20 | Robinhood Chain |
| [`message-encryption`](message-encryption) | Encrypts 1:1 messages before they leave your browser | giwadex.com |
| [`launch-check`](launch-check) | Checks that a launched coin is fixed and its liquidity is locked for good | Your computer |
| [`fair-draws`](fair-draws) | Draws event winners, so anyone can repeat the draw | giwadex.com, your computer |

## chain-race

[giwadex.com/race](https://giwadex.com/race) sends the same transaction to Solana and Solana Classic at the same moment and shows the logs, the compute units and the time to final. This is the program both transactions call: it hashes a seed with SHA-256 a set number of times and logs the result. It takes no accounts and holds no funds.

The two chains accept no common program format today, so one source is built twice.

| Chain | File | SBPF | sha256 |
| --- | --- | --- | --- |
| Solana | `bin/race-v3.so` | v3 | `a36ddf974a5b0c45c8906a551a6c78c4eea8a76084c5aaadeda8d33a75368f02` |
| Solana Classic | `bin/race-v2.so` | v2 | `2082f4fde1eb4d4332e652f6cca074ec1601f309c76101578a4084e7953ca487` |

Program address on both chains: `Eshtt4oPhzcxeTTy9nPuAQVZw6Uyv1K2ZtYhqowRfCbk`. Its upgrade authority was removed, so it can't be changed.

Compare what is live with the files here (Node 18 or later, nothing to install):

```sh
node chain-race/verify.mjs
```

Build it yourself with `cargo-build-sbf` (we used platform-tools v1.58):

```sh
cd chain-race
cargo-build-sbf --arch v3   # Solana
cargo-build-sbf --arch v2   # Solana Classic
```

## pons-splits

A coin launched on Pons through [GIWAdex Launch](https://giwadex.com/launch) names a splitter contract as its fee recipient. When anyone calls `claim`, the contract collects the coin's fees and pays 80% to the creator and 20% to GIWAdex.

- Each creator has their own splitter, at an address known before it is deployed.
- The shares are fixed when the contract is created. No function changes them.
- The creator can move their 80% to another wallet. The 20% can't be moved.
- No owner, no pause, no upgrade.

Factory on Robinhood Chain (chain ID 4663): `0x5d4b09921F512fD353A90A57aa5a409347B8b77b`

Run the tests:

```sh
cd pons-splits
npm ci
npm test
```

Built with solc 0.8.26, optimizer at 200 runs, EVM version cancun and OpenZeppelin 5.6.1. With those settings the creation code of `GiwaPonsSplits` has sha256 `8d92892a2044e6886efd30acb4ee51d8f4a4168e3da9f20a7a789c3a285f0c17`.

## message-encryption

1:1 messages on GIWAdex are encrypted in the browser once both wallets turn it on, with a post-quantum key exchange (ML-KEM-768 with X25519) and AES-GCM. The [folder's README](message-encryption/README.md) explains how it works and what the server stores.

Compare the live site with the files here:

```sh
cd message-encryption
npm ci
npm run verify
```

## launch-check

Coins launched on GIWAdex's own launchpad open their pools with the liquidity locked for good. Check any of them straight from Solana:

```sh
node launch-check/check.mjs GDnUpwJyi9vWb4jTVQjSgpkQF2u9oBTXXZWyicGyeUyS
```

The [folder's README](launch-check/README.md) says what each line reads and what it doesn't tell you.

## fair-draws

The rules that pick winners in GIWAdex events: the New Year Wish Tiles draw and the Giwa Kiln Challenge. The New Year draw uses the first Solana block at or after January 2, 2027, 00:00 UTC, so nobody can pick the moment. After the draw, repeat it with:

```sh
node fair-draws/check-wish.mjs
```

The [folder's README](fair-draws/README.md) explains both, step by step.

## Security

This code has not been audited by a third party. To report a problem privately, see [SECURITY.md](SECURITY.md).

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), or ask us on X at [@useGIWAdex](https://x.com/useGIWAdex).

## Licence

[MIT](LICENSE)
