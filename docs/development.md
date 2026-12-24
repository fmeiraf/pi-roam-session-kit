# Developing Session Kit

Use the matching Pi Roam 1.10.0 SDK. If it is unavailable from npm, use Pi Roam’s local-release instructions to obtain the matching tarballs. In Pi Roam, add the absolute path of this checkout as the plugin source. Keep only one installed source: the plugin ID `fmeira.panefocus` stays the same so upgrades retain saved settings.

```sh
npm run check
npm test
npm pack --dry-run
```

## Compatibility boundaries

The pane controls use native tab markup and layout operations. Tab placement uses Coding’s version-1 area slot and native pane zoom. HTML widgets are identified by thing kind, and HTML files by the Files pane’s encoded path; open-session history has its own stored slot. Project naming uses the native make form on Pi Roam 1.10.

For the separately selected naming model, `model-bridge.ts` is a version-pinned adapter. Pi Roam 1.10 doesn’t expose a public way to load a separate chat model with revision-bound authorization. The adapter doesn’t read keys from disk or bypass the session’s provider permissions. Recheck these integrations before widening the peer version.

To smoke-test Session Namer, select a second connected model for naming, start a session on your main model, and verify the title can change while the first reply is still running. The naming request should contain only the first typed message. Repeat with naming disabled and verify the built-in title stays.

## Release packaging

The source-only package exports `./contract`. The `-install` tags keep the same code and exact peer compatibility as `main`, but remove dev dependencies that Git installs would otherwise try to resolve from npm. Validate a tag on a clean Pi before advertising it.

Before publishing to npm, confirm ownership of `@fmeiraf`, choose a license, and make the matching SDK available to users. Only then remove the `private` guard. Keep `package.json` and `plugin.json` versions in sync and add a versioned entry to [the changelog](../CHANGELOG.md). This repository is public source; no open-source license has been selected.
