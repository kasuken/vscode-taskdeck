# Change Log

## [0.18.1] - 2026-12-10
### Added
- **Collapse All** — collapse expanded groups using the Tasks view title button.

## [0.18.0] - 2026-12-09
### Added
- **Tree task groups** — organize tasks under each workspace folder using VS Code build/test groups and `[Group:<name>]` markers in task details.

## [0.17.0] - 2026-12-08
### Added
- **Tree view mode** — switch between a grouped list and a workspace tree, while keeping favorite and recent tasks in their workspace group.
- **Task sequences** — save an ordered series of tasks for a workspace and run them one after another.
- **Ant default targets** — run a project's default target without supplying a target name.
- **Pinned task colors** — configure a status-bar button color in a task's `options.statusbar.color`.

### Changed
- **Task icons** — distinguish Python, Java, batch, and other task types in the task list.

## [0.16.0] - 2026-12-08
### Added
- **Multi-select task actions** — select multiple tasks to run them together, or select running tasks to stop them together from the view title.

## [0.15.0] - 2026-11-04
### Added
- **Running tasks** — see active executions and stop or restart a task from the tree.
- **Execution history** — see each run's result, exit code, completion time, and duration.
- **Package manager support** — run scripts with npm, pnpm, Yarn, or Bun based on the package declaration or nearest lockfile.
- **Workspace and package groups** — browse scripts by workspace and package, including packages with identically named scripts.
- **Task definition navigation** — open a task's `package.json`, Ant `build.xml`, or workspace `tasks.json` when available.
- **Automatic refresh and filtering** — refresh after relevant workspace files change, and clear the active filter from the view title.

### Changed
- **Task lists stay in sync** — apply source exclusions and favorites ordering consistently across the tree, Quick Pick, and pinned tasks.
- **Quieter routine actions** — running, pinning, and favoriting tasks no longer trigger success popups.

### Fixed
- **Task identity in monorepos** — distinguish same-named scripts and targets in different packages, while migrating saved favorites, pins, and history where possible.
- **Task commands** — pass npm script and Ant target names as shell arguments instead of interpolating them into a command line.

## [0.14.0] - 2026-04-10
### Added
- Added configuration `taskdeck.excludeSources` (array of source names) to hide tasks by source (for example, `["extension"]` to hide extension-contributed tasks).

## [0.13.0] - 2026-04-10
### Added
- Reorder favorites: use the arrow-up / arrow-down inline buttons to move favorites, or drag-and-drop them directly in the tree.
- Favorites now preserve insertion order and display in that order.

### Fixed
- Added `"node"` and `"mocha"` to `tsconfig.json` `types` field, fixing "Cannot find name 'console'" and missing test-runner type errors.

## [0.12.0] - 2026-04-10
### Added
- Detect `build.xml` files across the workspace and extract Ant `<target>` entries as tasks (skips private targets starting with `-`).
- New "Ant targets" group in the TaskDeck tree and Quick Pick; running an Ant target executes `ant <target>` from the build.xml directory.
- Ant targets participate in Favorites, Pinned, Recent, and filtering features just like other tasks.

## [0.11.1] - 2025-12-13
### Fixed
- Fixed issue where clicking a task in the sidebar would run the wrong task (the first task from the category instead of the selected one). Commands now use the task reference directly instead of ID lookup.

## [0.11.0] - 2025-12-13
### Added
- Dedicated "npm scripts" category that auto-detects scripts from package.json across the workspace.
- Enhanced npm script metadata: shows folder (relative to workspace) and workspace path.
- New "Pinned" category: pinned tasks appear below Favorites for quick access in the tree view.

### Changed
- Avoid duplicate npm entries by filtering out VS Code's built-in npm tasks and using enhanced TaskDeck npm scripts instead.
- Quick Pick now includes separate sections for Favorites, Pinned, Recent, npm scripts, and All Tasks.

### Fixed
- Excluded pinned tasks from Recent and other source groups to prevent duplicates.

## [0.9.0] - 2025-11-14
### Added
- TaskDeck Activity Bar panel with grouped task explorer (Favorites, Recents, and by type/source)
- One-click run and favorite toggle buttons for each task
- Context menu actions: Run Task, Toggle Favorite
- Search/filter tasks by label, source, or folder
- Recents tracking and display
- Status bar integration for running tasks
- Command palette integration (Quick Pick)
- Persistent favorites and history
- Categories and keywords in package.json for marketplace discoverability

### Fixed
- Prevented infinite reload loop in the task tree
- Improved reliability of inline action buttons