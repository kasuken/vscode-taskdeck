import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import {
  createPackageScriptExecution,
  createStableTaskId,
  getTaskIconName,
  parseAntDefaultTarget,
  parseTaskStatusBarColors,
  resolvePackageManager,
  runTasksSequentially,
  TaskTreeProvider
} from '../extension';

class TestMemento implements vscode.Memento {
  private readonly values = new Map<string, unknown>();

  keys(): readonly string[] {
    return Array.from(this.values.keys());
  }

  get<T>(key: string): T | undefined;
  get<T>(key: string, defaultValue: T): T;
  get<T>(key: string, defaultValue?: T): T | undefined {
    return this.values.has(key) ? this.values.get(key) as T : defaultValue;
  }

  async update(key: string, value: unknown): Promise<void> {
    this.values.set(key, value);
  }
}

suite('TaskDeck task identity', () => {
  test('distinguishes same-named scripts in different packages', () => {
    const createTask = (packagePath: string) => new vscode.Task(
      { type: 'npm', script: 'build', path: packagePath },
      vscode.TaskScope.Workspace,
      'build',
      'npm script',
      new vscode.ShellExecution('npm run build')
    );

    const first = createStableTaskId(createTask('C:\\workspace\\packages\\first'));
    const second = createStableTaskId(createTask('C:\\workspace\\packages\\second'));

    assert.notStrictEqual(first, second);
  });

  test('creates the same identity regardless of definition property order', () => {
    const first = new vscode.Task(
      { type: 'npm', script: 'build', path: 'C:\\workspace\\packages\\app' },
      vscode.TaskScope.Workspace,
      'build',
      'npm script',
      new vscode.ShellExecution('npm run build')
    );
    const second = new vscode.Task(
      { path: 'C:\\workspace\\packages\\app', script: 'build', type: 'npm' },
      vscode.TaskScope.Workspace,
      'build',
      'npm script',
      new vscode.ShellExecution('npm run build')
    );

    assert.strictEqual(createStableTaskId(first), createStableTaskId(second));
  });

  test('uses a packageManager declaration before lockfile detection', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'taskdeck-package-manager-'));
    try {
      fs.writeFileSync(path.join(root, 'package-lock.json'), '{}');
      assert.strictEqual(resolvePackageManager('pnpm@9.0.0', root, root), 'pnpm');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('inherits the nearest workspace lockfile package manager', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'taskdeck-package-manager-'));
    const packageDir = path.join(root, 'packages', 'web');
    fs.mkdirSync(packageDir, { recursive: true });
    try {
      fs.writeFileSync(path.join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 9.0');
      assert.strictEqual(resolvePackageManager(undefined, packageDir, root), 'pnpm');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('prefers a package-local lockfile over a workspace lockfile', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'taskdeck-package-manager-'));
    const packageDir = path.join(root, 'packages', 'web');
    fs.mkdirSync(packageDir, { recursive: true });
    try {
      fs.writeFileSync(path.join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 9.0');
      fs.writeFileSync(path.join(packageDir, 'package-lock.json'), '{}');
      assert.strictEqual(resolvePackageManager(undefined, packageDir, root), 'npm');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('inherits a workspace packageManager declaration', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'taskdeck-package-manager-'));
    const packageDir = path.join(root, 'packages', 'web');
    fs.mkdirSync(packageDir, { recursive: true });
    try {
      fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ packageManager: 'yarn@4.0.0' }));
      assert.strictEqual(resolvePackageManager(undefined, packageDir, root), 'yarn');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('passes script names as shell arguments', () => {
    const execution = createPackageScriptExecution('pnpm', 'build; echo unsafe', 'C:\\workspace');

    assert.strictEqual(execution.command, 'pnpm');
    assert.deepStrictEqual(execution.args, ['run', 'build; echo unsafe']);
    assert.strictEqual(execution.options?.cwd, 'C:\\workspace');
  });

  test('reads Ant default targets with either quote style', () => {
    assert.strictEqual(parseAntDefaultTarget('<project name="demo" default=\'compile\'>'), 'compile');
    assert.strictEqual(parseAntDefaultTarget('<project\n default = "build">'), 'build');
    assert.strictEqual(parseAntDefaultTarget('<project name="demo">'), undefined);
  });

  test('creates an Ant default task that runs without a target argument', () => {
    const provider = new TaskTreeProvider(new TestMemento());
    const task = provider.createAntTask({
      name: 'compile',
      isDefault: true,
      buildXmlPath: path.join(os.tmpdir(), 'build.xml'),
      folderName: 'demo',
      workspacePath: path.join(os.tmpdir(), 'demo')
    });

    assert.strictEqual(task.name, 'Default: compile');
    assert.ok(task.execution instanceof vscode.ShellExecution);
    assert.deepStrictEqual((task.execution as vscode.ShellExecution).args, []);
  });

  test('uses distinct icons for Python, batch, and Java tasks', () => {
    const createTask = (command: string, args: string[] = []) => new vscode.Task(
      { type: 'shell' },
      vscode.TaskScope.Workspace,
      command,
      'test',
      new vscode.ProcessExecution(command, args)
    );

    assert.strictEqual(getTaskIconName(createTask('python', ['script.py'])), 'symbol-method');
    assert.strictEqual(getTaskIconName(createTask('cmd.exe', ['/c', 'build.bat'])), 'terminal');
    assert.strictEqual(getTaskIconName(createTask('java', ['-jar', 'app.jar'])), 'symbol-class');
  });

  test('reads pinned task colors from JSONC task definitions', () => {
    const colors = parseTaskStatusBarColors(`{
      // VS Code task files allow comments and trailing commas.
      "tasks": [{
        "label": "devcontainer",
        "options": { "statusbar": { "color": "#00ff2a" } }
      },],
    }`);

    assert.strictEqual(colors.get('devcontainer'), '#00ff2a');
  });
});

suite('TaskDeck view mode', () => {
  test('defaults to list and persists the selected mode', async () => {
    const memento = new TestMemento();
    const provider = new TaskTreeProvider(memento);
    assert.strictEqual(provider.getViewMode(), 'list');

    await provider.setViewMode('tree');

    assert.strictEqual(new TaskTreeProvider(memento).getViewMode(), 'tree');
  });

  test('keeps recent favorites in their repository with distinct tree item IDs', async () => {
    const provider = new TaskTreeProvider(new TestMemento());
    const folder: vscode.WorkspaceFolder = {
      uri: vscode.Uri.file(path.join(os.tmpdir(), 'taskdeck-repository')),
      name: 'taskdeck-repository',
      index: 0
    };
    const makeTask = (name: string) => new vscode.Task(
      { type: 'shell', name },
      folder,
      name,
      'test',
      new vscode.ShellExecution(`echo ${name}`)
    );
    const recentTask = makeTask('recent');
    const favoriteTask = makeTask('favorite');
    const bothTask = makeTask('both');
    const pinnedTask = makeTask('pinned');
    const models = [recentTask, favoriteTask, bothTask, pinnedTask].map(task => provider.createTaskModel(task));
    provider['tasks'] = models;
    provider['tasksLoaded'] = true;

    for (const task of [recentTask, bothTask, pinnedTask]) {
      const execution: vscode.TaskExecution = { task, terminate: () => undefined };
      await provider.startTask(execution, 1_000);
      await provider.finishTask(execution, 2_000);
    }
    await provider.toggleFavorite(models[1]);
    await provider.toggleFavorite(models[2]);
    await provider.toggleTaskbarPin(models[3]);
    await provider.setViewMode('tree');

    const roots = await provider.getChildren();
    const favorites = roots.find(item => item.label === 'Favorites');
    const recent = roots.find(item => item.label === 'Recent');
    const repository = roots.find(item => item.groupKind === 'repository');
    const pinned = roots.find(item => item.label === 'Pinned');
    assert.ok(favorites && recent && repository && pinned);
    const favoriteItems = await provider.getChildren(favorites);
    const recentItems = await provider.getChildren(recent);
    const repositoryItems = await provider.getChildren(repository);
    const pinnedItems = await provider.getChildren(pinned);
    assert.deepStrictEqual(favoriteItems.map(item => item.label), ['favorite', 'both']);
    assert.deepStrictEqual(recentItems.map(item => item.label), ['both', 'recent']);
    assert.deepStrictEqual(repositoryItems.map(item => item.label), ['recent', 'favorite', 'both']);
    assert.deepStrictEqual(pinnedItems.map(item => item.label), ['pinned']);
    const ids = [...favoriteItems, ...recentItems, ...repositoryItems, ...pinnedItems].map(item => item.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    assert.deepStrictEqual(provider.getRecentTasks(models).map(task => task.label), ['recent']);

    await provider.setFilter('both');
    const filteredRoots = await provider.getChildren();
    for (const group of filteredRoots) {
      assert.deepStrictEqual((await provider.getChildren(group)).map(item => item.label), ['both']);
    }
    assert.strictEqual(filteredRoots.length, 3);

    await provider.setFilter('');
    await provider.setViewMode('list');
    const listRoots = await provider.getChildren();
    const listRecent = listRoots.find(item => item.label === 'Recent');
    assert.ok(listRecent);
    assert.deepStrictEqual((await provider.getChildren(listRecent)).map(item => item.label), ['recent']);
    assert.ok(!listRoots.some(item => item.groupKind === 'repository'));
  });

  test('keeps a pinned favorite in Recent and its repository in tree mode', async () => {
    const provider = new TaskTreeProvider(new TestMemento());
    const task = new vscode.Task(
      { type: 'shell' },
      vscode.TaskScope.Workspace,
      'build',
      'test',
      new vscode.ShellExecution('echo build')
    );
    const model = provider.createTaskModel(task);
    provider['tasks'] = [model];
    provider['tasksLoaded'] = true;
    const execution: vscode.TaskExecution = { task, terminate: () => undefined };
    await provider.startTask(execution, 1_000);
    await provider.finishTask(execution, 2_000);
    await provider.toggleFavorite(model);
    await provider.toggleTaskbarPin(model);
    await provider.setViewMode('tree');

    const roots = await provider.getChildren();
    assert.deepStrictEqual(roots.map(item => item.label), ['Favorites', 'Recent', 'Global']);
    for (const group of roots) {
      assert.deepStrictEqual((await provider.getChildren(group)).map(item => item.taskId), [model.id]);
    }
  });

  test('shows each task in its build or test group and every distinct detail group', async () => {
    const provider = new TaskTreeProvider(new TestMemento());
    const folder: vscode.WorkspaceFolder = {
      uri: vscode.Uri.file(path.join(os.tmpdir(), 'taskdeck-groups')),
      name: 'taskdeck-groups',
      index: 0
    };
    const makeTask = (name: string) => new vscode.Task(
      { type: 'shell', name },
      folder,
      name,
      'test',
      new vscode.ShellExecution(`echo ${name}`)
    );
    const build = makeTask('compile');
    build.group = vscode.TaskGroup.Build;
    build.detail = 'Build [Group:Frontend] [Group:Release] [Group:Frontend] [Group:build]';
    const test = makeTask('check');
    test.group = vscode.TaskGroup.Test;
    test.detail = '[Group: Frontend ]';
    const plain = makeTask('clean');
    plain.detail = '[Group: ] [Group:broken';
    const models = [build, test, plain].map(task => provider.createTaskModel(task));
    provider['tasks'] = models;
    provider['tasksLoaded'] = true;
    await provider.toggleFavorite(models[0]);
    await provider.setViewMode('tree');

    const roots = await provider.getChildren();
    const favorite = roots.find(item => item.label === 'Favorites');
    const repository = roots.find(item => item.groupKind === 'repository');
    assert.ok(favorite && repository);
    const children = await provider.getChildren(repository);
    assert.deepStrictEqual(new Set(children.map(item => item.label)), new Set(['build', 'Frontend', 'Release', 'test', 'clean']));
    const groupEntries = new Map<string, string[]>();
    const ids = [(await provider.getChildren(favorite))[0].id];
    for (const child of children) {
      ids.push(child.id);
      if (child.groupKind === 'repositoryTaskGroup') {
        const tasks = await provider.getChildren(child);
        groupEntries.set(child.label, tasks.map(item => item.label));
        ids.push(...tasks.map(item => item.id));
      } else {
        assert.strictEqual(child.taskId, models[2].id);
      }
    }
    assert.deepStrictEqual(groupEntries.get('build'), ['compile']);
    assert.deepStrictEqual(groupEntries.get('Frontend'), ['compile', 'check']);
    assert.deepStrictEqual(groupEntries.get('Release'), ['compile']);
    assert.deepStrictEqual(groupEntries.get('test'), ['check']);
    assert.strictEqual(new Set(ids).size, ids.length);

    await provider.setFilter('check');
    const filteredRepository = (await provider.getChildren()).find(item => item.groupKind === 'repository');
    assert.ok(filteredRepository);
    const filteredGroups = await provider.getChildren(filteredRepository);
    assert.deepStrictEqual(new Set(filteredGroups.map(item => item.label)), new Set(['Frontend', 'test']));
    for (const group of filteredGroups) {
      assert.deepStrictEqual((await provider.getChildren(group)).map(item => item.label), ['check']);
    }

    await provider.setFilter('');
    await provider.setViewMode('list');
    const listRoots = await provider.getChildren();
    assert.ok(!listRoots.some(item => item.groupKind === 'repository'));
    const source = listRoots.find(item => item.groupKind === 'source');
    assert.ok(source);
    assert.deepStrictEqual((await provider.getChildren(source)).map(item => item.label), ['check', 'clean']);
  });

  test('keeps same-named groups in different repositories distinct', async () => {
    const provider = new TaskTreeProvider(new TestMemento());
    const models = ['first', 'second'].map((name, index) => {
      const folder: vscode.WorkspaceFolder = {
        uri: vscode.Uri.file(path.join(os.tmpdir(), `taskdeck-${name}`)),
        name,
        index
      };
      const task = new vscode.Task(
        { type: 'shell', name: 'build' },
        folder,
        'build',
        'test',
        new vscode.ShellExecution('echo build')
      );
      task.detail = '[Group:Shared]';
      return provider.createTaskModel(task);
    });
    provider['tasks'] = models;
    provider['tasksLoaded'] = true;
    await provider.setViewMode('tree');

    const repositories = (await provider.getChildren()).filter(item => item.groupKind === 'repository');
    assert.strictEqual(repositories.length, 2);
    const groups = await Promise.all(repositories.map(async repository => (await provider.getChildren(repository))[0]));
    assert.deepStrictEqual(groups.map(group => group.label), ['Shared', 'Shared']);
    assert.notStrictEqual(groups[0].id, groups[1].id);
    const tasks = await Promise.all(groups.map(async group => (await provider.getChildren(group))[0]));
    assert.notStrictEqual(tasks[0].id, tasks[1].id);
    assert.deepStrictEqual(new Set(tasks.map(task => task.taskId)), new Set(models.map(model => model.id)));
  });

  test('matches npm task groups to the correct package script', async () => {
    const provider = new TaskTreeProvider(new TestMemento());
    const folder: vscode.WorkspaceFolder = {
      uri: vscode.Uri.file(path.join(os.tmpdir(), 'taskdeck-npm-groups')),
      name: 'npm-groups',
      index: 0
    };
    const workspacePath = folder.uri.fsPath;
    const models = ['first', 'second'].map(packageName => {
      const task = provider.createNpmTask({
        name: 'build',
        script: 'build',
        packageManager: 'npm',
        packageJsonPath: path.join(workspacePath, packageName, 'package.json'),
        folderName: packageName,
        workspacePath
      });
      const model = provider.createTaskModel(task);
      model.workspacePath = workspacePath;
      return model;
    });
    const npmTask = new vscode.Task(
      { type: 'npm', script: 'build', path: 'first' },
      folder,
      'build - first',
      'npm',
      new vscode.ShellExecution('npm run build')
    );
    npmTask.group = vscode.TaskGroup.Build;
    npmTask.detail = '[Group:Frontend]';
    provider['npmScriptTasks'] = models;
    provider['applyNpmTaskGroups']([npmTask]);

    assert.deepStrictEqual(new Set(models[0].npmGroupNames), new Set(['build', 'Frontend']));
    assert.deepStrictEqual(models[1].npmGroupNames, []);
    assert.notStrictEqual(models[0].id, models[1].id);
  });

  test('reads task groups and detail from a workspace tasks.json', async function () {
    this.timeout(15_000);
    const provider = new TaskTreeProvider(new TestMemento());
    await provider.loadTasks();
    await provider.setViewMode('tree');

    const repository = (await provider.getChildren()).find(item =>
      item.groupKind === 'repository' && item.groupTasks?.some(task => task.label === 'taskdeck-group-fixture')
    );
    assert.ok(repository);
    const groups = await provider.getChildren(repository);
    for (const name of ['build', 'Fixture', 'Second']) {
      const group = groups.find(item => item.label === name && item.groupKind === 'repositoryTaskGroup');
      assert.ok(group, `Missing ${name} group`);
      assert.ok((await provider.getChildren(group)).some(item => item.label === 'taskdeck-group-fixture'));
    }
    for (const name of ['test', 'NpmFixture']) {
      const group = groups.find(item => item.label === name && item.groupKind === 'repositoryTaskGroup');
      assert.ok(group, `Missing ${name} group`);
      assert.ok((await provider.getChildren(group)).some(item => item.label === 'taskdeck-npm-fixture'));
    }
    const configured = groups.find(item => item.label === 'Configured');
    const test = groups.find(item => item.label === 'test');
    const build = groups.find(item => item.label === 'build');
    assert.ok(configured && test && build);
    assert.ok((await provider.getChildren(configured)).some(item => item.label === 'build'));
    assert.ok((await provider.getChildren(test)).some(item => item.label === 'build'));
    assert.ok(!(await provider.getChildren(build)).some(item => item.label === 'build'));
  });
});

suite('TaskDeck execution history', () => {
  test('records one completed history entry per concurrent execution', async () => {
    const memento = new TestMemento();
    const provider = new TaskTreeProvider(memento);
    const task = new vscode.Task(
      { type: 'shell' },
      vscode.TaskScope.Workspace,
      'build',
      'test',
      new vscode.ShellExecution('echo build')
    );
    const createExecution = (): vscode.TaskExecution => ({ task, terminate: () => undefined });
    const first = createExecution();
    const second = createExecution();

    await provider.startTask(first, 1_000);
    await provider.startTask(second, 2_000);
    assert.strictEqual(provider.getHistory().length, 2);
    assert.strictEqual(provider.getRunningTasks().length, 2);
    assert.strictEqual(provider.getRecentTaskEntries([provider.createTaskModel(task)]).length, 0);

    provider.recordTaskExitCode(first, 0);
    provider.recordTaskExitCode(second, undefined);
    await provider.finishTask(first, 3_500);
    await provider.finishTask(second, 6_000);

    assert.strictEqual(provider.getHistory().length, 2);
    assert.strictEqual(provider.getRunningTasks().length, 0);
    assert.deepStrictEqual(
      provider.getHistory().map(entry => [entry.status, entry.exitCode, entry.durationMs]),
      [['succeeded', 0, 2_500], ['terminated', undefined, 4_000]]
    );
    assert.strictEqual(provider.getRecentTaskEntries([provider.createTaskModel(task)])[0].historyEntry.status, 'terminated');
  });
});

suite('TaskDeck task sequences', () => {
  test('persists sequence names and task order in workspace state', async () => {
    const workspaceState = new TestMemento();
    const provider = new TaskTreeProvider(new TestMemento(), workspaceState);
    await provider.addTaskSequence('Build and package', ['clean', 'build', 'package']);

    const reopenedProvider = new TaskTreeProvider(new TestMemento(), workspaceState);
    assert.deepStrictEqual(reopenedProvider.getTaskSequences().map(sequence => [sequence.name, sequence.taskIds]), [
      ['Build and package', ['clean', 'build', 'package']]
    ]);
  });

  test('runs sequence tasks in order and stops after a failure', async () => {
    const completed: string[] = [];
    await assert.rejects(
      runTasksSequentially(['clean', 'build', 'package'], async task => {
        completed.push(task);
        if (task === 'build') {
          throw new Error('build failed');
        }
      }),
      /build failed/
    );
    assert.deepStrictEqual(completed, ['clean', 'build']);
  });
});
