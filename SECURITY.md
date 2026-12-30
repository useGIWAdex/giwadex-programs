# Security policy

## Reporting a problem

If you find something here that could put someone's funds or messages at risk, please tell us privately first. Send a direct message to [@useGIWAdex](https://x.com/useGIWAdex) on X, and don't open a public issue for it.

Please include:

- which folder and which function
- what can go wrong, and the steps or a test that shows it
- the transaction or address, if you saw it happen on chain

## What is covered

- `chain-race`, live on Solana and Solana Classic
- `pons-splits`, live on Robinhood Chain
- `message-encryption`, live on giwadex.com
- `launch-check`, a tool you run yourself
- `fair-draws`, live on giwadex.com

The two on-chain programs can't be upgraded. If a problem in one is confirmed, the fix is a new deployment at a new address. A fix to the message code goes out with the next release of the site. Either way, this repository will say so.

This code has not been audited by a third party.
