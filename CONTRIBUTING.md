# Contributing

Questions, bug reports and pull requests are welcome.

- **Question or bug:** open an issue. Say what you ran, what you expected and what happened.
- **Security problem:** follow [SECURITY.md](SECURITY.md) instead of opening an issue.
- **Pull request:** keep it to one change and explain why it is needed.

Run the tests before you send a change to `pons-splits` or `message-encryption`:

```sh
cd pons-splits   # or message-encryption
npm ci
npm test
```

The on-chain programs here are already deployed and can't be upgraded, so a change to the source does not change what is live. Fixes to tests, scripts and documentation can be merged as they are. A change to a program itself is a proposal for a future deployment.

By contributing, you agree that your work is released under the [MIT licence](LICENSE).
