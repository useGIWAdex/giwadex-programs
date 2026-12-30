# message-encryption

The code that encrypts 1:1 messages on [giwadex.com/messages](https://giwadex.com/messages). It runs in the browser.

## How it works

1. **Your key.** Your wallet signs one fixed text. The signature is turned into a key pair on your device, using X-Wing (ML-KEM-768 with X25519). The secret part stays on the device. The public part goes to the server, which gives it to the people you write to.
2. **A key for each conversation.** The first encrypted message makes a random AES-256 key. It is locked once for each side's public key, so both can open it.
3. **Each message.** The text is encrypted with AES-GCM and tied to its conversation and its sender. A message that is changed, or moved to another conversation, doesn't open.

## What the server has

| Stored | Not stored |
| --- | --- |
| Encrypted messages and locked conversation keys | The text of encrypted messages |
| Public keys | Secret keys |
| Who wrote to whom, and when | |

- Encryption starts once both wallets have turned it on. Messages sent before that are not encrypted.
- If someone reports a conversation, their browser sends its keys to GIWAdex so the report can be reviewed.

## Check the live site

This compares what giwadex.com serves right now with the files here. It also rebuilds the cryptography bundle from the published npm packages.

```sh
cd message-encryption
npm ci
npm run verify
npm test
```

The cryptography comes from [@noble/post-quantum](https://github.com/paulmillr/noble-post-quantum) by Paul Miller (MIT).
