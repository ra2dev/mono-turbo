# Changesets

This folder holds [changesets](https://github.com/changesets/changesets): small
markdown files describing pending version bumps.

`@repo/ui` is the only publishable package here. The apps are private and listed
under `ignore` in `config.json`, so they are never versioned or published.

## Workflow

```bash
pnpm changeset          # describe a change, pick a bump type
pnpm changeset version  # apply pending changesets to versions + CHANGELOG
pnpm release            # build, then publish
```

In CI, `.github/workflows/release.yml` opens a "Version Packages" PR for you;
merging it publishes.
