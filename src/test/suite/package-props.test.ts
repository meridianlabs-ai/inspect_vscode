import * as assert from "assert";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { EventEmitter, extensions, LogOutputChannel, Uri } from "vscode";

import * as logging from "../../core/log";
import {
  initPackageProps,
  packageBinPath,
  PackagePropsCache,
} from "../../core/package/props";
import * as python from "../../core/python/interpreter";

const windows = process.platform === "win32";
const binary = windows ? "inspect.exe" : "inspect";

suite("Package bin path", () => {
  const originalLog = logging.log;
  const originalInterpreter = python.pythonInterpreter;
  const originalHome = process.env.HOME;

  let root: string;
  let messages: string[];
  let interpreter: {
    available: boolean;
    execCommand: string[] | null;
    pythonBinDir: string | null;
  };
  let interpreterChanged: EventEmitter<Uri | undefined>;
  let cache: PackagePropsCache;

  const selectPython = (name: string) => {
    const prefix = join(root, name);
    interpreter.execCommand = [join(prefix, "python")];
    interpreter.pythonBinDir = prefix;
    return prefix;
  };

  const failures = () => messages.filter((m) => m.includes("not found"));

  setup(() => {
    root = mkdtempSync(join(tmpdir(), "inspect-package-props-"));
    // the search includes ~/.local/bin on Linux
    process.env.HOME = join(root, "home");
    messages = [];
    interpreterChanged = new EventEmitter();
    interpreter = { available: true, execCommand: null, pythonBinDir: null };
    selectPython("first");

    Object.assign(logging, {
      log: {
        info: (message: string) => messages.push(message),
        error: (message: string | Error) => messages.push(String(message)),
      } as unknown as LogOutputChannel,
    });
    Object.assign(python, {
      pythonInterpreter: () => ({
        ...interpreter,
        onDidChange: interpreterChanged.event,
      }),
    });
    cache = initPackageProps("inspect_ai", "inspect");
  });

  teardown(() => {
    cache.dispose();
    interpreterChanged.dispose();
    Object.assign(logging, { log: originalLog });
    Object.assign(python, { pythonInterpreter: originalInterpreter });
    if (originalHome === undefined) {
      delete process.env.HOME;
    } else {
      process.env.HOME = originalHome;
    }
    rmSync(root, { recursive: true, force: true });
  });

  test("a failed search logs the interpreter and every path it checked", () => {
    assert.strictEqual(packageBinPath(cache), null);

    const [message] = failures();
    assert.ok(message, "nothing was logged");
    const prefix = join(root, "first");
    const expected = [
      join(prefix, "python"),
      join(prefix, windows ? "Scripts" : "bin", binary),
      join(prefix, binary),
      ...(process.platform === "linux"
        ? [join(root, "home", ".local", "bin", binary)]
        : []),
    ];
    for (const path of expected) {
      assert.ok(message.includes(path), `${path} is not in: ${message}`);
    }
  });

  test("a path that two rules produce is listed once", () => {
    // a virtual environment's python sits in the same folder as its scripts
    const binDir = join(root, "venv", windows ? "Scripts" : "bin");
    interpreter.execCommand = [join(binDir, "python")];
    interpreter.pythonBinDir = join(root, "venv");

    packageBinPath(cache);
    assert.strictEqual(
      failures()[0]?.split(join(binDir, binary)).length,
      2,
      failures()[0]
    );
  });

  test("a repeated search logs again only after the interpreter changes", () => {
    packageBinPath(cache);
    packageBinPath(cache);
    assert.strictEqual(failures().length, 1);

    selectPython("second");
    interpreterChanged.fire(undefined);
    packageBinPath(cache);
    packageBinPath(cache);
    assert.strictEqual(failures().length, 2);
    assert.ok(failures()[1]?.includes(join(root, "second", "python")));
  });

  test("a new interpreter is logged even if no change event arrives", () => {
    packageBinPath(cache);
    selectPython("second");
    packageBinPath(cache);

    assert.strictEqual(failures().length, 2);
    assert.ok(failures()[1]?.includes(join(root, "second", "python")));
  });

  test("a missing interpreter is logged as the reason", () => {
    interpreter.available = false;
    interpreter.execCommand = null;

    assert.strictEqual(packageBinPath(cache), null);
    assert.match(failures().join(), /no Python interpreter/);
  });

  test("a search that succeeds logs no failure", () => {
    const binDir = join(root, "first", windows ? "Scripts" : "bin");
    mkdirSync(binDir, { recursive: true });
    writeFileSync(join(binDir, binary), "");

    assert.strictEqual(packageBinPath(cache)?.path, join(binDir, binary));
    assert.deepStrictEqual(failures(), []);
  });
});

suite("Welcome views", () => {
  test("link only to commands the extension contributes", () => {
    const { contributes } = extensions.getExtension("ukaisi.inspect-ai")
      ?.packageJSON as {
      contributes: {
        commands: Array<{ command: string }>;
        viewsWelcome: Array<{ contents: string }>;
      };
    };
    const contributed = contributes.commands.map(({ command }) => command);
    const linked = contributes.viewsWelcome.flatMap(({ contents }) =>
      [...contents.matchAll(/\(command:([^)]+)\)/g)].map((match) => match[1])
    );

    assert.ok(linked.includes("inspect.showExtensionLog"));
    for (const command of linked) {
      assert.ok(command && contributed.includes(command), command);
    }
  });
});
