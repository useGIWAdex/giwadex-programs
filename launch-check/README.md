# launch-check

Anyone can say a coin's liquidity is locked. This lets you look for yourself.

It checks a coin launched on GIWAdex's own launchpad (the one that opens pools with SOL and SOLC). Give it the coin's address and it reads Solana directly. It asks nothing of giwadex.com, and there is nothing to install (Node 18 or later).

```sh
node check.mjs GDnUpwJyi9vWb4jTVQjSgpkQF2u9oBTXXZWyicGyeUyS
```

```
crow with knife: classic ($CAWC)  GDnUpwJyi9vWb4jTVQjSgpkQF2u9oBTXXZWyicGyeUyS

yes  nobody can mint more
yes  nobody can freeze a wallet
yes  name, ticker and picture link can't change
yes  it has a pool
yes  all liquidity is locked for good

SOL pool 9NtJTB2M7H9kKZzcMmS5kwF9fmG5MdY6joXZ44xxhifM
     100.00% of its liquidity is locked. It stands for 45.00% of the supply at the opening price.
SOLC pool 2HRSpcqrrdcgMHkBLF721sU9WAtPWfPCpuvPEXdRPJg2
     100.00% of its liquidity is locked. It stands for 45.00% of the supply at the opening price.
```

The exit code is 0 when every line says yes. Set `SOLANA_RPC` to use your own RPC.

## What each line reads

| Line | Where it comes from |
| --- | --- |
| nobody can mint more | the token's mint account has no mint authority |
| nobody can freeze a wallet | the token's mint account has no freeze authority |
| name, ticker and picture link can't change | its Metaplex metadata is marked immutable |
| all liquidity is locked for good | in each Meteora DAMM v2 pool, the permanently locked liquidity equals all of the liquidity |

Locked for good means the liquidity can't be taken out by anyone, including the creator and GIWAdex. The fees it earns can still be collected.

## Good to know

- Anyone may add their own liquidity to these pools later without locking it. Then the last line says NO, and the percentage tells you how much is still locked.
- It looks at the coin's pools with SOL, SOLC and RUSH that a launch opens. It doesn't look at other pools.
- Coins launched through pump.fun or Pons work differently and will not pass.
- A locked pool says nothing about who holds the coin or where the price will go.
- Meteora's program can be upgraded by Meteora. This check reads what is on chain today.

## Tests

```sh
npm test
```

They run on launches made with the real Meteora, Metaplex and token programs in a local Solana, then break one thing at a time to see that the check notices.
