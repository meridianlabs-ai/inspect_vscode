# Contributing to Inspect AI for VS Code

## Prerequisites

- [Node.js](https://nodejs.org/) >= 22.13.0
- [pnpm](https://pnpm.io/) package manager
- [VS Code](https://code.visualstudio.com/) >= 1.85.0
- Python with [Inspect AI](https://github.com/UKGovernmentBEIS/inspect_ai) and [Scout](https://github.com/meridianlabs-ai/inspect_scout) installed

## Python Package Dependencies

The extension uses the **active Python environment's versions** of `inspect_ai` and `inspect_scout`. We recommend installing both packages:

```bash
pip install inspect_ai inspect_scout
```

The Inspect Log Viewer and Scout Viewer web applications displayed within the extension are **provided by these packages directly**—they are not part of this repository. When you run the extension, it launches these viewers from the installed packages.

## Getting Started

1. Clone the repository:

   ```bash
   git clone https://github.com/meridianlabs-ai/inspect_vscode.git
   cd inspect_vscode
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Build the extension:
   ```bash
   pnpm build
   ```

## Development Workflow

### Available Commands

| Command             | Description                                            |
| ------------------- | ------------------------------------------------------ |
| `pnpm build`        | Build the extension with webpack                       |
| `pnpm dev`          | Build and watch for changes                            |
| `pnpm test`         | Run tests (compiles first)                             |
| `pnpm test:webview` | Run the activity bar panel tests in Chromium           |
| `pnpm lint`         | Run ESLint                                             |
| `pnpm lint:fix`     | Run ESLint with auto-fix                               |
| `pnpm format`       | Format code with Prettier                              |
| `pnpm format:check` | Check formatting without writing                       |
| `pnpm typecheck`    | Run TypeScript compiler (no emit)                      |
| `pnpm check`        | Run lint, format:check, typecheck and both test suites |
| `pnpm vsce:package` | Create production VSIX package                         |

### Running the Extension

1. Open this repository in VS Code
2. Press `F5` to launch a new VS Code window with the extension loaded
3. Make changes to the source code
4. Use `Cmd+Shift+F5` (Mac) or `Ctrl+Shift+F5` (Windows/Linux) to reload the extension window

For continuous development, run `pnpm dev` in a terminal to automatically rebuild on file changes.

### Running Tests

```bash
pnpm test
```

Tests run in a headless VS Code environment using `@vscode/test-electron`.

The activity bar panels (Configuration, Task and Inspect Scout) have their own tests in `src/test/webview/`. They load each panel's HTML and webpack bundle in Chromium with Playwright and drive it like a user:

```bash
pnpm exec playwright install --only-shell chromium  # once
pnpm build
pnpm test:webview
```

Every PR must state that you ran the tests that cover your change, including any of these opt-in gates that cover it, name them, and give their results. `pnpm check` does not run the first two, and the last two skip inside it when their tools are missing:

- `pnpm check:proxy-routes` checks the route table in `src/core/package/proxy-scope.ts`. It needs Python 3 with `inspect-ai` and `inspect-scout` installed.
- `VSCODE_TEST_VERSION=1.93.0 pnpm test` runs the minimum-host test (`src/test/minimumHost.ts`) on VS Code 1.93.0.
- The shell quoting round trips skip when fish or pwsh is missing. Install them and set `REQUIRE_FISH_TESTS=1` and `REQUIRE_PWSH_TESTS=1` to make a missing shell fail instead. The cmd and Windows PowerShell cases run only on Windows.
- The view asset tests in `src/test/suite/view-path-integration.test.ts` skip unless the `inspect` and `scout` commands are on `PATH`.

A PR without that statement is not ready for review.

### Debugging

Two launch configurations are available in `.vscode/launch.json`:

- **Run Extension** - Launch the extension in debug mode
- **Extension Tests** - Run tests with debugging

Set breakpoints in the TypeScript source files and use F5 to start debugging.

## Project Structure

```
src/
├── extension.ts          # Entry point
├── core/                 # Shared utilities
│   ├── python/          # Python interpreter integration
│   ├── package/         # Package management
│   └── vscode/          # VS Code API wrappers
├── providers/           # VS Code feature implementations
│   ├── active-task/     # Active task tracking
│   ├── activity-bar/    # Main sidebar UI (webview)
│   ├── codelens/        # CodeLens providers
│   ├── inspect/         # Inspect task running/debugging
│   ├── logview/         # Log viewer
│   ├── scanview/        # Scout scan viewer
│   ├── scout/           # Scout scan running/debugging
│   ├── settings/        # Extension settings
│   ├── workspace/       # Workspace utilities
│   └── yaml/            # YAML support
├── inspect/             # Inspect AI integration
└── scout/               # Scout integration
```

## Architecture Notes

- **Activation**: Features use `activate*()` functions returning `[commands, manager]` tuples
- **Disposables**: Always register with `context.subscriptions.push()` for cleanup
- **Webviews**: Have separate webpack configs, output to `out/` directory
- **Unused params**: Prefix with underscore (`_param`) to satisfy TypeScript strict checks

## Code Style

- TypeScript with strict mode enabled
- ESLint + Prettier for formatting
- Run `pnpm check` before submitting PRs

## Commit Messages

This project uses [Conventional Commits](https://www.conventionalcommits.org/). Please format your commit messages as:

```
<type>: <description>

[optional body]
```

### Types

| Type       | Description                                         |
| ---------- | --------------------------------------------------- |
| `feat`     | A new feature                                       |
| `fix`      | A bug fix                                           |
| `docs`     | Documentation changes                               |
| `style`    | Code style changes (formatting, whitespace)         |
| `refactor` | Code changes that neither fix bugs nor add features |
| `perf`     | Performance improvements                            |
| `test`     | Adding or updating tests                            |
| `chore`    | Maintenance tasks, dependency updates               |

### Examples

```
feat: Add task filtering to activity bar
fix: Resolve log viewer crash on large files
docs: Update installation instructions
refactor: Extract webview messaging into separate module
```

### How commits become releases

Format the **PR title as a conventional commit** (`<type>: <description>`) — that's
what `pr-title-lint` enforces and what
[Release Please](https://github.com/googleapis/release-please) reads to build the
changelog and pick the next version. Use `feat:`/`fix:` for user-facing changes:
they headline the release notes and drive the version bump (`feat` → minor,
`fix` → patch, a breaking change → major). `perf:`/`revert:` also appear in the
notes; `docs:`/`refactor:`/`chore:`/`build:`/`ci:`/`test:` are hidden.

**Don't edit `CHANGELOG.md` or bump the version by hand.** Release Please opens a
release PR that updates both; merging it tags the release, and — once a maintainer
approves the `marketplace` deployment — publishes the extension.

## Building for Release

```bash
pnpm vsce:package
```

This creates a `.vsix` file that can be installed locally or published to the marketplace.

## Troubleshooting

### Extension doesn't activate

- Ensure you have a workspace folder open (not just a file)
- Check the Output panel (View > Output) and select "Inspect AI" from the dropdown

### Python/Inspect issues

- The extension requires Inspect AI >= 0.3.8
- Verify your active Python environment has both packages installed:
  ```bash
  pip show inspect_ai inspect_scout
  ```
- The extension uses whichever Python interpreter is selected in VS Code

### Viewer not loading

- The log viewer and scan viewer are served by the installed Python packages
- Ensure `inspect_ai` and `inspect_scout` are properly installed in your active environment

## Working on the Viewer UIs

The Inspect and Scout viewer web applications are maintained in their respective repositories. If you want to modify these viewers:

1. Clone and install an editable version of the relevant package:
   - [Inspect AI](https://github.com/UKGovernmentBEIS/inspect_ai)
   - [Scout](https://github.com/meridianlabs-ai/inspect_scout)

2. From within the package directory, run the view development commands

See each repository's documentation for details.
