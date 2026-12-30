# fair-draws

How GIWAdex events pick winners, in code you can run. Nothing to install (Node 18 or later).

## New Year Wish Tiles

Ten winners are drawn from every entry. An entry is a wish whose X post was checked and accepted.

1. The seed is the hash of the first Solana block at or after January 2, 2027, 00:00 UTC. The moment was fixed in advance, so nobody can wait for a hash they like.
2. Every entry gets a number: `sha256(seed + "|" + tile number)`.
3. The ten lowest numbers win.

After the draw, repeat it yourself:

```sh
node check-wish.mjs
```

It finds the block on Solana, takes the list of entries from giwadex.com, draws again and compares the winners. Set `SOLANA_RPC` to use your own RPC.

What it can't prove by itself is that the list of entries is complete. If you entered, look for your tile number in the list. Entries left out because their words were hidden are listed too.

## Giwa Kiln Challenge

Each finished try has a 1 in 10 chance.

1. Before you play, the server shows the fingerprint of its secret: `sha256(secret)`.
2. When you finish, your browser adds a random value of its own.
3. The server shows the secret. The result is the first 12 hex digits of `sha256(secret|your value|try id)`, modulo 10,000. Under 1,000 wins.

The server can't change its secret after showing the fingerprint, and you can't know it before your browser picks its value. Copy the four values from "Check the draw" and check them here:

```sh
node check-kiln.mjs <fingerprint> <secret> <your value> <try id>
```

There is a limit on prizes each day, so a winning number after the limit gives the try back instead of a prize.

## Tests

```sh
npm test
```
