# Contributing

Use Node 24. From the repository root, run the local checks.

```sh
npm ci --ignore-scripts
npx playwright install chromium --only-shell
npm run lint
npm test
npm run test:types
```

For changes to validation, try the [keyboard walkthrough](./README.md#try-it) with a screen reader. Listen for the field name, entry number and error after a failed save. Check the submitted list after the correction. Include the browser and screen reader in your pull request.

## Test the tarball

CI installs the package outside the checkout. Run either combination locally.

```sh
REACT=19.1.1 MANTINE=8.3.16 RJSF=6.3.1 bash test/packed.sh
REACT=19.2.7 MANTINE=9.9.2 RJSF=6.5.3 bash test/packed.sh
```

## Open a pull request

Rebase onto `master` with one [Conventional Commit](https://www.conventionalcommits.org/en/v1.0.0/) such as `fix: keep focus after removing an address`. Use `feat:` for new features and `!` for breaking changes. Run `bash test/commits.sh origin/master..HEAD` to check the headers. Merging requires one approval.

## Cut a release

On pushes to `master`, [Release Please](https://github.com/googleapis/release-please) uses `GHA_NODEJS_TOKEN` to maintain a release pull request. Check the version and changelog before merging it to create the tag and GitHub release. A maintainer published [0.1.0](https://www.npmjs.com/package/@cerebruminc/mantine-schema-form/v/0.1.0) locally. The first [Release-As footer](https://github.com/googleapis/release-please#how-do-i-change-the-version-number) sets the GitHub release to `0.1.1` for the updated README.

**Automated npm publishing is off by default.** To enable it, configure [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) for `cerebruminc/mantine-schema-form` and [publish-beta.yml](./.github/workflows/publish-beta.yml). Then set the Actions repository variable `NPM_PUBLISH_ENABLED` to `true`.

Pull requests from this repository can then publish to `beta`. Forks skip this step. Releases publish to `latest` and skip versions already on npm. To retry a failed publish, verify that `master` still points at the release, then run **Release and publish** with the publish option checked.
