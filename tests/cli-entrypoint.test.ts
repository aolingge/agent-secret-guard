import { execFileSync, spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

test("runs the compiled CLI through a package-manager link", async () => {
  const project = fileURLToPath(new URL("../", import.meta.url));
  const fixture = await mkdtemp(join(tmpdir(), "agent-secret-guard-bin-"));
  try {
    // Build into the fixture: npm test must work on a fresh checkout with no dist/.
    const dist = join(fixture, "dist");
    const manifest = join(fixture, "package.json");
    await copyFile(join(project, "package.json"), manifest);
    const { version, bin } = JSON.parse(await readFile(manifest, "utf8"));
    execFileSync(
      process.execPath,
      ["node_modules/typescript/bin/tsc", "-p", "tsconfig.json", "--noCheck", "--outDir", dist],
      { cwd: project }
    );

    const entry = join(fixture, bin["agent-secret-guard"]);
    let launcher = join(fixture, "agent-secret-guard");
    if (process.platform === "win32") {
      // Directory junctions exercise path resolution without file-symlink privileges.
      const linked = join(fixture, "linked-package");
      await symlink(dirname(entry), linked, "junction");
      launcher = join(linked, basename(entry));
    } else {
      await symlink(entry, launcher, "file");
    }

    const run = (...args: string[]) => spawnSync(process.execPath, [launcher, ...args], { encoding: "utf8" });
    const info = run("--version");
    expect(info.status).toBe(0);
    expect(info.stdout).toBe(`${version}\n`);

    const example = join(fixture, "sample");
    await mkdir(example);
    await writeFile(join(example, "README.md"), "Harmless offline example.\n");
    const scan = run("scan", example, "--format", "json");
    expect(scan.status).toBe(0);
    expect(JSON.parse(scan.stdout)).toMatchObject({ scannedFiles: 1, findings: [] });

    const badOption = run("scan", example, "--format", "not-a-format");
    expect(badOption.status).toBe(2);
    expect(badOption.stderr).toContain("--format");

    const asLibrary = spawnSync(process.execPath, ["--input-type=module", "-e", "import './dist/cli.js'", "--", "no-such-entry"], {
      cwd: fixture,
      encoding: "utf8"
    });
    expect(asLibrary.status).toBe(0);
    expect(asLibrary.stdout).toBe("");
    expect(asLibrary.stderr).toBe("");
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
}, 30_000);
