# Getting help

[Troubleshooting](docs/troubleshooting.md) has what goes wrong most often. [What was checked](docs/verification.md) says what nobody has seen on a real device yet.

A bug belongs in an [issue](https://github.com/priemskiyyy/iris/issues), with:

- What `explain(iris, kind)` from `@priemskiyyy/iris-devtools` says, or `iris.diagnostics.get()`. It holds no personal data.
- The adapter, and the versions of Iris, of the SDK, and of React Native or the browser.
- The phone and its version, and whether it was a real one.
- What you tapped, in order.

Does the SDK say the same without Iris? Then the bug is probably there. Say so, and we can still work around it.

A vulnerability does not belong in an issue. [SECURITY.md](SECURITY.md) says where it goes.
