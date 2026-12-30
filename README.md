# GIWAdex programs

The on-chain programs behind two parts of [GIWAdex](https://giwadex.com). The website and its servers live in a private repository; what runs on a chain is here, so anyone can read it and check it.

| Folder | What it does | Where it runs |
| --- | --- | --- |
| [`chain-race`](chain-race) | Does the same work on two chains, so they can be timed side by side | Solana, Solana Classic |
| [`pons-splits`](pons-splits) | Splits a coin's creator fees 80 / 20 | Robinhood Chain |

These programs have not been audited by a third party.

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
npm install
npm test
```

Built with solc 0.8.26, optimizer at 200 runs, EVM version cancun and OpenZeppelin 5.6.1. With those settings the creation code of `GiwaPonsSplits` has sha256 `8d92892a2044e6886efd30acb4ee51d8f4a4168e3da9f20a7a789c3a285f0c17`.

## Contact

Questions or a problem to report: [@useGIWAdex](https://x.com/useGIWAdex) on X.

## Licence

[MIT](LICENSE)
