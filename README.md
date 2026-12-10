<div align="center">
  <img src="img/logo.png" alt="TaskDeck logo" width="160">

  # TaskDeck

  **Your workspace tasks, ready when you are.**

  Discover, organize, and run VS Code tasks from one side panel.

  [Install from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=emanuelebartolesi.taskdeck) · [Report an issue](https://github.com/kasuken/vscode-taskdeck/issues)
</div>

<div align="center">
  <img src="img/demo.gif" alt="TaskDeck demo showing tasks in the VS Code side panel">
</div>

## What you can do

- **Find tasks in one place.** Browse VS Code tasks, package scripts, and Ant targets, including in multi-root workspaces.
- **Keep the important ones close.** Reorder favorites, pin tasks to the status bar, and revisit recent runs.
- **Run and monitor work.** Start tasks individually or as a selection; see running tasks and stop or restart them.
- **Narrow the list.** Filter by task name, source, folder, or workspace, or open a task with Quick Pick.
- **Get back to the source.** Open a task's `tasks.json`, `package.json`, or `build.xml` when available.

## Get started

TaskDeck requires VS Code **1.106.0 or later**.

1. Install [TaskDeck from the Marketplace](https://marketplace.visualstudio.com/items?itemName=emanuelebartolesi.taskdeck).
2. Open a workspace containing VS Code tasks, `package.json` scripts, or Ant `build.xml` files.
3. Select **TaskDeck** in the Activity Bar, then use the play button next to a task.

Use **TaskDeck: Run Task…** in the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) for quick access without opening the panel.

## Organize and run tasks

- **Favorites:** Select the star on a task. Reorder favorites with the arrow buttons or drag and drop.
- **Status bar:** Select the pin action to add or remove a task button. Click the button to run it.
- **Running tasks:** Use the Running group to stop or restart an execution, or open its terminal.
- **Multiple tasks:** Ctrl/Cmd-click task rows, then use the view-title play or stop action.
- **Filter:** Select the filter icon or run **TaskDeck: Set Filter**. Use **Clear Filter** to restore the full list.
- **Views:** Switch between the standard list and a tree grouped by workspace folder with **TaskDeck: View as Tree** and **View as List**. In tree mode, favorites and recent tasks also remain in their workspace group.
- **Collapse groups:** Use the **Collapse All** button in the Tasks view title to collapse all expanded groups.
- **Sequences:** Run **TaskDeck: Create Task Sequence**, select at least two tasks in order, and name the sequence. Run it from the Task Sequences group or the Command Palette. Tasks run one after another; a process task with a non-zero or unknown exit code stops the sequence.

In tree mode, tasks are also grouped under their workspace folder by the VS Code task group `build` or `test` and by each `[Group:<name>]` marker in their `detail`. A task appears in every matching group; tasks without a group stay directly under the workspace folder. For example:

```json
{
  "label": "build",
  "type": "shell",
  "command": "npm run build",
  "group": "build",
  "detail": "[Group:Frontend] [Group:Release]"
}
```

This task appears in `build`, `Frontend`, and `Release`. Repeated identical names produce only one entry per group.

TaskDeck discovers scripts in workspace `package.json` files and groups them by workspace and package. It uses the declared package manager or the nearest recognized npm, pnpm, Yarn, or Bun lockfile, falling back to npm. Ant projects with a default target also get a **Default** task that runs `ant` without a target argument. Tasks refresh when relevant workspace files or folders change.

## Configuration

Hide task sources with `taskdeck.excludeSources` in VS Code settings:

```json
{
  "taskdeck.excludeSources": ["extension", "shell"]
}
```

A task's pinned status-bar button can use a hex color from `.vscode/tasks.json`:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Build",
      "type": "shell",
      "command": "npm run build",
      "options": {
        "statusbar": { "color": "#00ff2a" }
      }
    }
  ]
}
```

Favorites, pins, and history persist in VS Code's global state. Task sequences are stored for the current workspace.

## Development

Use Node.js 22 and npm. From the repository root:

```sh
npm ci
npm run compile
npm test
```

`npm test` also compiles and runs ESLint before launching the VS Code extension tests. On Linux, run `xvfb-run -a npm test` when a display server is unavailable. To debug interactively, open the repository in VS Code and start the **Run Extension** launch configuration with `F5`.

[Changelog](CHANGELOG.md) · [License](LICENSE)
