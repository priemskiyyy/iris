# Contributing

Use Node 22.18, 24.11 or 26 and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm check` before you submit a change, and read its output.

## Layout

| Folder                        | Holds                                                                     |
| ----------------------------- | ------------------------------------------------------------------------- |
| `packages/core/src/types`     | public types, one per file. What nobody outside may see is in `internal/` |
| `packages/core/src/utils`     | public functions and classes, one per file                                |
| `packages/core/src/mock`      | the test kit, for this repository and for users                           |
| `packages/core/src/contracts` | what must not compile, by topic. The other packages have theirs           |
| `packages/react`              | the provider and the hooks                                                |
| `packages/adapters`           | one package for each platform or SDK. None imports the SDK                |
| `tests/browser`               | a page from a server, in Chrome, Firefox and WebKit                       |
| `tests/native`                | tests in React Native's renderer                                          |
| `examples/expo`               | the app for a real phone. Metro and Hermes check it here                  |
| `docs`                        | the documentation, on VitePress                                           |
| `scripts`                     | the checks of the repository                                              |
| `tools/typescript-7`          | the second compiler                                                       |

Imports inside a package start with `src/`. Package roots list their exports one by one, and no other file re-exports anything. The packages read each other's build, so run `pnpm build` after a change to the core.

## The checks

`pnpm check` runs all of them. After `pnpm build`, each one also runs alone.

| Command                | Fails when                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm lint:typescript` | something does not compile, on TypeScript 6 or 7                                                  |
| `pnpm lint:eslint`     | the style is broken. Every message names the alternative                                          |
| `pnpm test:lint`       | a lint rule stopped working, or has no probe that it must refuse                                  |
| `pnpm lint:words`      | an em dash, an emoji or a generated-by line got in                                                |
| `pnpm test:contracts`  | a mistake compiles, is refused for another reason, or gets another message than the one on record |
| `pnpm test:any`        | a name, a written type or the answer of a function is `any`, also if nobody wrote it              |
| `pnpm verify:snippets` | an example of a README or of the documentation does not compile, or nobody would check it         |
| `pnpm test:unit`       | a test fails                                                                                      |
| `pnpm lint:prettier`   | a file is not formatted. `pnpm format` does it                                                    |
| `pnpm build:docs`      | a link of the documentation leads nowhere                                                         |
| `pnpm verify:docs`     | a link in any page leads nowhere, or a page of the site lacks its address                         |
| `pnpm verify:release`  | a version, a peer range, a skill or the changelog does not fit the next release                   |
| `pnpm test:metro`      | Metro cannot bundle the packages for a phone, or Hermes cannot compile them                       |
| `pnpm lint:skills`     | a skill for coding agents is not valid                                                            |
| `pnpm test:native`     | the hooks, the devtools or the app for a phone break in React Native's renderer                   |
| `pnpm test:package`    | a package cannot be packed, installed and used, shows an `any`, or lacks what it exports          |

These take longer or need a browser. Each has a job of its own in CI.

| Command                                 | Fails when                                                                                |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm test:orders`                      | an order of up to six events breaks a law. `IRIS_DEPTH=7` takes minutes and runs at night |
| `pnpm test:tear`                        | a random order with four permissions does. It needs [Bun](https://bun.sh)                 |
| `pnpm test:browser`                     | the page in Chrome does something else. Run `pnpm build` first                            |
| `pnpm test:firefox`, `pnpm test:webkit` | the page there does. Run `pnpm exec playwright install firefox webkit` first              |
| `pnpm test:mutants`                     | a planted mistake is not noticed. `pnpm test:mutants "browser"` plants only some of them  |

## Code

ESLint enforces every rule that it can check, and `pnpm test:lint` proves each one. Change a rule and its probe together. What it cannot check:

- One line of comment, and only for what is not obvious. A public export has one or two sentences that explain the contract, and an `@example`.
- Close every union with an exhaustive check or a table with `satisfies`.
- What can happen on a normal day is an answer with a `status`. Only misuse throws.
- **Open an issue before you change a public name or type.**

## Tests

Write the test first, and watch it fail once. A check that was never seen failing proves nothing: break the code on purpose, see which check notices, and say so in the pull request.

A contract is a `@ts-expect-error` with a reason, on the line above the mistake. After a change, run `pnpm test:contracts --update` and **read** the difference in `contracts.messages.txt`. It is what somebody will read at night.

An SDK is passed in and never imported, so its real types are checked only in the contracts. When you raise its version, the contracts say what changed.

**Never write that something works on a device unless somebody saw it there.** Write down the date, the version and what was seen.

## Words

Short sentences, plain words. No em dashes, no emojis, no generated-by lines, in code, documentation and commit messages. Say plainly what was not verified.
