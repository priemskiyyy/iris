# Releasing

All seven packages have the same version. Each one has its own tag, such as `iris-v0.1.0` or `iris-expo-v0.1.0`. A GitHub release with that tag starts `publish.yml`: it checks the version, runs every check, waits for you, and publishes the file that was checked. Nothing else publishes.

`iris` comes first, because the others need it.

## Before a release

1. Go through [the list for real devices](docs/verification.md#the-list-for-real-devices), and write down what you saw.
2. Raise the version in every `package.json`, in the peer ranges and in the skills, and write the changelog. `pnpm verify:release` finds what does not fit.
3. Put the date in the headings of `CHANGELOG.md`. A release with `Unreleased` stops.
4. Run `pnpm check`, `pnpm test:orders`, `pnpm test:tear`, `pnpm test:browser`, `pnpm test:firefox`, `pnpm test:webkit` and `pnpm test:mutants`, and merge.
5. Create the GitHub release with the tag, and approve the job. A version such as `0.2.0-beta.1` needs the prerelease box, and gets the tag `next` on npm.

A version is never used twice. A mistake gets the next patch.

## The first release

npm can trust a workflow only for a package that exists, so you publish the first version by hand.

1. Do everything in [REPOSITORY_SETUP.md](.github/REPOSITORY_SETUP.md).
2. Take out the lines that say "Not published yet": in `README.md`, `docs/index.md`, `docs/getting-started.md`, `CHANGELOG.md` and the README of every package. Leave what they say about real devices, as long as it is true. Put the date in the headings of `CHANGELOG.md`, and merge.
3. Run `pnpm check` on `main`. It leaves every package in `.artifacts/release`, next to its checksum.
4. Publish. Each package is checked right before, and `iris` goes first. When one fails, run the same lines again: they leave out what npm has already.

   ```sh
   npm login
   for package in iris iris-react iris-browser iris-expo iris-react-native-permissions iris-check iris-devtools; do
     [ -n "$(npm view "@priemskiyyy/$package@0.1.0" version 2>/dev/null)" ] && continue
     RELEASE_TAG="$package-v0.1.0" RELEASE_PRERELEASE=false node scripts/verify-release.mjs \
       && (cd ".artifacts/release/@priemskiyyy/$package" \
         && shasum -a 256 -c SHA256SUMS \
         && npm publish ./*.tgz --access public) || break
   done
   ```

5. Let npm trust the workflow, and nothing else. This needs npm 11.15 and two-factor authentication on your account:

   ```sh
   for package in iris iris-react iris-browser iris-expo iris-react-native-permissions iris-check iris-devtools; do
     npm trust github "@priemskiyyy/$package" --file publish.yml --repository priemskiyyy/iris --environment npm --allow-publish
     npm access set mfa=publish "@priemskiyyy/$package"
   done
   ```

6. Push the tags without a GitHub release, because a release would publish the same version again.

   ```sh
   for package in iris iris-react iris-browser iris-expo iris-react-native-permissions iris-check iris-devtools; do
     git tag "$package-v0.1.0" && git push origin "$package-v0.1.0"
   done
   ```

Nobody has run `publish.yml` yet. Make the second release a small one, and look for the provenance on npm.
