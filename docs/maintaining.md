# Maintaining

This guide describes how jev-recipes is tested and released. Maintainers use it to publish new versions. Users can read it to learn which environments are tested and how a release is checked before it reaches npm. To contribute a change, start with [Contributing](../CONTRIBUTING.md) instead.

## What users can rely on

- **Supported Node.js versions.** The package requires the version in the `engines` field of [package.json](../package.json), currently Node.js 22.23.4 or newer.
- **Tested environments.** Every push and pull request installs the built package into new projects on Linux, Windows and macOS. See [Automated checks](#automated-checks) for the exact versions.
- **Package contents.** The npm package contains compiled code, type declarations, catalog data and offline demonstration data. It never contains tests, scripts or examples. The full recipe guides stay on GitHub.
- **Release notes.** Each [GitHub release](https://github.com/agencyenterprise/jev-recipes/releases) lists user-visible changes and states whether you need to change your code when you upgrade.
- **Accuracy.** None of these checks measures how often Jev gives the right answer. Measure each recipe on your own data with the [evaluation guide](evaluation.md).

## Automated checks

The [CI workflow](../.github/workflows/ci.yml) runs on every push and pull request. It makes no live model calls.

| Job                 | Environment                                         | What it checks                                                                                                                                                       |
| ------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Check               | Ubuntu, Node.js 22 and 24                           | `make ci`: generated files, formatting, types, test coverage, tooling tests, dataset validation, saved evidence and the npm package                                   |
| Consumer package    | Ubuntu, Node.js 24                                  | Builds one npm package file (`.tgz`) for the consumer jobs                                                                                                           |
| Consumer            | Linux at the minimum Node.js version, Windows and macOS with Node.js 24 | Installs that package into an empty project, then runs the command-line demo, the standalone reproduction and the international-input tests                          |
| Reproduction        | Ubuntu, Node.js 24                                  | Runs the [standalone reproduction](../examples/reproduction/README.md) against its pinned version and against the latest published version                           |
| Support routing web | Ubuntu, Node.js 22                                  | Builds and type-checks the [support conversation starter](../examples/support-routing/README.md)                                                                    |

The consumer jobs show that the package installs and runs on each platform. They do not show that it works with every framework or runtime.

## Refresh model measurements

Maintainers run [benchmarks](../site/benchmark-data/README.md#record-a-benchmark) manually, one approved model at a time. A benchmark uses API quota and requires `TYPESAFE_API_KEY` for live calls. It saves a dated snapshot, updates each recipe's development accuracy and refreshes the regression baseline for that model. Existing held-out reports stay in place.

To check for a regression against an existing baseline, run the [live check](evaluation.md#repository-evaluation) before refreshing that baseline. After recording the benchmarks, run `make docs` and review the guides, reports, baselines, evidence and snapshots together.

## Run the package checks locally

Each command below runs from the repository root and makes no live model calls.

`make pack-check` is the broadest offline check. It builds the npm package and installs it in a separate project. It then imports every recipe and root export, checks the type declarations and schemas, and runs the offline command-line commands. It reports the package size and fails if tests, scripts, examples or other development files are included. The [`files` list](../package.json) and the [package checks](../scripts/lib/package.mjs) define what the package may contain.

To repeat a single consumer job on your machine:

```sh
make build
npm pack --ignore-scripts
npm run check:consumer -- jev-recipes-VERSION.tgz
```

Replace `jev-recipes-VERSION.tgz` with the file name that `npm pack` prints. The check installs the package and its runtime dependencies from npm into a temporary project. It then runs `--version`, the `route` demonstration, the standalone reproduction and the international-input tests, and deletes the project.

When a release adds a new runtime dependency, check whether that dependency has dependencies of its own. If it does, update [the offline install setup](../scripts/pack-check.mjs) so `make pack-check` can supply them without a network connection.

## The standalone reproduction

The [standalone reproduction](../examples/reproduction/README.md) is a small project that users copy when they report a bug. It replays a saved response, so it needs no API key. It installs a fixed (pinned) published version of jev-recipes, currently 0.9.2, so that a bug report gives the same result on any machine.

CI runs it in three ways: against the pinned version, against the latest published version and, in the consumer jobs, against the package being built. To run the first two locally:

```sh
npm run check:reproduction -- pinned
npm run check:reproduction -- latest
```

Both commands copy the reproduction to a temporary folder, install jev-recipes from npm, check the result and delete the folder. The `latest` check never changes the pinned version. If a check fails in CI, fix the reproduction or the package; CI does not update the pin automatically.

To move the pin to a newer release, install that exact version in `examples/reproduction` with `npm install --save-exact jev-recipes@<version>`. Then review the changes to both `package.json` and `package-lock.json`.

## Release a new version

Publishing to npm is a manual process. Follow these steps in order.

1. **Prepare the release on `main`.** Review every change since the last release, especially changes that could break existing code. Run `make setup`, `make format`, `make docs` and `make ci`, and commit the results. `npm version` refuses to run if the working tree has uncommitted changes.
2. **Choose the version number.** Run `npm version patch`, `npm version minor` or `npm version major`. This creates a version commit and a Git tag on your machine. Do not push them yet. Do not use `make patch`, `make minor` or `make major` here, because those targets push `main` and its tags immediately, before the package is published.
3. **Publish to npm.** Confirm that you are signed in to the correct npm account, inspect the dry run and publish:

   ```sh
   npm login
   npm whoami
   npm publish --dry-run
   npm publish
   npm view jev-recipes version
   ```

   `npm publish` runs two package hooks first. `prepack` checks that generated files are current and builds the package. `prepublishOnly` runs the full `npm run ci` check. If you publish a `.tgz` file that you packed earlier, these hooks do not run, so the checks are skipped.

4. **Push and announce.** After npm accepts the package, push the version commit and tag with `git push origin main --follow-tags`. Create a GitHub release for the tag. In the release notes, describe the user-visible changes, including changes to recipe inputs, results, confidence behavior or supported Node.js versions. List any steps users must take when upgrading, or state that none are needed.
5. **Verify the published package.** Run `npm run check:reproduction -- latest` to confirm that the reproduction works with the new release.
