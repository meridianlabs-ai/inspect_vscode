# CLAUDE.md

VS Code extension for the Inspect AI evaluation framework. Provides log viewing, task running/debugging, and Scout integration.

## Commands

```bash
pnpm install          # install dependencies
pnpm build            # build with webpack
pnpm dev              # build and watch
pnpm test             # run tests (runs build first)
pnpm test:webview     # run the activity bar panel tests in Chromium (needs a build)
pnpm typecheck        # tsc --noEmit
pnpm lint             # eslint
pnpm lint:fix         # eslint with auto-fix
pnpm format           # format code
pnpm format:check     # check formatting without writing
pnpm check            # lint + format:check + typecheck + test + test:webview (CI equivalent)
```

## Key Patterns

- **Activation**: Features use `activate*()` functions returning `[commands, manager]` tuples
- **Disposables**: Always use `context.subscriptions.push()` for cleanup
- **Webviews**: Have separate webpack configs, output to `out/` directory (excluded from eslint)
- **Unused params**: Prefix with underscore (`_param`) to satisfy strict checks

## Architecture

- `src/extension.ts` - Entry point, orchestrates activation
- `src/core/` - Shared utilities (python integration, env, paths, webview helpers)
- `src/providers/` - VS Code features (activity bar, log viewer, commands, codelens)
- `src/inspect/` and `src/scout/` - Package integrations

## Security Reviews

- Judge security findings against the threat model in [SECURITY.md](SECURITY.md): VS Code Workspace Trust is the boundary, workspace contents and the selected environment are trusted, and log contents, model output, messages from the log and scan webviews, URL-handler URIs, terminal output and network responses are not
- A finding whose attacker already controls a trusted workspace is a robustness or correctness bug, not a vulnerability
- The view-server token stays in the extension host; webviews reach the server only through the scoped proxy in `src/core/package/proxy-scope.ts`

## Before Committing Changes

- Be sure to use `pnpm check` to run formatting, linting, and testing before committing.

## Pull Requests

- Title PRs as Conventional Commits (`<type>: <description>`)—we squash-merge, so the PR title becomes the commit message that drives releases; `pr-title-lint` enforces it
- `feat:`/`fix:` are for user-facing changes only: they headline the release notes and bump the version. `perf:`/`revert:` also appear in the notes (no bump); `docs:`, `refactor:`, `chore:`, `build:`, `ci:`, `test:`, `style:` are hidden
- Body lines starting with `<type>:` are parsed as extra changelog entries—don't begin description lines with a conventional-commit prefix unless that's intended
- Never edit `CHANGELOG.md`, version numbers, or `.release-please-manifest.json`—Release Please owns them
- **Tests run.** Before opening any PR, run the tests that cover your change, including the opt-in tests that `pnpm check` leaves out or skips when their tools are missing: `pnpm check:proxy-routes` (needs Python with inspect-ai and inspect-scout), `VSCODE_TEST_VERSION=1.93.0 pnpm test` (minimum host), the shell quoting round trips (`REQUIRE_FISH_TESTS=1 REQUIRE_PWSH_TESTS=1 pnpm test`; need fish and pwsh; cmd and Windows PowerShell cases run only on Windows), and the view asset tests (need `inspect` and `scout` on `PATH`), when they cover it. The PR description must state that you ran them, name them, and give their results. A PR without that statement is not ready for review.
- See [CONTRIBUTING.md](CONTRIBUTING.md) for full guidelines

## Gotchas

- Extension only activates when a workspace folder is open
- Requires minimum Inspect AI version 0.3.8
- Webview files in `src/providers/activity-bar/webview/` are excluded from eslint (separate build target)

## Reviewing other people's pull requests

Unless a maintainer asked for your review, submit any review on someone else's pull request as a **Comment**, never **Approve** or **Request changes**. In this repository those are maintainer decisions: a non-maintainer's verdict doesn't count toward merging and misleads the author about where their PR stands. Put any confirmation or concern in the comment text, and say that you are an AI agent and not a maintainer. This does not apply to agents acting for project maintainers.
